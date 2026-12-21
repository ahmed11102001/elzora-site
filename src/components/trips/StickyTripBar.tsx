"use client";

import { useEffect, useState } from "react";
import { RequestTripButton } from "./QuickRequest";

type Props = {
  slug: string;
  title: string;
  price: string;
  perPerson: string | null;
  label: string;
};

// Phones and tablets only (on a desktop the price card beside the page does this job): a bar fixed to the
// bottom of a trip page with the price and the button that opens the request dialog. It shows once the
// visitor has scrolled past the first button of the page.
export function StickyTripBar({ slug, title, price, perPerson, label }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("trip-hero-cta");
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) =>
      // Below the button, not above it: before the page is scrolled the button is simply in view.
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-hidden={!visible}
      // The phone "Plan my trip" pill hides itself while this bar is on screen, so the two never overlap.
      data-hide-planner-entry
      className={`dark-zone fixed inset-x-0 bottom-0 z-30 border-t border-fg/15 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur transition-transform duration-300 motion-reduce:transition-none lg:hidden ${
        visible ? "translate-y-0" : "pointer-events-none translate-y-full"
      }`}
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p className="hidden truncate text-sm font-medium text-fg/80 sm:block">{title}</p>
          <p className="font-display text-2xl leading-none font-semibold tabular-nums">
            {price}
            {perPerson && (
              <span className="ml-1.5 font-sans text-xs font-normal text-fg/70">{perPerson}</span>
            )}
          </p>
        </div>
        <RequestTripButton
          slug={slug}
          title={title}
          fallbackHref="#request"
          className="shrink-0 cursor-pointer rounded-full bg-accent px-6 py-3 font-semibold text-on-accent transition-colors hover:bg-accent-strong"
        >
          {label}
        </RequestTripButton>
      </div>
    </div>
  );
}
