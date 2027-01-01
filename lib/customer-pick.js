// When one phone number (or email) matches several customer records — the old
// site's import made a record per booking / order — sign-in must open the one
// that holds the customer's things, not whichever the database returns first.
//
// Order: has a membership (active or frozen) → signed in most recently →
// most bookings → has wallet balance → oldest record. Pure, for tests.
export function pickBestCustomer(rows, { subsByCustomer = {}, bookingsByCustomer = {} } = {}) {
  const list = (rows || []).filter(Boolean);
  if (list.length <= 1) return list[0] || null;
  const t = (v) => (v ? new Date(v).getTime() || 0 : 0);
  const score = (r) => [
    subsByCustomer[r.id] ? 1 : 0,
    t(r.last_login_at),
    Number(bookingsByCustomer[r.id]) || 0,
    Number(r.wallet_balance) > 0 ? 1 : 0,
    -t(r.created_at),
  ];
  return [...list].sort((a, b) => {
    const sa = score(a); const sb = score(b);
    for (let i = 0; i < sa.length; i += 1) if (sa[i] !== sb[i]) return sb[i] - sa[i];
    return String(a.id).localeCompare(String(b.id));
  })[0];
}

// Loads what pickBestCustomer needs for these rows and returns the best one.
export async function chooseCustomerRow(supabase, rows) {
  const list = (rows || []).filter(Boolean);
  if (list.length <= 1) return list[0] || null;
  const ids = list.map((r) => r.id);
  const [{ data: subs }, { data: books }] = await Promise.all([
    supabase.from('member_subscriptions').select('customer_id').in('customer_id', ids).in('status', ['active', 'frozen']),
    supabase.from('bookings').select('customer_id').in('customer_id', ids).limit(5000),
  ]);
  const subsByCustomer = {};
  for (const s of subs || []) subsByCustomer[s.customer_id] = true;
  const bookingsByCustomer = {};
  for (const b of books || []) bookingsByCustomer[b.customer_id] = (bookingsByCustomer[b.customer_id] || 0) + 1;
  return pickBestCustomer(list, { subsByCustomer, bookingsByCustomer });
}
