import { ApiProperty } from '@nestjs/swagger';

export class ReservationResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  phoneNumber: string;

  @ApiProperty()
  reservationTime: Date;

  @ApiProperty()
  confirmed: boolean;

  @ApiProperty({ required: false })
  confirmedAt?: Date;

  @ApiProperty()
  createdAt: Date;
}

export class CreateReservationResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  phoneNumber: string;

  @ApiProperty()
  reservationTime: Date;

  @ApiProperty({ description: '6-digit PIN code - valid 15 minutes before reservation' })
  pinCode: string;

  @ApiProperty()
  createdAt: Date;
}

export class ConfirmReservationResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty()
  message: string;

  @ApiProperty({ required: false })
  reservation?: ReservationResponseDto;
}
