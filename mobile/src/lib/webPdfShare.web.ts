// Web-only libraries are installed by npm run web:setup; no Android runtime dependency.
type CanvasRenderer=(element:HTMLElement,options:Record<string,unknown>)=>Promise<HTMLCanvasElement>;
type PdfDocument={addPage:()=>void;addImage:(image:string,format:string,x:number,y:number,width:number,height:number)=>void;output:(kind:'blob')=>Blob};
declare const require:(name:string)=>unknown;
type PdfChatWindow=Window;
export function openPdfChatWindow():PdfChatWindow|null{
 const target=window.open('about:blank','_blank');
 if(target){target.opener=null;target.document.title='علوان للعطور';target.document.body.textContent='جاري تجهيز ملف PDF...';target.document.body.dir='rtl';}
 return target;
}
export async function renderPdf(html:string):Promise<Blob>{
 const {default:html2canvas}=require('html2canvas') as {default:CanvasRenderer};
 const {jsPDF}=require('jspdf') as {jsPDF:new(options:Record<string,unknown>)=>PdfDocument};
 const canvasRender=html2canvas||require('html2canvas') as CanvasRenderer;
 const frame=document.createElement('iframe');
 frame.setAttribute('aria-hidden','true');
 frame.setAttribute('sandbox','allow-same-origin');
 const host=document.createElement('div');
 host.setAttribute('aria-hidden','true');
 Object.assign(host.style,{position:'fixed',inset:'0 auto auto 0',width:'0',height:'0',overflow:'hidden',contain:'strict',pointerEvents:'none',direction:'ltr'});
 Object.assign(frame.style,{position:'absolute',left:'0',top:'0',width:'794px',height:'1123px',border:'0',pointerEvents:'none'});
 host.appendChild(frame);document.body.appendChild(host);
 try{
  const doc=frame.contentDocument;if(!doc)throw new Error('تعذر تجهيز التقرير');
  doc.open();doc.write(html);doc.close();
  const original=doc.querySelector<HTMLElement>('.document');
  const watermark=doc.querySelector<HTMLImageElement>('.watermark');
  if(!original||!watermark)throw new Error('تعذر قراءة التقرير');
  const style=doc.createElement('style');style.textContent='html,body{width:794px;margin:0;padding:0;background:#F7F2EE}.pdf-page{width:794px;height:1123px;box-sizing:border-box;position:relative;padding:45px;background:#F7F2EE;overflow:hidden}.pdf-page .watermark{position:absolute;width:80%;max-width:none;top:50%;left:50%;transform:translate(-50%,-50%);z-index:0}.pdf-content{position:relative;z-index:1;display:flow-root;width:100%}';doc.head.appendChild(style);
  await doc.fonts.ready;
  await Promise.all(Array.from(doc.images).map(img=>img.decode().catch(()=>{})));
  const blocks=Array.from(original.children) as HTMLElement[];
  const mark=watermark.cloneNode(true) as HTMLImageElement;
  original.remove();watermark.remove();
  const pages:HTMLElement[]=[];
  let page:HTMLElement,content:HTMLElement;
  function nextPage(){
   if(pages.length)pages[pages.length-1]!.remove();
   page=doc!.createElement('div');page.className='pdf-page';
   page.appendChild(mark.cloneNode(true));
   content=doc!.createElement('div');content.className='pdf-content';page.appendChild(content);
   doc!.body.appendChild(page);pages.push(page);
  }
  nextPage();
  for(let i=0;i<blocks.length;i++){
   const block=blocks[i]!;
   // Keep the purchase section title with the next card when possible.
   const before=content!.children.length;
   content!.appendChild(block);
   if(block.classList.contains('section-title')&&blocks[i+1]){const next=blocks[i+1]!;content!.appendChild(next);if(content!.scrollHeight>1033&&before>0){block.remove();next.remove();nextPage();content!.appendChild(block);content!.appendChild(next)}i++;}
   else if(content!.scrollHeight>1033&&before>0){block.remove();nextPage();content!.appendChild(block)}
   if(content!.scrollHeight>1033)throw new Error('أحد أقسام التقرير أطول من صفحة A4؛ تعذر تصديره دون قص المحتوى.');
  }
  pages[pages.length-1]?.remove();
  const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
  for(let i=0;i<pages.length;i++){
   const current=pages[i]!;doc.body.appendChild(current);
   try{
    await doc.fonts.ready;
    await Promise.all(Array.from(current.querySelectorAll('img')).map(img=>img.decode().catch(()=>{})));
    const canvas=await canvasRender(current,{scale:1.25,backgroundColor:'#F7F2EE',width:794,height:1123,windowWidth:794,windowHeight:1123,scrollX:0,scrollY:0,logging:false,removeContainer:true});
    try{if(i)pdf.addPage();pdf.addImage(canvas.toDataURL('image/jpeg',.88),'JPEG',0,0,210,297)}finally{canvas.width=0;canvas.height=0;}
   }finally{current.remove()}
   await new Promise<void>(resolve=>window.setTimeout(resolve,0));
  }
  return pdf.output('blob');
 }finally{host.remove()}
}
export async function downloadPdf(html:string){
 const pdf=await renderPdf(html);
 const url=URL.createObjectURL(pdf);
 const link=document.createElement('a');link.href=url;link.download='Elwan-Perfumes-'+new Date().toISOString().slice(0,10)+'.pdf';
 document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export async function downloadPdfAndOpenChat(html:string,phone:string,caption:string,target:PdfChatWindow|null){
 await downloadPdf(html);
 const chat='https://wa.me/'+encodeURIComponent(phone)+'?text='+encodeURIComponent(caption);
 if(target&&!target.closed){target.location.replace(chat)}
}
