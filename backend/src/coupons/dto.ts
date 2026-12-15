import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCouponDto {
  @IsString() @MinLength(1) @MaxLength(8) emoji: string;
  @IsString() @MinLength(1) @MaxLength(80) title: string;
  @IsOptional() @IsString() @MaxLength(300) description?: string;
}

export class UpdateCouponDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(8) emoji?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) title?: string;
  @IsOptional() @IsString() @MaxLength(300) description?: string;
}
