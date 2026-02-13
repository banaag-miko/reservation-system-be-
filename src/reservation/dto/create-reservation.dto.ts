import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsPhoneNumber, IsDateString } from 'class-validator';

export class CreateReservationDto {
  @ApiProperty({
    description: 'First name of the person making the reservation',
    example: 'John',
  })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({
    description: 'Last name of the person making the reservation',
    example: 'Doe',
  })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({
    description: 'Phone number in international format',
    example: '+1234567890',
  })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({
    description: 'Reservation time in ISO 8601 format',
    example: '2024-02-15T10:00:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  reservationTime: string;
}
