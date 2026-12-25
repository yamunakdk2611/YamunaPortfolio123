import Carousel from '@/components/ui/Carousel';
import Reveal from '@/components/ui/Reveal';
import ServiceCard from '@/features/about/components/ServiceCard';
import SectionHead from '@/components/ui/SectionHead';
import { section } from '@/features/site/config';

const SERVICES = [
  {
    title: 'Frontend Engineering',
    tags: ['React', 'Next.js', 'Tailwind CSS'],
    description:
      'I transform designs and requirements into responsive, production-ready interfaces, using modern technologies and reusable components to create consistent, clean, and maintainable experiences across devices.',
    lightImage: '/03-ui-ux-design.png',
    darkImage: '/03-ui-ux-design.svg',
    imageAlt:
      'A mobile interface wireframe surrounded by UI components and design elements.',
  },

  // {
  //   title: 'API development & integration',
  //   tags: ['REST API', 'API Integration'],
  //   description:
  //     'I create and integrate REST APIs with structured responses, authentication, validation, CRUD operations, and error handling to connect frontend applications with backend services.',
  //   image: '/service-illustration.svg',
  //   imageAlt:
  //     'An API integration illustration showing communication between a web application and backend services.',
  // },
  {
    title: 'System Integration ',
    tags: ['APIs', 'Integration', 'Cloud'],
    description:
      'I connect APIs, databases, third-party services, and existing systems, then configure and deploy applications for reliable, production-ready performance.',
    lightImage: '/04-backend-api-database.png',
    darkImage: '/04-backend-api-database.svg',
    imageAlt:
      'A database connected to API code, cloud storage, and application interfaces.',
  },
  {
    title: 'Digital Product Develop',
    tags: ['Product Development', 'UI/UX', 'Scalability'],
    description:
      'I turn ideas and requirements into functional digital products that solve real problems, focusing on usability, performance, scalability, and maintainability.',
    lightImage: '/02-digital-product-development.png',
    darkImage: '/02-digital-product-development.svg',
    imageAlt:
      'A digital product shown on a smartphone with analytics charts and interface controls.',
  },

  {
    title: 'Full Stack development',
    tags: ['MERN', 'APIs', 'Databases'],
    description:
      'I build responsive, production-ready interfaces, connect APIs with backend services, and ensure features work smoothly with clean, maintainable code.',
    lightImage: '/01-full-stack-development.png',
    darkImage: '/01-full-stack-development.svg',
    imageAlt:
      'A laptop displaying a web application connected to a database, API, and security tools.',
  },
];

// export default function ServicesSection() {
//   const sec = section('services');
//   const singleService = SERVICES.length === 1;

//   return (
//     <section className="pt-[clamp(3.5rem,7vw,6rem)]" id={sec.id}>
//       <SectionHead sec={sec} />
//       <Reveal className="grid grid-cols-1 justify-items-center gap-6 md:grid-cols-2 lg:grid-cols-3">
//         {SERVICES.map((service) => (
//           <div
//             key={service.title}
//             className={singleService ? 'md:col-span-2 lg:col-span-3' : undefined}>
//             <ServiceCard {...service} />
//           </div>
//         ))}
//       </Reveal>
//     </section>
//   );
// }
export default function ServicesSection() {
  const sec = section('services');

  return (
    <section
      className="pt-[clamp(3.5rem,7vw,6rem)] max-[639px]:[&_h2]:text-[1.75rem] max-[639px]:[&_h2]:leading-[1.2] max-[639px]:[&_h2]:mt-3"
      id={sec.id}>
      <SectionHead sec={sec} />
      <Reveal>
        <Carousel label="Services">
          {SERVICES.map((service) => (
            <ServiceCard key={service.title} {...service} />
          ))}
        </Carousel>
      </Reveal>
    </section>
  );
}
