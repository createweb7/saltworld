import { CONDITIONS } from './conditions';
import { GUIDES } from './guides';

// The old site's salt-therapy pages, served at their old root addresses by
// app/[legacySlug]/page.js (no redirect hop, so search rankings carry over).

const conditionPages = CONDITIONS.map((c) => ({ ...c, group: 'condition' }));
export const SALT_GUIDE_PAGES = [...conditionPages, ...GUIDES];

const BY_SLUG = new Map(SALT_GUIDE_PAGES.map((p) => [p.slug, p]));
export const saltGuidePage = (slug) => BY_SLUG.get(slug) || null;

export const CONDITION_LINKS = CONDITIONS.map((c) => ({ href: `/${c.slug}`, label: c.name, icon: c.icon }));
export const GUIDE_LINKS = GUIDES.filter((g) => g.group === 'guide').map((g) => ({ href: `/${g.slug}`, label: g.name }));
export const COMPANY_LINKS = GUIDES.filter((g) => g.group === 'company').map((g) => ({ href: `/${g.slug}`, label: g.name }));
