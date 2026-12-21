import { OUTCOMES } from '@/lib/outcomes';
import { siteUrl } from '@/lib/site-url';
import { ADDRESS } from '@/lib/business';
import floatPage from '@/lib/landing-pages/sensory-deprivation-tank';
import saltPage from '@/lib/landing-pages/salt-therapy';
import saunaPage from '@/lib/landing-pages/far-infrared-sauna';
import icePage from '@/lib/landing-pages/ice-cold-plunge';
import lightPage from '@/lib/landing-pages/red-light-therapy';
import contrastPage from '@/lib/landing-pages/contrast-therapy';
import { CONDITIONS } from '@/lib/salt-guide/conditions';
import { GUIDES } from '@/lib/salt-guide/guides';

// Plain summary of the site for AI assistants (https://llmstxt.org).
// Prices are left to the pricing page so this can't go out of date.
export const dynamic = 'force-static';

const THERAPIES = [
  ['Float therapy', floatPage], ['Salt cave therapy', saltPage], ['Far infrared sauna', saunaPage],
  ['Ice cold plunge', icePage], ['Red light therapy', lightPage], ['Hot and cold contrast therapy', contrastPage],
];

const link = (name, path, note) => `- [${name}](${siteUrl(path)})${note ? `: ${note}` : ''}`;

export function GET() {
  const body = `# Salt World

> Salt World is a wellness centre in HSR Layout, Bengaluru, India, offering float therapy, a salt cave, far infrared sauna, ice cold plunge, red light therapy and hot and cold contrast therapy. Sessions can be booked online, solo or as a couple.

- Address: ${ADDRESS}
- Hours: open daily, 8 AM to 8 PM
- Phone and WhatsApp: +91 76878 78793
- Email: info@saltworld.in

## Therapies

${THERAPIES.map(([name, page]) => link(name, `/${page.slug}`, page.seo.description)).join('\n')}
${link('Couple float', '/couple-float', 'Float therapy for two in a shared tank.')}

## Salt therapy guide

${GUIDES.filter((g) => g.group === 'guide').map((g) => link(g.name, `/${g.slug}`, g.seo.description)).join('\n')}

## Salt therapy and common conditions

Salt therapy is offered as a complementary wellness session, alongside medical care, not instead of it.

${CONDITIONS.map((c) => link(c.name, `/${c.slug}`)).join('\n')}

## Book and prices

${link('Pricing', '/pricing', 'Current prices for single therapies and combination packages, solo and couple.')}
${link('Book a session', '/book', 'Choose a therapy, date and time, and pay online.')}
${link('Gift cards and experiences', '/gifts', 'Send a Salt World experience as an e-gift card.')}

## Find a therapy by goal

${OUTCOMES.map((o) => link(o.title, `/outcomes/${o.slug}`)).join('\n')}

## Optional

${link('Common questions', '/common-questions')}
${link('Salt World in the media', '/media', 'Press coverage.')}
${link('Open a salt room', '/open-salt-cave-salt-therapy-business', 'Turnkey salt rooms for businesses and homes.')}
${link('Contact', '/contact')}
${link('Shop', '/products', 'Himalayan salt lamps, pink salt and bath salts.')}
${link('Blog', '/journal', 'Articles on salt therapy, floating, breathing and sleep.')}
${link('Sitemap', '/sitemap.xml')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
