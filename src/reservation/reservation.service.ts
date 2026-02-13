import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { PinValidationService } from './pin-validation.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ConfirmReservationDto } from './dto/confirm-reservation.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class ReservationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pinValidationService: PinValidationService,
  ) { }

  private generatePinCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private async hashPin(pin: string): Promise<string> {
    return bcrypt.hash(pin, 10);
  }

  private async verifyPin(pin: string, hash: string): Promise<boolean> {
    return bcrypt.compare(pin, hash);
  }

  async create(createReservationDto: CreateReservationDto) {
    const { firstName, lastName, phoneNumber, reservationTime } = createReservationDto;

    const reservationDate = new Date(reservationTime);
    if (reservationDate <= new Date()) {
      throw new BadRequestException('Reservation time must be in the future');
    }

    let pinCode: string = this.generatePinCode();
    let pinExists = true;

    while (pinExists) {
      const existing = await this.prisma.reservation.findUnique({
        where: { pinCode },
      });
      pinExists = !!existing;
      if (pinExists) {
        pinCode = this.generatePinCode();
      }
    }

    const pinHash = await this.hashPin(pinCode);

    const reservation = await this.prisma.reservation.create({
      data: {
        firstName,
        lastName,
        phoneNumber,
        reservationTime: reservationDate,
        pinCode,
        pinHash,
      },
    });

    return {
      id: reservation.id,
      firstName: reservation.firstName,
      lastName: reservation.lastName,
      phoneNumber: reservation.phoneNumber,
      reservationTime: reservation.reservationTime,
      pinCode: pinCode,
      createdAt: reservation.createdAt,
    };
  }

  /**
   * Get all reservations, sorted by creation date (newest first)
   */
  async findAll() {
    const reservations = await this.prisma.reservation.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        reservationTime: true,
        confirmed: true,
        confirmedAt: true,
        createdAt: true,
      },
    });

    return reservations;
  }

  async findAllWithPagination({ page = 1, limit = 10 }: { page: number; limit: number }) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.reservation.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phoneNumber: true,
          reservationTime: true,
          confirmed: true,
          confirmedAt: true,
          createdAt: true,
        },
      }),
      this.prisma.reservation.count(),
    ]);

    return [data, total] as const;
  }


  /**
   * Confirm a reservation using PIN code
   * Validates PIN timing and queue logic
   */
  async confirm(confirmReservationDto: ConfirmReservationDto) {
    const { pinCode } = confirmReservationDto;

    const validation = await this.pinValidationService.validatePin(pinCode);

    if (!validation.valid) {
      throw new BadRequestException(validation.reason || 'Validation failed');
    }

    const reservation = validation.reservation;

    const pinMatches = await this.verifyPin(pinCode, reservation.pinHash);

    if (!pinMatches) {
      throw new BadRequestException('Invalid PIN code');
    }

    const updatedReservation = await this.prisma.reservation.update({
      where: { id: reservation.id },
      data: {
        confirmed: true,
        confirmedAt: new Date(),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        reservationTime: true,
        confirmed: true,
        confirmedAt: true,
        createdAt: true,
      },
    });

    await this.pinValidationService.recordConfirmation(reservation.id);

    return {
      success: true,
      message: 'Reservation confirmed successfully',
      reservation: updatedReservation,
    };
  }

  async findOne(id: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        reservationTime: true,
        confirmed: true,
        confirmedAt: true,
        createdAt: true,
      },
    });

    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }

    return reservation;
  }
}
