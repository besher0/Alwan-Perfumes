import { BadRequestException, Controller, Get, Post, Param, Req, UseGuards, ServiceUnavailableException, HttpException, NotFoundException, Header } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { OwnerGuard } from '../auth/auth.guard';
import { PrismaService } from '../prisma/prisma.service';
const MAX_PDF=15*1024*1024;
const MAX_BASE64=Math.ceil(MAX_PDF/3)*4;
const WORKER='http://127.0.0.1:3032';
@UseGuards(OwnerGuard)
@Controller('whatsapp')
export class WhatsAppController {
  constructor(private readonly db:PrismaService){}
  private async call(path:string,body?:object){
    const secret=process.env.WHATSAPP_WORKER_TOKEN;
    if(!secret||secret.length<32)throw new ServiceUnavailableException('خدمة واتساب غير مفعلة على السيرفر.');
    let response:Response;
    try{
      response=await fetch(WORKER+path,{
        method:body?'POST':'GET',
        headers:{Authorization:'Bearer '+secret,...(body?{'Content-Type':'application/json'}:{})},
        ...(body?{body:JSON.stringify(body)}:{}),
        signal:AbortSignal.timeout(body?120000:5000)
      });
    }catch{
      throw new ServiceUnavailableException(body?'تعذر تأكيد الإرسال. تحقق من محادثة الزبون قبل إعادة المحاولة.':'خدمة واتساب غير متاحة حالياً.');
    }
    const result=await response.json().catch(()=>null);
    if(!response.ok)throw new HttpException(typeof result?.message==='string'?result.message:'تعذر الاتصال بخدمة واتساب.',response.status===401?503:response.status);
    return result;
  }
  @Get('status')
  @Header('Cache-Control','no-store')
  async status(){return this.call('/status');}
  @Post('customers/:id/pdf')
  async send(@Param('id') id:string,@Req() req:IncomingMessage){
    const customer=await this.db.customer.findFirst({where:{id,deletedAt:null},select:{phone:true}});
    if(!customer)throw new NotFoundException('العميل غير موجود');
    const phone=customer.phone.replace(/[\s()+-]/g,'').replace(/^00/,'');
    if(!/^[1-9]\d{7,14}$/.test(phone))throw new BadRequestException('رقم واتساب غير صالح');
    if(req.headers['content-type']?.split(';')[0]!=='application/octet-stream')throw new BadRequestException('صيغة رفع التقرير غير صالحة.');
    const length=Number(req.headers['content-length']||0);
    if(length>MAX_BASE64)throw new HttpException('حجم PDF يتجاوز 15 ميغابايت.',413);
    const chunks:Buffer[]=[];let size=0;
    for await(const part of req){
      const chunk=Buffer.isBuffer(part)?part:Buffer.from(part);
      size+=chunk.length;
      if(size>MAX_BASE64)throw new HttpException('حجم PDF يتجاوز 15 ميغابايت.',413);
      chunks.push(chunk);
    }
    const pdf=Buffer.concat(chunks).toString('ascii');
    if(!/^[A-Za-z0-9+/]+={0,2}$/.test(pdf)||pdf.length%4!==0)throw new BadRequestException('ملف PDF غير صالح.');
    const decoded=Buffer.from(pdf,'base64');
    if(decoded.length>MAX_PDF||decoded.length<8||decoded.subarray(0,5).toString()!=='%PDF-'||decoded.toString('base64')!==pdf)throw new BadRequestException('ملف PDF غير صالح.');
    return this.call('/send-pdf',{phone,pdf});
  }
}
