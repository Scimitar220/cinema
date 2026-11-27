import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Seat } from './seat.entity';
import { Showtime } from './showtime.entity';

@Entity('cinema_rooms')
export class CinemaRoom {
  @PrimaryGeneratedColumn({ name: 'room_id' })
  roomId: number;

  @Column({ name: 'room_name', type: 'varchar', length: 50, unique: true })
  roomName: string;

  @Column({ type: 'smallint', unsigned: true })
  capacity: number;

  @OneToMany(() => Seat, (seat) => seat.room)
  seats: Seat[];

  @OneToMany(() => Showtime, (showtime) => showtime.room)
  showtimes: Showtime[];
}
