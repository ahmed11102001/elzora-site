"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Modal } from "@/components/ui/Modal";
import { Check } from "@/components/ui/icons";
import { TripRequest } from "./TripRequest";

type Target = { slug: string; title: string };
type Open = (target: Target) => void;

const QuickRequestContext = createContext<Open | null>(null);

type ProviderProps = {
  lang: Locale;
  planner: Dictionary["planner"];
  trips: Dictionary["trips"];
  closeLabel: string;
  turnstileSiteKey?: string;
  /** A trip whose dialog opens by itself when the address ends in #request (old links, "Get my offer" with no script). */
  hashTarget?: Target;
  children: React.ReactNode;
};

// One request dialog for a whole list of trips. A card's "Request an offer" opens it for that trip, so a
// visitor can ask for an offer without leaving the list. It sends the same lead as the form on the trip
// page (TripRequest). The dictionaries cross to the browser once here, not once per card.
export function QuickRequestProvider({
  lang,
  planner,
  trips,
  closeLabel,
  turnstileSiteKey,
  hashTarget,
  children,
}: ProviderProps) {
  const [target, setTarget] = useState<Target | null>(null);
  const open = useCallback<Open>((next) => setTarget(next), []);
  const value = useMemo(() => open, [open]);

  useEffect(() => {
    if (hashTarget && window.location.hash === "#request") {
      // Deferred one tick: the address bar is read after hydration, so this is not a synchronous update.
      queueMicrotask(() => setTarget(hashTarget));
    }
  }, [hashTarget]);

  return (
    <QuickRequestContext.Provider value={value}>
      {children}
      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={trips.quick.title}
        closeLabel={closeLabel}
      >
        {target && (
          <>
            <p className="mb-5 flex gap-2 text-sm text-fg/80">
              <Check className="mt-0.5 size-4 shrink-0 text-accent" />
              {trips.quick.subtitle}
            </p>
            <TripRequest
              key={target.slug}
              lang={lang}
              tripSlug={target.slug}
              tripTitle={target.title}
              planner={planner}
              copy={trips.request}
              stepNames={trips.quick.stepNames}
              turnstileSiteKey={turnstileSiteKey}
            />
          </>
        )}
      </Modal>
    </QuickRequestContext.Provider>
  );
}

type ButtonProps = {
  slug: string;
  title: string;
  /** Where the button goes when no dialog is mounted on the page (the request form of the trip page). */
  fallbackHref: string;
  className?: string;
  children: React.ReactNode;
};

// Opens the request dialog when the page has one, and is a plain link to the trip's form otherwise.
export function RequestTripButton({ slug, title, fallbackHref, className, children }: ButtonProps) {
  const open = useContext(QuickRequestContext);
  if (!open) {
    return (
      <Link href={fallbackHref} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => open({ slug, title })} className={className}>
      {children}
    </button>
  );
}
