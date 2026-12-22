import { L, type TripInput } from "../schema";

// TEMPORARY: placeholder trips so the shop can be reviewed with a full catalog. Every price ("from"),
// inclusion and itinerary below is a stand-in: none is confirmed. Once the dashboard is the source of
// trips (CONTENT_SOURCE=database) this file is only the seed and can be emptied.

type Stop = [title: string, description: string, destinationId?: string];
// Builds a day-by-day plan from a list of stops; the day number is the position in the list.
const plan = (stops: Stop[]) =>
  stops.map(([title, description, destinationId], index) => ({
    day: index + 1,
    title: L(title),
    description: L(description),
    ...(destinationId ? { destinationId } : {}),
  }));

const STANDARD_INCLUSIONS = [
  L("Hotels or Nile boat with breakfast"),
  L("A private Egyptologist guide"),
  L("Private transfers and entrance fees"),
  L("Domestic flights where the route needs them"),
];
const STANDARD_EXCLUSIONS = [
  L("International flights"),
  L("Visa fees and travel insurance"),
  L("Tips and personal expenses"),
];

const baseTrips: TripInput[] = [
  {
    id: "classic-egypt-8-days",
    title: L("Classic Egypt: Cairo, Luxor & Aswan", "Klassisches Ägypten: Kairo, Luxor & Assuan"),
    summary: L(
      "Eight days from the pyramids of Giza to the temples of Luxor and the Nile at Aswan.",
      "Acht Tage von den Pyramiden von Gizeh über die Tempel von Luxor bis zum Nil bei Assuan.",
    ),
    styleIds: ["classic"],
    destinationIds: ["giza", "luxor", "aswan"],
    durationDays: 8,
    priceFromEUR: 1090,
    highlights: [
      L("The Pyramids of Giza and the Sphinx", "Die Pyramiden von Gizeh und die Sphinx"),
      L("Karnak and Luxor Temple", "Karnak und Luxor-Tempel"),
      L(
        "The Valley of the Kings and Hatshepsut’s temple",
        "Das Tal der Könige und der Tempel der Hatschepsut",
      ),
      L("A felucca ride on the Nile at Aswan", "Eine Feluken-Fahrt auf dem Nil bei Assuan"),
    ],
    itinerary: [
      {
        day: 1,
        title: L("Arrive in Cairo"),
        description: L("Meet your guide at the airport and transfer to your hotel."),
        destinationId: "giza",
      },
      {
        day: 2,
        title: L("Pyramids and Sphinx"),
        description: L("A full day on the Giza plateau with an Egyptologist guide."),
        destinationId: "giza",
      },
      {
        day: 3,
        title: L("Fly to Luxor"),
        description: L("Fly south and spend the afternoon at your own pace."),
        destinationId: "luxor",
      },
      {
        day: 4,
        title: L("Karnak and Luxor Temple"),
        description: L("The east bank: Karnak by day, Luxor Temple at dusk."),
        destinationId: "luxor",
      },
      {
        day: 5,
        title: L("The West Bank"),
        description: L("The Valley of the Kings and the temple of Queen Hatshepsut."),
        destinationId: "luxor",
      },
      {
        day: 6,
        title: L("On to Aswan"),
        description: L("Travel up the Nile valley to Aswan."),
        destinationId: "aswan",
      },
      {
        day: 7,
        title: L("Aswan and the Nile"),
        description: L("Granite islets, a felucca ride and an optional day trip to Abu Simbel."),
        destinationId: "aswan",
      },
      {
        day: 8,
        title: L("Departure"),
        description: L("Transfer to the airport for your flight home."),
      },
    ],
    image: "giza-pyramids",
    status: "review",
  },
  {
    id: "nile-cruise-5-days",
    title: L("Nile Cruise: Luxor to Aswan", "Nilkreuzfahrt: Luxor bis Assuan"),
    summary: L(
      "Five days sailing the Nile between Luxor and Aswan, with the great temples along the river.",
      "Fünf Tage auf dem Nil zwischen Luxor und Assuan, mit den großen Tempeln am Fluss.",
    ),
    styleIds: ["nile-cruise", "classic"],
    destinationIds: ["luxor", "aswan"],
    durationDays: 5,
    priceFromEUR: 760,
    highlights: [
      L("Karnak and the West Bank of Luxor", "Karnak und das Westufer von Luxor"),
      L("The temples of Edfu and Kom Ombo", "Die Tempel von Edfu und Kom Ombo"),
      L("Sunset on the Nile", "Sonnenuntergang auf dem Nil"),
      L("Aswan by felucca", "Assuan per Feluke"),
    ],
    itinerary: [
      {
        day: 1,
        title: L("Luxor: board and Karnak"),
        description: L("Board your boat and visit Karnak."),
        destinationId: "luxor",
      },
      {
        day: 2,
        title: L("West Bank and sailing"),
        description: L("The Valley of the Kings, then sail south."),
        destinationId: "luxor",
      },
      {
        day: 3,
        title: L("Edfu and Kom Ombo"),
        description: L("Visit the temples of Edfu and Kom Ombo on the way to Aswan."),
      },
      {
        day: 4,
        title: L("Aswan"),
        description: L(
          "A felucca ride among the granite islets and an optional trip to Abu Simbel.",
        ),
        destinationId: "aswan",
      },
      {
        day: 5,
        title: L("Disembark"),
        description: L("Breakfast on board, then transfer to the airport or station."),
        destinationId: "aswan",
      },
    ],
    image: "aswan-nile",
    status: "review",
  },
  {
    id: "alexandria-and-pyramids-4-days",
    title: L("Pyramids & Alexandria", "Pyramiden & Alexandria"),
    summary: L(
      "A short city break: the pyramids of Giza and Egypt’s Mediterranean city.",
      "Ein kurzer Städtetrip: die Pyramiden von Gizeh und Ägyptens Stadt am Mittelmeer.",
    ),
    styleIds: ["classic", "family"],
    destinationIds: ["giza", "alexandria"],
    durationDays: 4,
    priceFromEUR: 480,
    highlights: [
      L("The Pyramids of Giza and the Sphinx", "Die Pyramiden von Gizeh und die Sphinx"),
      L("The Alexandria waterfront", "Die Uferpromenade von Alexandria"),
      L("The Bibliotheca Alexandrina", "Die Bibliotheca Alexandrina"),
    ],
    itinerary: [
      {
        day: 1,
        title: L("Arrive in Cairo"),
        description: L("Meet your guide and transfer to your hotel."),
        destinationId: "giza",
      },
      {
        day: 2,
        title: L("Pyramids and Sphinx"),
        description: L("A day on the Giza plateau."),
        destinationId: "giza",
      },
      {
        day: 3,
        title: L("Alexandria"),
        description: L(
          "Travel to the coast and explore the waterfront and the Bibliotheca Alexandrina.",
        ),
        destinationId: "alexandria",
      },
      {
        day: 4,
        title: L("Departure"),
        description: L("Transfer to the airport for your flight home."),
      },
    ],
    image: "library-exterior",
    status: "review",
  },
  {
    id: "giza-city-break-3-days",
    title: L("Pyramids & Cairo City Break", "Pyramiden & Kairo Kurztrip"),
    summary: L(
      "Three days for the pyramids, the Sphinx and the Egyptian Museum. The easiest way to taste Egypt.",
      "Drei Tage für Pyramiden, Sphinx und das Ägyptische Museum. Der einfachste Einstieg in Ägypten.",
    ),
    styleIds: ["classic", "family"],
    destinationIds: ["giza"],
    durationDays: 3,
    priceFromEUR: 349,
    highlights: [
      L("The Pyramids of Giza up close", "Die Pyramiden von Gizeh ganz nah"),
      L("The Sphinx at sunset", "Die Sphinx bei Sonnenuntergang"),
      L("The treasures of the Egyptian Museum", "Die Schätze des Ägyptischen Museums"),
    ],
    itinerary: plan([
      ["Arrive in Cairo", "Meet your guide and transfer to your hotel.", "giza"],
      [
        "Pyramids and Sphinx",
        "A full day on the Giza plateau, then the old bazaar in the evening.",
        "giza",
      ],
      ["Museum and departure", "The Egyptian Museum, then transfer to the airport."],
    ]),
    inclusions: STANDARD_INCLUSIONS,
    exclusions: STANDARD_EXCLUSIONS,
    image: "sphinx",
    status: "review",
  },
  {
    id: "abu-simbel-aswan-4-days",
    title: L("Aswan & Abu Simbel", "Assuan & Abu Simbel"),
    summary: L(
      "Four slow days in the south: the Nile at Aswan, Philae and the great temples of Abu Simbel.",
      "Vier ruhige Tage im Süden: der Nil bei Assuan, Philae und die großen Tempel von Abu Simbel.",
    ),
    styleIds: ["classic"],
    destinationIds: ["aswan", "abu-simbel"],
    durationDays: 4,
    priceFromEUR: 520,
    highlights: [
      L("Sunrise at the temples of Abu Simbel", "Sonnenaufgang an den Tempeln von Abu Simbel"),
      L("The temple of Philae by boat", "Der Tempel von Philae per Boot"),
      L("A felucca ride among the granite islets", "Eine Feluken-Fahrt zwischen den Granitinseln"),
    ],
    itinerary: plan([
      ["Arrive in Aswan", "Transfer to your hotel and an easy evening on the corniche.", "aswan"],
      ["Philae and the High Dam", "The temple of Philae by boat, then the High Dam.", "aswan"],
      ["Abu Simbel", "An early start for the temples of Ramesses II and Nefertari.", "abu-simbel"],
      ["Felucca and departure", "A last ride on the Nile, then transfer to the airport.", "aswan"],
    ]),
    inclusions: STANDARD_INCLUSIONS,
    exclusions: STANDARD_EXCLUSIONS,
    image: "abu-simbel",
    status: "review",
  },
  {
    id: "luxor-balloon-romance-5-days",
    title: L("Luxor Romance & Balloon Flight", "Luxor Romantik & Ballonfahrt"),
    summary: L(
      "Five unhurried days in Luxor for two: a sunrise balloon, candlelit dinners and temples without the crowds.",
      "Fünf entspannte Tage in Luxor zu zweit: Ballonfahrt bei Sonnenaufgang, Dinner bei Kerzenlicht und Tempel ohne Menschenmassen.",
    ),
    styleIds: ["honeymoon"],
    destinationIds: ["luxor"],
    durationDays: 5,
    priceFromEUR: 890,
    highlights: [
      L(
        "A hot-air balloon over the Valley of the Kings",
        "Eine Heißluftballonfahrt über dem Tal der Könige",
      ),
      L(
        "A private sunset sail on the Nile",
        "Eine private Segelfahrt bei Sonnenuntergang auf dem Nil",
      ),
      L("Karnak after the tour groups have left", "Karnak, wenn die Reisegruppen gegangen sind"),
    ],
    itinerary: plan([
      ["Arrive in Luxor", "Check in and unwind by the river.", "luxor"],
      [
        "Karnak at golden hour",
        "Karnak in the late afternoon and dinner by Luxor Temple.",
        "luxor",
      ],
      ["Balloon and the West Bank", "Sunrise balloon, then the Valley of the Kings.", "luxor"],
      ["A day at leisure", "A private felucca at sunset; the rest of the day is yours.", "luxor"],
      ["Departure", "Transfer to the airport."],
    ]),
    inclusions: STANDARD_INCLUSIONS,
    exclusions: STANDARD_EXCLUSIONS,
    image: "luxor-balloons",
    status: "review",
  },
  {
    id: "luxor-aswan-6-days",
    title: L("Luxor & Aswan Discovery", "Luxor & Assuan Entdeckungsreise"),
    summary: L(
      "Six days in Upper Egypt: Karnak, the Valley of the Kings and the Nile at Aswan, without the Cairo leg.",
      "Sechs Tage in Oberägypten: Karnak, das Tal der Könige und der Nil bei Assuan, ohne Kairo.",
    ),
    styleIds: ["classic"],
    destinationIds: ["luxor", "aswan"],
    durationDays: 6,
    priceFromEUR: 690,
    highlights: [
      L("Karnak and the Great Hypostyle Hall", "Karnak und die große Säulenhalle"),
      L("The Valley of the Kings", "Das Tal der Könige"),
      L("Edfu temple by horse carriage", "Der Tempel von Edfu per Pferdekutsche"),
      L("Aswan and its Nubian villages", "Assuan und seine nubischen Dörfer"),
    ],
    itinerary: plan([
      ["Arrive in Luxor", "Meet your guide and settle into the hotel.", "luxor"],
      ["Karnak and Luxor Temple", "The east bank, with Luxor Temple lit up at dusk.", "luxor"],
      ["The West Bank", "The Valley of the Kings and Hatshepsut’s temple.", "luxor"],
      ["Edfu to Aswan", "Visit Edfu and Kom Ombo on the road south.", "aswan"],
      ["Aswan", "Philae, the Nubian villages and a felucca ride.", "aswan"],
      ["Departure", "Transfer to the airport."],
    ]),
    inclusions: STANDARD_INCLUSIONS,
    exclusions: STANDARD_EXCLUSIONS,
    image: "karnak-columns",
    status: "review",
  },
  {
    id: "cairo-nile-cruise-8-days",
    title: L("Cairo & Nile Cruise", "Kairo & Nilkreuzfahrt"),
    summary: L(
      "Eight days: Cairo’s pyramids, then four nights on a Nile boat from Luxor to Aswan.",
      "Acht Tage: die Pyramiden von Kairo, danach vier Nächte auf einem Nilschiff von Luxor nach Assuan.",
    ),
    styleIds: ["nile-cruise", "classic"],
    destinationIds: ["giza", "luxor", "aswan"],
    durationDays: 8,
    priceFromEUR: 1390,
    highlights: [
      L("The Pyramids of Giza", "Die Pyramiden von Gizeh"),
      L("Four nights aboard a Nile boat", "Vier Nächte an Bord eines Nilschiffs"),
      L("Edfu and Kom Ombo temples", "Die Tempel von Edfu und Kom Ombo"),
      L("Sunset from the sun deck", "Sonnenuntergang vom Sonnendeck"),
    ],
    itinerary: plan([
      ["Arrive in Cairo", "Transfer to your hotel.", "giza"],
      ["Pyramids and Sphinx", "A full day at Giza.", "giza"],
      ["Fly to Luxor and board", "Fly south, board your boat and visit Karnak.", "luxor"],
      ["West Bank and sailing", "The Valley of the Kings, then sail south.", "luxor"],
      ["Edfu and Kom Ombo", "Two temples on the way to Aswan."],
      ["Aswan", "A felucca ride among the granite islets.", "aswan"],
      ["Aswan at leisure", "An optional trip to Abu Simbel.", "aswan"],
      ["Departure", "Disembark and transfer to the airport."],
    ]),
    inclusions: STANDARD_INCLUSIONS,
    exclusions: STANDARD_EXCLUSIONS,
    image: "karnak-obelisk",
    status: "review",
  },
  {
    id: "family-egypt-9-days",
    title: L("Egypt for Families", "Ägypten für Familien"),
    summary: L(
      "Nine days at a pace that works for children: camels at Giza, a Nile felucca and short, lively days.",
      "Neun Tage in einem Tempo, das für Kinder passt: Kamele in Gizeh, eine Nil-Feluke und kurze, abwechslungsreiche Tage.",
    ),
    styleIds: ["family"],
    destinationIds: ["giza", "luxor", "aswan"],
    durationDays: 9,
    priceFromEUR: 1290,
    highlights: [
      L("A camel ride by the pyramids", "Ein Kamelritt an den Pyramiden"),
      L("Hands-on workshops, not only temples", "Workshops zum Mitmachen, nicht nur Tempel"),
      L("A felucca ride on the Nile", "Eine Feluken-Fahrt auf dem Nil"),
    ],
    itinerary: plan([
      ["Arrive in Cairo", "An easy first evening.", "giza"],
      ["Pyramids and camels", "The plateau in the morning, a pool afternoon.", "giza"],
      ["Museum and market", "A child-friendly museum tour and the bazaar.", "giza"],
      ["Fly to Luxor", "Settle in and swim.", "luxor"],
      ["Karnak", "A treasure hunt through the great temple.", "luxor"],
      ["Valley of the Kings", "The tombs, then a free afternoon.", "luxor"],
      ["On to Aswan", "Travel south, with a stop at Edfu.", "aswan"],
      ["Felucca and Nubian village", "The Nile by sail and tea with a Nubian family.", "aswan"],
      ["Departure", "Transfer to the airport."],
    ]),
    inclusions: STANDARD_INCLUSIONS,
    exclusions: STANDARD_EXCLUSIONS,
    image: "pyramid-closeup",
    status: "review",
  },
  {
    id: "grand-egypt-12-days",
    title: L("The Grand Egypt Journey", "Die große Ägypten-Reise"),
    summary: L(
      "Twelve days from the Mediterranean to Abu Simbel: Alexandria, Cairo, Luxor, Aswan and everything between.",
      "Zwölf Tage vom Mittelmeer bis Abu Simbel: Alexandria, Kairo, Luxor, Assuan und alles dazwischen.",
    ),
    styleIds: ["classic"],
    destinationIds: ["alexandria", "giza", "luxor", "aswan", "abu-simbel"],
    durationDays: 12,
    priceFromEUR: 1890,
    highlights: [
      L("Alexandria and the Bibliotheca Alexandrina", "Alexandria und die Bibliotheca Alexandrina"),
      L("The pyramids and the Sphinx", "Die Pyramiden und die Sphinx"),
      L("Karnak and the Valley of the Kings", "Karnak und das Tal der Könige"),
      L("Abu Simbel at dawn", "Abu Simbel im Morgengrauen"),
    ],
    itinerary: plan([
      ["Arrive in Cairo", "Transfer to your hotel.", "giza"],
      ["Pyramids and Sphinx", "A full day at Giza.", "giza"],
      ["Old Cairo", "The Egyptian Museum and the Khan el-Khalili bazaar.", "giza"],
      ["To Alexandria", "Travel to the coast.", "alexandria"],
      ["Alexandria", "The waterfront and the Bibliotheca Alexandrina.", "alexandria"],
      ["Fly to Luxor", "Back through Cairo and south.", "luxor"],
      ["Karnak and Luxor Temple", "The east bank.", "luxor"],
      ["The West Bank", "The Valley of the Kings and Hatshepsut’s temple.", "luxor"],
      ["On to Aswan", "Edfu and Kom Ombo on the way.", "aswan"],
      ["Aswan", "Philae and a felucca ride.", "aswan"],
      ["Abu Simbel", "A dawn visit to the great temples.", "abu-simbel"],
      ["Departure", "Transfer to the airport."],
    ]),
    inclusions: STANDARD_INCLUSIONS,
    exclusions: STANDARD_EXCLUSIONS,
    image: "luxor-temple-dusk",
    status: "review",
  },
];

