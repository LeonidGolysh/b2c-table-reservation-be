import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'abcde123' })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ example: '12345' })
  @IsString()
  @MaxLength(50)
  newPassword: string;
}
