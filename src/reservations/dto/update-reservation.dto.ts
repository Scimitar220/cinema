import { IsIn } from 'class-validator';
import { ReservationStatus } from '../../common/enums';

export class UpdateReservationDto {
  @IsIn([ReservationStatus.CANCELLED], { message: 'reservationStatus can only be changed to Cancelled' })
  reservationStatus: ReservationStatus.CANCELLED;
}
