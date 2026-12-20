import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { TrackOnView } from "@/components/consent/TrackOnView";
import { JourneyEnhancer } from "./JourneyEnhancer";
import { JourneyIntro } from "./JourneyIntro";
import type { Peeks } from "./peeks";

// Server component. It renders the intro (title + route map) into the HTML; JourneyEnhancer swaps it
// for the animated journey as soon as the animation code has loaded. There is no static version.
// `peeks` is only given by the trips page: with it, each station points at the trips that pass through it.
export function JourneyShell({
  lang,
  dict,
  peeks,
}: {
  lang: Locale;
  dict: Dictionary;
  peeks?: Peeks;
}) {
  return (
    <section id="journey" aria-labelledby="journey-title" className="dark-zone bg-surface-2">
      <TrackOnView event="view_journey" />
      <JourneyEnhancer
        lang={lang}
        copy={dict.journey}
        intro={<JourneyIntro dict={dict} />}
        peeks={peeks}
      />
    </section>
  );
}
