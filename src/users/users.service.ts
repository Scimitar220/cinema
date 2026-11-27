import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../entities';
import { UserRole } from '../common/enums';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

const COMMON_PASSWORDS = ['password1', 'password123', '12345678a', 'qwerty123', 'abc12345', 'iloveyou1', 'admin123'];

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  private assertStrongPassword(password: string) {
    if (COMMON_PASSWORDS.includes(password.toLowerCase())) {
      throw new BadRequestException('Password is too common, please choose a stronger one');
    }
  }

  async create(dto: CreateUserDto) {
    return this.createWithRole(dto, UserRole.CUSTOMER);
  }

  async createStaff(dto: CreateUserDto) {
    return this.createWithRole(dto, UserRole.STAFF);
  }

  private async createWithRole(dto: CreateUserDto, userRole: UserRole) {
    this.assertStrongPassword(dto.password);
    const exists = await this.users.exists({ where: { email: dto.email } });
    if (exists) {
      throw new ConflictException('Email is already registered');
    }
    const user = this.users.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      phoneNumber: dto.phoneNumber ?? null,
      userRole,
      passwordHash: await bcrypt.hash(dto.password, 10),
    });
    const saved = await this.users.save(user);
    return this.findOne(saved.userId);
  }

  async findOne(userId: number) {
    const user = await this.users.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException(`User ${userId} not found`);
    }
    return user;
  }

  async findAll(query: PaginationQueryDto) {
    const [data, total] = await this.users.findAndCount({
      order: { userId: 'ASC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return { data, page: query.page, limit: query.limit, total };
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const user = await this.findOne(userId);
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.phoneNumber !== undefined) user.phoneNumber = dto.phoneNumber;
    if (dto.password !== undefined) {
      this.assertStrongPassword(dto.password);
      await this.users.update(userId, { passwordHash: await bcrypt.hash(dto.password, 10) });
    }
    await this.users.update(userId, {
      firstName: user.firstName,
      lastName: user.lastName,
      phoneNumber: user.phoneNumber,
    });
    return this.findOne(userId);
  }
}
