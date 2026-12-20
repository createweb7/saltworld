// Public Analytics injector — pulls the marketing tags configured in
// Admin → Settings → Analytics from /api/analytics-config and injects the
// appropriate <script> tags. No IDs → no scripts loaded (privacy by default).
// Loads on saltworld.in only, never on previews, localhost or admin screens.

'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { SALE_EVENT, flushSales, isLiveHost, isWhatsappChatLink, trackWhatsappClick } from '@/lib/tracking';

export default function Analytics() {
  const [cfg, setCfg] = useState(null);

  useEffect(() => {
    if (!isLiveHost(window.location.hostname) || window.location.pathname.startsWith('/admin')) return undefined;
    let cancelled = false;
    fetch('/api/analytics-config')
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => { if (!cancelled) setCfg(d || {}); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Sales and WhatsApp clicks. Wait for the tags to be ready (up to 8s, in
  // case one is blocked) so the first event isn't lost.
  useEffect(() => {
    if (!cfg) return undefined;
    const wantsGoogle = Boolean(cfg.gtmId || cfg.ga4Id || cfg.googleAdsId);
    const wantsMeta = Boolean(cfg.gtmId || cfg.metaPixelId);
    if (!wantsGoogle && !wantsMeta) return undefined;

    let ready = false;
    let tries = 0;
    const flush = () => { if (ready) flushSales({ ga4Id: cfg.ga4Id }); };
    const timer = setInterval(() => {
      tries += 1;
      if (((!wantsGoogle || window.google_tag_manager) && (!wantsMeta || window.fbq)) || tries >= 32) {
        clearInterval(timer);
        ready = true;
        flush();
      }
    }, 250);

    const onClick = (e) => {
      const link = e.target?.closest?.('a[href]');
      if (link && isWhatsappChatLink(link.href)) trackWhatsappClick();
    };
    window.addEventListener(SALE_EVENT, flush);
    document.addEventListener('click', onClick, true);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SALE_EVENT, flush);
      document.removeEventListener('click', onClick, true);
    };
  }, [cfg]);

  if (!cfg) return null;

  return (
    <>
      {/* Google Tag Manager */}
      {cfg.gtmId && (
        <>
          <Script id="gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${cfg.gtmId}');`}
          </Script>
          <noscript>
            <iframe src={`https://www.googletagmanager.com/ns.html?id=${cfg.gtmId}`} height="0" width="0" style={{ display: 'none', visibility: 'hidden' }} title="gtm" />
          </noscript>
        </>
      )}

      {/* Google Analytics 4 */}
      {cfg.ga4Id && (
        <>
          <Script strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${cfg.ga4Id}`} />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${cfg.ga4Id}');`}
          </Script>
        </>
      )}

      {/* Meta Pixel. Tag Manager may load a pixel of its own: start after it and
          use trackSingle, so neither pixel counts a page view twice. */}
      {cfg.metaPixelId && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`(function(){var id='${cfg.metaPixelId}',viaGtm=${cfg.gtmId ? 'true' : 'false'},tries=0;
function start(){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',id);fbq('trackSingle',id,'PageView');}
function wait(){if(!viaGtm||window.fbq||++tries>20)start();else setTimeout(wait,200);}
wait();})();`}
        </Script>
      )}

      {/* Google Ads conversion */}
      {cfg.googleAdsId && !cfg.ga4Id && (
        <>
          <Script strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${cfg.googleAdsId}`} />
          <Script id="gads-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${cfg.googleAdsId}');`}
          </Script>
        </>
      )}
      {cfg.googleAdsId && cfg.ga4Id && (
        <Script id="gads-init-additional" strategy="afterInteractive">
          {`gtag('config', '${cfg.googleAdsId}');`}
        </Script>
      )}

      {/* Microsoft Clarity */}
      {cfg.clarityId && (
        <Script id="clarity-init" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "${cfg.clarityId}");`}
        </Script>
      )}
    </>
  );
}
