import Link from 'next/link';

import { safeUrl } from '@/lib/utils';
import type { Project } from '../types';
import ProjectGallery from './ProjectGallery';

export default function ProjectDetailsPage({ project }: { project: Project }) {
  const images = project.images ?? [];

  return (
    <section className="min-h-[60vh] pt-[clamp(3.5rem,7vw,6rem)]">
      <Link
        className="mb-[18px] inline-flex rounded-full px-1.5 py-3.5 font-[family-name:var(--display)] font-semibold text-[color:var(--muted)] no-underline transition-colors hover:text-[color:var(--text)]"
        href="/project">
        ← Back to projects
      </Link>

      <article className="overflow-hidden rounded-[28px] border border-[color:var(--line)] bg-[color:var(--card)] p-[clamp(1.2rem,3vw,2.2rem)]">
        <div className="pb-1">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[color:var(--line-strong)] bg-[color-mix(in_srgb,var(--card)_60%,transparent)] px-4 py-[7px] font-[family-name:var(--display)] text-sm font-medium">
            Project
          </span>

          <h1 className="my-[18px] break-words bg-gradient-to-r from-[color:var(--g1)] to-[color:var(--g2)] bg-clip-text font-[family-name:var(--display)] text-[clamp(2rem,4vw,3.4rem)] leading-[1.15] font-bold text-transparent">
            {project.title}
          </h1>

          {project.description ? (
            <p className="max-w-[75ch] whitespace-pre-line text-[color:var(--muted)]">
              {project.description}
            </p>
          ) : null}

          {project.tags.length > 0 ? (
            <ul className="mt-[22px] flex list-none flex-wrap gap-2 p-0">
              {project.tags.map((tag) => (
                <li
                  className="rounded-full bg-[color:var(--muted-surface)] px-[18px] py-[7px] font-[family-name:var(--display)] text-[0.9rem] font-medium text-[color:var(--text)]"
                  key={tag}>
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-8">
            <ProjectGallery
              images={images.slice(1)}
              title={project.title}
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {project.demo ? (
              <a
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[color:var(--g1)] to-[color:var(--g2)] px-7 py-3.5 font-[family-name:var(--display)] font-semibold text-[color:var(--on-grad)] no-underline transition hover:-translate-y-px"
                href={safeUrl(project.demo)}
                target="_blank"
                rel="noopener noreferrer">
                Live project ↗
              </a>
            ) : null}

            {project.code ? (
              <a
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--line-strong)] bg-[color-mix(in_srgb,var(--card)_60%,transparent)] px-7 py-3.5 font-[family-name:var(--display)] font-semibold text-[color:var(--text)] no-underline transition hover:border-[color:var(--g2)]"
                href={safeUrl(project.code)}
                target="_blank"
                rel="noopener noreferrer">
                GitHub
              </a>
            ) : null}
          </div>
        </div>
      </article>
    </section>
  );
}
