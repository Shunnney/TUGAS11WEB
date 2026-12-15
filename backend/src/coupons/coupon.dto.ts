import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCouponDto {
  @IsOptional() @IsString() @MaxLength(8) emoji?: string;
  @IsString() @IsNotEmpty() @MaxLength(80) title: string;
  @IsOptional() @IsString() @MaxLength(200) fineprint?: string;
}

export class UpdateCouponDto {
  @IsOptional() @IsString() @MaxLength(8) emoji?: string;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(80) title?: string;
  @IsOptional() @IsString() @MaxLength(200) fineprint?: string;
  @IsOptional() @IsBoolean() redeemed?: boolean;
}
