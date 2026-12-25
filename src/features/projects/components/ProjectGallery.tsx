'use client';

import { useEffect, useState } from 'react';

import UploadedImage from '@/components/ui/UploadedImage';

export default function ProjectGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [unavailable, setUnavailable] = useState<number[]>([]);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const projectImages = images
    .slice(0, 3)
    .map((src, index) => ({ src, number: index + 2 }))
    .filter(({ src }) => Boolean(src));

  useEffect(() => {
    if (previewIndex === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreviewIndex(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [previewIndex]);

  if (projectImages.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {projectImages.map(({ src, number }, index) => {
          const isUnavailable = unavailable.includes(index);

          return (
            <figure
              className="min-w-0 overflow-hidden rounded-[20px] border border-[color:var(--line)] bg-[color:var(--muted-surface)]"
              key={`${src}-${number}`}>
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden">
                {isUnavailable ? (
                  <div className="px-4 text-center text-sm text-[color:var(--muted)]">
                    Image {number} unavailable
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Preview ${title} image ${number}`}
                    onClick={() => setPreviewIndex(index)}
                    className="group relative h-full w-full cursor-zoom-in overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[color:var(--g2)]">
                    <UploadedImage
                      src={src}
                      alt={`${title} image ${number}`}
                      sizes="(max-width: 479px) 100vw, (max-width: 1023px) 50vw, 380px"
                      onError={() =>
                        setUnavailable((current) =>
                          current.includes(index) ? current : [...current, index],
                        )
                      }
                      className="object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-2 text-sm text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      Click to preview
                    </span>
                  </button>
                )}
              </div>
              <figcaption className="border-t border-[color:var(--line)] px-4 py-2.5 text-sm text-[color:var(--muted)]">
                Image {number}
              </figcaption>
            </figure>
          );
        })}
      </div>

      {previewIndex !== null && !unavailable.includes(previewIndex) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview of ${title} image ${projectImages[previewIndex].number}`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setPreviewIndex(null)}>
          <button
            type="button"
            aria-label="Close image preview"
            onClick={() => setPreviewIndex(null)}
            className="absolute top-4 right-4 rounded-full bg-white/15 px-4 py-2 text-2xl text-white hover:bg-white/25">
            ×
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={projectImages[previewIndex].src}
            alt={`${title} image ${projectImages[previewIndex].number} preview`}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] max-w-[95vw] rounded-xl object-contain"
          />
        </div>
      )}
    </>
  );
}
