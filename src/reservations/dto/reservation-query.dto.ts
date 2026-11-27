import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ReservationStatus } from '../../common/enums';

export class ReservationQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ReservationStatus)
  reservationStatus?: ReservationStatus;
}
