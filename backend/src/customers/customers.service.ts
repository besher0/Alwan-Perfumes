import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { CreateCustomerDto, UpdateCustomerDto, ResolveCustomerDto } from './customers.dto';
import { ensureNotesExist, normalizePhone, normalizeNoteIds } from '../common/note.utils';
import { purchaseOutput } from '../common/serialize';

@Injectable()
export class CustomersService {
  constructor(private db: PrismaService, private analytics: AnalyticsService) {}

  async list(search?: string, page = 1, pageSize = 12, paginated = true) {
    const q = search?.trim().slice(0, 100) || '';
    const digits = q.replace(/\D/g, '');
    const currentPage = Math.max(1, Math.floor(Number(page) || 1));
    const take = paginated ? Math.min(50, Math.max(1, Math.floor(Number(pageSize) || 12))) : undefined;
    const searchFilters: Prisma.CustomerWhereInput[] = [];
    if (q) {
      searchFilters.push({ name: { contains: q, mode: 'insensitive' } });
      if (digits) searchFilters.push({ phone: { contains: digits } });
    }
    const where: Prisma.CustomerWhereInput = {deletedAt:null,...(q?{OR:searchFilters}:{})};
    const [rows, total] = await Promise.all([
      this.db.customer.findMany({
        where,
        ...(paginated ? { skip: (currentPage - 1) * (take || 12), take } : {}),
        orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
        include: { _count: { select: { purchases: true } }, favoriteNotes: true },
      }),
      this.db.customer.count({ where }),
    ]);
    const ids = rows.map(row => row.id);
    const ratings = ids.length ? await this.db.purchase.groupBy({
      by: ['customerId'],
      where: { customerId: { in: ids } },
      _avg: { rating: true },
    }) : [];
    const groups = ids.length ? await this.db.purchase.groupBy({by:['customerId','operationId'],where:{customerId:{in:ids}}}) : [];
    const operations=new Map<string,number>();
    for(const g of groups)operations.set(g.customerId,(operations.get(g.customerId)||0)+1);
    const averageByCustomer = new Map<string, number>();
    for (const row of ratings) averageByCustomer.set(row.customerId, row._avg.rating || 0);
    const items = rows.map(c => ({
      id: c.id, name: c.name, phone: c.phone, createdAt: c.createdAt.toISOString(),
      purchaseCount: c._count.purchases, operationCount:operations.get(c.id)||0, averageRating: averageByCustomer.get(c.id) || 0,
      favoriteNoteIds: c.favoriteNotes.map(n => n.noteId),
    }));
    return paginated ? {
      items, total, page: currentPage, pageSize: take || 12, totalPages: Math.ceil(total / (take || 12)),
    } : items;
  }

  async one(id: string) {
    const row = await this.db.customer.findFirst({where:{id,deletedAt:null},include:{favoriteNotes:true,purchases:{orderBy:[{purchasedAt:'desc'},{createdAt:'desc'}],include:{notes:true,primaryNote:true}}}});
    if (!row) throw new NotFoundException('العميل غير موجود');
    return {id:row.id,name:row.name,phone:row.phone,privateNote:row.privateNote,createdAt:row.createdAt.toISOString(),favoriteNoteIds:row.favoriteNotes.map(f=>f.noteId),purchases:row.purchases.map(purchaseOutput)};
  }

