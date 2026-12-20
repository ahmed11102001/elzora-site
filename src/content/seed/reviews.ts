import type { ReviewInput } from "../schema";

// TEMPORARY SAMPLE REVIEWS for previewing the reviews layout only. They are NOT from real travelers and are
// marked verified/published so the section renders. Delete them (or replace them with real,
// consented reviews) before launch: publishing invented reviews is misleading and can be illegal.
export const reviews: ReviewInput[] = [
  {
    id: "sample-review-1",
    author: "Anna M.",
    country: "DE",
    rating: 5,
    text: {
      en: "Everything was clear from the first message, and our guide knew exactly when to reach each temple so we almost had Karnak to ourselves.",
      de: "Von der ersten Nachricht an war alles klar, und unser Guide wusste genau, wann wir an jedem Tempel sein sollten.",
    },
    tripId: "classic-egypt-8-days",
    date: "2026-09-15",
    verified: true,
    status: "published",
  },
  {
    id: "sample-review-2",
    author: "James T.",
    country: "GB",
    rating: 5,
    text: {
      en: "A relaxed pace, honest advice and a Nile cruise we would happily do again.",
      de: "Ein entspanntes Tempo, ehrliche Beratung und eine Nilkreuzfahrt, die wir gern wiederholen würden.",
    },
    date: "2026-10-02",
    verified: true,
    status: "published",
  },
  {
    id: "sample-review-3",
    author: "Sofia R.",
    country: "ES",
    rating: 5,
    text: {
      en: "They rebuilt the plan twice around our toddler's naps and never made it feel like a bother.",
      de: "Der Plan wurde zweimal um den Mittagsschlaf unseres Kleinkinds herum neu gebaut, ohne dass es je lästig wirkte.",
    },
    date: "2026-08-21",
    verified: true,
    status: "published",
  },
  {
    id: "sample-review-4",
    author: "Lukas B.",
    country: "CH",
    rating: 4,
    text: {
      en: "Abu Simbel at sunrise was worth the early start. One hotel was simpler than expected, but the team fixed it within the hour.",
      de: "Abu Simbel bei Sonnenaufgang war den frühen Start wert. Ein Hotel war einfacher als erwartet, aber das Team löste es innerhalb einer Stunde.",
    },
    date: "2026-11-05",
    verified: true,
    status: "published",
  },
  {
    id: "sample-review-5",
    author: "Marie D.",
    country: "FR",
    rating: 5,
    text: {
      en: "One person answered every question, day and night. That alone made the trip feel calm.",
      de: "Eine Person beantwortete jede Frage, Tag und Nacht. Allein das ließ die Reise entspannt wirken.",
    },
    date: "2026-07-30",
    verified: true,
    status: "published",
  },
  {
    id: "sample-review-6",
    author: "Daniel K.",
    country: "US",
    rating: 5,
    text: {
      en: "We asked for fewer crowds and more stories. The Giza morning with our Egyptologist was the highlight of the year.",
      de: "Wir wollten weniger Menschen und mehr Geschichten. Der Morgen in Gizeh mit unserem Ägyptologen war das Highlight des Jahres.",
    },
    tripId: "classic-egypt-8-days",
    date: "2026-10-18",
    verified: true,
    status: "published",
  },
  {
    id: "sample-review-7",
    author: "Elena P.",
    country: "IT",
    rating: 5,
    text: {
      en: "Honest about what to skip, generous with what to see. The Luxor balloon morning felt unreal.",
      de: "Ehrlich bei dem, was man auslassen kann, großzügig bei dem, was man sehen sollte. Der Ballonmorgen in Luxor wirkte unwirklich.",
    },
    date: "2026-09-03",
    verified: true,
    status: "published",
  },
];
