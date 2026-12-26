import Link from 'next/link';
import type { CSSProperties } from 'react';

import UploadedImage from '@/components/ui/UploadedImage';
import { PASTELS } from '@/features/site/config';
import { isImageSource, safeUrl } from '@/lib/utils';

import type { Project } from '../types';

const LINK_CLASS =
  'inline-flex items-center rounded-full border border-[color:var(--line-strong)] px-4 py-1.5 font-[family-name:var(--display)] text-[0.85rem] font-medium text-[color:var(--text)] no-underline transition hover:border-[color:var(--g2)]';

type ProjectCardProps = {
  project: Project;
  index: number;
};

export default function ProjectCard({ project, index }: ProjectCardProps) {
  const detailsUrl = project.slug ? `/projects/${encodeURIComponent(project.slug)}` : '';

  return (
    <article
      data-cursor-hover
      className="group flex h-full flex-col rounded-[24px] border border-[color:var(--line)] bg-[color:var(--card)] p-4 text-[color:var(--text)] transition-colors duration-300 hover:border-[color:var(--line-strong)] sm:p-6"
      style={{ '--c1': PASTELS[index % PASTELS.length] } as CSSProperties}>
      <div className="relative aspect-[1.88] lg:aspect-[1.95] xl:aspect-[1.845] overflow-hidden rounded-[16px] bg-[var(--c1)]">
        {isImageSource(project.image) ? (
          <UploadedImage
            src={project.image}
            alt={`${project.title} project preview`}
            sizes="(max-width: 639px) 85vw, (max-width: 1023px) 76vw, 540px"
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : null}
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
