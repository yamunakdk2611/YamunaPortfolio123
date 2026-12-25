import {
  DownloadIcon,
  GithubIcon,
  GridIcon,
  InstagramIcon,
  LinkedinIcon,
  MailIcon,
} from '@/components/ui/Icons';

import UploadedImage from '@/components/ui/UploadedImage';
import { initials, lum, safeUrl } from '@/lib/utils';
import type { HeroProfile } from '@/features/portfolio/types';

type HeroSectionProps = {
  cvUrl?: string;
  profile: HeroProfile;
};

const ADMIN_DEFAULT_NAME = '#ffffff';
const ADMIN_DEFAULT_ROLE = '#d9b3c9';

function themeColor(custom: string, adminDefault: string, themeToken: string): string {
  const value = (custom || '').trim().toLowerCase();

  if (!/^#[0-9a-f]{6}$/.test(value) || value === adminDefault) {
    return themeToken;
  }

  const brightness = lum(value);
  const readableOnDark = brightness >= 0.45;
  const readableOnLight = brightness <= 0.55;

  if (readableOnDark && readableOnLight) return value;
  if (readableOnDark) return `light-dark(${themeToken}, ${value})`;
  if (readableOnLight) return `light-dark(${value}, ${themeToken})`;

  return themeToken;
}

