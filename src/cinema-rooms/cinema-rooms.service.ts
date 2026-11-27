import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { CinemaRoom, Seat, Showtime } from '../entities';
import { CreateCinemaRoomDto } from './dto/create-cinema-room.dto';
import { UpdateCinemaRoomDto } from './dto/update-cinema-room.dto';

@Injectable()
export class CinemaRoomsService {
  constructor(
    @InjectRepository(CinemaRoom) private readonly rooms: Repository<CinemaRoom>,
    @InjectRepository(Seat) private readonly seats: Repository<Seat>,
    @InjectRepository(Showtime) private readonly showtimes: Repository<Showtime>,
  ) {}

  findAll() {
    return this.rooms.find({ order: { roomId: 'ASC' } }).then((data) => ({ data }));
  }

  async findOne(roomId: number) {
    const room = await this.rooms.findOne({ where: { roomId } });
    if (!room) {
      throw new NotFoundException(`Cinema room ${roomId} not found`);
    }
    return room;
  }

  async findSeats(roomId: number) {
    await this.findOne(roomId);
    const data = await this.seats.find({ where: { roomId }, order: { seatId: 'ASC' } });
    return { data };
  }

  async create(dto: CreateCinemaRoomDto) {
    if (await this.rooms.exists({ where: { roomName: dto.roomName } })) {
      throw new ConflictException('Room name is already in use');
    }
    return this.rooms.save(this.rooms.create(dto));
  }

  async update(roomId: number, dto: UpdateCinemaRoomDto) {
    const room = await this.findOne(roomId);
    if (dto.roomName && (await this.rooms.exists({ where: { roomName: dto.roomName, roomId: Not(roomId) } }))) {
      throw new ConflictException('Room name is already in use');
    }
    if (dto.capacity !== undefined) {
      const seatCount = await this.seats.count({ where: { roomId } });
      if (dto.capacity < seatCount) {
        throw new BadRequestException(`Capacity cannot be lower than the ${seatCount} seats already in this room`);
      }
    }
    Object.assign(room, dto);
    return this.rooms.save(room);
  }

  async remove(roomId: number) {
    await this.findOne(roomId);
    if (await this.showtimes.exists({ where: { roomId } })) {
      throw new ConflictException('Cinema room cannot be deleted because it has existing showtimes');
    }
    await this.rooms.delete(roomId);
  }
}
