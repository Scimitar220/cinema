import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { SeatType } from '../common/enums';
import { CinemaRoom } from './cinema-room.entity';
import { ReservationSeat } from './reservation-seat.entity';

@Entity('seats')
@Index('uq_room_seat_number', ['roomId', 'seatNumber'], { unique: true })
export class Seat {
  @PrimaryGeneratedColumn({ name: 'seat_id' })
  seatId: number;

  @Column({ name: 'room_id' })
  roomId: number;

  @Column({ name: 'seat_number', type: 'varchar', length: 10 })
  seatNumber: string;

  @Column({ name: 'seat_type', type: 'enum', enum: SeatType, default: SeatType.REGULAR })
  seatType: SeatType;

  @ManyToOne(() => CinemaRoom, (room) => room.seats, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'room_id' })
  room: CinemaRoom;

  @OneToMany(() => ReservationSeat, (reservationSeat) => reservationSeat.seat)
  reservationSeats: ReservationSeat[];
}
