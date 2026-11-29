import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ensureNotesExist, normalizeNoteIds, parsePurchaseDate } from '../common/note.utils';
import { purchaseOutput } from '../common/serialize';
import { CreatePurchaseDto } from './purchases.dto';

@Injectable()
export class PurchasesService {
  constructor(private db: PrismaService) {}
  async list(search?:string,page=1,pageSize=15,paginated=true,customerId?:string) {
    const q=search?.trim().slice(0,100)||'';
    const digits=q.replace(/\D/g,'');
    const currentPage=Math.max(1,Math.floor(Number(page)||1));
    const take=paginated?Math.min(50,Math.max(1,Math.floor(Number(pageSize)||15))):undefined;
    const conditions:Prisma.PurchaseWhereInput[]=[];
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
      const updated=await this.db.purchase.update({where:{id},data:{rating},include:{notes:true,customer:{select:{id:true,name:true,phone:true}}}});
      return purchaseOutput(updated);
    } catch(e) {
      if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2025')throw new NotFoundException('عملية الشراء غير موجودة');
      throw e;
    }
  }

  async create(dto:CreatePurchaseDto) {
    const notes = normalizeNoteIds(dto.noteIds);
    const favorites = dto.favoriteNoteIds===undefined ? undefined : normalizeNoteIds(dto.favoriteNoteIds);
    if (!notes.includes(dto.primaryNoteId)) throw new BadRequestException('يجب أن تكون النوتة الرئيسية ضمن نوتات العطر');
    await ensureNotesExist(this.db, Array.from(new Set([...notes,...(favorites||[])])));
    const date=parsePurchaseDate(dto.purchasedAt);
    const customer=await this.db.customer.findUnique({where:{id:dto.customerId},select:{id:true}});
    if(!customer) throw new NotFoundException('العميل غير موجود');

    const created = await this.db.$transaction(async tx=>{
      const purchase=await tx.purchase.create({data:{
        customerId:dto.customerId,perfumeName:dto.perfumeName.trim(),purchasedAt:date,
        rating:dto.rating,primaryNoteId:dto.primaryNoteId,
        notes:{create:notes.map(noteId=>({noteId}))},
      },include:{notes:true,customer:{select:{id:true,name:true,phone:true}}}});
      if(favorites!==undefined){
        await tx.customerFavoriteNote.deleteMany({where:{customerId:dto.customerId}});
        if(favorites.length) await tx.customerFavoriteNote.createMany({data:favorites.map(noteId=>({customerId:dto.customerId,noteId}))});
      }
      return purchase;
    });
    return purchaseOutput(created);
  }
}
