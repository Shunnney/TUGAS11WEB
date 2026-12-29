import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export const MEMORY_CATEGORIES = ['reunions', 'daily', 'food', 'travel', 'calls', 'milestones'] as const;

export class PhotoInputDto {
  @IsString() @MinLength(1) @MaxLength(1000) url: string;
  @IsOptional() @IsString() @MaxLength(160) filename?: string;
  @IsOptional() @IsString() @MaxLength(240) caption?: string;
}

export class CreateMemoryDto {
  @IsString() @MinLength(1) @MaxLength(120) title: string;
  @IsOptional() @IsString() @MaxLength(1500) caption?: string;
  @IsOptional() @IsString() @MaxLength(1000) imageUrl?: string;
  @IsOptional() @IsString() @MaxLength(20) memoryDate?: string;
  @IsOptional() @IsString() @MaxLength(100) location?: string;
  @IsOptional() @IsIn(MEMORY_CATEGORIES) category?: string;
  @IsOptional() @IsString() @MaxLength(40) mood?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsString({ each: true }) @MaxLength(30, { each: true }) tags?: string[];
  @IsOptional() @IsBoolean() featured?: boolean;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => PhotoInputDto)
  photos?: PhotoInputDto[];
}

export class UpdateMemoryDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MaxLength(1500) caption?: string;
  @IsOptional() @IsString() @MaxLength(1000) imageUrl?: string;
  @IsOptional() @IsString() @MaxLength(20) memoryDate?: string;
  @IsOptional() @IsString() @MaxLength(100) location?: string;
  @IsOptional() @IsIn(MEMORY_CATEGORIES) category?: string;
  @IsOptional() @IsString() @MaxLength(40) mood?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsString({ each: true }) @MaxLength(30, { each: true }) tags?: string[];
  @IsOptional() @IsBoolean() featured?: boolean;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => PhotoInputDto)
  addPhotos?: PhotoInputDto[];
}

export class AddPhotosDto {
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => PhotoInputDto)
  photos: PhotoInputDto[];
}
