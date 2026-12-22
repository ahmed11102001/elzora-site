import { L, type DestinationInput } from "../schema";

// Placeholder copy for review. Facts must be re-checked before publishing. The German text is a first
// draft and needs a native review before launch (plan decision 6).
const baseDestinations: DestinationInput[] = [
  {
    id: "giza",
    name: L("Giza", "Gizeh", "Guiza"),
    tagline: L("Where the pyramids meet the desert", "Wo die Pyramiden auf die Wüste treffen"),
    summary: L(
      "The Giza plateau is home to the three great pyramids and the Sphinx, on the edge of modern Cairo. The Great Pyramid was built for Pharaoh Khufu and is the only one of the ancient Seven Wonders still standing.",
      "La meseta de Guiza alberga las tres grandes pirámides y la Esfinge, en las afueras del Cairo actual. La Gran Pirámide fue construida para el faraón Keops y es la única de las antiguas Siete Maravillas que sigue en pie.",
      "Auf dem Plateau von Gizeh stehen die drei großen Pyramiden und die Sphinx, am Rand des modernen Kairo. Die Cheops-Pyramide wurde für Pharao Cheops erbaut und ist das einzige der antiken Sieben Weltwunder, das noch steht.",
    ),
    facts: [
      {
        label: L("Great Pyramid built", "Cheops-Pyramide erbaut"),
        value: L("around 2560 BC", "um 2560 v. Chr."),
      },
      { label: L("Length of the Sphinx", "Länge der Sphinx"), value: L("about 73 m", "etwa 73 m") },
    ],
    image: "giza-pyramids",
    status: "review",
  },
  {
    id: "luxor",
    name: L("Luxor", "Luxor", "Luxor"),
    tagline: L("A city built on ancient Thebes", "Eine Stadt auf dem Boden des antiken Theben"),
    summary: L(
      "Luxor sits on the site of ancient Thebes. On the east bank are Karnak and Luxor Temple, on the west bank the Valley of the Kings and the terraced temple of Queen Hatshepsut. Hot-air balloons drift over the valley at sunrise.",
      "Luxor ocupa el lugar de la antigua Tebas. En la orilla este se encuentran Karnak y el templo de Luxor; en la oeste, el Valle de los Reyes y el templo aterrazado de la reina Hatshepsut. Al amanecer, los globos sobrevuelan el valle.",
      "Luxor liegt an der Stelle des antiken Theben. Am Ostufer stehen Karnak und der Luxor-Tempel, am Westufer das Tal der Könige und der Terrassentempel der Königin Hatschepsut. Bei Sonnenaufgang schweben Heißluftballons über dem Tal.",
    ),
    facts: [
      {
        label: L(
          "Columns in Karnak’s Great Hypostyle Hall",
          "Säulen in Karnaks großer Säulenhalle",
        ),
        value: L("134", "134"),
      },
    ],
    image: "luxor-balloons",
    status: "review",
  },
  {
    id: "alexandria",
    name: L("Alexandria", "Alexandria", "Alejandría"),
    tagline: L("Egypt’s Mediterranean pearl", "Ägyptens Perle am Mittelmeer"),
    summary: L(
      "Founded by Alexander the Great, Alexandria was one of the great cities of the ancient world and home to its most famous library. Today the Bibliotheca Alexandrina, a modern library and cultural center, stands on the waterfront.",
      "Fundada por Alejandro Magno, Alejandría fue una de las grandes ciudades del mundo antiguo y albergó su biblioteca más famosa. Hoy, la Bibliotheca Alexandrina, una moderna biblioteca y centro cultural, se alza junto al mar.",
      "Von Alexander dem Großen gegründet, war Alexandria eine der großen Städte der Antike und Heimat ihrer berühmtesten Bibliothek. Heute steht am Hafen die Bibliotheca Alexandrina, eine moderne Bibliothek und ein Kulturzentrum.",
    ),
    facts: [
      { label: L("Founded", "Gegründet"), value: L("331 BC", "331 v. Chr.") },
      {
        label: L("Bibliotheca Alexandrina opened", "Bibliotheca Alexandrina eröffnet"),
        value: L("2002", "2002"),
      },
    ],
    image: "library-exterior", // license not confirmed yet, see assets/images.json
    status: "review",
  },
  {
    id: "aswan",
    name: L("Aswan", "Assuan", "Asuán"),
    tagline: L("Where the Nile slows down", "Wo der Nil ruhiger wird"),
    summary: L(
      "Aswan is the Nile at its most relaxed: granite islets, palm groves, Nubian villages and felucca sails. It is also the usual starting point for the trip to Abu Simbel.",
      "Asuán muestra el lado más tranquilo del Nilo: islotes de granito, palmerales, pueblos nubios y velas de faluca. También suele ser el punto de partida para visitar Abu Simbel.",
      "Assuan zeigt den Nil von seiner ruhigsten Seite: Granitinseln, Palmenhaine, nubische Dörfer und Feluken-Segel. Von hier aus starten auch die meisten Ausflüge nach Abu Simbel.",
    ),
    facts: [],
    image: "aswan-nile",
    status: "review",
  },
  {
    id: "abu-simbel",
    name: L("Abu Simbel", "Abu Simbel", "Abu Simbel"),
    tagline: L("Ramses II, carved into the cliff", "Ramses II., in den Fels gehauen"),
    summary: L(
      "Two temples cut into the rock by Ramses II, guarded by colossal seated statues. When the Aswan High Dam threatened to flood them, they were moved block by block to higher ground.",
      "Dos templos excavados en la roca por Ramsés II y custodiados por colosales estatuas sedentes. Cuando la presa de Asuán amenazó con inundarlos, fueron trasladados bloque a bloque a un terreno más elevado.",
      "Zwei Tempel, von Ramses II. in den Fels gehauen und von kolossalen Sitzfiguren bewacht. Als der Assuan-Staudamm sie zu überfluten drohte, wurden sie Block für Block an einen höher gelegenen Ort versetzt.",
    ),
    facts: [
      {
        label: L("Height of the seated statues", "Höhe der Sitzfiguren"),
        value: L("about 20 m", "etwa 20 m"),
      },
      { label: L("Temples relocated", "Tempel versetzt"), value: L("1964–1968", "1964–1968") },
    ],
    image: "abu-simbel",
    status: "review",
  },
];

