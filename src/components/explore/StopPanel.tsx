import { contentLocale } from "@/i18n/config";
import { Photo } from "@/components/ui/Photo";
import { Button } from "@/components/ui/Button";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { SpotArt } from "./SpotArt";
import type { Kind, Sight, Stop } from "./stops";

export type PanelLabels = {
  kinds: Record<Kind, string>;
  cta: string;
  featured: string;
  counter: string;
};

function Visual({
  sight,
  lang,
  sizes,
  className,
}: {
  sight: Sight;
  lang: Locale;
  sizes: string;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {sight.photo ? (
        <Photo
          id={sight.photo}
          alt={sight.label[contentLocale(lang)]}
          sizes={sizes}
          className="absolute inset-0"
          imgClassName="explore-zoom"
        />
      ) : (
        <SpotArt tone={sight.tone} motif={sight.motif} className="absolute inset-0 size-full" />
      )}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-deep/85 to-transparent px-3 pt-8 pb-2 text-xs leading-tight font-semibold text-fg sm:text-sm">
        {sight.label[contentLocale(lang)]}
      </span>
    </div>
  );
}

// Thumbnail shapes alternate, so a row of four never reads as four copies of one card.
const thumbShape = [
  "rounded-2xl",
  "rounded-t-[2.25rem] rounded-b-xl",
  "rounded-xl rounded-tr-[2.25rem]",
  "rounded-full rounded-b-xl",
];

// The featured sight is the backdrop of the whole panel (its photo, or its designed tile when there is no
// photo yet) under a dark gradient that keeps the text readable. It is positioned against the panel
// itself (the stage's `.explore-panel`), so it also fills the panel's padding.
function Backdrop({ sight }: { sight: Sight }) {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {sight.photo ? (
        <Photo
          id={sight.photo}
          alt=""
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="absolute inset-0"
          imgClassName="explore-zoom"
        />
      ) : (
        <SpotArt tone={sight.tone} motif={sight.motif} className="absolute inset-0 size-full" />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,14,38,0.78)_0%,rgba(8,14,38,0.48)_36%,rgba(8,14,38,0.3)_60%,rgba(8,14,38,0.62)_80%,rgba(8,14,38,0.92)_100%)]" />
    </div>
  );
}

export function StopPanel({
  stop,
  index,
  total,
  lang,
  labels,
  plannerHref,
}: {
  stop: Stop;
  index: number;
  total: number;
  lang: Locale;
  labels: PanelLabels;
  plannerHref: string;
}) {
  return (
    <>
      <Backdrop sight={stop.featured} />
      <div className="relative z-10 flex h-full flex-col justify-between gap-3 lg:gap-5">
        <div className="flex flex-col gap-2.5 lg:gap-5">
          <div
            className="xp-in flex flex-wrap items-center gap-2"
            style={{ "--d": "0ms" } as React.CSSProperties}
          >
            <span className="font-display text-lg text-accent">
              {String(index + 1).padStart(2, "0")}
              <span className="text-fg/50"> / {String(total).padStart(2, "0")}</span>
            </span>
            <span className="text-xs font-semibold tracking-[0.25em] text-fg/75 uppercase">
              {stop.region[contentLocale(lang)]}
            </span>
            <span className="ms-auto flex flex-wrap gap-1.5">
              {stop.kinds.map((kind) => (
                <span
                  key={kind}
                  className="rounded-full border border-accent/60 bg-deep/40 px-2.5 py-0.5 text-[0.65rem] font-semibold tracking-wider text-accent uppercase backdrop-blur-sm"
                >
                  {labels.kinds[kind]}
                </span>
              ))}
            </span>
          </div>

          <div className="xp-in" style={{ "--d": "60ms" } as React.CSSProperties}>
            <h2 className="font-display text-3xl leading-[1.05] font-semibold text-balance text-fg [text-shadow:0_2px_24px_rgba(8,14,38,0.55)] sm:text-5xl lg:text-6xl">
              {stop.title[contentLocale(lang)]}
            </h2>
            <p className="mt-1.5 line-clamp-2 max-w-xl text-sm text-fg/90 sm:text-base lg:mt-3 lg:line-clamp-3 lg:text-lg">
              {stop.blurb[contentLocale(lang)]}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 lg:gap-4">
          <p
            className="xp-in w-fit rounded-full bg-deep/60 px-3 py-1 text-xs font-semibold text-fg backdrop-blur-sm sm:text-sm"
            style={{ "--d": "130ms" } as React.CSSProperties}
          >
            <span className="sr-only">{labels.featured}: </span>
            {stop.featured.label[contentLocale(lang)]}
          </p>

          <ul
            className={cn(
              "grid gap-2 lg:gap-3",
              stop.spots.length >= 4
                ? "grid-cols-4"
                : stop.spots.length === 3
                  ? "grid-cols-3"
                  : "grid-cols-2",
            )}
          >
            {stop.spots.map((spot, i) => (
              <li
                key={spot.label.en}
                className="xp-in"
                style={{ "--d": `${220 + i * 80}ms` } as React.CSSProperties}
              >
                <Visual
                  sight={spot}
                  lang={lang}
                  sizes="(min-width: 1024px) 14vw, 24vw"
                  className={cn(
                    "h-[clamp(3rem,8svh,6.5rem)] shadow-[0_18px_36px_-22px_rgba(0,0,0,0.9)] ring-1 ring-fg/20 lg:h-[clamp(3.5rem,13svh,7.5rem)]",
                    thumbShape[i % thumbShape.length],
                    i % 2 === 1 && "lg:translate-y-2",
                  )}
                />
              </li>
            ))}
          </ul>

          <div className="xp-in hidden lg:block" style={{ "--d": "520ms" } as React.CSSProperties}>
            <Button href={plannerHref} size="sm">
              {labels.cta}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
