// Platform fallback; Android continues using Expo Print and native WhatsApp sharing.
export function openReportPreview(_html:string):void{
  throw new Error('معاينة المتصفح متاحة في نسخة Web فقط.');
}

export function prepareReportPreview():{show:(html:string,chatUrl?:string)=>void;close:()=>void}{
  throw new Error('معاينة المتصفح متاحة في نسخة Web فقط.');
}
