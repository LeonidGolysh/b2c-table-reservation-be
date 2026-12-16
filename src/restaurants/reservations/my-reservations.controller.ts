import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ResponseReservationDto } from './dto/response-reservation.dto';
import { ApiPaginatedResponse } from 'src/common/decorator/api-paginated-response.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CustomerGuard } from 'src/auth/guards/account-kind.guard';
import type { RequestWithUser } from 'src/auth/strategies/jwt/interface/user.request.interface';
import { PaginatedResponse } from 'src/common/interface/paginated-response.interface';
import { MyReservationsQueryDto } from './dto/my-reservations-query.dto';

@ApiTags('My reservations')
@Controller('reservations')
export class MyReservatiosController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @ApiOperation({
    summary: 'Get my reservations',
    description:
      'Returns reservations linked to the authenticated customer account, newest first. Only reservations created while logged in are linked; guest reservations made without a token are not included. Available to customer accounts only.',
  })
  @ApiPaginatedResponse(
    ResponseReservationDto,
    'Reservations retrieved successfully',
  )
  @ApiQuery({
    name: 'restaurant name',
    required: false,
    type: String,
  })
  @ApiQuery({
    name: 'country',
    required: false,
    type: String,
  })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiBadRequestResponse({ description: 'Invalid pagination parameters' })
  @ApiUnauthorizedResponse({ description: 'User is not authenticated' })
  @ApiForbiddenResponse({
    description: 'Only customer accounts can access this endpoint',
  })
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @ApiBearerAuth()
  @Get('my')
  async getMyReservations(
    @Query() query: MyReservationsQueryDto,
    @Req() req: RequestWithUser,
  ): Promise<PaginatedResponse<ResponseReservationDto>> {
    return this.reservationsService.findMyReservations(query, req.user);
  }
}
