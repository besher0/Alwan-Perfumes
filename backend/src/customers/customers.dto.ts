import { ArrayUnique, IsArray, IsIn, IsUUID, IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCustomerDto {
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsString() @MinLength(8) @MaxLength(25) phone!: string;
  @IsOptional() @IsString() @MaxLength(2000) privateNote?:string;
  @IsOptional() @IsArray() @ArrayUnique() @IsString({each:true}) favoriteNoteIds?: string[];
}

export class UpdateFavoritesDto {
  @IsArray() @ArrayUnique() @IsString({each:true}) noteIds!: string[];
}

export class UpdateCustomerDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?:string;
  @IsOptional() @IsString() @MinLength(8) @MaxLength(25) phone?:string;
  @IsOptional() @IsString() @MaxLength(2000) privateNote?:string;
}

export class ResolveCustomerDto extends CreateCustomerDto {
  @IsUUID() archivedId!:string;
  @IsISO8601() deletedAt!:string;
  @IsIn(['restore','replace']) action!:'restore'|'replace';
}