export default function HeroSection({ cvUrl, profile }: HeroSectionProps) {
  const introduction =
    'I design interfaces, build APIs and shape databases, then ship them as complete web apps.';

  const socialLinks = [
    { href: profile.github, icon: <GithubIcon />, label: 'GitHub' },
    { href: profile.linkedin, icon: <LinkedinIcon />, label: 'LinkedIn' },
    { href: profile.instagram, icon: <InstagramIcon />, label: 'Instagram' },
    {
      href: profile.email ? `mailto:${profile.email}` : '',
      icon: <MailIcon />,
      label: 'Email',
    },
  ].filter((link) => link.href);

  const nameColor = themeColor(profile.nameColor, ADMIN_DEFAULT_NAME, 'var(--text)');

  const roleColor = themeColor(profile.roleColor, ADMIN_DEFAULT_ROLE, 'var(--g1)');

  const buttonBase =
    'group inline-flex min-h-12 items-center justify-center gap-3 rounded-full px-5 py-3 text-sm font-semibold whitespace-nowrap transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--g2)] sm:min-h-13 sm:px-6 sm:text-base';

  const buttonIcon = 'inline-flex size-5 shrink-0 [&>svg]:size-full sm:size-6';

  return (
    <section
      id="home"
      className="
        relative flex min-h-[calc(100svh-4rem)] items-start
        px-4 pt-3 pb-10
        max-[639px]:min-h-0 max-[639px]:pb-5
        sm:items-center sm:px-7 sm:py-10
        md:px-10 md:py-12
        lg:px-14 lg:py-14
        xl:px-16
      ">
      <div className="mx-auto w-full max-w-7xl">
        {/* Profile image and details */}
        <div
          className="
            flex flex-col items-start gap-5
            sm:flex-row sm:items-center sm:gap-3
            md:gap-5
          ">
          {/* Avatar */}
          <div className="relative w-fit shrink-0">
            <div
              aria-hidden="true"
              className="
                absolute inset-0 -z-10 scale-125 rounded-full
                bg-gradient-to-br from-[#f4b8c9]/40 to-[#b8a4f0]/40
                blur-2xl
              "
            />

            <div
              className="
                rounded-full
                bg-gradient-to-br from-[#f4b8c9] via-[#d9b3c9] to-[#b8a4f0]
                p-[3px]
                shadow-[0_0_35px_rgba(184,164,240,0.4)]
              ">
              <div
                className="
                  relative flex size-24 items-center justify-center overflow-hidden
                  rounded-full border-4 border-[color:var(--bg)]
                  bg-[color:var(--card)]
                  sm:size-28
                  md:size-32
                  lg:size-36
                ">
                {profile.imageUrl ? (
                  <UploadedImage
                    src={profile.imageUrl}
                    alt={profile.name || 'Profile'}
                    sizes="144px"
                    priority
                    className="object-cover"
                  />
                ) : (
                  <span
                    className="
                      bg-gradient-to-r from-[#f4b8c9] to-[#b8a4f0]
                      bg-clip-text text-3xl font-semibold text-transparent
                      sm:text-4xl
                    ">
                    {initials(profile.name || 'Profile')}
                  </span>
                )}
              </div>
            </div>

            <span
              className="
                absolute bottom-1.5 right-1.5 flex size-4
                items-center justify-center rounded-full
                bg-[color:var(--bg)]
                sm:bottom-2 sm:right-2
              ">
              <span className="relative flex size-2.5">
                <span
                  className="
                    absolute inline-flex h-full w-full animate-ping
                    rounded-full bg-emerald-400 opacity-60
                  "
                />
                <span
                  className="
                    relative inline-flex size-2.5 rounded-full
                    bg-emerald-400
                  "
                />
              </span>
            </span>
          </div>

          {/* Profile information */}
          <div className="flex flex-col items-start gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="
                  inline-flex items-center gap-2 rounded-full
                  border border-[color:var(--line-strong)]
                  bg-[color:var(--card)]
                  px-4 py-1.5
                  text-base text-[color:var(--text)]
                  backdrop-blur
                  sm:text-lg
                ">
                <span className="text-lg leading-none text-[color:var(--g1)]">+</span>
                Let&apos;s meet!
              </span>

              <span
                className="
                  text-xs font-semibold tracking-[0.16em]
                  text-[color:var(--g1)] uppercase
                  sm:text-sm
                ">
                Personal Portfolio
              </span>
            </div>

            <p
              className="
                flex flex-wrap items-center gap-x-2 gap-y-1
                text-base text-[color:var(--muted)]
                sm:text-lg
                md:text-xl
              ">
              <span className="text-[color:var(--text)]">{profile.specialization}</span>

              <span className="text-[color:var(--line-strong)]">•</span>

              <span>{profile.location}</span>
            </p>
          </div>
        </div>

        {/* Name and role */}
        <h1
          className="
            mt-7 break-words
            font-[family-name:var(--display)]
            text-[clamp(2rem,6.5vw,5rem)]
            leading-[1.05]
            font-bold tracking-tight
            sm:mt-6
            md:mt-7
          "
          aria-label={`${profile.name}, ${profile.role}`}>
          <span className="block" style={{ color: nameColor }}>
            {profile.name}
          </span>

          <span className="mt-1 block pb-1" style={{ color: roleColor }}>
            {profile.role}
          </span>
        </h1>

        {/* Divider */}
        <div
          className="
            mt-5 h-px w-full max-w-2xl
            bg-gradient-to-r from-[var(--g1)] via-[var(--g2)] to-transparent
            opacity-70
            sm:mt-4
          "
        />

        {/* Introduction */}
        <p
          className="
            mt-6 max-w-3xl
            text-base leading-8
            text-[color:var(--muted)]
            sm:mt-6 sm:text-lg sm:leading-9
            md:text-xl md:leading-10
          ">
          {introduction}
        </p>

        {/* Action buttons and social links */}
        <div className="mt-7 sm:mt-7 md:mt-8">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <a
              href="#work"
              className={`
                ${buttonBase}
                shrink-0
                bg-gradient-to-r from-[var(--g1)] to-[var(--g2)]
                text-[color:var(--on-grad)]
                shadow-[0_6px_16px_-8px_var(--g2)]
                hover:-translate-y-0.5
                no-underline
              `}>
              View My Work
              <span className={buttonIcon}>
                <GridIcon />
              </span>
            </a>

            {cvUrl ? (
              <a
                href="/api/cv/download"
                download={`${profile.name.trim().replace(/\s+/g, '-') || 'Portfolio'}-CV.pdf`}
                className={`
                  ${buttonBase}
                  border border-[color:var(--line-strong)]
                  bg-[color:var(--card)]
                  text-[color:var(--text)]
                  hover:-translate-y-0.5
                  hover:border-[color:var(--g2)]
                  no-underline
                `}>
                Download CV
                <span className={buttonIcon}>
                  <DownloadIcon />
                </span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className={`
                  ${buttonBase}
                  cursor-not-allowed
                  border border-[color:var(--line)]
                  bg-transparent
                  text-[color:var(--muted)]
                  opacity-60
                `}>
                Download CV
                <span className={buttonIcon}>
                  <DownloadIcon />
                </span>
              </button>
            )}
          </div>

          {/* Social icons */}
          {socialLinks.length > 0 && (
            <div
              className="
                mt-6 flex flex-wrap items-center gap-3
                sm:mt-6 sm:gap-4
              ">
              {socialLinks.map(({ href, icon, label }) => (
                <a
                  key={label}
                  href={safeUrl(href)}
                  aria-label={label}
                  {...(href.startsWith('mailto:')
                    ? {}
                    : {
                        target: '_blank',
                        rel: 'noopener noreferrer',
                      })}
                  className="
                    flex size-11 items-center justify-center rounded-full
                    border border-[color:var(--line-strong)]
                    bg-[color:var(--card)]
                    text-[color:var(--muted)]
                    transition-all duration-300
                    hover:-translate-y-0.5
                    hover:border-[color:var(--g2)]
                    hover:text-[color:var(--text)]
                    sm:size-12
                  ">
                  <span
                    className="
                      inline-flex size-5 [&>svg]:size-full
                      sm:size-6
                    ">
                    {icon}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
