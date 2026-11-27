import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ReservationStatus } from '../common/enums';
import { User } from './user.entity';
import { Showtime } from './showtime.entity';
import { ReservationSeat } from './reservation-seat.entity';
import { Payment } from './payment.entity';
import { decimalTransformer } from './decimal.transformer';

@Entity('reservations')
export class Reservation {
  @PrimaryGeneratedColumn({ name: 'reservation_id' })
  reservationId: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'showtime_id' })
  showtimeId: number;

  @CreateDateColumn({ name: 'reservation_date', type: 'datetime' })
  reservationDate: Date;

  @Column({ name: 'reservation_status', type: 'enum', enum: ReservationStatus, default: ReservationStatus.PENDING })
  reservationStatus: ReservationStatus;

  @Column({ name: 'total_amount', type: 'decimal', precision: 10, scale: 2, transformer: decimalTransformer })
  totalAmount: number;

  @ManyToOne(() => User, (user) => user.reservations, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Showtime, (showtime) => showtime.reservations, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'showtime_id' })
  showtime: Showtime;

  @OneToMany(() => ReservationSeat, (reservationSeat) => reservationSeat.reservation, { cascade: true })
  reservationSeats: ReservationSeat[];

  @OneToOne(() => Payment, (payment) => payment.reservation)
  payment: Payment;
}
