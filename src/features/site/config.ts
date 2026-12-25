import type { SectionConfig, SiteSettings } from './types';

/** Identity and copy that is not stored in the database. */
export const SITE = {
  name: 'Yamuna Khadka',
  role: 'Full Stack Developer',
  chip: "Let's meet!",
  specialization: 'Full Stack Developer',
  location: 'Kathmandu, Nepal',
  intro:
    'I design interfaces, build APIs and shape databases, then ship them as complete web apps.',
  email: 'yamunakdk7@gmail.com',
  phone: '',
  github: 'https://github.com/yamunakdk17',
  linkedin: 'https://www.linkedin.com/in/yamuna-khadka-299602373/',
  instagram: '',
  available: '',
  introWord: 'hello',
  description:
    'Yamuna Khadka is a Full Stack Developer from Kathmandu, Nepal, building practical frontend, backend, and MERN stack projects.',
} as const;

export const DEFAULT_SETTINGS: SiteSettings = {
  look: { g1: '#ecc0cc', g2: '#c9bcf2', theme: 'dark' },
  features: {
    intro: true,
    particles: true,
    aurora: true,
    cursor: false,
    progress: true,
    themeToggle: true,
    toTop: true,
  },
};

export const SECTIONS: SectionConfig[] = [
  {
    id: 'work',
    nav: true,
    label: 'Project',
    kicker: 'Project',
    title: "Projects I've {built}, start to finish.",
    lead: "From the first screen to the last query. Here are a few I'm proud of.",
  },
  {
    id: 'about',
    nav: true,
    label: 'About Me',
    kicker: 'About me',
    title: 'Turning ideas into {working software}.',
    lead: '',
  },
  {
    id: 'services',
    nav: true,
    label: 'Services',
    kicker: 'Services',
    title: 'Turning ideas into {working software}.',
    lead: '',
  },

  {
    id: 'stack',
    nav: true,
    label: 'Tech Stack',
    kicker: 'Tech stack',
    title: 'The tools I reach for {every day}.',
    lead: 'From the browser to the server and the database behind it.',
  },
  {
    id: 'resume',
    nav: true,
    label: 'My Journey',
    kicker: 'Resume',
    title: 'Education and {experience}.',
    lead: '',
  },
  {
    id: 'achievements',
    nav: true,
    label: 'Achievements',
    kicker: 'Achievements',
    title: 'Certifications and {milestones}.',
    lead: 'Things that back up the work.',
  },
  {
    id: 'contact',
    nav: true,
    label: 'Contact',
    kicker: 'Contact',
    title: "Let's build something {together}.",
    lead: "Have a project in mind, a role to talk about, or just want to say hello? Send a message and I'll get back to you as soon as I can.",
  },
];

export const section = (id: SectionConfig['id']) =>
  SECTIONS.find((item) => item.id === id)!;

export const sectionSlug = (id: SectionConfig['id']) => {
  if (id === 'work') return 'project';
  if (id === 'about') return 'about-me';
  if (id === 'stack') return 'tech-stack';
  return id;
};

export const sectionFromSlug = (slug: string) =>
  SECTIONS.find((item) => sectionSlug(item.id) === slug);

export const MARQUEE = [
  'React',
  'Node.js',
  'Express',
  'MySQL',
  'REST APIs',
  'Tailwind CSS',
  'JavaScript',
  'Git',
  'Docker',
];

export const STACK_LABELS: [string, string] = ['What people see', 'What makes it work'];

export const PASTELS = ['#f8cdb0', '#d4c8f4', '#f4c6d6', '#c5e4d6', '#bfd7f1', '#f3e0a8'];
