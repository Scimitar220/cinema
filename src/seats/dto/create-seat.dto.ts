import { IsEnum, IsInt, IsOptional, Matches, Min } from 'class-validator';
import { SeatType } from '../../common/enums';

export class CreateSeatDto {
  @IsInt()
  @Min(1)
  roomId: number;

  @Matches(/^[A-Z]{1,2}\d{1,3}$/, { message: 'seatNumber must look like A1, B12, AA3' })
  seatNumber: string;

  @IsOptional()
  @IsEnum(SeatType)
  seatType?: SeatType;
}
