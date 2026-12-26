import Image from 'next/image';
import type { ReactEventHandler } from 'react';

type UploadedImageProps = {
  src: string;
  alt: string;
  /** Rendered width, as in the HTML `sizes` attribute. */
  sizes: string;
  className?: string;
  /** Load immediately instead of when scrolled near. */
  priority?: boolean;
  onError?: ReactEventHandler<HTMLImageElement>;
};

/**
 * Fills its positioned parent with an image managed from the admin panel. Files served by this
 * site are resized and compressed; external and inline sources are used as they are.
 */
export default function UploadedImage({ src, alt, sizes, className, priority, onError }: UploadedImageProps) {
  const local = src.startsWith('/') && !src.startsWith('//') && !src.includes('?');
  // The Workers image optimizer can only read static files, not images served from the database.
  const optimize = local && !(process.env.WORKERS_BUILD && src.startsWith('/api/images/'));

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      quality={90}
      priority={priority}
      unoptimized={!optimize}
      onError={onError}
      className={className}
    />
  );
}
