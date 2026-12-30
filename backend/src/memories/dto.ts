import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export const MEMORY_CATEGORIES = ['reunions', 'daily', 'food', 'travel', 'calls', 'milestones'] as const;
export const SCRAPBOOK_ELEMENT_TYPES = ['photo-ref', 'text', 'sticky', 'quote', 'sticker', 'tape', 'stamp'] as const;

export class PhotoInputDto {
  @IsString() @MinLength(1) @MaxLength(1000) url: string;
  @IsOptional() @IsString() @MaxLength(160) filename?: string;
  @IsOptional() @IsString() @MaxLength(240) caption?: string;
  @IsOptional() @IsString() @MaxLength(120) metaLabel?: string;
  @IsOptional() @IsInt() @Min(1) @Max(40) pageNumber?: number;
}

export class UpdatePhotoDto {
  @IsOptional() @IsString() @MaxLength(240) caption?: string;
  @IsOptional() @IsString() @MaxLength(120) metaLabel?: string;
  @IsOptional() @IsInt() @Min(1) @Max(40) pageNumber?: number;
  @IsOptional() @IsInt() @Min(0) @Max(500) sortOrder?: number;
}

export class ScrapbookElementDto {
  @IsString() @MinLength(1) @MaxLength(80) id: string;
  @IsInt() @Min(1) @Max(40) pageNumber: number;
  @IsIn(SCRAPBOOK_ELEMENT_TYPES) type: (typeof SCRAPBOOK_ELEMENT_TYPES)[number];
  @IsString() @MaxLength(1200) content: string;
  @IsOptional() @IsString() @MaxLength(240) caption?: string;
  @IsOptional() @IsString() @MaxLength(32) color?: string;
  @IsOptional() @IsString() @MaxLength(32) style?: string;
  @IsOptional() @IsString() @MaxLength(80) photoId?: string;
  @IsNumber() @Min(0) @Max(100) x: number;
  @IsNumber() @Min(0) @Max(100) y: number;
  @IsNumber() @Min(-45) @Max(45) rotation: number;
  @IsInt() @Min(0) @Max(100) zIndex: number;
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
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => ScrapbookElementDto)
  scrapbookElements?: ScrapbookElementDto[];
  @IsOptional() @IsInt() @Min(0) @Max(15) extraSpreads?: number;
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
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => ScrapbookElementDto)
  scrapbookElements?: ScrapbookElementDto[];
  @IsOptional() @IsInt() @Min(0) @Max(15) extraSpreads?: number;
}

export class AddPhotosDto {
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => PhotoInputDto)
  photos: PhotoInputDto[];
}
