import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export const ENVELOPE_TONES = ['blush', 'cream', 'mauve', 'warm'] as const;

export class CreateLetterDto {
  @IsString() @MinLength(1) @MaxLength(140) prompt: string;
  @IsString() @MinLength(1) @MaxLength(140) title: string;
  @IsString() @MinLength(1) @MaxLength(6000) body: string;
  @IsOptional() @IsString() @MaxLength(60) authorName?: string;
  @IsOptional() @IsIn(ENVELOPE_TONES) envelopeTone?: string;
  @IsOptional() @IsString() @MaxLength(20) unlockDate?: string;
}

export class UpdateLetterDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(140) prompt?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(140) title?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(6000) body?: string;
  @IsOptional() @IsString() @MaxLength(60) authorName?: string;
  @IsOptional() @IsIn(ENVELOPE_TONES) envelopeTone?: string;
  @IsOptional() @IsString() @MaxLength(20) unlockDate?: string;
}
