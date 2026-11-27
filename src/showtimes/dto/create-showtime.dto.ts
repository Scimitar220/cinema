import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { ShowtimeStatus } from '../../common/enums';

export class CreateShowtimeDto {
  @IsInt()
  @Min(1)
  movieId: number;

  @IsInt()
  @Min(1)
  roomId: number;

  @IsDateString()
  startDateTime: string;

  @IsOptional()
  @IsDateString()
  endDateTime?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999)
  ticketPrice: number;

  @IsOptional()
  @IsEnum(ShowtimeStatus)
  showtimeStatus?: ShowtimeStatus;
}
