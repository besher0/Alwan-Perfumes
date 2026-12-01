import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { OwnerGuard } from '../auth/auth.guard';
import { CustomersService } from './customers.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { CreateCustomerDto, UpdateCustomerDto, UpdateFavoritesDto, ResolveCustomerDto } from './customers.dto';

@UseGuards(OwnerGuard)
@Controller('customers')
export class CustomersController {
  constructor(private service:CustomersService,private analytics: AnalyticsService) {}
  @Get() list(
    @Query('search') search?:string,
    @Query('page') page?:string,
    @Query('pageSize') pageSize?:string,
  ){return this.service.list(search,Number(page)||1,Number(pageSize)||12,page!==undefined||pageSize!==undefined);}
  @Post() create(@Body() dto:CreateCustomerDto){return this.service.create(dto);}
  @Post('resolve-archived') resolve(@Body() dto:ResolveCustomerDto){return this.service.resolveArchived(dto);}
  @Get(':id') one(@Param('id') id:string){return this.service.one(id);}
  @Patch(':id') update(@Param('id') id:string,@Body() dto:UpdateCustomerDto){return this.service.update(id,dto);}
  @Delete(':id') remove(@Param('id') id:string){return this.service.remove(id);}
  @Patch(':id/favorites') favorites(@Param('id') id:string,@Body() dto:UpdateFavoritesDto){return this.service.updateFavorites(id,dto.noteIds);}
  @Get(':id/analytics') stats(@Param('id') id:string){return this.analytics.customer(id);}
  @Get(':id/share-summary') share(@Param('id') id:string){return this.service.share(id);}
}
