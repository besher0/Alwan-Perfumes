import React,{useEffect,useState} from 'react';
import {Image,View} from 'react-native';
import {AText,Button,Card,ErrorText,ScreenHeading} from '../components/UI';
import {api,WhatsAppStatus} from '../lib/api';
import {C} from '../theme/colors';
const labels:Record<string,string>={starting:'جاري تشغيل واتساب',qr:'بانتظار مسح رمز QR',authenticated:'جاري تحميل المحادثات',ready:'متصل وجاهز للإرسال',disconnected:'انقطع الاتصال',error:'تعذر تشغيل واتساب'};
export function WhatsAppScreen({token}:{token:string}){
 const [status,setStatus]=useState<WhatsAppStatus|null>(null);
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;let timer:ReturnType<typeof setTimeout>;
  const refresh=async()=>{
   try{const data=await api.whatsappStatus(token);if(active){setStatus(data);setError('')}}
   catch(e){if(active){setStatus(null);setError(e instanceof Error?e.message:'تعذر الاتصال بخدمة واتساب')}}
   finally{if(active)timer=setTimeout(refresh,4000)}
  };
  void refresh();return()=>{active=false;clearTimeout(timer)};
 },[token]);
 return <View style={{gap:15}}>
  <ScreenHeading eyebrow="WHATSAPP / BUSINESS" title="ربط واتساب" description="ربط جهاز المحل لإرسال تقارير العملاء مباشرة." icon="↗"/>
  <Card style={{gap:14}}>
   <AText weight="extra" size={17} color={status?.state==='ready'?'#176B46':C.goldDeep}>{status?labels[status.state]||status.state:'خدمة واتساب'}</AText>
   <ErrorText message={error}/>
   {status?.state==='qr'&&status.qr?<View style={{alignItems:'center',gap:12}}>
    <Image source={{uri:status.qr}} resizeMode="contain" style={{width:260,maxWidth:'100%',height:260,backgroundColor:'#fff'}} accessibilityLabel="رمز ربط واتساب"/>
    <AText size={12}>افتح WhatsApp Business على هاتف المحل، ثم الأجهزة المرتبطة ← ربط جهاز، وامسح الرمز. يتجدد تلقائياً.</AText>
   </View>:null}
   {status?.state==='ready'?<AText size={12}>يمكنك الآن فتح ملف أي عميل والضغط على إرسال PDF. لا تحتاج لفتح واتساب على جهازك.</AText>:<AText size={12} color={C.muted}>إذا بقيت الخدمة متوقفة، تحقق من خدمة elwan-whatsapp على السيرفر. لا تشارك رمز الربط مع أي شخص.</AText>}
   <AText size={11} color={C.muted}>استخدم حساب المحل فقط، وأرسل التقارير للعملاء الذين وافقوا على استلامها. الربط غير رسمي وقد يتوقف بعد تحديثات واتساب.</AText>
  </Card>
 </View>;
}
