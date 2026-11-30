import { Body, Controller, Get, Param, Patch, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { OwnerGuard } from '../auth/auth.guard';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto, CreatePurchaseBatchDto, UpdatePurchaseRatingDto } from './purchases.dto';
@UseGuards(OwnerGuard)
@Controller('purchases')
export class PurchasesController {
  constructor(private service:PurchasesService){}
  @Get() list(
    @Query('search') search?:string,
    @Query('page') page?:string,
    @Query('pageSize') pageSize?:string,
    @Query('customerId') customerId?:string,
  ){return this.service.list(search,Number(page)||1,Number(pageSize)||15,page!==undefined||pageSize!==undefined,customerId);}
  @Patch(':id/rating') updateRating(@Param('id',ParseUUIDPipe) id:string,@Body() dto:UpdatePurchaseRatingDto){return this.service.updateRating(id,dto.rating);}
  @Post('batch') batch(@Body() dto:CreatePurchaseBatchDto){return this.service.createBatch(dto);}
  @Post() create(@Body() dto:CreatePurchaseDto){return this.service.create(dto);}
}
