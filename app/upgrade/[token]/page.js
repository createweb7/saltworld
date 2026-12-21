import { TopNav, SiteFooter } from '@/components/site/shell';
import UpgradeClient from './UpgradeClient';

// Guest's combo upgrade page, reached from the WhatsApp offer
// (lib/combo-upgrade.js). Private: one link per booking, never indexed.
export const metadata = {
  title: 'Make it a combo',
  robots: { index: false, follow: false },
};

export default async function UpgradePage({ params }) {
  const { token } = await params;
  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />
      <main className="pt-24 md:pt-32 pb-20">
        <UpgradeClient token={token} />
      </main>
      <SiteFooter />
    </div>
  );
}
