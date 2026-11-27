import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { dataSourceOptions } from './data-source';
import { ensureDatabase } from './ensure-database';
import { CinemaRoom, Movie, Payment, Reservation, ReservationSeat, Seat, Showtime, User } from '../entities';
import {
  MovieStatus,
  PaymentMethod,
  PaymentStatus,
  ReservationStatus,
  SeatType,
  ShowtimeStatus,
  UserRole,
} from '../common/enums';

const PREMIUM_SEAT_SURCHARGE = 100;

function at(daysFromToday: number, hour: number, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  date.setHours(hour, minute, 0, 0);
  return date;
}

async function seed() {
  await ensureDatabase();
  const dataSource = new DataSource(dataSourceOptions);
  await dataSource.initialize();
  console.log('Connected to database. Resetting schema...');
  await dataSource.synchronize(true);

  const userRepo = dataSource.getRepository(User);
  const movieRepo = dataSource.getRepository(Movie);
  const roomRepo = dataSource.getRepository(CinemaRoom);
  const seatRepo = dataSource.getRepository(Seat);
  const showtimeRepo = dataSource.getRepository(Showtime);
  const reservationRepo = dataSource.getRepository(Reservation);
  const paymentRepo = dataSource.getRepository(Payment);

  const users = await userRepo.save([
    {
      firstName: 'System',
      lastName: 'Administrator',
      email: 'admin@cinema.com',
      passwordHash: await bcrypt.hash('Admin12345', 10),
      phoneNumber: '09170000001',
      userRole: UserRole.ADMIN,
    },
    {
      firstName: 'Maria',
      lastName: 'Santos',
      email: 'staff@cinema.com',
      passwordHash: await bcrypt.hash('Staff12345', 10),
      phoneNumber: '09170000002',
      userRole: UserRole.STAFF,
    },
    {
      firstName: 'Harry',
      lastName: 'De Guzman',
      email: 'harry.deguzman@cvsu.edu.ph',
      passwordHash: await bcrypt.hash('harrypogi123', 10),
      phoneNumber: '09941401404',
      userRole: UserRole.CUSTOMER,
    },
    {
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      email: 'juan.delacruz@gmail.com',
      passwordHash: await bcrypt.hash('Customer123', 10),
      phoneNumber: '09181234567',
      userRole: UserRole.CUSTOMER,
    },
  ]);
  const [, , harry, juan] = users;

  const movies = await movieRepo.save([
    { title: 'Walking Dead', genre: 'Horror', durationMinutes: 120, rating: 'R-16', releaseDate: '2026-10-20', movieStatus: MovieStatus.NOW_SHOWING },
    { title: 'Predator Badlands', genre: 'Sci-Fi', durationMinutes: 107, rating: 'PG-13', releaseDate: '2026-10-07', movieStatus: MovieStatus.NOW_SHOWING },
    { title: 'Hello, Love, Again', genre: 'Romance', durationMinutes: 125, rating: 'PG-13', releaseDate: '2026-11-13', movieStatus: MovieStatus.NOW_SHOWING },
    { title: 'Zootopia 2', genre: 'Animation', durationMinutes: 108, rating: 'G', releaseDate: '2026-11-26', movieStatus: MovieStatus.NOW_SHOWING },
    { title: 'Avatar: Fire and Ash', genre: 'Sci-Fi', durationMinutes: 190, rating: 'PG-13', releaseDate: '2026-12-19', movieStatus: MovieStatus.COMING_SOON },
    { title: 'Weapons', genre: 'Horror', durationMinutes: 128, rating: 'R-16', releaseDate: '2026-08-08', movieStatus: MovieStatus.COMPLETED },
  ]);

  const rooms = await roomRepo.save([
    { roomName: 'Cinema 1', capacity: 50 },
    { roomName: 'Cinema 2', capacity: 40 },
    { roomName: 'Cinema 3', capacity: 30 },
  ]);

  const layouts: Record<string, { rows: string[]; perRow: number; premiumRows: string[] }> = {
    'Cinema 1': { rows: ['A', 'B', 'C', 'D', 'E'], perRow: 10, premiumRows: ['E'] },
    'Cinema 2': { rows: ['A', 'B', 'C', 'D'], perRow: 10, premiumRows: ['D'] },
    'Cinema 3': { rows: ['A', 'B', 'C'], perRow: 10, premiumRows: ['C'] },
  };
  for (const room of rooms) {
    const layout = layouts[room.roomName];
    const seats: Partial<Seat>[] = [];
    for (const row of layout.rows) {
      for (let n = 1; n <= layout.perRow; n++) {
        seats.push({
          roomId: room.roomId,
          seatNumber: `${row}${n}`,
          seatType: layout.premiumRows.includes(row) ? SeatType.PREMIUM : SeatType.REGULAR,
        });
      }
    }
    await seatRepo.save(seats);
  }

  const schedule = [
    { movie: movies[0], room: rooms[0], start: at(1, 10, 0), price: 350 },
    { movie: movies[1], room: rooms[0], start: at(1, 13, 0), price: 380 },
    { movie: movies[2], room: rooms[1], start: at(1, 11, 0), price: 320 },
    { movie: movies[3], room: rooms[2], start: at(1, 9, 30), price: 300 },
    { movie: movies[0], room: rooms[0], start: at(2, 18, 30), price: 380 },
    { movie: movies[2], room: rooms[1], start: at(2, 15, 0), price: 320 },
    { movie: movies[3], room: rooms[2], start: at(2, 13, 0), price: 300 },
    { movie: movies[1], room: rooms[1], start: at(3, 20, 0), price: 400 },
  ];
  const showtimes = await showtimeRepo.save(
    schedule.map((s) => ({
      movieId: s.movie.movieId,
      roomId: s.room.roomId,
      startDateTime: s.start,
      endDateTime: new Date(s.start.getTime() + s.movie.durationMinutes * 60000),
      ticketPrice: s.price,
      showtimeStatus: ShowtimeStatus.SCHEDULED,
    })),
  );
  await showtimeRepo.save({
    movieId: movies[5].movieId,
    roomId: rooms[2].roomId,
    startDateTime: at(-3, 19, 0),
    endDateTime: new Date(at(-3, 19, 0).getTime() + movies[5].durationMinutes * 60000),
    ticketPrice: 300,
    showtimeStatus: ShowtimeStatus.COMPLETED,
  });

  async function reserve(user: User, showtime: Showtime, seatNumbers: string[], status: ReservationStatus) {
    const seats = await seatRepo.find({ where: seatNumbers.map((seatNumber) => ({ roomId: showtime.roomId, seatNumber })) });
    const items = seats.map((seat) => ({
      showtimeId: showtime.showtimeId,
      seatId: seat.seatId,
      ticketPrice: Number(showtime.ticketPrice) + (seat.seatType === SeatType.PREMIUM ? PREMIUM_SEAT_SURCHARGE : 0),
    })) as ReservationSeat[];
    return reservationRepo.save(
      reservationRepo.create({
        userId: user.userId,
        showtimeId: showtime.showtimeId,
        reservationStatus: status,
        totalAmount: items.reduce((sum, item) => sum + item.ticketPrice, 0),
        reservationSeats: items,
      }),
    );
  }

  const r1 = await reserve(harry, showtimes[0], ['C5', 'C6'], ReservationStatus.CONFIRMED);
  const r2 = await reserve(juan, showtimes[0], ['E4', 'E5', 'E6'], ReservationStatus.PENDING);
  const r3 = await reserve(harry, showtimes[2], ['A1'], ReservationStatus.CANCELLED);
  await reserve(juan, showtimes[3], ['B3', 'B4'], ReservationStatus.PENDING);

  await paymentRepo.save([
    {
      reservationId: r1.reservationId,
      amount: r1.totalAmount,
      paymentMethod: PaymentMethod.GCASH,
      paymentStatus: PaymentStatus.PAID,
      transactionReference: 'TXN-SEED-0001',
      paidAt: new Date(),
    },
    {
      reservationId: r2.reservationId,
      amount: r2.totalAmount,
      paymentMethod: PaymentMethod.PAYMAYA,
      paymentStatus: PaymentStatus.PENDING,
      transactionReference: 'TXN-SEED-0002',
      paidAt: null,
    },
    {
      reservationId: r3.reservationId,
      amount: r3.totalAmount,
      paymentMethod: PaymentMethod.CARD,
      paymentStatus: PaymentStatus.CANCELLED,
      transactionReference: 'TXN-SEED-0003',
      paidAt: null,
    },
  ]);

  console.log('Seeding complete.');
  console.log('  Users: 4 | Movies: 6 | Cinema rooms: 3 | Seats: 120 | Showtimes: 9 | Reservations: 4 | Payments: 3');
  console.log('');
  console.log('  Login accounts:');
  console.log('    admin    -> admin@cinema.com / Admin12345');
  console.log('    staff    -> staff@cinema.com / Staff12345');
  console.log('    customer -> harry.deguzman@cvsu.edu.ph / harrypogi123');
  console.log('    customer -> juan.delacruz@gmail.com / Customer123');
  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('Seeding failed:', error);
  process.exit(1);
});
