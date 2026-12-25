import Reveal from '@/components/ui/Reveal';
import { ArrowIcon } from '@/components/ui/Icons';
import UploadedImage from '@/components/ui/UploadedImage';
import SectionHead from '@/components/ui/SectionHead';
import { section } from '@/features/site/config';
import type { Achievement } from '@/features/portfolio/types';
import { isImageSource, safeUrl } from '@/lib/utils';
import { EmptyState } from '@/components/ui/RequestState';

function isPdfSource(url: string) {
  return /\.pdf(?:$|[?#])/i.test(url);
}

export default function AchievementsSection({
  achievements,
}: {
  achievements: Achievement[];
}) {
  const sec = section('achievements');

  return (
    <section className="pt-[clamp(3.5rem,7vw,6rem)]" id={sec.id}>
      <SectionHead sec={sec} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
        {achievements.length ? (
          achievements.map((achievement, index) => {
            const imageSource = [achievement.image, achievement.url]
              .map(safeUrl)
              .find((url) => url !== '#' && isImageSource(url) && !isPdfSource(url));
            const pdfSource = [achievement.image, achievement.url]
              .map(safeUrl)
              .find((url) => url !== '#' && isPdfSource(url));
            const certificateUrl =
              [achievement.url, achievement.image]
                .filter(Boolean)
                .map(safeUrl)
                .find((url) => url !== '#') || '';
            const metadata = [achievement.issuer, achievement.when].filter(Boolean);

            return (
              <Reveal
                as="article"
                className={`group relative flex min-h-[300px] flex-col overflow-hidden rounded-[26px] border border-[color:var(--line)] bg-[color:var(--card)] p-6 transition-colors hover:border-[color-mix(in_srgb,var(--g2)_55%,var(--line))] sm:p-7 ${achievements.length % 2 === 1 && index === achievements.length - 1 ? 'sm:col-span-2' : ''}`}
                key={achievement.id}>
                <h3 className="font-[family-name:var(--display)] text-[1.4rem] leading-[1.2] font-bold sm:text-2xl">
                  {achievement.title}
                </h3>

                {metadata.length ? (
                  <ul
                    className="mt-1 flex flex-wrap gap-1"
                    aria-label="Certification details">
                    {metadata.map((item) => (
                      <li
                        key={item}
                        className="rounded-full border border-[color:var(--line)] px-2 py-1 text-xs text-[color:var(--muted)]">
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {achievement.description ? (
                  <p className="mt-3 max-w-[72ch] text-[0.97rem] leading-relaxed text-[color:var(--muted)]">
                    {achievement.description}
                  </p>
                ) : null}

                <div className="relative -mx-6 -mb-6 mt-6 min-h-[120px] flex-1 overflow-hidden bg-[color:var(--bg)] sm:-mx-7 sm:-mb-7">
                  {imageSource ? (
                    <UploadedImage
                      className="object-cover"
                      src={imageSource}
                      alt=""
                      sizes={
                        achievements.length % 2 === 1 && index === achievements.length - 1
                          ? '(max-width: 1240px) 100vw, 1176px'
                          : '(max-width: 639px) 100vw, (max-width: 1240px) 50vw, 580px'
                      }
                    />
                  ) : pdfSource ? (
                    <iframe
                      className="absolute inset-0 size-full border-0 bg-white"
                      src={pdfSource}
                      title={`${achievement.title} certificate preview`}
                      loading="lazy"
                    />
                  ) : (
                    <span
                      className="absolute -right-2 -bottom-8 font-[family-name:var(--display)] text-[6rem] leading-none font-bold tracking-[-0.08em] text-[color-mix(in_srgb,var(--g2)_22%,transparent)] sm:text-[7rem]"
                      aria-hidden="true">
                      {(achievement.issuer || achievement.title)
                        .slice(0, 3)
                        .toUpperCase()}
                    </span>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                  {/* <span className="absolute top-4 left-4 rounded-full border border-white/20 bg-black/45 px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-white backdrop-blur-sm"></span> */}
                  {certificateUrl && certificateUrl !== '#' ? (
                    <a
                      className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white/90 backdrop-blur-md transition hover:border-white/35 hover:bg-white/20 sm:bottom-4 sm:left-4"
                      href={certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View certificate for ${achievement.title} in a new tab`}>
                      View Certificate
                      <span className="text-[10px] opacity-70">
                        <ArrowIcon />
                      </span>
                    </a>
                  ) : null}
                </div>
              </Reveal>
            );
          })
        ) : (
          <EmptyState>No achievements have been published yet.</EmptyState>
        )}
      </div>
    </section>
  );
}
