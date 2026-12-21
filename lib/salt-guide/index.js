import { CONDITIONS } from './conditions';
import { GUIDES } from './guides';

// The old site's salt-therapy pages, served at their old root addresses by
// app/[legacySlug]/page.js (no redirect hop, so search rankings carry over).

const conditionPages = CONDITIONS.map((c) => ({ ...c, group: 'condition' }));
// Pages marked `hidden` are kept in code but not served or linked.
const shown = GUIDES.filter((g) => !g.hidden);
export const SALT_GUIDE_PAGES = [...conditionPages, ...shown];

const BY_SLUG = new Map(SALT_GUIDE_PAGES.map((p) => [p.slug, p]));
export const saltGuidePage = (slug) => BY_SLUG.get(slug) || null;

export const CONDITION_LINKS = CONDITIONS.map((c) => ({ href: `/${c.slug}`, label: c.name, icon: c.icon }));
export const GUIDE_LINKS = shown.filter((g) => g.group === 'guide').map((g) => ({ href: `/${g.slug}`, label: g.name }));
export const COMPANY_LINKS = shown.filter((g) => g.group === 'company').map((g) => ({ href: `/${g.slug}`, label: g.name }));

// Cards for the "Salt therapy guide" section on /salt-therapy.
const BLURBS = {
  'how-salt-therapy-work': 'How fine, dry salt reaches your airways and skin.',
  session: 'What happens, from check-in to your warm drink after.',
  evolution: 'From the salt mines of Wieliczka to today’s salt rooms.',
  'clinical-studies': '16 research papers on salt therapy and inhaled salt.',
  'halite-yoga-salt-room-yoga': 'Gentle yoga and breathing practice in the salt room.',
  childcare: 'A salt cave full of toys, for children from 6 months.',
  'quit-smoking': 'Help your lungs along as they recover from smoking.',
  media: 'Salt World in newspapers, magazines and on TV.',
};
export const GUIDE_CARDS = shown
  .filter((g) => BLURBS[g.slug])
  .map((g) => ({ href: `/${g.slug}`, title: g.name, body: BLURBS[g.slug], img: g.hero.img, alt: g.hero.alt }));
