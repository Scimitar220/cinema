export enum UserRole {
  CUSTOMER = 'customer',
  STAFF = 'staff',
  ADMIN = 'admin',
}

export enum MovieStatus {
  NOW_SHOWING = 'Now Showing',
  COMING_SOON = 'Coming Soon',
  COMPLETED = 'Completed',
  INACTIVE = 'Inactive',
}

export enum SeatType {
  REGULAR = 'Regular',
  PREMIUM = 'Premium',
}

export enum ShowtimeStatus {
  SCHEDULED = 'Scheduled',
  CANCELLED = 'Cancelled',
  COMPLETED = 'Completed',
}

export enum ReservationStatus {
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  CANCELLED = 'Cancelled',
}

export enum PaymentMethod {
  GCASH = 'GCash',
  PAYMAYA = 'PayMaya',
  CARD = 'Card',
  CASH = 'Cash',
}

export enum PaymentStatus {
  PENDING = 'Pending',
  PAID = 'Paid',
  FAILED = 'Failed',
  CANCELLED = 'Cancelled',
}
