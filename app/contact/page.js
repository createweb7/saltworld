import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { TopNav, SiteFooter } from '@/components/site/shell';
import ContactForm from '@/components/site/contact-form';
import { BUSINESS, MAPS_URL } from '@/lib/business';
import { siteUrl } from '@/lib/site-url';
import { withLegacySeo } from '@/lib/legacy-seo';

export const metadata = withLegacySeo('/contact', {
  title: 'Contact',
  description: `Call, WhatsApp or visit Salt World in HSR Layout, Bengaluru. Phone ${BUSINESS.phone}. Open daily, 8 AM to 8 PM.`,
  alternates: { canonical: siteUrl('/contact') },
});

const WAYS = [
  { icon: MessageCircle, label: 'WhatsApp', value: BUSINESS.phone, note: 'Questions, offers and help with a booking', href: `${BUSINESS.whatsapp}?text=${encodeURIComponent('Hi! I have a question about Salt World.')}`, external: true },
  { icon: Phone, label: 'Call', value: BUSINESS.phone, note: BUSINESS.hours, href: BUSINESS.phoneHref },
  { icon: Mail, label: 'Email', value: BUSINESS.email, note: 'Orders, invoices and partnerships', href: `mailto:${BUSINESS.email}` },
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'HealthAndBeautyBusiness',
  name: 'Salt World',
  legalName: BUSINESS.legalName,
  url: siteUrl('/'),
  telephone: BUSINESS.phone,
  email: BUSINESS.email,
  address: { '@type': 'PostalAddress', streetAddress: BUSINESS.addressLines.slice(0, 2).join(', '), addressLocality: 'Bengaluru', addressRegion: 'Karnataka', postalCode: '560102', addressCountry: 'IN' },
  openingHours: 'Mo-Su 08:00-20:00',
  sameAs: [BUSINESS.instagram],
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TopNav transparentHero={false} />
      <main className="pt-28 md:pt-36 pb-16 md:pb-24">
        <div className="max-w-[1080px] mx-auto px-5 md:px-8">
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Contact</div>
          <div className="mt-3 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-tight text-balance"><h1>Talk to us, or drop in.</h1></div>
          <p className="mt-4 text-[16px] leading-8 text-muted-foreground max-w-[560px]">WhatsApp is the quickest way to reach the team.</p>

          <div className="mt-10 grid md:grid-cols-3 gap-4">
            {WAYS.map((w) => (
              <a key={w.label} href={w.href} {...(w.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                className="group rounded-2xl border border-border bg-card p-6 hover:border-foreground/30 transition-colors">
                <w.icon className="h-5 w-5 text-brand" />
                <div className="mt-4 text-[13px] font-semibold text-muted-foreground"><h2>{w.label}</h2></div>
                <div className="mt-1 text-[18px] font-semibold tracking-tight break-words">{w.value}</div>
                <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">{w.note}</p>
              </a>
            ))}
          </div>

          <div className="mt-4 grid md:grid-cols-[1fr_1.6fr] rounded-2xl border border-border bg-card overflow-hidden">
            <div className="p-6 md:p-8">
              <MapPin className="h-5 w-5 text-brand" />
              <div className="mt-4 font-serif text-[28px] leading-tight tracking-tight"><h2>Find us</h2></div>
              <address className="not-italic mt-3 text-[15px] leading-7 text-muted-foreground">
                {BUSINESS.addressLines.map((l) => <span key={l} className="block">{l}</span>)}
              </address>
              <p className="mt-3 flex items-center gap-2 text-[14px] text-muted-foreground"><Clock className="h-4 w-4" /> {BUSINESS.hours}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={MAPS_URL} target="_blank" rel="noreferrer" className="h-11 px-5 rounded-full border border-border text-[14px] font-semibold inline-flex items-center gap-1.5 hover:bg-muted">Get directions <ArrowUpRight className="h-4 w-4" /></a>
                <Link href="/book" className="h-11 px-5 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover">Book a session <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>
            <iframe title="Map showing Salt World in HSR Layout, Bengaluru" loading="lazy" className="w-full h-[300px] md:h-full md:min-h-[380px] border-0"
              src="https://www.google.com/maps?q=Salt+World+HSR+Layout+Bengaluru&output=embed" />
          </div>

          <section id="enquiry" className="mt-4 rounded-2xl border border-border bg-card p-6 md:p-8 grid lg:grid-cols-[1fr_1.9fr] gap-8 scroll-mt-24">
            <div>
              <div className="font-serif text-[28px] md:text-[34px] leading-tight tracking-tight"><h2>Send us a message</h2></div>
              <p className="mt-3 text-[15px] leading-7 text-muted-foreground">Please fill in every field. Coming in today? Call or WhatsApp us instead.</p>
            </div>
            <ContactForm />
          </section>

          <p className="mt-8 text-[14.5px] text-muted-foreground">
            Looking for a quick answer? See the <Link href="/common-questions" className="text-foreground underline underline-offset-2">common questions</Link>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
