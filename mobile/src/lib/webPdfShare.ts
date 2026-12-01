// Android uses Expo Print and the native Business sharing module.
export type PdfChatWindow={close:()=>void};
export function openPdfChatWindow():PdfChatWindow|null{return null}
export async function downloadPdfAndOpenChat(_html:string,_phone:string,_caption:string,_target:PdfChatWindow|null):Promise<void>{throw new Error('هذه الميزة متاحة في المتصفح فقط.')}

export async function renderPdf(_html:string):Promise<Blob>{throw new Error('هذه الميزة متاحة في المتصفح فقط.')}

export async function downloadPdf(_html:string):Promise<void>{throw new Error('هذه الميزة متاحة في المتصفح فقط.')}
