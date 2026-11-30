import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ensureNotesExist, normalizeNoteIds, parsePurchaseDate } from '../common/note.utils';
import { purchaseOutput } from '../common/serialize';
import { CreatePurchaseDto, CreatePurchaseBatchDto } from './purchases.dto';

@Injectable()
export class PurchasesService {
  constructor(private db: PrismaService) {}
  async list(search?:string,page=1,pageSize=15,paginated=true,customerId?:string) {
    const q=search?.trim().slice(0,100)||'';
    const digits=q.replace(/\D/g,'');
    const currentPage=Math.max(1,Math.floor(Number(page)||1));
    const take=paginated?Math.min(50,Math.max(1,Math.floor(Number(pageSize)||15))):undefined;
    const conditions:Prisma.PurchaseWhereInput[]=[{customer:{is:{deletedAt:null}}}];
    if(customerId)conditions.push({customerId});
    if(q){
      const searchFilters:Prisma.PurchaseWhereInput[]=[
        {perfumeName:{contains:q,mode:'insensitive'}},
        {customer:{is:{name:{contains:q,mode:'insensitive'}}}},
        {notes:{some:{note:{is:{nameAr:{contains:q,mode:'insensitive'}}}}}},
      ];
      if(digits)searchFilters.push({customer:{is:{phone:{contains:digits}}}});
      conditions.push({OR:searchFilters});
    }
    const where:Prisma.PurchaseWhereInput=conditions.length?{AND:conditions}:{};
    const [rows,total]=await Promise.all([
      this.db.purchase.findMany({
        where,
        ...(paginated?{skip:(currentPage-1)*(take||15),take}:{}),
        orderBy:[{purchasedAt:'desc'},{createdAt:'desc'}],
        include:{notes:true,customer:{select:{id:true,name:true,phone:true}}},
      }),
      this.db.purchase.count({where}),
    ]);
    const items=rows.map(purchaseOutput);
    return paginated?{items,total,page:currentPage,pageSize:take||15,totalPages:Math.ceil(total/(take||15))}:items;
  }
  async updateRating(id:string,rating:number) {
    try {
      const updated=await this.db.purchase.update({where:{id,customer:{is:{deletedAt:null}}},data:{rating},include:{notes:true,customer:{select:{id:true,name:true,phone:true}}}});
      return purchaseOutput(updated);
    } catch(e) {
      if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2025')throw new NotFoundException('عملية الشراء غير موجودة');
      throw e;
    }
  }

  async create(dto:CreatePurchaseDto) {
    const result=await this.createBatch({customerId:dto.customerId,operationId:randomUUID(),purchasedAt:dto.purchasedAt,items:[{perfumeName:dto.perfumeName,rating:dto.rating,primaryNoteId:dto.primaryNoteId,noteIds:dto.noteIds}],favoriteNoteIds:dto.favoriteNoteIds});
    return result.items[0];
  }

  async createBatch(dto:CreatePurchaseBatchDto) {
    const favorites=dto.favoriteNoteIds==null?undefined:normalizeNoteIds(dto.favoriteNoteIds);
    const items=dto.items.map(item=>{
      const noteIds=normalizeNoteIds(item.noteIds);
      if(item.perfumeName.trim().length<2)throw new BadRequestException('اسم العطر مطلوب');
      if(!noteIds.includes(item.primaryNoteId))throw new BadRequestException('يجب اختيار النوتة الرئيسية من نوتات كل عطر');
      return {...item,perfumeName:item.perfumeName.trim(),noteIds};
    });
    const date=parsePurchaseDate(dto.purchasedAt);
    const result=await this.db.$transaction(async tx=>{
      const locked=await tx.customer.updateMany({where:{id:dto.customerId,deletedAt:null},data:{updatedAt:new Date()}});
      if(!locked.count)throw new NotFoundException('العميل غير موجود');
      const existing=await tx.purchase.findMany({where:{operationId:dto.operationId},include:{notes:true,customer:{select:{id:true,name:true,phone:true}}}});
      if(existing.length){
        const signature=(x:{perfumeName:string;rating:number;primaryNoteId:string;noteIds:string[]})=>JSON.stringify([x.perfumeName,x.rating,x.primaryNoteId,[...x.noteIds].sort()]);
        const saved=existing.map(purchaseOutput);
        if(existing.some(p=>p.customerId!==dto.customerId||p.purchasedAt.toISOString().slice(0,10)!==dto.purchasedAt)
          ||JSON.stringify(saved.map(signature).sort())!==JSON.stringify(items.map(signature).sort()))
          throw new ConflictException('رقم العملية مستخدم لبيانات مختلفة');
        return saved;
      }
      await ensureNotesExist(tx,Array.from(new Set([...items.flatMap(i=>i.noteIds),...(favorites||[])])));
      const created:ReturnType<typeof purchaseOutput>[]=[];
      for(const item of items){
        const purchase=await tx.purchase.create({data:{
          operationId:dto.operationId,customerId:dto.customerId,purchasedAt:date,
          perfumeName:item.perfumeName,rating:item.rating,primaryNoteId:item.primaryNoteId,
          notes:{create:item.noteIds.map(noteId=>({noteId}))}
        },include:{notes:true,customer:{select:{id:true,name:true,phone:true}}}});
        created.push(purchaseOutput(purchase));
      }
      if(favorites!==undefined){
        await tx.customerFavoriteNote.deleteMany({where:{customerId:dto.customerId}});
        if(favorites.length)await tx.customerFavoriteNote.createMany({data:favorites.map(noteId=>({customerId:dto.customerId,noteId}))});
      }
      return created;
    },{maxWait:10000,timeout:30000});
    return {operationId:dto.operationId,customerId:dto.customerId,items:result};
  }
}
