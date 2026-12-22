// Booking messages fired from more than one place (customer + staff routes).
import { istDateOf } from '@/lib/reminders';

const HOUR = 3600e3;
const istTimeOf = (v) => new Date(new Date(v).getTime() + 5.5 * HOUR).toISOString().slice(11, 16);

/**
 * "Your booking is cancelled" email (+ ops copy). `b` from toBooking().
 * Not for unpaid holds that lapse or are dropped — those were never confirmed.
 */
export async function notifyCancelled(b, { refundInr = 0, held = null, cancelledBy = 'staff' } = {}) {
  if (!b) return [];
  const { emit, NOTIFY_EVENTS } = await import('@/lib/notifications');
  return emit(NOTIFY_EVENTS.BOOKING_CANCELLED, {
    to: { phone: b.contact?.phone, email: b.contact?.email, name: b.contact?.name },
    customerId: b.customerId, bookingId: b.id, branchId: b.branchId,
    context: {
      name: b.contact?.name || 'there', ref: b.ref,
      session: b.therapyLabel || b.outcomeLabel || 'Your session',
      date: b.startAt ? istDateOf(b.startAt) : b.slotDate,
      time: b.startAt ? istTimeOf(b.startAt) : b.slotTime,
      refundInr: Number(refundInr) || 0,
      heldReturned: !!held?.returned, heldCount: held?.returned || 0, heldUntil: held?.until || null,
      cancelledBy,
    },
  });
}

/**
 * "Your session time is at …" with the NEW time after a reschedule
 * (WhatsApp 'timestart' + email). Takes the booking as toBookingFull() returns
 * it. Only for confirmed bookings — an unpaid hold gets its confirmation once paid.
 */
export async function notifyRescheduled(b) {
  if (!b || b.status !== 'confirmed') return [];
  const { emit, NOTIFY_EVENTS } = await import('@/lib/notifications');
  return emit(NOTIFY_EVENTS.BOOKING_RESCHEDULED, {
    to: { phone: b.contact?.phone, email: b.contact?.email, name: b.contact?.name },
    customerId: b.customerId, bookingId: b.id, branchId: b.branchId,
    context: {
      name: b.contact?.name || 'there', ref: b.ref,
      session: b.outcomeLabel || b.therapyLabel || 'Your session',
      // The allocated start, which can differ from the requested time.
      date: b.startAt ? istDateOf(b.startAt) : b.slotDate,
      time: b.startAt ? istTimeOf(b.startAt) : b.slotTime,
    },
  });
}