  async create(dto: CreateCustomerDto) {
    const favoriteNoteIds = normalizeNoteIds(dto.favoriteNoteIds || []);
    await ensureNotesExist(this.db, favoriteNoteIds);
    try {
      const c = await this.db.customer.create({
        data: {name: dto.name.trim(),phone:normalizePhone(dto.phone),privateNote:dto.privateNote?.trim()||'',favoriteNotes:{create:favoriteNoteIds.map(noteId=>({noteId}))}}
      });
      return this.one(c.id);
    } catch(e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code==='P2002') {
        const old=await this.db.customer.findUnique({where:{phone:normalizePhone(dto.phone)},select:{id:true,name:true,phone:true,deletedAt:true,_count:{select:{purchases:true}}}});
        if(old?.deletedAt)throw new ConflictException({code:'CUSTOMER_ARCHIVED',message:'هذا الرقم مرتبط بعميل محذوف',archived:{id:old.id,name:old.name,phone:old.phone,deletedAt:old.deletedAt.toISOString(),purchaseCount:old._count.purchases}});
        throw new ConflictException('رقم الهاتف مسجل مسبقًا');
      }
      throw e;
    }
  }

  async resolveArchived(dto:ResolveCustomerDto) {
    const phone=normalizePhone(dto.phone);
    const date=new Date(dto.deletedAt);
    const favoriteNoteIds=normalizeNoteIds(dto.favoriteNoteIds||[]);
    if(dto.name.trim().length<2)throw new BadRequestException('اسم العميل غير صالح');
    const id=await this.db.$transaction(async tx=>{
      // Lock and recheck the exact archived record the owner confirmed.
      const locked=await tx.customer.updateMany({where:{id:dto.archivedId,phone,deletedAt:date},data:{updatedAt:new Date()}});
      if(!locked.count)throw new ConflictException('تغيرت حالة العميل. أعد محاولة التسجيل.');
      if(dto.action==='restore'){
        await tx.customer.update({where:{id:dto.archivedId},data:{deletedAt:null}});
        return dto.archivedId;
      }
      await ensureNotesExist(tx,favoriteNoteIds);
      // PurchaseNote and CustomerFavoriteNote are cascade-deleted by existing relations.
      await tx.purchase.deleteMany({where:{customerId:dto.archivedId}});
      await tx.customer.delete({where:{id:dto.archivedId}});
      const fresh=await tx.customer.create({data:{name:dto.name.trim(),phone,privateNote:dto.privateNote?.trim()||'',favoriteNotes:{create:favoriteNoteIds.map(noteId=>({noteId}))}}});
      return fresh.id;
    },{maxWait:10000,timeout:30000});
    return this.one(id);
  }

  async updateFavorites(id: string, noteIds: string[]) {
    const selected = normalizeNoteIds(noteIds);
    await ensureNotesExist(this.db, selected);
    if (!await this.db.customer.findFirst({where:{id,deletedAt:null},select:{id:true}})) throw new NotFoundException('العميل غير موجود');
    await this.db.$transaction(async tx=>{
      await tx.customerFavoriteNote.deleteMany({where:{customerId:id}});
      if(selected.length) await tx.customerFavoriteNote.createMany({data:selected.map(noteId=>({customerId:id,noteId}))});
    });
    return this.one(id);
  }

  async update(id:string,dto:UpdateCustomerDto){
    if(dto.name!=null&&dto.name.trim().length<2)throw new BadRequestException('اسم العميل غير صالح');
    try{
      const changed=await this.db.customer.updateMany({where:{id,deletedAt:null},data:{
        ...(dto.name!=null?{name:dto.name.trim()}:{}),
        ...(dto.phone!=null?{phone:normalizePhone(dto.phone)}:{}),
        ...(dto.privateNote!=null?{privateNote:dto.privateNote.trim()}:{})
      }});
      if(!changed.count)throw new NotFoundException('العميل غير موجود');
      return this.one(id);
    }catch(e){
      if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new ConflictException('رقم الهاتف مسجل مسبقًا، بما في ذلك العملاء المؤرشفون');
      throw e;
    }
  }

  async remove(id:string){
    const changed=await this.db.customer.updateMany({where:{id,deletedAt:null},data:{deletedAt:new Date()}});
    if(!changed.count)throw new NotFoundException('العميل غير موجود');
    return {success:true};
  }

  async share(id: string) {
    const [customer, analytics, notes] = await Promise.all([this.one(id),this.analytics.customer(id),this.db.fragranceNote.findMany()]);
    const nameOf=(id:string)=>notes.find(n=>n.id===id)?.nameAr || id;
    const purchases = customer.purchases;
    const lines = [
      '🌸 علوان للعطور | ملخص مشترياتك',
      'العميل: ' + customer.name,
      'عدد عمليات الشراء: ' + analytics.operationCount,
      'عدد العطور: ' + purchases.length,
      '',
      ...purchases.flatMap((p,i)=>[
        (i+1) + '. ' + p.perfumeName + ' — ' + p.purchasedAt,
        '   التقييم: ' + '⭐'.repeat(p.rating) + ' (' + p.rating + '/5)',
        '   النوتات: ' + p.noteIds.map(nameOf).join('، '),
      ]),
      '',
      'النوتات التي تفضّلها: ' + (customer.favoriteNoteIds.map(nameOf).join('، ') || 'لم تُحدد بعد'),
      'الأعلى تقييمًا: ' + (analytics.mostLiked[0] ? analytics.mostLiked[0].name + ' (' + analytics.mostLiked[0].avgRating + '/5)' : 'لا توجد تقييمات'),
      'الأكثر شراءً: ' + (analytics.mostPurchased[0] ? analytics.mostPurchased[0].name + ' (' + analytics.mostPurchased[0].count + ')' : 'لا توجد مشتريات'),
      '',
      'بانتظار انطباعك عن عطور علوان,ذوقك يهمنا ورأيك يصنع الفرق (أهلا بك)'
    ];
    // Explicit public fields only: never serialize the private customer note.
    return {phone:customer.phone,message:lines.join('\n'),report:{
      customerName:customer.name,operationCount:analytics.operationCount,perfumeCount:purchases.length,averageRating:analytics.averageRating,
      purchases:purchases.map(p=>({operationId:p.operationId,perfumeName:p.perfumeName,purchasedAt:p.purchasedAt,rating:p.rating,primaryNote:nameOf(p.primaryNoteId),notes:p.noteIds.map(nameOf)})),
      favorites:customer.favoriteNoteIds.map(nameOf),mostLiked:analytics.mostLiked,mostPurchased:analytics.mostPurchased
    }};
  }
}
