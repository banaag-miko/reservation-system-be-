import { Module } from '@nestjs/common';
import { ReservationService } from './reservation.service';
import { ReservationController } from './reservation.controller';
import { PinValidationService } from './pin-validation.service';
import { CommonModule } from '../common/common.module';

@Module({
  providers: [ReservationService, PinValidationService],
  controllers: [ReservationController],
  imports: [CommonModule]
})
export class ReservationModule {}
