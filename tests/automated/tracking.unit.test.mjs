import test from 'node:test';
import assert from 'node:assert/strict';
import { isLiveHost, isWhatsappChatLink } from '../../lib/tracking.js';

test('tags run on the live domain only', () => {
  for (const h of ['saltworld.in', 'www.saltworld.in']) assert.ok(isLiveHost(h), h);
  for (const h of ['saltworld.vercel.app', 'localhost', 'notsaltworld.in', '', undefined]) assert.ok(!isLiveHost(h), String(h));
});

test('only chats with Salt World count as WhatsApp enquiries', () => {
  for (const u of ['https://wa.me/917687878793', 'https://wa.me/917687878793?text=Hi', 'https://api.whatsapp.com/send?phone=917687878793']) assert.ok(isWhatsappChatLink(u), u);
  for (const u of ['https://wa.me/?text=Join', 'https://saltworld.in/', '', null]) assert.ok(!isWhatsappChatLink(u), String(u));
});
