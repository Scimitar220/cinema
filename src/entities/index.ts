import { User } from './user.entity';
import { Movie } from './movie.entity';
import { CinemaRoom } from './cinema-room.entity';
import { Seat } from './seat.entity';
import { Showtime } from './showtime.entity';
import { Reservation } from './reservation.entity';
import { ReservationSeat } from './reservation-seat.entity';
import { Payment } from './payment.entity';

export { User, Movie, CinemaRoom, Seat, Showtime, Reservation, ReservationSeat, Payment };

export const entities = [User, Movie, CinemaRoom, Seat, Showtime, Reservation, ReservationSeat, Payment];
