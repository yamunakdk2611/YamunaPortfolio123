'use client';

import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';

import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/Icons';

type CarouselProps = {
  label: string;
  id?: string;
  /** One slide per child. */
  children: ReactNode;
};

const DRAG_THRESHOLD = 6;
const SETTLE_MS = 160;

const ARROW_CLASS =
  'grid size-12 place-items-center rounded-full border border-[color:var(--line-strong)] bg-[color:var(--card)] text-[color:var(--text)] transition enabled:cursor-pointer enabled:hover:border-[color:var(--g2)] enabled:hover:bg-[color:var(--g2)] enabled:hover:text-[color:var(--on-grad)] disabled:opacity-35 [&>svg]:size-5';

/**
 * Horizontal slider built on native scrolling: touch and trackpad swipes come from the browser,
 * mouse dragging and the arrows are added here. Two slides plus a peek on desktop.
 */
export default function Carousel({ label, id, children }: CarouselProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0, lastX: 0, lastTime: 0, velocity: 0 });
  /** Where a running smooth scroll is heading, so quick repeated clicks add up. */
  const target = useRef<number | null>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  const [edges, setEdges] = useState({ start: true, end: false });

  const updateEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const start = track.scrollLeft <= 2;
    const end = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  }, []);

  /** Once scrolling has been idle for a moment, hand control back to CSS scroll snapping. */
  const settleSoon = useCallback(() => {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      target.current = null;
      if (trackRef.current && !drag.current.active) trackRef.current.style.scrollSnapType = '';
    }, SETTLE_MS);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(track);
    return () => {
      observer.disconnect();
      window.clearTimeout(settleTimer.current);
    };
  }, [updateEdges]);

  /** Scroll offset of every slide, limited to what the track can actually reach. */
  const stops = () => {
    const track = trackRef.current;
    if (!track) return [];
    const slides = Array.from(track.children) as HTMLElement[];
    const max = track.scrollWidth - track.clientWidth;
    return slides.map((slide) => Math.min(slide.offsetLeft - slides[0].offsetLeft, max));
  };

  const scrollTo = (left: number) => {
    const track = trackRef.current;
    if (!track) return;
    target.current = left;
    track.style.scrollSnapType = 'none';
    track.scrollTo({
      left,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    settleSoon();
  };

  const step = (direction: 1 | -1) => {
    const from = target.current ?? trackRef.current?.scrollLeft ?? 0;
    const next =
      direction === 1
        ? stops().find((stop) => stop > from + 4)
        : stops().findLast((stop) => stop < from - 4);
    if (next !== undefined) scrollTo(next);
  };

  const onPointerDown = (event: PointerEvent<HTMLUListElement>) => {
    drag.current.moved = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      startLeft: event.currentTarget.scrollLeft,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLUListElement>) => {
    const state = drag.current;
    if (!state.active) return;
    const track = event.currentTarget;
    // The button was released outside the track before the drag began.
    if (event.buttons === 0) {
      state.active = false;
      return;
    }
    const distance = event.clientX - state.startX;
    if (!state.moved) {
      if (Math.abs(distance) < DRAG_THRESHOLD) return;
      state.moved = true;
      target.current = null;
      track.setPointerCapture(event.pointerId);
      track.style.scrollSnapType = 'none';
    }
    const elapsed = event.timeStamp - state.lastTime;
    if (elapsed > 0) state.velocity = (event.clientX - state.lastX) / elapsed;
    state.lastX = event.clientX;
    state.lastTime = event.timeStamp;
    track.scrollTo({ left: state.startLeft - distance, behavior: 'instant' });
  };

  const onPointerEnd = (event: PointerEvent<HTMLUListElement>) => {
    const state = drag.current;
    if (!state.active) return;
    state.active = false;
    if (!state.moved) return;
    // Carry a flick forward, then rest on the closest slide.
    const velocity = event.timeStamp - state.lastTime < 80 ? state.velocity : 0;
    const projected = event.currentTarget.scrollLeft - velocity * 250;
    const closest = stops().reduce((best, stop) =>
      Math.abs(stop - projected) < Math.abs(best - projected) ? stop : best,
    );
    scrollTo(closest);
  };

  /** A drag that ends on a link must not open it. */
  const onClickCapture = (event: MouseEvent) => {
    if (!drag.current.moved) return;
    drag.current.moved = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const scrollable = !(edges.start && edges.end);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}>
      <ul
        ref={trackRef}
        id={id}
        tabIndex={0}
        aria-label={`${label} slides`}
        className={`relative m-0 flex list-none snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain p-0 [scrollbar-width:none] sm:gap-8 [&::-webkit-scrollbar]:hidden ${
          scrollable
            ? `cursor-grab select-none [--fade:1.25rem] active:cursor-grabbing lg:[--fade:3.5rem] ${
                edges.end
                  ? '[mask-image:linear-gradient(to_left,#000_calc(100%-var(--fade)),transparent)]'
                  : '[mask-image:linear-gradient(to_right,#000_calc(100%-var(--fade)),transparent)]'
              }`
            : ''
        }`}
        onScroll={() => {
          updateEdges();
          settleSoon();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        onDragStart={(event) => event.preventDefault()}>
        {Children.map(children, (child) => (
          // One shared minimum height keeps cards equal across every section that uses the slider.
          <li className="min-h-[570px] w-[88%] flex-none snap-start min-[360px]:min-h-[526px] sm:min-h-[584px] sm:w-[76%] lg:min-h-[520px] xl:min-h-[584px] lg:w-[calc((100%-7.5rem)/2)]">
            {child}
          </li>
        ))}
      </ul>

      {scrollable ? (
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            className={ARROW_CLASS}
            aria-label={`Previous: ${label}`}
            disabled={edges.start}
            onClick={() => step(-1)}>
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            className={ARROW_CLASS}
            aria-label={`Next: ${label}`}
            disabled={edges.end}
            onClick={() => step(1)}>
            <ChevronRightIcon />
          </button>
        </div>
      ) : null}
    </div>
  );
}
