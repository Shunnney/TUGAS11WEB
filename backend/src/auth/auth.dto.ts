import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail() @MaxLength(120) email: string;
  @IsString() @MinLength(2) @MaxLength(40) name: string;
  // bcrypt only uses the first 72 bytes, so cap the length.
  @IsString() @MinLength(8) @MaxLength(72) password: string;
}

export class LoginDto {
  @IsEmail() email: string;
  @IsString() @MaxLength(72) password: string;
}
