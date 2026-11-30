import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OwnerGuard } from '../auth/auth.guard';
import { purchaseOutput } from '../common/serialize';

@UseGuards(OwnerGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private db:PrismaService){}
  @Get()
  async overview(){
    const [customersCount,purchasesCount,rating,recentPurchases,customersWithFavoritesCount,operations] = await Promise.all([
      this.db.customer.count({where:{deletedAt:null}}),this.db.purchase.count({where:{customer:{is:{deletedAt:null}}}}),
      this.db.purchase.aggregate({where:{customer:{is:{deletedAt:null}}},_avg:{rating:true}}),
      this.db.purchase.findMany({where:{customer:{is:{deletedAt:null}}},orderBy:[{purchasedAt:'desc'},{createdAt:'desc'}],take:6,include:{notes:true,customer:{select:{id:true,name:true,phone:true}}}}),
      this.db.customer.count({where:{deletedAt:null,favoriteNotes:{some:{}}}}),
      this.db.purchase.groupBy({by:['operationId'],where:{customer:{is:{deletedAt:null}}}}),
    ]);
    return {
      customersCount,purchasesCount,customersWithFavoritesCount,operationCount:operations.length,
      averageRating:rating._avg.rating?Math.round(rating._avg.rating*10)/10:0,
      recentPurchases:recentPurchases.map(purchaseOutput),
    };
  }
}
