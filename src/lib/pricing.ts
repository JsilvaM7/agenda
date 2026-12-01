/** Pricing configuration for confirmed bookings (R$ 0,20 per booking). */
export const BOOKING_PRICE_CENTS = 20;

export const BOOKING_PRICE_FORMATTED = formatBRLFromCents(BOOKING_PRICE_CENTS);

/** Calculates the total billing amount in cents for a number of bookings. */
export function calculateBookingsAmountCents(bookingCount: number): number {
  return bookingCount * BOOKING_PRICE_CENTS;
}

/** Formats an integer amount in cents as Brazilian Real (e.g., 20 -> "R$ 0,20"). */
export function formatBRLFromCents(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}
