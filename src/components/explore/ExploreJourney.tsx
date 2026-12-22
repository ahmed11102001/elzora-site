import { contentLocale } from "@/i18n/config";
import { Button } from "@/components/ui/Button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { plannerPath } from "@/lib/routes";
import { ExploreBasemap } from "./ExploreBasemap";
import { ExploreStage, type MapPoint } from "./ExploreStage";
import { MAP_H, MAP_W, project } from "./egypt-geo";
import { StopPanel } from "./StopPanel";
import { stops } from "./stops";

/** A gentle arc between two stops, bulging to alternating sides so the route reads as a journey. */
function arc(a: MapPoint, b: MapPoint, flip: boolean) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const bulge = 0.16 * (flip ? -1 : 1);
  const cx = mx - dy * bulge;
  const cy = my + dx * bulge;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

export function ExploreJourney({
  lang,
  dict,
  whatsappUrl,
}: {
  lang: Locale;
  dict: Dictionary;
  whatsappUrl: string | null;
}) {
  const t = dict.explore;
  const planner = plannerPath(lang);

  const points: MapPoint[] = stops.map((stop) => {
    const [x, y] = project(stop.coord[0], stop.coord[1]);
    return { id: stop.id, x, y, zoom: stop.zoom, label: stop.title[contentLocale(lang)] };
  });
  const segments = points.slice(1).map((p, i) => arc(points[i], p, i % 2 === 0));

  const intro = (
    <div className="flex h-full flex-col justify-center gap-4 lg:gap-6">
      <p
        className="xp-in text-xs font-semibold tracking-[0.3em] text-accent uppercase"
        style={{ "--d": "0ms" } as React.CSSProperties}
      >
        {t.eyebrow}
      </p>
      <h1
        className="xp-in font-display text-5xl leading-[1.02] font-semibold text-balance text-fg sm:text-6xl lg:text-7xl"
        style={{ "--d": "80ms" } as React.CSSProperties}
      >
        {t.title}
      </h1>
      <p
        className="xp-in max-w-lg text-base text-fg/80 lg:text-xl"
        style={{ "--d": "160ms" } as React.CSSProperties}
      >
        {t.intro}
      </p>
      <p
        className="xp-in flex items-center gap-3 text-sm font-semibold tracking-wider text-fg/70 uppercase"
        style={{ "--d": "260ms" } as React.CSSProperties}
      >
        <span className="explore-nudge inline-block text-xl text-accent" aria-hidden>
          ↓
        </span>
        {t.scroll}
        <span className="text-fg/40">·</span>
        {t.count.replace("{count}", String(stops.length))}
      </p>
    </div>
  );

  const outro = (
    <div className="flex h-full flex-col justify-center gap-4 lg:gap-6">
      <p
        className="xp-in text-xs font-semibold tracking-[0.3em] text-accent uppercase"
        style={{ "--d": "0ms" } as React.CSSProperties}
      >
        {t.outro.eyebrow}
      </p>
      <h2
        className="xp-in font-display text-4xl leading-[1.05] font-semibold text-balance text-fg sm:text-5xl lg:text-6xl"
        style={{ "--d": "80ms" } as React.CSSProperties}
      >
        {t.outro.title}
      </h2>
      <p
        className="xp-in max-w-lg text-base text-fg/80 lg:text-lg"
        style={{ "--d": "160ms" } as React.CSSProperties}
      >
        {t.outro.text}
      </p>
      <div className="xp-in flex flex-wrap gap-3" style={{ "--d": "240ms" } as React.CSSProperties}>
        <Button href={planner}>{t.outro.cta}</Button>
        {whatsappUrl && (
          <Button href={whatsappUrl} variant="ghost">
            {dict.cta.whatsapp}
          </Button>
        )}
      </div>
    </div>
  );

  const panelLabels = { kinds: t.kinds, cta: t.cta, featured: t.featured, counter: t.counter };

  const panels = [
    intro,
    ...stops.map((stop, i) => (
      <StopPanel
        key={stop.id}
        stop={stop}
        index={i}
        total={stops.length}
        lang={lang}
        labels={panelLabels}
        plannerHref={planner}
      />
    )),
    outro,
  ];

  return (
    <ExploreStage
      mapW={MAP_W}
      mapH={MAP_H}
      points={points}
      segments={segments}
      basemap={<ExploreBasemap />}
      panels={panels}
      labels={{ progress: t.progress, jump: t.jump, counter: t.counter }}
      textAlternative={
        <ul>
          {stops.map((stop) => (
            <li key={stop.id}>
              <h2>{stop.title[contentLocale(lang)]}</h2>
              <p>{stop.region[contentLocale(lang)]}</p>
              <p>{stop.blurb[contentLocale(lang)]}</p>
              <p>
                {[stop.featured, ...stop.spots]
                  .map((sight) => sight.label[contentLocale(lang)])
                  .join(", ")}
              </p>
            </li>
          ))}
        </ul>
      }
    />
  );
}
