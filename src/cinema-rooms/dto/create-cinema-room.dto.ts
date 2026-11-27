import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateCinemaRoomDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  roomName: string;

  @IsInt()
  @Min(1)
  @Max(5000)
  capacity: number;
}
