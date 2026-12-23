import { unstable_cache } from 'next/cache';
import { readAbout, readCollection, readCvUrl, readHeroProfile } from './repository';
import type { PortfolioContent } from '../types';

const PORTFOLIO_CACHE_SECONDS = 2_592_000;
const PORTFOLIO_CACHE_TAG = 'portfolio-content';

/** Public content, published items only. */
const getCachedPortfolioContent = unstable_cache(async () => {
  const [profile, about, stack, experience, education, achievements] = await Promise.all([
    readHeroProfile(),
    readAbout(),
    readCollection('stack'),
    readCollection('experience', { publishedOnly: true }),
    readCollection('education', { publishedOnly: true }),
    readCollection('achievements', { publishedOnly: true }),
  ]);
  return {
    profile,
    about,
    stack: stack.filter((group) => group.name.trim() && Array.isArray(group.items)),
    experience,
    education,
    achievements,
  };
}, ['portfolio-content'], {
  revalidate: PORTFOLIO_CACHE_SECONDS,
  tags: [PORTFOLIO_CACHE_TAG],
});

export async function getPortfolioContent(): Promise<PortfolioContent> {
  const [content, cvUrl] = await Promise.all([
    getCachedPortfolioContent(),
    readCvUrl(),
  ]);

  return { ...content, cvUrl };
}
