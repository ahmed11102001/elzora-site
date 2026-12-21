"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

type CardCarouselProps = {
  /** One slide per photo, each filling its box. */
  slides: ReactNode[];
  /** Where a tap on a photo goes: the trip page (the same place as the card's title). */
  href: string;
  label: string;
  prevLabel: string;
  nextLabel: string;
  /** "Photo {n} of {total}", read out by screen readers when the photo changes. */
  position: string;
};

const arrow =
  "absolute top-1/2 z-20 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-surface/90 text-fg opacity-0 shadow-md backdrop-blur transition-opacity group-hover/card:opacity-100 hover:bg-surface focus-visible:opacity-100 [@media(hover:none)]:hidden";

// The photos of a trip card, swiped sideways (CSS scroll-snap, so touch, trackpad and keyboard-driven
// scrolling all work and nothing runs while the person is not touching it). A tap on a photo opens the
// trip; a swipe only flips. Arrows appear on devices that can hover; dots show where you are. It sits
// above the card's stretched link, which is why each slide is its own link to the same page.
export function CardCarousel({
  slides,
  href,
  label,
  prevLabel,
  nextLabel,
  position,
}: CardCarouselProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [index, setIndex] = useState(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = scroller.current;
      if (el && el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
    });
  };

  const flip = (direction: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
  };

  const last = slides.length - 1;
  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      className="absolute inset-0"
    >
      <div
        ref={scroller}
        onScroll={onScroll}
        className="relative z-10 flex h-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <Link
            key={i}
            href={href}
            tabIndex={-1}
            aria-hidden="true"
            className="relative block h-full min-w-full shrink-0 snap-center snap-always"
          >
            {slide}
          </Link>
        ))}
      </div>

      {index > 0 && (
        <button
          type="button"
          onClick={() => flip(-1)}
          aria-label={prevLabel}
          className={cn(arrow, "left-2")}
        >
          <ArrowRight className="size-4 rotate-180" />
        </button>
      )}
      {index < last && (
        <button
          type="button"
          onClick={() => flip(1)}
          aria-label={nextLabel}
          className={cn(arrow, "right-2")}
        >
          <ArrowRight className="size-4" />
        </button>
      )}

      {/* A soft shade under the dots so they read on bright photos too. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-14 bg-gradient-to-t from-black/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center gap-1.5"
      >
        {slides.map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full shadow-sm transition-all duration-300",
              i === index ? "w-5 bg-surface" : "w-1.5 bg-surface/60",
            )}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {position.replace("{n}", String(index + 1)).replace("{total}", String(slides.length))}
      </p>
    </div>
  );
}
