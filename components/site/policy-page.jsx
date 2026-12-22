import Link from 'next/link';
import { TopNav, SiteFooter } from '@/components/site/shell';
import { BUSINESS } from '@/lib/business';

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Shared layout for the terms, privacy and refund pages. */
export default function PolicyPage({ title, intro, groups }) {
  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />
      <main className="pt-28 md:pt-36 pb-16 md:pb-24">
        <div className="max-w-[760px] mx-auto px-5 md:px-8">
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Policies</div>
          <div className="mt-3 font-serif text-[38px] md:text-[56px] leading-[1.05] tracking-tight text-balance"><h1>{title}</h1></div>
          {intro && <p className="mt-5 text-[16px] leading-8 text-muted-foreground">{intro}</p>}

          {groups.map((g, gi) => {
            const Heading = g.title ? 'h3' : 'h2';
            return (
              <section key={g.title || gi} className="mt-12">
                {g.title && <div className="font-serif text-[28px] md:text-[34px] leading-tight tracking-tight"><h2>{g.title}</h2></div>}
                {g.list && (
                  <ul className="mt-5 rounded-2xl border border-border bg-card p-5 md:p-6 space-y-3 list-disc pl-9 md:pl-10 text-[15px] leading-7">
                    {g.list.map((x) => <li key={x}>{x}</li>)}
                  </ul>
                )}
                {g.sections?.map((s) => (
                  <div key={s.h} id={slug(s.h)} className="mt-8 scroll-mt-24">
                    <div className="text-[17px] md:text-[18px] font-semibold tracking-tight"><Heading>{s.h}</Heading></div>
                    {s.p.map((p) => <p key={p.slice(0, 60)} className="mt-3 text-[15px] leading-7 text-muted-foreground break-words">{p}</p>)}
                  </div>
                ))}
              </section>
            );
          })}

          <div className="mt-14 pt-6 border-t border-border text-[13.5px] leading-6 text-muted-foreground">
            <p>{BUSINESS.legalName} · {BUSINESS.addressLines.join(', ')}</p>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {[['Terms & Conditions', '/terms-and-conditions'], ['Privacy Policy', '/privacy-policy'], ['Refund Policy', '/refund-policy'], ['Contact', '/contact']].map(([l, h]) => (
                <Link key={h} href={h} className="underline underline-offset-2 hover:text-foreground">{l}</Link>
              ))}
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
