import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { RedisService } from '../common/redis.service';

@Injectable()
export class PinValidationService {
  private readonly logger = new Logger(PinValidationService.name);
  
  private readonly PIN_VALID_BEFORE_MINUTES = 15;
  
  private readonly BASE_VALIDITY_MINUTES = 30;
  
  private readonly QUEUE_DETECTION_WINDOW_MINUTES = 5;
  
  private readonly EXTENSION_PER_PERSON_MINUTES = 3;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}


  private getPinValidFromTime(reservationTime: Date): Date {
    return new Date(
      reservationTime.getTime() - this.PIN_VALID_BEFORE_MINUTES * 60 * 1000
    );
  }

  private getBasePinExpiryTime(validFromTime: Date): Date {
    return new Date(
      validFromTime.getTime() + this.BASE_VALIDITY_MINUTES * 60 * 1000
    );
  }

  /**
   * Queue Extension Algorithm:
   * 
   * This algorithm detects potential queueing scenarios and extends PIN validity accordingly.
   * 
   * Logic:
   * 1. When a PIN is submitted, we check recent PIN submissions (within last 5 minutes)
   * 2. If we find PINs submitted recently, it indicates a queue at the station
   * 3. For each person ahead in queue, we extend the current PIN validity by 3 minutes
   * 4. This accounts for the time it takes for each person to be served
   * 
   * Example Scenario:
   * - Your reservation is at 10:00 AM
   * - Your PIN becomes valid at 9:45 AM (15 min before)
   * - Base expiry: 10:15 AM (30 min validity)
   * - You arrive at 9:50 AM but there are 3 people ahead of you
   * - Their PINs were submitted at 9:46, 9:48, 9:49 (within 5 min window)
   * - Your PIN gets extended by 3 people × 3 minutes = 9 minutes
   * - New expiry: 10:24 AM instead of 10:15 AM
   */
  async calculateExtendedExpiryTime(
    reservationTime: Date,
    currentTime: Date = new Date(),
  ): Promise<Date> {
    const validFromTime = this.getPinValidFromTime(reservationTime);
    const baseExpiryTime = this.getBasePinExpiryTime(validFromTime);

    const queueWindowStart = new Date(
      currentTime.getTime() - this.QUEUE_DETECTION_WINDOW_MINUTES * 60 * 1000
    );

    const recentConfirmations = await this.redis.getRecentConfirmations(
      queueWindowStart.getTime(),
      currentTime.getTime(),
    );

    const queueLength = recentConfirmations.length;

    if (queueLength > 0) {
      this.logger.log(
        `Queue detected: ${queueLength} people confirmed PINs in last ${this.QUEUE_DETECTION_WINDOW_MINUTES} minutes`
      );

      const extensionMinutes = queueLength * this.EXTENSION_PER_PERSON_MINUTES;
      const extendedExpiryTime = new Date(
        baseExpiryTime.getTime() + extensionMinutes * 60 * 1000
      );

      this.logger.log(
        `PIN validity extended by ${extensionMinutes} minutes (${queueLength} people × ${this.EXTENSION_PER_PERSON_MINUTES} min/person)`
      );

      return extendedExpiryTime;
    }

    return baseExpiryTime;
  }

  /**
   * Validate if a PIN is currently valid
   * 
   * Checks:
   * 1. PIN is not confirmed yet
   * 2. Current time is within valid time window
   * 3. Current time hasn't exceeded expiry (with queue extension)
   */
  async validatePin(
    pinCode: string,
    currentTime: Date = new Date(),
  ): Promise<{
    valid: boolean;
    reason?: string;
    reservation?: any;
    expiryTime?: Date;
  }> {
    const reservation = await this.prisma.reservation.findUnique({
      where: { pinCode },
    });

    if (!reservation) {
      return {
        valid: false,
        reason: 'Invalid PIN code',
      };
    }

    if (reservation.confirmed) {
      return {
        valid: false,
        reason: 'PIN already used',
        reservation,
      };
    }

    const validFromTime = this.getPinValidFromTime(reservation.reservationTime);
    
    if (currentTime < validFromTime) {
      const minutesUntilValid = Math.ceil(
        (validFromTime.getTime() - currentTime.getTime()) / (60 * 1000)
      );
      return {
        valid: false,
        reason: `PIN not yet valid. Becomes valid ${minutesUntilValid} minutes before your reservation (at ${validFromTime.toLocaleString()})`,
        reservation,
      };
    }

    const expiryTime = await this.calculateExtendedExpiryTime(
      reservation.reservationTime,
      currentTime,
    );

    if (currentTime > expiryTime) {
      return {
        valid: false,
        reason: 'PIN has expired',
        reservation,
        expiryTime,
      };
    }

    return {
      valid: true,
      reservation,
      expiryTime,
    };
  }

  async recordConfirmation(reservationId: string): Promise<void> {
    const timestamp = Date.now();
    await this.redis.addConfirmation(reservationId, timestamp);
    
    const oneHourAgo = timestamp - 60 * 60 * 1000;
    await this.redis.cleanupOldConfirmations(oneHourAgo);
  }
}
