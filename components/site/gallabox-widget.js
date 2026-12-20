'use client';

import { useEffect, useState } from 'react';
import { trackWhatsappClick } from '@/lib/tracking';

// Gallabox WhatsApp chat widget, with the same setup as the old saltworld.in.
// Gallabox adds one `.gb-waw` element to <body> and has no unmount, so it is
// loaded once and then shown or hidden as pages with the chat button come and go
// (styles in globals.css).

const URL = 'https://waw.gallabox.com';
const LOAD_DELAY_MS = 2500; // let the page itself load first

let ready = false;
let requested = false;

// Clear of the sticky booking bar on phones.
const bottomMargin = () => (window.innerWidth < 768 ? 92 : 20);

function load() {
  if (requested) return;
  requested = true;
  window.gbwawc = {
    url: URL,
    options: {
      waId: '+91 7687878793',
      siteName: 'Salt World',
      siteTag: 'How can we help you?',
      siteLogo: `${window.location.origin}/brand/chat-logo.png`,
      widgetPosition: 'RIGHT',
      widgetPositionMarginX: 12,
      widgetPositionMarginY: bottomMargin(),
      triggerMessage: '',
      welcomeMessage: 'Welcome to Salt World!',
      brandColor: '#25D366',
      messageText: 'I am looking for',
      replyOptions: ['price for Float Experience?', 'price for Salt Cave Experience?', 'appointment'],
    },
    // Fires when the visitor taps a reply option or "Start chat".
    onInteract: () => trackWhatsappClick(),
  };
  const script = document.createElement('script');
  script.async = true;
  script.src = `${URL}/whatsapp-widget.min.js`;
  document.body.appendChild(script);
}

/** Shows the widget while mounted. Returns true once it is on screen. */
export function useGallaboxWidget() {
  const [isReady, setIsReady] = useState(ready);

  useEffect(() => {
    document.documentElement.dataset.waChat = 'on';

    const onMessage = (e) => {
      if (e.origin !== URL || e.data?.src !== 'gb.whatsapp.widget' || e.data.fn !== 'ready') return;
      document.getElementById('gb-waw-iframe')?.setAttribute('title', 'WhatsApp chat with Salt World');
      ready = true;
      setIsReady(true);
    };
    const onResize = () => {
      if (!window.gbwawc?.options) return;
      window.gbwawc.options.widgetPositionMarginY = bottomMargin();
      const frame = document.getElementById('gb-waw-iframe');
      if (frame) frame.style.bottom = `${bottomMargin()}px`;
    };
    window.addEventListener('message', onMessage);
    window.addEventListener('resize', onResize);
    const timer = setTimeout(load, LOAD_DELAY_MS);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      window.removeEventListener('resize', onResize);
      window.gbwawc?.closeWidget?.();
      delete document.documentElement.dataset.waChat;
    };
  }, []);

  return isReady;
}
