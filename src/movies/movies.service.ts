import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Movie, Showtime } from '../entities';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';
import { MovieQueryDto } from './dto/movie-query.dto';

@Injectable()
export class MoviesService {
  constructor(
    @InjectRepository(Movie) private readonly movies: Repository<Movie>,
    @InjectRepository(Showtime) private readonly showtimes: Repository<Showtime>,
  ) {}

  async findAll(query: MovieQueryDto) {
    const qb = this.movies.createQueryBuilder('movie');
    if (query.search) {
      qb.andWhere('movie.title LIKE :search', { search: `%${query.search}%` });
    }
    if (query.genre) {
      qb.andWhere('movie.genre = :genre', { genre: query.genre });
    }
    if (query.movieStatus) {
      qb.andWhere('movie.movieStatus = :status', { status: query.movieStatus });
    }
    const [data, total] = await qb
      .orderBy('movie.movieId', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return { data, page: query.page, limit: query.limit, total };
  }

  async findOne(movieId: number) {
    const movie = await this.movies.findOne({ where: { movieId } });
    if (!movie) {
      throw new NotFoundException(`Movie ${movieId} not found`);
    }
    return movie;
  }

  async create(dto: CreateMovieDto) {
    const duplicate = await this.movies.exists({ where: { title: dto.title, releaseDate: dto.releaseDate ?? undefined } });
    if (duplicate) {
      throw new ConflictException('A movie with the same title and release date already exists');
    }
    return this.movies.save(this.movies.create(dto));
  }

  async update(movieId: number, dto: UpdateMovieDto) {
    const movie = await this.findOne(movieId);
    Object.assign(movie, dto);
    return this.movies.save(movie);
  }

  async remove(movieId: number) {
    await this.findOne(movieId);
    const hasShowtimes = await this.showtimes.exists({ where: { movieId } });
    if (hasShowtimes) {
      throw new ConflictException('Movie cannot be deleted because it has existing showtimes. Set movieStatus to Inactive instead.');
    }
    await this.movies.delete(movieId);
  }
}
