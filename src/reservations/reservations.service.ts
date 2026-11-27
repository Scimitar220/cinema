import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Payment, Reservation, ReservationSeat, Seat, Showtime } from '../entities';
import { PaymentStatus, ReservationStatus, SeatType, ShowtimeStatus, UserRole } from '../common/enums';
import { AuthUser } from '../auth/decorators/current-user.decorator';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';
import { ReservationQueryDto } from './dto/reservation-query.dto';

export const PREMIUM_SEAT_SURCHARGE = 100;

@Injectable()
export class ReservationsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Reservation) private readonly reservations: Repository<Reservation>,
    @InjectRepository(ReservationSeat) private readonly reservationSeats: Repository<ReservationSeat>,
  ) {}

  private isStaffOrAdmin(user: AuthUser) {
    return user.role === UserRole.ADMIN || user.role === UserRole.STAFF;
  }

  async create(user: AuthUser, dto: CreateReservationDto) {
    const reservationId = await this.dataSource.transaction(async (manager) => {
      const showtime = await manager
        .getRepository(Showtime)
        .createQueryBuilder('showtime')
        .setLock('pessimistic_write')
        .where('showtime.showtimeId = :id', { id: dto.showtimeId })
        .getOne();
      if (!showtime) {
        throw new NotFoundException(`Showtime ${dto.showtimeId} not found`);
      }
      if (showtime.showtimeStatus !== ShowtimeStatus.SCHEDULED) {
        throw new ConflictException(`Showtime is ${showtime.showtimeStatus} and cannot be reserved`);
      }
      if (new Date(showtime.startDateTime) <= new Date()) {
        throw new ConflictException('Showtime has already started');
      }

      const seats = await manager.getRepository(Seat).find({ where: { seatId: In(dto.seatIds), roomId: showtime.roomId } });
      if (seats.length !== dto.seatIds.length) {
        const found = new Set(seats.map((seat) => seat.seatId));
        const invalid = dto.seatIds.filter((id) => !found.has(id));
        throw new BadRequestException(`Seat(s) ${invalid.join(', ')} do not belong to the room of this showtime`);
      }

      const taken = await manager
        .getRepository(ReservationSeat)
        .createQueryBuilder('rs')
        .innerJoin('rs.reservation', 'reservation')
        .innerJoinAndSelect('rs.seat', 'seat')
        .where('rs.showtimeId = :showtimeId', { showtimeId: showtime.showtimeId })
        .andWhere('rs.seatId IN (:...seatIds)', { seatIds: dto.seatIds })
        .andWhere('reservation.reservationStatus != :cancelled', { cancelled: ReservationStatus.CANCELLED })
        .getMany();
      if (taken.length > 0) {
        throw new ConflictException(`Seat(s) ${taken.map((rs) => rs.seat.seatNumber).join(', ')} are already reserved`);
      }

      const items = seats.map((seat) => {
        const price = Number(showtime.ticketPrice) + (seat.seatType === SeatType.PREMIUM ? PREMIUM_SEAT_SURCHARGE : 0);
        return manager.getRepository(ReservationSeat).create({
          showtimeId: showtime.showtimeId,
          seatId: seat.seatId,
          ticketPrice: price,
        });
      });
      const totalAmount = items.reduce((sum, item) => sum + item.ticketPrice, 0);

      const reservation = manager.getRepository(Reservation).create({
        userId: user.userId,
        showtimeId: showtime.showtimeId,
        reservationStatus: ReservationStatus.PENDING,
        totalAmount,
        reservationSeats: items,
      });
      const saved = await manager.getRepository(Reservation).save(reservation);
      return saved.reservationId;
    });
    return this.findOneForUser(user, reservationId);
  }

  async findAll(user: AuthUser, query: ReservationQueryDto) {
    const qb = this.reservations
      .createQueryBuilder('reservation')
      .leftJoinAndSelect('reservation.showtime', 'showtime')
      .leftJoinAndSelect('showtime.movie', 'movie')
      .leftJoinAndSelect('reservation.reservationSeats', 'reservationSeats')
      .leftJoinAndSelect('reservationSeats.seat', 'seat')
      .leftJoinAndSelect('reservation.payment', 'payment');
    if (!this.isStaffOrAdmin(user)) {
      qb.andWhere('reservation.userId = :userId', { userId: user.userId });
    }
    if (query.reservationStatus) {
      qb.andWhere('reservation.reservationStatus = :status', { status: query.reservationStatus });
    }
    const [data, total] = await qb
      .orderBy('reservation.reservationId', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return { data, page: query.page, limit: query.limit, total };
  }

  async findOneForUser(user: AuthUser, reservationId: number) {
    const reservation = await this.reservations.findOne({
      where: { reservationId },
      relations: { showtime: { movie: true, room: true }, reservationSeats: { seat: true }, payment: true },
    });
    if (!reservation) {
      throw new NotFoundException(`Reservation ${reservationId} not found`);
    }
    if (!this.isStaffOrAdmin(user) && reservation.userId !== user.userId) {
      throw new ForbiddenException('You can only access your own reservations');
    }
    return reservation;
  }

  async findSeats(user: AuthUser, reservationId: number) {
    await this.findOneForUser(user, reservationId);
    const data = await this.reservationSeats.find({
      where: { reservationId },
      relations: { seat: true },
      order: { reservationSeatId: 'ASC' },
    });
    return { data };
  }

  async cancel(user: AuthUser, reservationId: number, _dto: UpdateReservationDto) {
    const reservation = await this.findOneForUser(user, reservationId);
    if (user.role === UserRole.STAFF) {
      throw new ForbiddenException('Staff cannot cancel reservations');
    }
    if (reservation.reservationStatus === ReservationStatus.CANCELLED) {
      throw new ConflictException('Reservation is already cancelled');
    }
    if (new Date(reservation.showtime.startDateTime) <= new Date()) {
      throw new ConflictException('Reservation cannot be cancelled after the showtime has started');
    }
    if (reservation.payment && reservation.payment.paymentStatus === PaymentStatus.PAID) {
      throw new ConflictException('Paid reservations cannot be cancelled online. Please request a refund at the cinema counter.');
    }
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(Reservation).update(reservationId, { reservationStatus: ReservationStatus.CANCELLED });
      if (reservation.payment) {
        await manager.getRepository(Payment).update(reservation.payment.paymentId, { paymentStatus: PaymentStatus.CANCELLED });
      }
    });
    return this.findOneForUser(user, reservationId);
  }
}
