import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CinemaRoom, ReservationSeat, Seat } from '../entities';
import { SeatsController } from './seats.controller';
import { SeatsService } from './seats.service';

@Module({
  imports: [TypeOrmModule.forFeature([Seat, CinemaRoom, ReservationSeat])],
  controllers: [SeatsController],
  providers: [SeatsService],
})
export class SeatsModule {}
