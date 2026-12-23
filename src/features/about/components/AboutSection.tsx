import { DownloadIcon } from '@/components/ui/Icons';
import Reveal from '@/components/ui/Reveal';
import SectionHead from '@/components/ui/SectionHead';
import { EmptyState } from '@/components/ui/RequestState';
import { SITE, section } from '@/features/site/config';
import type { About } from '@/features/portfolio/types';
import type { HeroProfile } from '@/features/portfolio/types';

export default function AboutSection({
  about,
  cvUrl,
  profile,
}: {
  about: About;
  cvUrl: string;
  profile: HeroProfile;
}) {
  const sec = section('about');
  const paragraphs = [about.description, about.additionalDescription].filter(Boolean);
  const name = profile.name || SITE.name;
  const role = profile.role || SITE.role;
  const email = profile.email || SITE.email;
  const location = profile.location || SITE.location;
  const rows: [string, string][] = [
    ['Name', name],
    ['Role', role],
    ['Email', email],
  ];
  if (SITE.phone) rows.push(['Phone', SITE.phone]);
  if (location) rows.push(['Location', location]);

  return (
    <section className="pt-[clamp(3.5rem,7vw,6rem)]" id={sec.id}>
      <SectionHead sec={{ ...sec, title: about.title || sec.title }} />
      <Reveal className="grid grid-cols-1 gap-[18px] lg:grid-cols-6">
        <div className="min-w-0 rounded-[28px] border border-[color:var(--line)] bg-[color:var(--card)] p-[clamp(1.4rem,3vw,2.2rem)] lg:col-span-4 [&>p]:mb-[1.1rem] [&>p:last-child]:mb-0">
          {paragraphs.length ? (
            paragraphs.map((text, index) => <p key={index}>{text}</p>)
          ) : (
            <EmptyState>About information has not been added yet.</EmptyState>
          )}
        </div>
        <div className="flex min-w-0 flex-col overflow-hidden rounded-[28px] border border-[color:var(--line)] bg-[color:var(--card)] lg:col-span-2">
          <ul className="m-0 list-none p-0 [&>li]:flex [&>li]:justify-between [&>li]:gap-3.5 [&>li]:border-t [&>li]:border-[color:var(--line)] [&>li]:px-6 [&>li]:py-4 [&>li:first-child]:border-t-0 [&>li]:text-[0.96rem] [&_span:first-child]:text-[color:var(--muted)] [&_b]:text-right [&_b]:font-medium [&_b]:[overflow-wrap:anywhere]">
            {rows.map(([label, value]) => (
              <li key={label}>
                <span>{label}</span>
                <b>{value}</b>
              </li>
            ))}
          </ul>
          {cvUrl ? (
            <a
              className="mx-5 mt-auto mb-5 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[color:var(--g1)] to-[color:var(--g2)] px-7 py-3.5 font-[family-name:var(--display)] font-semibold text-[color:var(--on-grad)] no-underline transition hover:-translate-y-px [&>svg]:size-4 [&>svg]:shrink-0"
              href="/api/cv/view"
              target="_blank"
              rel="noopener">
              View CV <DownloadIcon />
            </a>
          ) : null}
        </div>
      </Reveal>
    </section>
  );
}
