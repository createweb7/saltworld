// Cancellation & reschedule policy. Customers must tick "I have read and
// agree" on the booking confirm step before paying; the booking API refuses
// customer bookings without it and stores when it was accepted.
// Bump POLICY_VERSION whenever the wording changes.
export const POLICY_VERSION = '2026-12-12';

export const BOOKING_POLICY = [
  'All sales are final and non-refundable.',
  'Reschedule up to 48 hours before your session. For high fever, periods or other health reasons, reschedule up to 3 hours before.',
  'Reschedule requests outside these windows count as a session availed.',
  'Cancellations for unavoidable reasons received 3+ hours before the session get a credit note valid for one year.',
  'A cancelled session can be re-availed on weekdays only (not weekends or public holidays).',
];
