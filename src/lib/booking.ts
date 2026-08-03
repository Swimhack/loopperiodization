export const BOOKING_LINKS = {
  coaching: "https://booking.loopperiodization.com/coaching",
  massage: "https://booking.loopperiodization.com/massage",
  consultation: "https://booking.loopperiodization.com/consultation",
} as const;

export type BookingService = keyof typeof BOOKING_LINKS;
