import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';

import UploadedImage from '@/components/ui/UploadedImage';
import { PASTELS } from '@/features/site/config';
import { isImageSource, safeUrl } from '@/lib/utils';
import ecommerceShowcase from '@/portfolio/ecommerce-platform-showcase.png';
import genaiShowcase from '@/portfolio/genai-platform-showcase.png';
import newsPortalShowcase from '@/portfolio/news-portal-showcase-v2.png';
import quickchatShowcase from '@/portfolio/quickchat-showcase-panels.png';
import studentShowcase from '@/portfolio/student-management-showcase.png';
import tripzoShowcase from '@/portfolio/tripzo-showcase-posters.png';

import type { Project } from '../types';

/**
 * Showcase artwork, keyed by the uploaded cover it replaces. Uploading a different cover
 * in the admin panel changes the key, so the new upload is shown instead.
 */
const SHOWCASES: Record<string, StaticImageData> = {
  '/uploads/20d5919c-9f63-4c57-a538-8f2827392e02.png': tripzoShowcase,
  '/uploads/10c6c4c7-a17a-41e3-832b-37e842e6a538.png': newsPortalShowcase,
  '/uploads/83599e2f-b4e2-42ee-b4c0-30252398611b.png': ecommerceShowcase,
  '/uploads/b91627fc-2c4b-4fbd-8a26-b8590cdf4da4.png': studentShowcase,
  '/uploads/b9d71864-23e5-455e-a8a0-1d8b5e26719f.png': genaiShowcase,
  '/uploads/0785e54f-f1f7-46ba-ae98-64573aaaf14a.png': quickchatShowcase,
};

const LINK_CLASS =
  'inline-flex items-center rounded-full border border-[color:var(--line-strong)] px-4 py-1.5 font-[family-name:var(--display)] text-[0.85rem] font-medium text-[color:var(--text)] no-underline transition hover:border-[color:var(--g2)]';

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {children}
    </svg>
  );
}

function Art() {
  return (
    <Svg>
      <rect
        className="fill-white opacity-70"
        x="52"
        y="96"
        width="132"
        height="236"
        rx="26"
      />
      <rect className="fill-white" x="118" y="76" width="156" height="256" rx="28" />
      <circle
        className="fill-[color-mix(in_srgb,var(--c1)_68%,#5b3a8c)]"
        cx="196"
        cy="128"
        r="22"
      />
      <rect
        className="fill-[color-mix(in_srgb,var(--c1)_78%,#000)]"
        x="146"
        y="168"
        width="100"
        height="10"
        rx="5"
      />
      <rect
        className="fill-[color-mix(in_srgb,var(--c1)_78%,#000)]"
        x="158"
        y="188"
        width="76"
        height="8"
        rx="4"
      />
      <rect
        className="fill-[color-mix(in_srgb,var(--c1)_68%,#5b3a8c)]"
        x="146"
        y="238"
        width="18"
        height="46"
        rx="6"
      />
      <rect
        className="fill-[color-mix(in_srgb,var(--c1)_78%,#000)]"
        x="172"
        y="222"
        width="18"
        height="62"
        rx="6"
      />
      <rect
        className="fill-[color-mix(in_srgb,var(--c1)_68%,#5b3a8c)]"
        x="198"
        y="250"
        width="18"
        height="34"
        rx="6"
      />
      <rect
        className="fill-[color-mix(in_srgb,var(--c1)_78%,#000)]"
        x="224"
        y="232"
        width="18"
        height="52"
        rx="6"
      />
      <rect
        className="fill-white opacity-40"
        x="250"
        y="120"
        width="104"
        height="190"
        rx="24"
      />
      <circle
        className="fill-[color-mix(in_srgb,var(--c1)_68%,#5b3a8c)]"
        cx="278"
        cy="152"
        r="8"
      />
      <rect className="fill-white" x="268" y="180" width="66" height="9" rx="4.5" />
      <rect className="fill-white" x="268" y="200" width="48" height="9" rx="4.5" />
    </Svg>
  );
}

type ProjectCardProps = {
  project: Project;
  index: number;
};

export default function ProjectCard({ project, index }: ProjectCardProps) {
  const showcase = SHOWCASES[project.image];
  const alt = `${project.title} project preview`;
  const imageClass =
    'absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]';

  const detailsUrl = project.slug ? `/projects/${encodeURIComponent(project.slug)}` : '';

  return (
    <article
      data-cursor-hover
      className="group flex h-full flex-col rounded-[24px] border border-[color:var(--line)] bg-[color:var(--card)] p-4 text-[color:var(--text)] transition-colors duration-300 hover:border-[color:var(--line-strong)] sm:p-6"
      style={{ '--c1': PASTELS[index % PASTELS.length] } as CSSProperties}>
      <div className="relative aspect-[1.88] lg:aspect-[1.95] xl:aspect-[1.845] overflow-hidden rounded-[16px] bg-[var(--c1)] [&>svg]:absolute [&>svg]:size-full">
        {showcase ? (
          <Image
            src={showcase}
            alt={alt}
            fill
            placeholder="blur"
            sizes="(max-width: 639px) 85vw, (max-width: 1023px) 76vw, 540px"
            className={imageClass}
          />
        ) : isImageSource(project.image) ? (
          <UploadedImage
            src={project.image}
            alt={alt}
            sizes="(max-width: 639px) 85vw, (max-width: 1023px) 76vw, 540px"
            className={imageClass}
          />
        ) : (
          <Art />
        )}
      </div>

      <h3 className="mt-5 mb-0 font-[family-name:var(--display)] text-[1.275rem] leading-[1.25] font-bold tracking-[-0.01em] sm:text-[1.425rem]">
        {project.title}
      </h3>

      {project.tags.length > 0 ? (
        <ul className="mt-4 flex list-none flex-wrap gap-1.5 p-0 sm:gap-2">
          {project.tags.map((tag) => (
            <li
              className="rounded-full bg-[color:var(--muted-surface)] px-2.5 py-0.5 text-[0.9125rem] sm:px-3 text-[color:var(--muted)]"
              key={tag}>
              {tag}
            </li>
          ))}
        </ul>
      ) : null}

      {project.description ? (
        <p className="mt-4 mb-0 line-clamp-4 sm:line-clamp-3 text-[1.0125rem] leading-normal text-[color:var(--muted)]">
          {project.description}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        {detailsUrl ? (
          <Link className={LINK_CLASS} href={detailsUrl}>
            Details
          </Link>
        ) : null}

        {project.demo ? (
          <a
            className="inline-flex items-center gap-2 rounded-full border border-transparent bg-gradient-to-r from-[color:var(--g1)] to-[color:var(--g2)] px-4 py-1.5 font-[family-name:var(--display)] text-[0.85rem] font-semibold text-[color:var(--on-grad)] no-underline transition hover:brightness-110"
            href={safeUrl(project.demo)}
            target="_blank"
            rel="noopener noreferrer">
            Live
          </a>
        ) : null}

        {project.code ? (
          <a
            className={LINK_CLASS}
            href={safeUrl(project.code)}
            target="_blank"
            rel="noopener noreferrer">
            GitHub
          </a>
        ) : null}
      </div>
    </article>
  );
}
