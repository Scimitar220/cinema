import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { CinemaRoom, ReservationSeat, Seat } from '../entities';
import { CreateSeatDto } from './dto/create-seat.dto';
import { UpdateSeatDto } from './dto/update-seat.dto';

@Injectable()
export class SeatsService {
  constructor(
    @InjectRepository(Seat) private readonly seats: Repository<Seat>,
    @InjectRepository(CinemaRoom) private readonly rooms: Repository<CinemaRoom>,
    @InjectRepository(ReservationSeat) private readonly reservationSeats: Repository<ReservationSeat>,
  ) {}

  async findOne(seatId: number) {
    const seat = await this.seats.findOne({ where: { seatId } });
    if (!seat) {
      throw new NotFoundException(`Seat ${seatId} not found`);
    }
    return seat;
  }

  async create(dto: CreateSeatDto) {
    const room = await this.rooms.findOne({ where: { roomId: dto.roomId } });
    if (!room) {
      throw new NotFoundException(`Cinema room ${dto.roomId} not found`);
    }
    const seatCount = await this.seats.count({ where: { roomId: dto.roomId } });
    if (seatCount >= room.capacity) {
      throw new BadRequestException(`Room ${room.roomName} is already at full capacity (${room.capacity} seats)`);
    }
    if (await this.seats.exists({ where: { roomId: dto.roomId, seatNumber: dto.seatNumber } })) {
      throw new ConflictException(`Seat ${dto.seatNumber} already exists in this room`);
    }
    return this.seats.save(this.seats.create(dto));
  }

  async update(seatId: number, dto: UpdateSeatDto) {
    const seat = await this.findOne(seatId);
    if (
      dto.seatNumber &&
      (await this.seats.exists({ where: { roomId: seat.roomId, seatNumber: dto.seatNumber, seatId: Not(seatId) } }))
    ) {
      throw new ConflictException(`Seat ${dto.seatNumber} already exists in this room`);
    }
    Object.assign(seat, dto);
    return this.seats.save(seat);
  }

  async remove(seatId: number) {
    await this.findOne(seatId);
    if (await this.reservationSeats.exists({ where: { seatId } })) {
      throw new ConflictException('Seat cannot be deleted because it has reservation records');
    }
    await this.seats.delete(seatId);
  }
}
