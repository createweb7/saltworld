import { siteUrl } from '@/lib/site-url';

// The page itself is a client component, so its search details live here.
export const metadata = {
  title: 'Wellness Gift Cards & Experiences',
  description: 'Gift a Salt World experience in Bengaluru: float, salt cave, sauna, ice plunge and red light. Pick a design, add a note and send it as an instant e-gift card.',
  alternates: { canonical: siteUrl('/gifts') },
};

export default function GiftsLayout({ children }) {
  return children;
}
