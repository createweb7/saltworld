// Salt World runs in India, but Vercel's servers run in UTC. Any date/time
// formatted on the server without an explicit timeZone (account pages, the
// booking confirmation page, emails, WhatsApp texts…) came out in UTC —
// a 9:00 AM booking showed as 3:30 AM. This makes India time the default
// for toLocaleString / toLocaleDateString / toLocaleTimeString and
// Intl.DateTimeFormat on the server; code that passes its own timeZone is
// unchanged. Loaded once from instrumentation.js.
export const IST = 'Asia/Kolkata';

export function installIstDefault() {
  if (globalThis.__swIstDefault) return;
  globalThis.__swIstDefault = true;
  const withTz = (opts) => (opts && opts.timeZone ? opts : { ...(opts || {}), timeZone: IST });
  for (const m of ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']) {
    const orig = Date.prototype[m];
    // eslint-disable-next-line no-extend-native
    Date.prototype[m] = function (locales, opts) { return orig.call(this, locales, withTz(opts)); };
  }
  const OrigDTF = Intl.DateTimeFormat;
  function DateTimeFormat(locales, opts) { return new OrigDTF(locales, withTz(opts)); }
  DateTimeFormat.prototype = OrigDTF.prototype;
  DateTimeFormat.supportedLocalesOf = OrigDTF.supportedLocalesOf.bind(OrigDTF);
  Intl.DateTimeFormat = DateTimeFormat;
}
