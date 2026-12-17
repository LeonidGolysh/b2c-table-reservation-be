import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'test@gmail.com' })
  @IsEmail()
  @MaxLength(100)
  email: string;
}
