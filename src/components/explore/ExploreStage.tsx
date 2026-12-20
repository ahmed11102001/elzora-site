"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The scroll journey. One sticky stage (map on one side, the active panel on the other) and a column
 * of invisible "sentinel" sections that give the page its scroll length. An IntersectionObserver
 * watches the sentinels against the middle of the screen, so there is no scroll handler at all: the
 * work per scroll is zero, and a camera move is one CSS transition on one element.
 *
 * Panel 0 is the intro, panels 1..N are the stops, panel N+1 is the outro. Everything visual that
 * does not change (the basemap and the panel contents) is rendered on the server and handed in.
 */

export type MapPoint = { id: string; x: number; y: number; zoom: number; label: string };

type Props = {
  mapW: number;
  mapH: number;
  points: MapPoint[];
  /** SVG path data for the route between consecutive points (points.length - 1 entries). */
  segments: string[];
  /** The static basemap: SVG layers in map units. */
  basemap: React.ReactNode;
  /** Intro, one panel per stop, outro. Rendered on the server. */
  panels: React.ReactNode[];
  /** Hidden headings and text for every panel, so crawlers and screen readers get all of it. */
  textAlternative: React.ReactNode;
  labels: { progress: string; jump: string; counter: string };
};

const EASE = "cubic-bezier(0.22, 0.8, 0.24, 1)";

