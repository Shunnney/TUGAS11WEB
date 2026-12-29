import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export const WISHLIST_CATEGORIES = ['places', 'food', 'shopping', 'movies', 'activities', 'dreams'] as const;
export const WISHLIST_PRIORITIES = ['low', 'medium', 'high'] as const;

export class CreateWishlistDto {
  @IsString() @MinLength(1) @MaxLength(120) title: string;
  @IsOptional() @IsString() @MaxLength(600) description?: string;
  @IsOptional() @IsIn(WISHLIST_CATEGORIES) category?: string;
  @IsOptional() @IsString() @MaxLength(1000) imageUrl?: string;
  @IsOptional() @IsString() @MaxLength(60) estimatedBudget?: string;
  @IsOptional() @IsIn(WISHLIST_PRIORITIES) priority?: string;
}

export class UpdateWishlistDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MaxLength(600) description?: string;
  @IsOptional() @IsIn(WISHLIST_CATEGORIES) category?: string;
  @IsOptional() @IsString() @MaxLength(1000) imageUrl?: string;
  @IsOptional() @IsString() @MaxLength(60) estimatedBudget?: string;
  @IsOptional() @IsIn(WISHLIST_PRIORITIES) priority?: string;
  @IsOptional() @IsBoolean() completed?: boolean;
}
