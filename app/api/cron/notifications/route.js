// Scheduled customer reminders (lib/reminders.js): 12-hour booking reminders
// and wallet-credit expiry reminders. Called every 30 min by the GitHub
// Actions workflow .github/workflows/notification-reminders.yml (Vercel's own
// cron is once a day on the Hobby plan — too coarse for a 12-hour reminder).
// Authenticated with CRON_SECRET as a Bearer token. ?dryRun=1 lists what
// would be sent without sending or marking anything.
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const dryRun = new URL(req.url).searchParams.get('dryRun') === '1';
  const { runBookingReminders, runWalletExpiryReminders } = await import('@/lib/reminders');
  const out = { ok: true, dryRun };
  try { out.bookingReminders = await runBookingReminders({ dryRun }); }
  catch (e) { out.ok = false; out.bookingRemindersError = String(e?.message || e); }
  try { out.walletExpiryReminders = await runWalletExpiryReminders({ dryRun }); }
  catch (e) { out.ok = false; out.walletExpiryRemindersError = String(e?.message || e); }
  return NextResponse.json(out, { status: out.ok ? 200 : 500 });
}
