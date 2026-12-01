import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class CreatePurchaseDto {
  @IsUUID() customerId!: string;
  @IsString() @MinLength(2) @MaxLength(120) perfumeName!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) purchasedAt!: string;
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsString() primaryNoteId!: string;
  @IsArray() @ArrayMinSize(1) @ArrayUnique() @IsString({each:true}) noteIds!: string[];
  // If omitted, do not replace the customer's existing preferences.
  @IsOptional() @IsArray() @ArrayUnique() @IsString({each:true}) favoriteNoteIds?: string[];
}

export class UpdatePurchaseRatingDto {
  @IsInt() @Min(1) @Max(5) rating!: number;
}

export class PurchaseItemDto {
  @IsString() @MinLength(2) @MaxLength(120) perfumeName!:string;
  @IsInt() @Min(1) @Max(5) rating!:number;
  @IsString() primaryNoteId!:string;
  @IsArray() @ArrayMinSize(1) @ArrayUnique() @IsString({each:true}) noteIds!:string[];
}
export class CreatePurchaseBatchDto {
  @IsUUID() customerId!:string;
  @IsUUID() operationId!:string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) purchasedAt!:string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({each:true}) @Type(()=>PurchaseItemDto) items!:PurchaseItemDto[];
  @IsOptional() @IsArray() @ArrayUnique() @IsString({each:true}) favoriteNoteIds?:string[];
}

export class EditPurchaseItemDto extends PurchaseItemDto {
  @IsOptional() @IsUUID() id?:string;
}
export class OperationRevisionDto {
  @Matches(/^[a-f0-9]{64}$/) revision!:string;
}
export class EditPurchaseOperationDto extends OperationRevisionDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/) purchasedAt!:string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({each:true}) @Type(()=>EditPurchaseItemDto) items!:EditPurchaseItemDto[];
}
