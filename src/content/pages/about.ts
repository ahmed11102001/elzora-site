import type { LocalizedPage } from "./types";

// Describes how ELZORA works. No registration, license, address or
// support-hours claims: those are added only when they are confirmed.
export const about: LocalizedPage = {
  en: {
    title: "About ELZORA",
    description:
      "Who ELZORA is, how we plan trips to Egypt and how we work.",
    intro:
      "ELZORA designs tailor-made journeys through Egypt for travelers from Europe. We believe Egypt is best seen as a journey, not a checklist, so we start from what you want to experience and shape the route around it.",
    sections: [
      {
        heading: "How it works",
        list: [
          "You tell us your dates, interests, budget and travel style in the trip planner.",
          "We read your request carefully and prepare a personal offer.",
          "You receive a clear offer with what is included, the price and when payment is due.",
          "You decide. Nothing is booked until you accept the offer.",
        ],
      },
      {
        heading: "Local knowledge",
        paragraphs: [
          "Every trip is built by people who know Egypt well and looked after by ELZORA from your first message to your return home.",
        ],
      },
      {
        heading: "Get in touch",
        paragraphs: [
          "Questions before you plan? Write to us through the contact page, or start with the trip planner.",
        ],
      },
    ],
  },
  de: {
    title: "Über ELZORA",
    description:
      "Wer ELZORA ist, wie wir Reisen nach Ägypten planen und wie wir arbeiten.",
    intro:
      "ELZORA gestaltet individuelle Reisen durch Ägypten für Reisende aus Europa. Wir sind überzeugt, dass man Ägypten am besten als Reise erlebt und nicht als Checkliste. Deshalb beginnen wir bei dem, was Sie erleben möchten, und bauen die Route darum herum.",
    sections: [
      {
        heading: "So funktioniert es",
        list: [
          "Sie nennen uns im Reiseplaner Reisedaten, Interessen, Budget und Reisestil.",
          "Wir lesen Ihre Anfrage sorgfältig und bereiten ein persönliches Angebot vor.",
          "Sie erhalten ein klares Angebot mit den enthaltenen Leistungen, dem Preis und der Fälligkeit der Zahlung.",
          "Sie entscheiden. Gebucht ist erst, wenn Sie das Angebot annehmen.",
        ],
      },
      {
        heading: "Lokales Wissen",
        paragraphs: [
          "Jede Reise wird von Menschen gestaltet, die Ägypten gut kennen, und von ELZORA von Ihrer ersten Nachricht bis zur Heimkehr betreut.",
        ],
      },
      {
        heading: "Kontakt",
        paragraphs: [
          "Fragen, bevor Sie planen? Schreiben Sie uns über die Kontaktseite oder starten Sie direkt mit dem Reiseplaner.",
        ],
      },
    ],
  },
};
