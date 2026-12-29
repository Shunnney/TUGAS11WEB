import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export const COUNTDOWN_CATEGORIES = ['reunion', 'birthday', 'anniversary', 'trip', 'other'] as const;

export class CreateCountdownDto {
  @IsString() @MinLength(1) @MaxLength(120) title: string;
  @IsOptional() @IsString() @MaxLength(120) destination?: string;
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'targetDate must be YYYY-MM-DD' }) targetDate: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(1000) imageUrl?: string;
  @IsOptional() @IsIn(COUNTDOWN_CATEGORIES) category?: string;
  @IsOptional() @IsBoolean() isPrimary?: boolean;
}

export class UpdateCountdownDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MaxLength(120) destination?: string;
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'targetDate must be YYYY-MM-DD' }) targetDate?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(1000) imageUrl?: string;
  @IsOptional() @IsIn(COUNTDOWN_CATEGORIES) category?: string;
  @IsOptional() @IsBoolean() isPrimary?: boolean;
}
