import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ResponseReservationDto } from './dto/response-reservation.dto';
import { ApiPaginatedResponse } from 'src/common/decorator/api-paginated-response.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CustomerGuard } from 'src/auth/guards/account-kind.guard';
import type { RequestWithUser } from 'src/auth/strategies/jwt/interface/user.request.interface';
import { PaginationQueryDto } from 'src/common/dto/pagination-query.dto';
import { PaginatedResponse } from 'src/common/interface/paginated-response.interface';

@ApiTags('My reservations')
@Controller('reservations')
export class MyReservatiosController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @ApiOperation({ summary: 'Get all reservations for a registered user' })
  @ApiOkResponse({ type: ResponseReservationDto })
  @ApiPaginatedResponse(ResponseReservationDto)
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @ApiBearerAuth()
  @Get('my')
  async getMyReservations(
    @Query() query: PaginationQueryDto,
    @Req() req: RequestWithUser,
  ): Promise<PaginatedResponse<ResponseReservationDto>> {
    return this.reservationsService.findMyReservations(query, req.user);
  }
}
