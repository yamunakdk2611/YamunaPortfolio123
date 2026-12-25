import Image from 'next/image';

export type ServiceCardProps = {
  title: string;
  description: string;
  tags: string[];
  lightImage: string;
  darkImage: string;
  imageAlt: string;
};

export default function ServiceCard({
  title,
  description,
  tags,
  lightImage,
  darkImage,
  imageAlt,
}: ServiceCardProps) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[24px] border border-black/10 bg-white text-[#1b1622] dark:border-white/10 dark:bg-[#16171b] dark:text-white">
      {/* Card Content */}
      <div className="flex flex-col items-start gap-4 p-4 sm:p-6 sm:pb-4">
        <h3 className="max-w-[40ch] font-[family-name:var(--display)] text-[1.475rem] leading-[1.2] font-semibold tracking-tight text-current sm:text-[1.725rem]">
          {title}
        </h3>

        <ul className="flex flex-wrap gap-1.5 sm:gap-2" aria-label="Service tags">
          {tags.map((tag) => (
            <li
              key={tag}
              className="rounded-full border border-black/20 px-2.5 py-0.5 text-[0.9125rem] sm:px-3 leading-5 text-current dark:border-white/20">
              {tag}
            </li>
          ))}
        </ul>

        <p className="max-w-[62ch] text-[1.0125rem] leading-normal text-[#747cb8] sm:text-[1.0625rem] sm:leading-normal dark:text-[#aeb8f0]">
          {description}
        </p>
      </div>

      {/* Card Images */}
      {/* The artwork is square: a 5:4 frame lets object-cover trim only its blank margins. */}
      <div className="relative mx-auto mt-auto mb-4 aspect-[5/4] h-44 min-[360px]:h-52 sm:mb-6 sm:h-76 lg:h-56 xl:h-76">
        {/* Light Mode Image */}
        <Image
          src={lightImage}
          alt={imageAlt}
          fill
          priority={false}
          sizes="380px"
          className="object-cover object-[center_40%] dark:hidden"
        />

        {/* Dark Mode Image */}
        <Image
          src={darkImage}
          alt={imageAlt}
          fill
          priority={false}
          sizes="380px"
          className="hidden object-cover object-[center_40%] dark:block"
        />
      </div>
    </article>
  );
}