const spanish: Record<string, { name: string; tagline: string; summary: string }> = {
  giza: {
    name: "Guiza",
    tagline: "Donde las pirámides se encuentran con el desierto",
    summary:
      "La meseta de Guiza alberga las tres grandes pirámides y la Esfinge, en las afueras del Cairo actual. La Gran Pirámide fue construida para el faraón Keops y es la única de las antiguas Siete Maravillas que sigue en pie.",
  },
  luxor: {
    name: "Luxor",
    tagline: "Una ciudad levantada sobre la antigua Tebas",
    summary:
      "Luxor ocupa el lugar de la antigua Tebas. En la orilla este se encuentran Karnak y el templo de Luxor; en la oeste, el Valle de los Reyes y el templo aterrazado de la reina Hatshepsut. Al amanecer, los globos sobrevuelan el valle.",
  },
  alexandria: {
    name: "Alejandría",
    tagline: "La perla mediterránea de Egipto",
    summary:
      "Fundada por Alejandro Magno, Alejandría fue una de las grandes ciudades del mundo antiguo y albergó su biblioteca más famosa. Hoy, la Bibliotheca Alexandrina, una moderna biblioteca y centro cultural, se alza junto al mar.",
  },
  aswan: {
    name: "Asuán",
    tagline: "Donde el Nilo fluye con calma",
    summary:
      "Asuán muestra el lado más tranquilo del Nilo: islotes de granito, palmerales, pueblos nubios y velas de faluca. También suele ser el punto de partida para visitar Abu Simbel.",
  },
  "abu-simbel": {
    name: "Abu Simbel",
    tagline: "Ramsés II, esculpido en la roca",
    summary:
      "Dos templos excavados en la roca por Ramsés II y custodiados por colosales estatuas sedentes. Cuando la presa de Asuán amenazó con inundarlos, fueron trasladados bloque a bloque a un terreno más elevado.",
  },
};

export const destinations: DestinationInput[] = baseDestinations.map((destination) => {
  const copy = spanish[destination.id];
  return {
    ...destination,
    name: { ...destination.name, es: copy.name },
    tagline: { ...destination.tagline, es: copy.tagline },
    summary: {
      en: destination.summary.en,
      de: destination.summary.es ?? destination.summary.de,
      es: copy.summary,
    },
    facts: (destination.facts ?? []).map((fact) => ({
      label: { ...fact.label, es: fact.label.es ?? fact.label.en },
      value: { ...fact.value, es: fact.value.es ?? fact.value.en },
    })),
  };
});
