import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CinemaRoom, Seat, Showtime } from '../entities';
import { CinemaRoomsController } from './cinema-rooms.controller';
import { CinemaRoomsService } from './cinema-rooms.service';

@Module({
  imports: [TypeOrmModule.forFeature([CinemaRoom, Seat, Showtime])],
  controllers: [CinemaRoomsController],
  providers: [CinemaRoomsService],
})
export class CinemaRoomsModule {}
