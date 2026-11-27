import { PartialType } from '@nestjs/mapped-types';
import { CreateCinemaRoomDto } from './create-cinema-room.dto';

export class UpdateCinemaRoomDto extends PartialType(CreateCinemaRoomDto) {}
