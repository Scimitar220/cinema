import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { MovieStatus } from '../common/enums';
import { Showtime } from './showtime.entity';

@Entity('movies')
export class Movie {
  @PrimaryGeneratedColumn({ name: 'movie_id' })
  movieId: number;

  @Column({ type: 'varchar', length: 100 })
  title: string;

  @Column({ type: 'varchar', length: 50 })
  genre: string;

  @Column({ name: 'duration_minutes', type: 'smallint', unsigned: true })
  durationMinutes: number;

  @Column({ type: 'varchar', length: 10 })
  rating: string;

  @Column({ name: 'release_date', type: 'date', nullable: true })
  releaseDate: string | null;

  @Column({ name: 'movie_status', type: 'enum', enum: MovieStatus, default: MovieStatus.COMING_SOON })
  movieStatus: MovieStatus;

  @OneToMany(() => Showtime, (showtime) => showtime.movie)
  showtimes: Showtime[];
}
