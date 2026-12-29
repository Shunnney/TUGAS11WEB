import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';

export const ADVENTURE_STATUSES = ['dreaming', 'planned', 'completed'] as const;

export class ChecklistItemDto {
  @IsString() @MinLength(1) @MaxLength(64) id: string;
  @IsString() @MinLength(1) @MaxLength(160) text: string;
  @IsBoolean() done: boolean;
}

export class CreateAdventureDto {
  @IsString() @MinLength(1) @MaxLength(120) title: string;
  @IsString() @MinLength(1) @MaxLength(120) destination: string;
  @IsOptional() @IsString() @MaxLength(20) startDate?: string;
  @IsOptional() @IsString() @MaxLength(20) endDate?: string;
  @IsOptional() @IsIn(ADVENTURE_STATUSES) status?: string;
  @IsOptional() @IsString() @MaxLength(1000) coverImage?: string;
  @IsOptional() @IsString() @MaxLength(1500) notes?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ChecklistItemDto) checklist?: ChecklistItemDto[];
}

export class UpdateAdventureDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) destination?: string;
  @IsOptional() @IsString() @MaxLength(20) startDate?: string;
  @IsOptional() @IsString() @MaxLength(20) endDate?: string;
  @IsOptional() @IsIn(ADVENTURE_STATUSES) status?: string;
  @IsOptional() @IsString() @MaxLength(1000) coverImage?: string;
  @IsOptional() @IsString() @MaxLength(1500) notes?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ChecklistItemDto) checklist?: ChecklistItemDto[];
}
