import Marquee from '@/components/layout/Marquee';

import HeroSection from '@/features/hero/components/HeroSection';
import AboutSection from '@/features/about/components/AboutSection';
import ServicesSection from '@/features/about/components/ServicesSection';
import ProjectsSection from '@/features/projects/components/ProjectsSection';
import StackSection from '@/features/stack/components/StackSection';
import ResumeSection from '@/features/resume/components/ResumeSection';
import AchievementsSection from '@/features/achievements/components/AchievementsSection';
import ContactSection from '@/features/contact/components/ContactSection';

import { getPortfolioContent } from '@/features/portfolio/server/service';
import { MARQUEE } from '@/features/site/config';

export default async function HomePage() {
  const content = await getPortfolioContent();

  console.log(
    '[HomePage] Achievements:',
    content.achievements.length,
    content.achievements.map((item) => item.title),
  );

  return (
    <>
      {/* Hero */}
      <HeroSection cvUrl={content.cvUrl} profile={content.profile} />

      {/* Marquee */}
      <Marquee items={MARQUEE} />

      {/* Projects */}
      <ProjectsSection />

      {/* About */}
      <AboutSection
        about={content.about}
        cvUrl={content.cvUrl}
        profile={content.profile}
      />

      {/* Services */}
      <ServicesSection />

      {/* Skills / Technology Stack */}
      <StackSection stack={content.stack} />

      {/* Experience and Education */}
      <ResumeSection experience={content.experience} education={content.education} />

      {/* Achievements */}
      <AchievementsSection achievements={content.achievements} />

      {/* Contact */}
      <ContactSection profile={content.profile} />
    </>
  );
}
