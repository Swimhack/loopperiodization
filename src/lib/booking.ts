/**
 * Booking configuration.
 *
 * To go live: paste your real booking URLs below (Calendly, Square Appointments,
 * Acuity, etc.) and set BOOKING_ENABLED to true. Nothing else needs to change.
 */
export const BOOKING_ENABLED = false;

export const BOOKING_LINKS = {
  coaching: "",
  massage: "",
  consultation: "",
} as const;

export type BookingService = keyof typeof BOOKING_LINKS;

/** Human-readable service names used to pre-fill the contact form. */
export const BOOKING_SERVICE_LABELS: Record<BookingService, string> = {
  coaching: "Coaching",
  massage: "Massage Therapy",
  consultation: "Consultations",
};

export type BookingTarget =
  | { external: true; href: string }
  | { external: false; href: string };

/**
 * Where a "Book Now" button should send the visitor.
 * While booking isn't live, route to the contact page with the service pre-filled.
 */
export const getBookingTarget = (service: BookingService): BookingTarget => {
  const url = BOOKING_LINKS[service];
  if (BOOKING_ENABLED && url) {
    return { external: true, href: url };
  }
  return {
    external: false,
    href: `/contact?service=${encodeURIComponent(BOOKING_SERVICE_LABELS[service])}`,
  };
};
