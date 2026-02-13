import { Controller, Get, Post, Body, Param, HttpCode, HttpStatus, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ReservationService } from './reservation.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ConfirmReservationDto } from './dto/confirm-reservation.dto';
import {
    ReservationResponseDto,
    CreateReservationResponseDto,
    ConfirmReservationResponseDto,
} from './dto/reservation-response.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@ApiTags('reservations')
@Controller('reservations')
export class ReservationController {
    constructor(private readonly reservationService: ReservationService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new reservation' })
    @ApiResponse({
        status: 201,
        description: 'Reservation created successfully. Returns PIN code (shown only once).',
        type: CreateReservationResponseDto,
    })
    @ApiResponse({ status: 400, description: 'Bad request - invalid input' })
    async create(@Body() createReservationDto: CreateReservationDto) {
        return this.reservationService.create(createReservationDto);
    }

    @Get()
    @ApiOperation({ summary: 'Get all reservations' })
    @ApiResponse({
        status: 200,
        description: 'List of all reservations (sorted newest to oldest)',
        type: [ReservationResponseDto],
    })
    async findAll(
        @Query() paginationQuery: PaginationQueryDto
    ) {
        const { page = 1, limit = 10 } = paginationQuery;
        const [data, total] = await this.reservationService.findAllWithPagination({ page, limit });

        return {
            items: data,
            meta: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            },
        };
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get a single reservation by ID' })
    @ApiResponse({
        status: 200,
        description: 'Reservation details',
        type: ReservationResponseDto,
    })
    @ApiResponse({ status: 404, description: 'Reservation not found' })
    async findOne(@Param('id') id: string) {
        return this.reservationService.findOne(id);
    }

    @Post('confirm')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Confirm a reservation with PIN code' })
    @ApiResponse({
        status: 200,
        description: 'PIN validation result',
        type: ConfirmReservationResponseDto,
    })
    @ApiResponse({ status: 400, description: 'Invalid PIN or validation failed' })
    async confirm(@Body() confirmReservationDto: ConfirmReservationDto) {
        return this.reservationService.confirm(confirmReservationDto);
    }
}
