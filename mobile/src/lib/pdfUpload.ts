import * as Print from 'expo-print';
import {deleteAsync} from 'expo-file-system/legacy';

const MAX_PDF_BASE64=20*1024*1024;

// Expo Print can return the PDF bytes itself. In Expo Go on Android the
// native Print cache URI may be outside the scoped FileSystem sandbox.
export async function makePdfBase64(html:string):Promise<string>{
 const file=await Print.printToFileAsync({html,base64:true});
 try{
  const pdf=file.base64;
  if(typeof pdf!=='string'||!pdf.startsWith('JVBERi0')||pdf.length%4!==0){
   throw new Error('تعذر تجهيز بيانات ملف PDF. أعد فتح التطبيق وحاول مجدداً.');
  }
  if(pdf.length>MAX_PDF_BASE64)throw new Error('حجم PDF يتجاوز 15 ميغابايت.');
  return pdf;
 }finally{
  // Cleanup is optional: Expo Go may not grant FileSystem access to Print's
  // cache directory. A cleanup error must never prevent sending the report.
  if(file.uri)await deleteAsync(file.uri,{idempotent:true}).catch(()=>{});
 }
}
