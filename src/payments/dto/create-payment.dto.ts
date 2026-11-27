import { IsEnum, IsInt, Min } from 'class-validator';
import { PaymentMethod } from '../../common/enums';

export class CreatePaymentDto {
  @IsInt()
  @Min(1)
  reservationId: number;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;
}
