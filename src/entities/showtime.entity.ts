import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ShowtimeStatus } from '../common/enums';
import { Movie } from './movie.entity';
import { CinemaRoom } from './cinema-room.entity';
import { Reservation } from './reservation.entity';
import { decimalTransformer } from './decimal.transformer';

@Entity('showtimes')
export class Showtime {
  @PrimaryGeneratedColumn({ name: 'showtime_id' })
  showtimeId: number;

  @Column({ name: 'movie_id' })
  movieId: number;

  @Column({ name: 'room_id' })
  roomId: number;

  @Column({ name: 'start_date_time', type: 'datetime' })
  startDateTime: Date;

  @Column({ name: 'end_date_time', type: 'datetime' })
  endDateTime: Date;

  @Column({ name: 'ticket_price', type: 'decimal', precision: 10, scale: 2, transformer: decimalTransformer })
  ticketPrice: number;

  @Column({ name: 'showtime_status', type: 'enum', enum: ShowtimeStatus, default: ShowtimeStatus.SCHEDULED })
  showtimeStatus: ShowtimeStatus;

  @ManyToOne(() => Movie, (movie) => movie.showtimes, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'movie_id' })
  movie: Movie;

  @ManyToOne(() => CinemaRoom, (room) => room.showtimes, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'room_id' })
  room: CinemaRoom;

  @OneToMany(() => Reservation, (reservation) => reservation.showtime)
  reservations: Reservation[];
}
