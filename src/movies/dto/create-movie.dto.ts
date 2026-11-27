import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { MovieStatus } from '../../common/enums';

export class CreateMovieDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  genre: string;

  @IsInt()
  @Min(1)
  @Max(600)
  durationMinutes: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  rating: string;

  @IsOptional()
  @IsDateString()
  releaseDate?: string;

  @IsOptional()
  @IsEnum(MovieStatus)
  movieStatus?: MovieStatus;
}
