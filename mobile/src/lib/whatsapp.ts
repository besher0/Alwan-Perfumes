import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

type WhatsAppModule = { sharePdf(uri:string,phone:string,caption:string):Promise<void> };

export function normalizeWhatsAppPhone(value:string):string {
  const phone=typeof value==='string'?value.trim().replace(/[\s()+-]/g,'').replace(/^00/,''):'';
  if(!/^[1-9]\d{7,14}$/.test(phone))throw new Error('رقم واتساب غير صالح. تأكد من تسجيل رقم الزبون مع مفتاح الدولة.');
  return phone;
}

export const PDF_CAPTION='بانتظار انطباعك عن عطور علوان، ذوقك يهمنا ورأيك يصنع الفرق (أهلا بك)';

export async function sharePdfToWhatsApp(uri:string,phone:string):Promise<void>{
  if(Platform.OS!=='android')throw new Error('إرفاق PDF بمحادثة محددة متاح في نسخة Android فقط.');
  const native=requireOptionalNativeModule<WhatsAppModule>('AlwanWhatsApp');
  if(!native)throw new Error('إرسال PDF مباشرة إلى واتساب يحتاج نسخة APK جديدة؛ لا تدعم Expo Go هذه الميزة.');
  await native.sharePdf(uri,normalizeWhatsAppPhone(phone),PDF_CAPTION);
}
