import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(40) name?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(40) bestieName?: string;
  @IsOptional() @IsString() @MaxLength(20) friendshipStartDate?: string;
  @IsOptional() @IsString() @MaxLength(80) myCity?: string;
  @IsOptional() @IsString() @MaxLength(80) bestieCity?: string;
  @IsOptional() @IsString() @MaxLength(240) motto?: string;
  @IsOptional() @IsString() @MaxLength(1000) myAvatarUrl?: string;
  @IsOptional() @IsString() @MaxLength(1000) bestieAvatarUrl?: string;
}
