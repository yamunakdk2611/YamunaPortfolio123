import Carousel from '@/components/ui/Carousel';
import { EmptyState } from '@/components/ui/RequestState';
import Reveal from '@/components/ui/Reveal';
import SectionHead from '@/components/ui/SectionHead';
import { section } from '@/features/site/config';

import { listProjects } from '../server/repository';
import ProjectCard from './ProjectCard';

export default async function ProjectsSection() {
  const sec = section('work');
  const projects = await listProjects({ publishedOnly: true });

  return (
    <section className="pt-[clamp(3.5rem,7vw,6rem)] max-[639px]:pt-8" id={sec.id}>
      <SectionHead sec={sec} />

      {projects.length > 0 ? (
        <Reveal>
          <Carousel label="Projects" id="projects">
            {projects.map((project, index) => (
              <ProjectCard key={project.id} project={project} index={index} />
            ))}
          </Carousel>
        </Reveal>
      ) : (
        <EmptyState>Projects will appear here as they are published.</EmptyState>
      )}
    </section>
  );
}