export function ExploreStage({
  mapW,
  mapH,
  points,
  segments,
  basemap,
  panels,
  textAlternative,
  labels,
}: Props) {
  const [active, setActive] = useState(0); // panel index: 0 intro, 1..N stops, N+1 outro
  const sentinels = useRef<(HTMLElement | null)[]>([]);
  const n = points.length;
  const stopIndex = active - 1; // -1 intro, n outro
  const current = stopIndex >= 0 && stopIndex < n ? points[stopIndex] : null;

  useEffect(() => {
    const items = sentinels.current.filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.p));
        }
      },
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    );
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // /explore#luxor lands on that stop.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const index = points.findIndex((p) => p.id === id);
    if (index >= 0) {
      sentinels.current[index + 1]?.scrollIntoView({ block: "center", behavior: "auto" });
    }
  }, [points]);

  const jump = (panel: number) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sentinels.current[panel]?.scrollIntoView({
      block: "center",
      behavior: reduce ? "auto" : "smooth",
    });
  };

  // Camera: put the active point in the middle of the map box at the stop's zoom (1 = whole country).
  const s = current ? current.zoom : 1;
  const px = current ? current.x : mapW / 2;
  const py = current ? current.y : mapH / 2;
  const camera = `translate(${(-s * px * 100) / mapW}%, ${(-s * py * 100) / mapH}%) scale(${s})`;
  const inverse = `scale(${1 / s})`;

  return (
    <div className="relative" data-hide-planner-entry>
      <div className="dark-zone sticky top-16 z-0 grid h-[calc(100svh-4rem)] grid-rows-[40%_60%] overflow-hidden bg-deep lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-1">
        {/* ---- Map ---- */}
        <div className="[container-type:size] relative overflow-hidden bg-[#080e26]" aria-hidden>
          <div
            className="explore-camera absolute top-1/2 left-1/2 origin-top-left"
            style={
              {
                height: `min(100cqh, calc(100cqw * ${mapH} / ${mapW}))`,
                aspectRatio: `${mapW} / ${mapH}`,
                transform: camera,
                "--s": s,
                transition: `transform 1.15s ${EASE}`,
              } as React.CSSProperties
            }
          >
            <svg
              viewBox={`0 0 ${mapW} ${mapH}`}
              className="absolute inset-0 size-full overflow-visible"
            >
              {basemap}
              <g fill="none" strokeLinecap="round">
                {segments.map((d, i) => (
                  <path
                    key={`base-${i}`}
                    d={d}
                    stroke="#d9a93f"
                    strokeOpacity={0.3}
                    className="xs-route-base"
                  />
                ))}
                {segments.map((d, i) => (
                  <path
                    key={`line-${i}`}
                    d={d}
                    pathLength={1}
                    stroke="#d9a93f"
                    className="xs-route"
                    strokeDasharray="1"
                    strokeDashoffset={stopIndex >= i + 1 ? 0 : 1}
                    style={{ transition: "stroke-dashoffset 1s ease-in-out" }}
                  />
                ))}
              </g>
            </svg>

            {points.map((p, i) => {
              const isActive = i === stopIndex;
              const visited = stopIndex > i || active > n;
              return (
                <div
                  key={p.id}
                  className="absolute"
                  style={{ left: `${(p.x * 100) / mapW}%`, top: `${(p.y * 100) / mapH}%` }}
                >
                  <div
                    className="relative"
                    style={{
                      transform: inverse,
                      transition: `transform 1.15s ${EASE}`,
                    }}
                  >
                    <span
                      className={cn(
                        "absolute top-0 left-0 block -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-all duration-500",
                        isActive
                          ? "size-4 border-deep bg-accent"
                          : visited
                            ? "size-2.5 border-deep bg-accent"
                            : "size-2.5 border-fg/60 bg-deep",
                      )}
                    />
                    {isActive && (
                      <span className="explore-ping absolute top-0 left-0 block size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent" />
                    )}
                    <span
                      className={cn(
                        "absolute top-0 left-0 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-full bg-fg px-3 py-1 text-xs font-semibold whitespace-nowrap text-deep shadow-lg transition-all duration-500",
                        isActive
                          ? "scale-100 opacity-100"
                          : "pointer-events-none scale-75 opacity-0",
                      )}
                    >
                      {p.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Vignette so the map melts into the page. */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(8,14,38,0.85)_100%)]" />

          {/* Progress rail */}
          <nav
            aria-hidden={false}
            className="absolute inset-x-0 bottom-3 flex justify-center px-4 lg:bottom-5"
          >
            <ol className="flex items-center gap-1.5" aria-label={labels.progress}>
              {points.map((p, i) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => jump(i + 1)}
                    aria-label={labels.jump.replace("{name}", p.label)}
                    aria-current={i === stopIndex ? "step" : undefined}
                    className="group flex h-6 items-center px-0.5"
                  >
                    <span
                      className={cn(
                        "block h-1 rounded-full transition-all duration-500",
                        i === stopIndex
                          ? "w-8 bg-accent"
                          : stopIndex > i || active > n
                            ? "w-3 bg-accent/60 group-hover:bg-accent"
                            : "w-3 bg-fg/30 group-hover:bg-fg/60",
                      )}
                    />
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        {/* ---- Panels ---- */}
        <div className="relative min-h-0" aria-live="polite">
          {panels.map((panel, i) => {
            const near = Math.abs(i - active) <= 1;
            const on = i === active;
            return (
              <div
                key={i}
                data-active={on}
                hidden={!near}
                inert={!on}
                aria-hidden={!on}
                className="explore-panel absolute inset-0 overflow-hidden px-5 py-4 sm:px-8 lg:px-12 lg:py-8"
              >
                {panel}
              </div>
            );
          })}
        </div>
      </div>

      {/* ---- Scroll length: one sentinel per panel, laid over the stage ---- */}
      <div className="relative z-10 -mt-[calc(100svh-4rem)]" aria-hidden={false}>
        {panels.map((_, i) => (
          <section
            key={i}
            id={i >= 1 && i <= n ? `explore-${points[i - 1].id}` : undefined}
            data-p={i}
            ref={(el) => {
              sentinels.current[i] = el;
            }}
            className={cn(
              "pointer-events-none",
              i === panels.length - 1 ? "h-[100svh]" : "h-[55svh]",
            )}
          />
        ))}
      </div>
      <div className="sr-only">{textAlternative}</div>
    </div>
  );
}
