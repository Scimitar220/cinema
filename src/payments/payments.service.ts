import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { Payment, Reservation } from '../entities';
import { PaymentStatus, ReservationStatus, UserRole } from '../common/enums';
import { AuthUser } from '../auth/decorators/current-user.decorator';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    @InjectRepository(Reservation) private readonly reservations: Repository<Reservation>,
  ) {}

  private isStaffOrAdmin(user: AuthUser) {
    return user.role === UserRole.ADMIN || user.role === UserRole.STAFF;
  }

  private generateReference() {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `TXN-${date}-${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  async create(user: AuthUser, dto: CreatePaymentDto) {
    const reservation = await this.reservations.findOne({
      where: { reservationId: dto.reservationId },
      relations: { payment: true },
    });
    if (!reservation) {
      throw new NotFoundException(`Reservation ${dto.reservationId} not found`);
    }
    if (reservation.userId !== user.userId) {
      throw new ForbiddenException('You can only pay for your own reservations');
    }
    if (reservation.reservationStatus !== ReservationStatus.PENDING) {
      throw new ConflictException(`Reservation is ${reservation.reservationStatus} and cannot be paid`);
    }
    const existing = reservation.payment;
    if (existing && existing.paymentStatus !== PaymentStatus.FAILED) {
      throw new ConflictException(`A ${existing.paymentStatus} payment already exists for this reservation`);
    }
    if (existing) {
      await this.payments.update(existing.paymentId, {
        amount: reservation.totalAmount,
        paymentMethod: dto.paymentMethod,
        paymentStatus: PaymentStatus.PENDING,
        transactionReference: this.generateReference(),
        paidAt: null,
      });
      return this.findOne(user, existing.paymentId);
    }
    const saved = await this.payments.save(
      this.payments.create({
        reservationId: reservation.reservationId,
        amount: reservation.totalAmount,
        paymentMethod: dto.paymentMethod,
        paymentStatus: PaymentStatus.PENDING,
        transactionReference: this.generateReference(),
        paidAt: null,
      }),
    );
    return this.findOne(user, saved.paymentId);
  }

  async findAll(user: AuthUser, query: PaymentQueryDto) {
    const qb = this.payments.createQueryBuilder('payment').innerJoinAndSelect('payment.reservation', 'reservation');
    if (!this.isStaffOrAdmin(user)) {
      qb.andWhere('reservation.userId = :userId', { userId: user.userId });
    }
    if (query.paymentStatus) {
      qb.andWhere('payment.paymentStatus = :status', { status: query.paymentStatus });
    }
    const [data, total] = await qb
      .orderBy('payment.paymentId', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return { data, page: query.page, limit: query.limit, total };
  }

  async findOne(user: AuthUser, paymentId: number) {
    const payment = await this.payments.findOne({ where: { paymentId }, relations: { reservation: true } });
    if (!payment) {
      throw new NotFoundException(`Payment ${paymentId} not found`);
    }
    if (!this.isStaffOrAdmin(user) && payment.reservation.userId !== user.userId) {
      throw new ForbiddenException('You can only view your own payments');
    }
    return payment;
  }

  async verify(user: AuthUser, paymentId: number, dto: VerifyPaymentDto) {
    const payment = await this.findOne(user, paymentId);
    if (payment.paymentStatus !== PaymentStatus.PENDING) {
      throw new ConflictException(`Payment is already ${payment.paymentStatus}`);
    }
    if (
      dto.transactionReference &&
      (await this.payments.exists({ where: { transactionReference: dto.transactionReference, paymentId: Not(paymentId) } }))
    ) {
      throw new ConflictException('transactionReference is already used by another payment');
    }
    await this.dataSource.transaction(async (manager) => {
      if (dto.paymentStatus === PaymentStatus.PAID) {
        await manager.getRepository(Payment).update(paymentId, {
          paymentStatus: PaymentStatus.PAID,
          paidAt: new Date(),
          transactionReference: dto.transactionReference ?? payment.transactionReference,
        });
        await manager
          .getRepository(Reservation)
          .update(payment.reservationId, { reservationStatus: ReservationStatus.CONFIRMED });
      } else {
        await manager.getRepository(Payment).update(paymentId, { paymentStatus: PaymentStatus.FAILED });
      }
    });
    return this.findOne(user, paymentId);
  }
}
