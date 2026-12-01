import {renderPdf} from './webPdfShare';
export async function makePdfBase64(html:string):Promise<string>{
 const blob=await renderPdf(html);
 if(blob.size>15*1024*1024)throw new Error('حجم PDF يتجاوز 15 ميغابايت.');
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>{const value=String(reader.result);const comma=value.indexOf(',');if(comma<0)reject(new Error('تعذر تجهيز PDF'));else resolve(value.slice(comma+1))};
  reader.onerror=()=>reject(new Error('تعذر قراءة PDF'));reader.readAsDataURL(blob);
 });
}
