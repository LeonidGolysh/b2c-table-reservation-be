import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from 'src/common/dto/pagination-query.dto';
import { TrimToUndefined } from 'src/common/transformers/trim.transformer';

export class GetReservationsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  customerName?: string;

  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  customerLastName?: string;

  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(20)
  customerPhone?: string;

  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  customerEmail?: string;
}
