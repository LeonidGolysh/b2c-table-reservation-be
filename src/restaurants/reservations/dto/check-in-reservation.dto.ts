import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CheckInReservationDto {
  @ApiProperty({
    description: 'Reservation check-in token from QR code',
  })
  @IsString()
  @Length(64, 64)
  token: string;
}
