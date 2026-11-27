import { IsEnum, IsOptional, Matches } from 'class-validator';
import { SeatType } from '../../common/enums';

export class UpdateSeatDto {
  @IsOptional()
  @Matches(/^[A-Z]{1,2}\d{1,3}$/, { message: 'seatNumber must look like A1, B12, AA3' })
  seatNumber?: string;

  @IsOptional()
  @IsEnum(SeatType)
  seatType?: SeatType;
}
