import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CinemaRoom, Movie, Reservation, ReservationSeat, Seat, Showtime } from '../entities';
import { ReservationStatus, ShowtimeStatus } from '../common/enums';
import { CreateShowtimeDto } from './dto/create-showtime.dto';
import { UpdateShowtimeDto } from './dto/update-showtime.dto';
import { ShowtimeQueryDto } from './dto/showtime-query.dto';

@Injectable()
export class ShowtimesService {
  constructor(
    @InjectRepository(Showtime) private readonly showtimes: Repository<Showtime>,
    @InjectRepository(Movie) private readonly movies: Repository<Movie>,
    @InjectRepository(CinemaRoom) private readonly rooms: Repository<CinemaRoom>,
    @InjectRepository(Seat) private readonly seats: Repository<Seat>,
    @InjectRepository(Reservation) private readonly reservations: Repository<Reservation>,
    @InjectRepository(ReservationSeat) private readonly reservationSeats: Repository<ReservationSeat>,
  ) {}

  async findAll(query: ShowtimeQueryDto) {
    const qb = this.showtimes
      .createQueryBuilder('showtime')
      .leftJoinAndSelect('showtime.movie', 'movie')
      .leftJoinAndSelect('showtime.room', 'room');
    if (query.movieId) {
      qb.andWhere('showtime.movieId = :movieId', { movieId: query.movieId });
    }
    if (query.roomId) {
      qb.andWhere('showtime.roomId = :roomId', { roomId: query.roomId });
    }
    if (query.date) {
      qb.andWhere('DATE(showtime.startDateTime) = :date', { date: query.date.substring(0, 10) });
    }
    if (query.showtimeStatus) {
      qb.andWhere('showtime.showtimeStatus = :status', { status: query.showtimeStatus });
    }
    const [data, total] = await qb
      .orderBy('showtime.startDateTime', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return { data, page: query.page, limit: query.limit, total };
  }

  async findOne(showtimeId: number) {
    const showtime = await this.showtimes.findOne({ where: { showtimeId }, relations: { movie: true, room: true } });
    if (!showtime) {
      throw new NotFoundException(`Showtime ${showtimeId} not found`);
    }
    return showtime;
  }

  async findSeatAvailability(showtimeId: number) {
    const showtime = await this.findOne(showtimeId);
    const seats = await this.seats.find({ where: { roomId: showtime.roomId }, order: { seatId: 'ASC' } });
    const taken = await this.reservationSeats
      .createQueryBuilder('rs')
      .innerJoin('rs.reservation', 'reservation')
      .select('rs.seatId', 'seatId')
      .where('rs.showtimeId = :showtimeId', { showtimeId })
      .andWhere('reservation.reservationStatus != :cancelled', { cancelled: ReservationStatus.CANCELLED })
      .getRawMany<{ seatId: number }>();
    const takenIds = new Set(taken.map((row) => Number(row.seatId)));
    const data = seats.map((seat) => ({ ...seat, isAvailable: !takenIds.has(seat.seatId) }));
    return {
      showtimeId,
      totalSeats: seats.length,
      availableSeats: data.filter((seat) => seat.isAvailable).length,
      data,
    };
  }

  private async resolveSchedule(movieId: number, roomId: number, start: string | Date, end?: string | Date) {
    const movie = await this.movies.findOne({ where: { movieId } });
    if (!movie) {
      throw new NotFoundException(`Movie ${movieId} not found`);
    }
    if (!(await this.rooms.exists({ where: { roomId } }))) {
      throw new NotFoundException(`Cinema room ${roomId} not found`);
    }
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : new Date(startDate.getTime() + movie.durationMinutes * 60000);
    if (endDate <= startDate) {
      throw new BadRequestException('endDateTime must be later than startDateTime');
    }
    return { startDate, endDate };
  }

  private async assertNoOverlap(roomId: number, start: Date, end: Date, excludeId?: number) {
    const qb = this.showtimes
      .createQueryBuilder('showtime')
      .where('showtime.roomId = :roomId', { roomId })
      .andWhere('showtime.showtimeStatus != :cancelled', { cancelled: ShowtimeStatus.CANCELLED })
      .andWhere('showtime.startDateTime < :end', { end })
      .andWhere('showtime.endDateTime > :start', { start });
    if (excludeId) {
      qb.andWhere('showtime.showtimeId != :excludeId', { excludeId });
    }
    const conflict = await qb.getOne();
    if (conflict) {
      throw new ConflictException(`Room is already booked by showtime ${conflict.showtimeId} during that time`);
    }
  }

  async create(dto: CreateShowtimeDto) {
    const { startDate, endDate } = await this.resolveSchedule(dto.movieId, dto.roomId, dto.startDateTime, dto.endDateTime);
    await this.assertNoOverlap(dto.roomId, startDate, endDate);
    const saved = await this.showtimes.save(
      this.showtimes.create({
        movieId: dto.movieId,
        roomId: dto.roomId,
        startDateTime: startDate,
        endDateTime: endDate,
        ticketPrice: dto.ticketPrice,
        showtimeStatus: dto.showtimeStatus ?? ShowtimeStatus.SCHEDULED,
      }),
    );
    return this.findOne(saved.showtimeId);
  }

  async update(showtimeId: number, dto: UpdateShowtimeDto) {
    const showtime = await this.findOne(showtimeId);
    const scheduleChanged =
      dto.movieId !== undefined || dto.roomId !== undefined || dto.startDateTime !== undefined || dto.endDateTime !== undefined;
    if (scheduleChanged) {
      const movieId = dto.movieId ?? showtime.movieId;
      const roomId = dto.roomId ?? showtime.roomId;
      const start = dto.startDateTime ?? showtime.startDateTime;
      const end = dto.endDateTime ?? (dto.startDateTime || dto.movieId ? undefined : showtime.endDateTime);
      const { startDate, endDate } = await this.resolveSchedule(movieId, roomId, start, end);
      const nextStatus = dto.showtimeStatus ?? showtime.showtimeStatus;
      if (nextStatus !== ShowtimeStatus.CANCELLED) {
        await this.assertNoOverlap(roomId, startDate, endDate, showtimeId);
      }
      if (roomId !== showtime.roomId) {
        const hasReservations = await this.reservations.exists({ where: { showtimeId } });
        if (hasReservations) {
          throw new ConflictException('Cannot move a showtime to another room once it has reservations');
        }
      }
      Object.assign(showtime, { movieId, roomId, startDateTime: startDate, endDateTime: endDate });
    }
    if (dto.ticketPrice !== undefined) showtime.ticketPrice = dto.ticketPrice;
    if (dto.showtimeStatus !== undefined) showtime.showtimeStatus = dto.showtimeStatus;
    await this.showtimes.update(showtimeId, {
      movieId: showtime.movieId,
      roomId: showtime.roomId,
      startDateTime: showtime.startDateTime,
      endDateTime: showtime.endDateTime,
      ticketPrice: showtime.ticketPrice,
      showtimeStatus: showtime.showtimeStatus,
    });
    return this.findOne(showtimeId);
  }

  async remove(showtimeId: number) {
    await this.findOne(showtimeId);
    if (await this.reservations.exists({ where: { showtimeId } })) {
      throw new ConflictException('Showtime cannot be deleted because it has reservations. Set showtimeStatus to Cancelled instead.');
    }
    await this.showtimes.delete(showtimeId);
  }
}
