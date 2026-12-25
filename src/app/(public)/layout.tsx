import type { ReactNode } from 'react';
import Background from '@/components/layout/Background';
import Cursor from '@/components/layout/Cursor';
import CustomizePanel from '@/components/layout/CustomizePanel';
import Footer from '@/components/layout/Footer';
import Intro from '@/components/layout/Intro';
import Nav from '@/components/layout/Nav';
import ScrollUI from '@/components/layout/ScrollUI';
import Toast from '@/components/ui/Toast';
import { SiteSettingsProvider } from '@/features/site/components/SiteSettingsProvider';
import { SECTIONS } from '@/features/site/config';
import { getPublicProfile } from '@/features/portfolio/server/service';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const profile = await getPublicProfile();
  return (
    <SiteSettingsProvider>
      <a className="absolute -left-[999px] top-2 z-[900] rounded-full bg-[color:var(--g2)] px-3.5 py-2 text-[color:var(--on-grad)] focus:left-2" href="#main">
        Skip to content
      </a>
      <Background />
      <Cursor />
      <Intro />
      <ScrollUI />
      <div className="relative z-[1] mx-auto max-w-[1240px] px-[clamp(16px,3vw,32px)] pt-3.5">
        <Nav sections={SECTIONS} />
        <main id="main">{children}</main>
        <Footer profile={profile} />
      </div>
      <Toast />
      <CustomizePanel />
    </SiteSettingsProvider>
  );
}
