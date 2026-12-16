import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from 'src/common/dto/pagination-query.dto';
import { TrimToUndefined } from 'src/common/transformers/trim.transformer';

export class SearchRestaurantsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @TrimToUndefined()
  @IsString()
  @MaxLength(100)
  country?: string;
}
