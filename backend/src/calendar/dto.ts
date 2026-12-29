import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export const CALENDAR_CATEGORIES = ['reunion', 'call', 'birthday', 'adventure', 'reminder'] as const;

export class CreateCalendarEventDto {
  @IsString() @MinLength(1) @MaxLength(120) title: string;
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'eventDate must be YYYY-MM-DD' }) eventDate: string;
  @IsOptional() @IsString() @MaxLength(12) eventTime?: string;
  @IsOptional() @IsIn(CALENDAR_CATEGORIES) category?: string;
  @IsOptional() @IsString() @MaxLength(600) notes?: string;
}

export class UpdateCalendarEventDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) title?: string;
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'eventDate must be YYYY-MM-DD' }) eventDate?: string;
  @IsOptional() @IsString() @MaxLength(12) eventTime?: string;
  @IsOptional() @IsIn(CALENDAR_CATEGORIES) category?: string;
  @IsOptional() @IsString() @MaxLength(600) notes?: string;
}
