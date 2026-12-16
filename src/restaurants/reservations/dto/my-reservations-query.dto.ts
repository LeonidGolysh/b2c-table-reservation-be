import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from 'src/common/dto/pagination-query.dto';
import { TrimToUndefined } from 'src/common/transformers/trim.transformer';

export class MyReservationsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  restaurantName?: string;

  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  city?: string;
}
