import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ReservationsService } from './reservations.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';
import { ResponseReservationDto } from './dto/response-reservation.dto';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto';
import { PaginatedResponse } from 'src/common/interface/paginated-response.interface';
import { ApiPaginatedResponse } from 'src/common/decorator/api-paginated-response.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorator/roles.decorator';
import { WorkerRole } from 'src/workers/enum/worker-role.enum';
import { CurrentUser } from 'src/auth/decorator/current-user.decorator';
import type {
  AuthUser,
  RequestWithOptionalUser,
} from 'src/auth/strategies/jwt/interface/user.request.interface';
import { CheckInReservationDto } from './dto/check-in-reservation.dto';
import { OptionalJwtAuthGuard } from 'src/auth/guards/account-kind.guard';
import { GetReservationsQueryDto } from './dto/get-reservations-query.dto';

// Guests book without an account; everything else is for the restaurant's
// owner and employees.
@ApiTags('Reservations')
@Controller('restaurants/:restaurantId/reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @ApiOperation({ summary: 'Get all reservations for a restaurant' })
  @ApiParam({
    name: 'restaurantId',
    type: Number,
    description: 'Restaurant ID',
    example: 1,
  })
  @ApiPaginatedResponse(ResponseReservationDto)
  @ApiQuery({ name: 'customerName', required: false, type: String })
  @ApiQuery({ name: 'customerLastName', required: false, type: String })
  @ApiQuery({ name: 'customerPhone', required: false, type: String })
  @ApiQuery({ name: 'customerEmail', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiBadRequestResponse({ description: 'Invalid pagination parameters' })
  @ApiUnauthorizedResponse({ description: 'User is not authenticated' })
  @ApiForbiddenResponse({
    description: 'User does not have the required role',
  })
  @ApiNotFoundResponse({ description: 'Restaurant not found' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(WorkerRole.OWNER, WorkerRole.MANAGER, WorkerRole.STAFF)
  @ApiBearerAuth()
  @Get()
  async findAll(
    @Param('restaurantId', ParseIntPipe) restaurantId: number,
    @Query() query: GetReservationsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PaginatedResponse<ResponseReservationDto>> {
    return this.reservationsService.getAll(restaurantId, query, user);
  }

  @ApiOperation({ summary: 'Get a reservation by ID' })
  @ApiParam({ name: 'restaurantId', type: Number })
  @ApiParam({ name: 'reservationId', type: Number })
  @ApiOkResponse({ type: ResponseReservationDto })
  @ApiUnauthorizedResponse({ description: 'User is not authenticated' })
  @ApiForbiddenResponse({
    description: 'User does not have the required role',
  })
  @ApiNotFoundResponse({ description: 'Restaurant or reservation not found' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(WorkerRole.OWNER, WorkerRole.MANAGER, WorkerRole.STAFF)
  @ApiBearerAuth()
  @Get(':reservationId')
  async findById(
    @Param('restaurantId', ParseIntPipe) restaurantId: number,
    @Param('reservationId', ParseIntPipe) reservationId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ResponseReservationDto> {
    return this.reservationsService.findById(restaurantId, reservationId, user);
  }

  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a reservation',
    description:
      'Creates a reservation and automatically assigns available tables, then emails the guest a confirmation with a check-in QR code. JWT token is optional: with a customer token the reservation is linked to that account (see GET /reservations/my); without a token, or with an invalid one, it is created as a guest reservation.',
  })
  @ApiParam({
    name: 'restaurantId',
    type: Number,
    description: 'Restaurant ID',
    example: 1,
  })
  @ApiBody({ type: CreateReservationDto })
  @ApiCreatedResponse({
    type: ResponseReservationDto,
    description: 'Reservation created successfully',
  })
  @ApiBadRequestResponse({
    description: 'Invalid reservation data or start time',
  })
  @ApiNotFoundResponse({ description: 'Restaurant or user not found' })
  @ApiConflictResponse({ description: 'No suitable tables are available' })
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @Post()
  async create(
    @Param('restaurantId', ParseIntPipe) restaurantId: number,
    @Body() dto: CreateReservationDto,
    @Req() req: RequestWithOptionalUser,
  ): Promise<ResponseReservationDto> {
    return this.reservationsService.create(restaurantId, dto, req.user ?? null);
  }

  @ApiOperation({
    summary: 'Update a reservation',
    description:
      'Updates reservation details and reassigns tables if the time or guests count changes.',
  })
  @ApiParam({
    name: 'reservationId',
    type: Number,
    description: 'Reservation ID',
    example: 1,
  })
  @ApiBody({ type: UpdateReservationDto })
  @ApiOkResponse({
    type: ResponseReservationDto,
    description: 'Reservation updated successfully',
  })
  @ApiBadRequestResponse({
    description: 'Invalid update data',
  })
  @ApiUnauthorizedResponse({ description: 'User is not authenticated' })
  @ApiForbiddenResponse({
    description: 'User does not have the required role',
  })
  @ApiNotFoundResponse({ description: 'Restaurant or reservation not found' })
  @ApiConflictResponse({
    description: 'Reservation cannot be updated or tables are unavailable',
  })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(WorkerRole.OWNER, WorkerRole.MANAGER, WorkerRole.STAFF)
  @ApiBearerAuth()
  @Patch(':reservationId')
  async update(
    @Param('restaurantId', ParseIntPipe) restaurantId: number,
    @Param('reservationId', ParseIntPipe) reservationId: number,
    @Body() dto: UpdateReservationDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ResponseReservationDto> {
    return this.reservationsService.update(
      restaurantId,
      reservationId,
      dto,
      user,
    );
  }

  @ApiOperation({ summary: 'Update reservation status' })
  @ApiParam({ name: 'restaurantId', type: Number, example: 1 })
  @ApiParam({ name: 'reservationId', type: Number, example: 1 })
  @ApiBody({ type: UpdateReservationStatusDto })
  @ApiOkResponse({
    type: ResponseReservationDto,
    description: 'Reservation status updated successfully',
  })
  @ApiBadRequestResponse({ description: 'Invalid status value' })
  @ApiUnauthorizedResponse({ description: 'User is not authenticated' })
  @ApiForbiddenResponse({
    description: 'User does not have the required role',
  })
  @ApiNotFoundResponse({ description: 'Restaurant or reservation not found' })
  @ApiConflictResponse({ description: 'Invalid status transition' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(WorkerRole.OWNER, WorkerRole.MANAGER, WorkerRole.STAFF)
  @ApiBearerAuth()
  @Patch(':reservationId/status')
  async updateReservationStatus(
    @Param('restaurantId', ParseIntPipe) restaurantId: number,
    @Param('reservationId', ParseIntPipe) reservationId: number,
    @Body() dto: UpdateReservationStatusDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ResponseReservationDto> {
    return this.reservationsService.updateStatus(
      restaurantId,
      reservationId,
      dto.status,
      user,
    );
  }

  @ApiOperation({
    summary: 'Check in a reservation',
    description:
      'Checks in a guest using the token from the QR code in the reservation email. Only CONFIRMED reservations of this restaurant can be checked in; the status becomes CHECKED_IN.',
  })
  @ApiParam({
    name: 'restaurantId',
    type: Number,
    description: 'Restaurant ID',
    example: 1,
  })
  @ApiBody({ type: CheckInReservationDto })
  @ApiCreatedResponse({
    type: ResponseReservationDto,
    description: 'Reservation checked in successfully',
  })
  @ApiBadRequestResponse({
    description:
      'Invalid token format, or the reservation is not in CONFIRMED status',
  })
  @ApiUnauthorizedResponse({ description: 'User is not authenticated' })
  @ApiForbiddenResponse({
    description: 'User does not have the required role',
  })
  @ApiNotFoundResponse({
    description:
      'Restaurant not found or not accessible, or no reservation matches the token',
  })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(WorkerRole.OWNER, WorkerRole.MANAGER, WorkerRole.STAFF)
  @ApiBearerAuth()
  @Post('check-in')
  async checkIn(
    @Param('restaurantId', ParseIntPipe) restaurantId: number,
    @Body() dto: CheckInReservationDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ResponseReservationDto> {
    return this.reservationsService.checkIn(restaurantId, dto.token, user);
  }
}
