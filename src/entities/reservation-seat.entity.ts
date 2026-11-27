import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Reservation } from './reservation.entity';
import { Showtime } from './showtime.entity';
import { Seat } from './seat.entity';
import { decimalTransformer } from './decimal.transformer';

@Entity('reservation_seats')
export class ReservationSeat {
  @PrimaryGeneratedColumn({ name: 'reservation_seat_id' })
  reservationSeatId: number;

  @Column({ name: 'reservation_id' })
  reservationId: number;

  @Column({ name: 'showtime_id' })
  showtimeId: number;

  @Column({ name: 'seat_id' })
  seatId: number;

  @Column({ name: 'ticket_price', type: 'decimal', precision: 10, scale: 2, transformer: decimalTransformer })
  ticketPrice: number;

  @ManyToOne(() => Reservation, (reservation) => reservation.reservationSeats, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reservation_id' })
  reservation: Reservation;

  @ManyToOne(() => Showtime, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'showtime_id' })
  showtime: Showtime;

  @ManyToOne(() => Seat, (seat) => seat.reservationSeats, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'seat_id' })
  seat: Seat;
}
