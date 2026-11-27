import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaymentStatus } from '../../common/enums';

export class VerifyPaymentDto {
  @IsIn([PaymentStatus.PAID, PaymentStatus.FAILED], { message: 'paymentStatus must be Paid or Failed' })
  paymentStatus: PaymentStatus.PAID | PaymentStatus.FAILED;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  transactionReference?: string;
}
