'use strict';
const http = require('node:http');
const { timingSafeEqual } = require('node:crypto');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const QRCode = require('qrcode');

const token = process.env.WHATSAPP_WORKER_TOKEN || '';
if (token.length < 32) throw new Error('WHATSAPP_WORKER_TOKEN must be at least 32 characters');
const dataPath = process.env.WHATSAPP_SESSION_DIR || '/var/lib/elwan-whatsapp/session';
const port = 3032;
const maxPdf = 15 * 1024 * 1024;
const maxBody = Math.ceil(maxPdf / 3) * 4 + 4096;
const caption = 'بانتظار انطباعك عن عطور علوان، ذوقك يهمنا ورأيك يصنع الفرق (أهلا بك)';
const options = {headless:true, executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args:['--disable-dev-shm-usage', ...(process.env.WHATSAPP_NO_SANDBOX === '1' ? ['--no-sandbox','--disable-setuid-sandbox'] : [])]};
const client = new Client({authStrategy:new LocalAuth({clientId:'elwan',dataPath}),puppeteer:options});
let state = 'starting', qr = null, generation = 0, busy = false, stopping = false;
const recent = new Map();
const transition = next => {generation++;state=next;qr=null;console.log('WhatsApp state:',next);};
client.on('qr', async code => {
  transition('qr'); const current=generation;
  try {const image=await QRCode.toDataURL(code,{width:320,margin:4});if(current===generation)qr=image;}
  catch {if(current===generation)transition('error');}
});
client.on('authenticated',()=>transition('authenticated'));
client.on('ready',()=>transition('ready'));
client.on('auth_failure',()=>transition('error'));
client.on('disconnected',()=>{transition('disconnected');if(!stopping)setTimeout(()=>shutdown(1),2000).unref();});
function reply(res,status,data){
  if(res.destroyed||res.headersSent)return;
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
function authorized(req){
  const provided=Buffer.from(req.headers.authorization||'');
  const expected=Buffer.from('Bearer '+token);
  return provided.length===expected.length&&timingSafeEqual(provided,expected);
}
async function readJson(req){
  const chunks=[];let total=0;
  for await(const part of req){total+=part.length;if(total>maxBody)throw Object.assign(new Error('too large'),{status:413});chunks.push(part);}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Object.assign(new Error('invalid JSON'),{status:400});}
}
const server=http.createServer(async(req,res)=>{
  if(!authorized(req))return reply(res,401,{message:'Unauthorized'});
  if(req.method==='GET'&&req.url==='/status')return reply(res,200,{state,qr:state==='qr'?qr:null});
  if(req.method!=='POST'||req.url!=='/send-pdf')return reply(res,404,{message:'Not found'});
  if(state!=='ready')return reply(res,503,{message:'واتساب غير متصل. افتح صفحة الربط أولاً.'});
  if(busy)return reply(res,409,{message:'هناك إرسال قيد التنفيذ، انتظر انتهاءه.'});
  busy=true;
  const watchdog=setTimeout(()=>{reply(res,504,{message:'تعذر تأكيد الإرسال. تحقق من المحادثة قبل إعادة المحاولة.'});void shutdown(1);},115000);watchdog.unref();
  let phone, sendStarted=false;
  try {
    const body=await readJson(req);
    phone=body?.phone;
    const base64=body?.pdf;
    if(typeof phone!=='string'||!/^[1-9]\d{7,14}$/.test(phone)||typeof base64!=='string'||base64.length>Math.ceil(maxPdf/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64))return reply(res,400,{message:'بيانات التقرير غير صالحة.'});
    const pdf=Buffer.from(base64,'base64');
    if(pdf.length>maxPdf||pdf.length<8||pdf.subarray(0,5).toString()!=='%PDF-'||pdf.toString('base64')!==base64)return reply(res,400,{message:'ملف PDF غير صالح أو أكبر من الحد المسموح.'});
    const now=Date.now();for(const [key,until] of recent)if(until<=now)recent.delete(key);
    if(recent.has(phone))return reply(res,409,{message:'تمت محاولة إرسال لهذا الزبون مؤخراً. تحقق من المحادثة قبل إعادة الإرسال.'});
    const id=await client.getNumberId(phone);
    if(!id?._serialized)return reply(res,422,{message:'رقم العميل غير مسجل على واتساب.'});
    if(state!=='ready')return reply(res,503,{message:'انقطع اتصال واتساب قبل الإرسال.'});
    recent.set(phone,Date.now()+120000);
    const media=new MessageMedia('application/pdf',base64,'Elwan-Perfumes.pdf',pdf.length);
    sendStarted=true;
    const result=await client.sendMessage(id._serialized,media,{caption,sendMediaAsDocument:true,waitUntilMsgSent:true,sendSeen:false});
    if(!result?.id?._serialized)throw new Error('No message ID');
    return reply(res,200,{success:true,messageId:result.id._serialized});
  }catch(e){
    if(e?.status===400||e?.status===413)return reply(res,e.status,{message:e.status===413?'الملف أكبر من الحد المسموح.':'بيانات غير صالحة.'});
    console.error('WhatsApp send failed:',sendStarted?'after handoff':'before handoff');
    return reply(res,502,{message:sendStarted?'تعذر تأكيد الإرسال. تحقق من محادثة الزبون قبل إعادة المحاولة.':'تعذر تجهيز الإرسال إلى واتساب.'});
  }finally{clearTimeout(watchdog);busy=false;}
});
server.requestTimeout=120000;
server.listen(port,'127.0.0.1',()=>console.log('WhatsApp worker listening on localhost:'+port));
async function shutdown(code){
  if(stopping)return;stopping=true;server.close();const timer=setTimeout(()=>process.exit(code),10000);timer.unref();
  try{await client.destroy();}catch{}finally{process.exit(code);}
}
process.on('SIGTERM',()=>void shutdown(0));process.on('SIGINT',()=>void shutdown(0));
client.initialize().catch(e=>{transition('error');console.error('WhatsApp browser initialization failed:',e?.message?.slice(0,400)||'unknown error');setTimeout(()=>shutdown(1),5000).unref();});
