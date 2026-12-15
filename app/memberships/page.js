import { Check } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { loadActivePlans as loadPlans } from '@/lib/membership-plans';
import { PlanCard } from '@/components/site/plan-card';
import { redirect } from 'next/navigation';
import { getCurrentCustomer } from '@/lib/customer-auth';
import { hasBookedBefore } from '@/lib/membership-eligibility';
import { MembershipLocked } from '@/components/site/membership-locked';

export const metadata = {
  title: 'Memberships · Salt World',
  description: 'Unlimited plans and session packs across our five master therapies.',
};

// Plans are shown only to signed-in guests who have booked at least once.
export const dynamic = 'force-dynamic';

export default async function MembershipsIndex() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect('/account/login?next=/memberships');
  if (!(await hasBookedBefore(customer))) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav transparentHero={false} />
        <MembershipLocked name={customer.name} />
        <SiteFooter />
      </div>
    );
  }

  const plans = await loadPlans();
  const unlimited = plans.filter((p) => p.type === 'unlimited');
  const sessions  = plans.filter((p) => p.type === 'sessions');

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />

      <section className="pt-32 md:pt-36 pb-10">
        <div className="max-w-[1080px] mx-auto px-5 md:px-8 text-center">
          <div className="text-[10.5px] uppercase tracking-[0.24em] font-semibold text-muted-foreground">Memberships</div>
          <h1 className="mt-3 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-tight text-balance">Commit to <em className="italic font-normal">the practice.</em></h1>
          <p className="mt-4 text-[16px] leading-8 text-muted-foreground max-w-[600px] mx-auto">Unlimited access plans and session packages built around your favourite therapies. Freeze anytime, gift a friend, upgrade whenever you’re ready.</p>
        </div>
      </section>

      {unlimited.length > 0 && (
        <section className="py-6">
          <div className="max-w-[1080px] mx-auto px-5 md:px-8">
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold mb-4">Unlimited plans</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {unlimited.map((p, i) => <PlanCard key={p.id} p={p} highlight={i === 2} />)}
            </div>
          </div>
        </section>
      )}

      {sessions.length > 0 && (
        <section className="py-10 md:py-14">
          <div className="max-w-[1080px] mx-auto px-5 md:px-8">
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold mb-4">Session packages</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {sessions.map((p) => <PlanCard key={p.id} p={p} />)}
            </div>
          </div>
        </section>
      )}

      <section className="py-14 border-t border-border">
        <div className="max-w-[720px] mx-auto px-5 md:px-8">
          <h2 className="font-serif text-[26px] tracking-tight leading-tight">What you get with every plan</h2>
          <ul className="mt-5 space-y-3 text-[14.5px] leading-7">
            <li className="flex items-start gap-3"><Check className="h-4 w-4 mt-1 text-brand shrink-0" /> Freeze once per period at no cost — travel, injury, whatever life brings.</li>
            <li className="flex items-start gap-3"><Check className="h-4 w-4 mt-1 text-brand shrink-0" /> Book online or from the app; sessions auto-apply.</li>
            <li className="flex items-start gap-3"><Check className="h-4 w-4 mt-1 text-brand shrink-0" /> Giftable — hand a plan to someone you love.</li>
            <li className="flex items-start gap-3"><Check className="h-4 w-4 mt-1 text-brand shrink-0" /> Invoices, ledger, and remaining sessions in your account portal.</li>
          </ul>
        </div>
      </section>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