const spanish: Record<string, { title: string; summary: string }> = {
  "classic-egypt-8-days": {
    title: "Egipto clásico: El Cairo, Luxor y Asuán",
    summary:
      "Ocho días desde las pirámides de Guiza hasta los templos de Luxor y el Nilo en Asuán.",
  },
  "nile-cruise-5-days": {
    title: "Crucero por el Nilo: de Luxor a Asuán",
    summary:
      "Cinco días navegando por el Nilo entre Luxor y Asuán, con los grandes templos a orillas del río.",
  },
  "alexandria-and-pyramids-4-days": {
    title: "Pirámides y Alejandría",
    summary: "Una escapada breve: las pirámides de Guiza y la ciudad egipcia del Mediterráneo.",
  },
  "giza-city-break-3-days": {
    title: "Escapada urbana: Guiza y El Cairo",
    summary: "Tres días para descubrir las pirámides y los lugares imprescindibles de El Cairo.",
  },
  "abu-simbel-aswan-4-days": {
    title: "Asuán y Abu Simbel",
    summary: "Descubre los templos de Abu Simbel y disfruta del ritmo tranquilo del Nilo en Asuán.",
  },
  "luxor-balloon-romance-5-days": {
    title: "Romance en Luxor y vuelo en globo",
    summary: "Templos antiguos, momentos privados y un vuelo en globo al amanecer sobre Luxor.",
  },
  "luxor-aswan-6-days": {
    title: "Descubre Luxor y Asuán",
    summary: "Seis días entre los templos de Luxor, los paisajes del Nilo y las islas de Asuán.",
  },
  "cairo-nile-cruise-8-days": {
    title: "El Cairo y crucero por el Nilo",
    summary: "Combina las pirámides de Guiza con una travesía por el Nilo hasta Asuán.",
  },
  "family-egypt-9-days": {
    title: "Egipto en familia",
    summary: "Los grandes lugares de Egipto con un ritmo cómodo para viajar con niños.",
  },
  "grand-egypt-12-days": {
    title: "El gran viaje por Egipto",
    summary:
      "Un recorrido completo por las pirámides, los templos del Nilo y los paisajes del sur de Egipto.",
  },
};

export const trips: TripInput[] = baseTrips.map((trip) => ({
  ...trip,
  title: { ...trip.title, es: spanish[trip.id].title },
  summary: { ...trip.summary, es: spanish[trip.id].summary },
}));
