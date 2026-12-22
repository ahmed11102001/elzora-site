import type { PhotoId } from "@/components/ui/Photo";
import type { ContentLocale } from "@/i18n/config";

/**
 * The stops of the Explore Egypt page, in the order of the scroll journey. Each stop is a hub (a city or a
 * region) with one featured sight and a few smaller ones. A sight without a `photo` is drawn as a designed
 * tile (tone + motif); give it a `photo` id and the real photo replaces the tile, nothing else changes.
 */

export type Tone = "sand" | "sea" | "desert" | "nile" | "night" | "rose";
export type Motif = "temple" | "dune" | "wave" | "mountain" | "dome" | "oasis" | "obelisk" | "palm";
export type Kind = "ancient" | "city" | "desert" | "sea" | "culture" | "nature";

type Text = Record<ContentLocale, string>;

export type Sight = { label: Text; photo?: PhotoId; tone: Tone; motif: Motif };

export type Stop = {
  /** Anchor id (`/explore#luxor`). Matches the destination id where one exists. */
  id: string;
  /** [longitude, latitude] */
  coord: [number, number];
  /** Map zoom while the stop is active (1 = the whole country). */
  zoom: number;
  kinds: Kind[];
  title: Text;
  region: Text;
  blurb: Text;
  featured: Sight;
  spots: Sight[];
};

export const stops: Stop[] = [
  {
    id: "alexandria",
    coord: [29.92, 31.2],
    zoom: 2.6,
    kinds: ["city", "culture", "ancient"],
    title: { en: "Alexandria", de: "Alexandria" },
    region: { en: "Mediterranean coast", de: "Mittelmeerküste" },
    blurb: {
      en: "Alexander’s city on the sea: a library reborn, a Mamluk fort on the harbour and a Roman theatre between cafés.",
      de: "Alexanders Stadt am Meer: eine wiedergeborene Bibliothek, ein Mamelucken-Fort am Hafen und ein römisches Theater zwischen Cafés.",
    },
    featured: {
      label: { en: "Bibliotheca Alexandrina", de: "Bibliotheca Alexandrina" },
      photo: "library-exterior",
      tone: "sea",
      motif: "wave",
    },
    spots: [
      {
        label: { en: "The reading hall", de: "Der Lesesaal" },
        photo: "library-hall",
        tone: "night",
        motif: "dome",
      },
      {
        label: { en: "Citadel of Qaitbay", de: "Zitadelle Qaitbay" },
        tone: "sand",
        motif: "temple",
      },
      {
        label: { en: "Roman Amphitheatre", de: "Römisches Amphitheater" },
        tone: "rose",
        motif: "temple",
      },
      { label: { en: "Montaza Gardens", de: "Montaza-Gärten" }, tone: "nile", motif: "palm" },
    ],
  },
  {
    id: "siwa",
    coord: [25.52, 29.2],
    zoom: 2.4,
    kinds: ["desert", "ancient", "nature"],
    title: { en: "Siwa Oasis", de: "Oase Siwa" },
    region: { en: "Western Desert", de: "Westliche Wüste" },
    blurb: {
      en: "A palm oasis at the edge of the Great Sand Sea, with the oracle temple Alexander came to consult.",
      de: "Eine Palmenoase am Rand des Großen Sandmeers, mit dem Orakeltempel, den Alexander befragte.",
    },
    featured: {
      label: { en: "Temple of the Oracle", de: "Orakeltempel" },
      tone: "desert",
      motif: "oasis",
    },
    spots: [
      { label: { en: "Shali Fortress", de: "Festung Shali" }, tone: "sand", motif: "dome" },
      { label: { en: "Cleopatra’s Spring", de: "Kleopatra-Quelle" }, tone: "sea", motif: "wave" },
      { label: { en: "Salt lakes", de: "Salzseen" }, tone: "rose", motif: "wave" },
      { label: { en: "Great Sand Sea", de: "Großes Sandmeer" }, tone: "desert", motif: "dune" },
    ],
  },
  {
    id: "white-desert",
    coord: [28.3, 27.65],
    zoom: 1.9,
    kinds: ["desert", "nature"],
    title: { en: "Bahariya & the White Desert", de: "Bahariya & die Weiße Wüste" },
    region: { en: "Western Desert", de: "Westliche Wüste" },
    blurb: {
      en: "Chalk sculpted by wind into mushrooms and ships, then a night under more stars than you thought existed.",
      de: "Vom Wind geformte Kreide, die wie Pilze und Schiffe aussieht, danach eine Nacht unter mehr Sternen, als man für möglich hielt.",
    },
    featured: {
      label: { en: "Chalk formations", de: "Kreideformationen" },
      tone: "sand",
      motif: "dune",
    },
    spots: [
      { label: { en: "Crystal Mountain", de: "Kristallberg" }, tone: "rose", motif: "mountain" },
      { label: { en: "Black Desert", de: "Schwarze Wüste" }, tone: "night", motif: "mountain" },
      { label: { en: "Desert camp", de: "Wüstencamp" }, tone: "night", motif: "dune" },
    ],
  },
  {
    id: "fayoum",
    coord: [30.6, 29.35],
    zoom: 2.9,
    kinds: ["nature", "ancient"],
    title: { en: "Fayoum", de: "Fayum" },
    region: { en: "An hour from Cairo", de: "Eine Stunde von Kairo" },
    blurb: {
      en: "A green lake basin beside the desert: whale fossils, waterfalls and potters’ villages.",
      de: "Ein grünes Seebecken neben der Wüste: Walfossilien, Wasserfälle und Töpferdörfer.",
    },
    featured: {
      label: { en: "Wadi El-Hitan (whale valley)", de: "Wadi El-Hitan (Walental)" },
      tone: "desert",
      motif: "dune",
    },
    spots: [
      { label: { en: "Lake Qarun", de: "Qarun-See" }, tone: "sea", motif: "wave" },
      { label: { en: "Wadi El-Rayan", de: "Wadi El-Rayan" }, tone: "nile", motif: "wave" },
      { label: { en: "Tunis village", de: "Dorf Tunis" }, tone: "sand", motif: "palm" },
    ],
  },
  {
    id: "giza",
    coord: [31.13, 29.98],
    zoom: 3.9,
    kinds: ["ancient"],
    title: { en: "Giza & Saqqara", de: "Gizeh & Sakkara" },
    region: { en: "Greater Cairo", de: "Groß-Kairo" },
    blurb: {
      en: "The only surviving wonder of the ancient world, and the older pyramids of Saqqara just down the desert edge.",
      de: "Das einzige erhaltene Weltwunder der Antike, und die älteren Pyramiden von Sakkara am Wüstenrand.",
    },
    featured: {
      label: { en: "The Pyramids of Giza", de: "Die Pyramiden von Gizeh" },
      photo: "giza-pyramids",
      tone: "sand",
      motif: "temple",
    },
    spots: [
      {
        label: { en: "The Great Sphinx", de: "Die Große Sphinx" },
        photo: "sphinx",
        tone: "sand",
        motif: "temple",
      },
      {
        label: { en: "Stone and scale", de: "Stein und Größe" },
        photo: "pyramid-closeup",
        tone: "rose",
        motif: "temple",
      },
      {
        label: { en: "Step Pyramid, Saqqara", de: "Stufenpyramide, Sakkara" },
        tone: "desert",
        motif: "temple",
      },
      {
        label: { en: "Memphis & Dahshur", de: "Memphis & Dahschur" },
        tone: "night",
        motif: "obelisk",
      },
    ],
  },
  {
    id: "cairo",
    coord: [31.26, 30.05],
    zoom: 3.9,
    kinds: ["city", "culture"],
    title: { en: "Cairo", de: "Kairo" },
    region: { en: "The capital", de: "Die Hauptstadt" },
    blurb: {
      en: "Pharaohs, churches and minarets in one city: the Grand Egyptian Museum, a thousand-year-old bazaar and the Citadel.",
      de: "Pharaonen, Kirchen und Minarette in einer Stadt: das Große Ägyptische Museum, ein tausendjähriger Basar und die Zitadelle.",
    },
    featured: {
      label: { en: "Grand Egyptian Museum", de: "Großes Ägyptisches Museum" },
      tone: "night",
      motif: "obelisk",
    },
    spots: [
      { label: { en: "Islamic Cairo", de: "Islamisches Kairo" }, tone: "sand", motif: "dome" },
      { label: { en: "Khan el-Khalili", de: "Khan el-Khalili" }, tone: "rose", motif: "dome" },
      { label: { en: "Coptic Cairo", de: "Koptisches Kairo" }, tone: "desert", motif: "dome" },
      { label: { en: "The Citadel", de: "Die Zitadelle" }, tone: "nile", motif: "dome" },
    ],
  },
  {
    id: "sinai",
    coord: [33.95, 28.55],
    zoom: 2.2,
    kinds: ["culture", "sea", "nature"],
    title: { en: "Sinai", de: "Sinai" },
    region: { en: "Mountains and reefs", de: "Berge und Riffe" },
    blurb: {
      en: "Granite peaks and a 1,500-year-old monastery, then a short drive to some of the best reefs on earth.",
      de: "Granitgipfel und ein 1.500 Jahre altes Kloster, dann eine kurze Fahrt zu einigen der besten Riffe der Welt.",
    },
    featured: {
      label: { en: "St Catherine’s Monastery", de: "Katharinenkloster" },
      tone: "rose",
      motif: "mountain",
    },
    spots: [
      {
        label: { en: "Mount Moses at dawn", de: "Mosesberg bei Sonnenaufgang" },
        tone: "night",
        motif: "mountain",
      },
      {
        label: { en: "Dahab & the Blue Hole", de: "Dahab & das Blue Hole" },
        tone: "sea",
        motif: "wave",
      },
      { label: { en: "Ras Mohammed", de: "Ras Mohammed" }, tone: "sea", motif: "wave" },
      { label: { en: "Sharm El-Sheikh", de: "Scharm El-Scheich" }, tone: "nile", motif: "palm" },
    ],
  },
  {
    id: "hurghada",
    coord: [33.81, 27.26],
    zoom: 2.9,
    kinds: ["sea", "city", "nature"],
    title: { en: "Hurghada", de: "Hurghada" },
    region: { en: "Red Sea coast", de: "Rotmeerküste" },
    blurb: {
      en: "Egypt’s Red Sea hub: boats to the reefs of Giftun Island, a lively marina and the desert a few minutes behind the hotels.",
      de: "Ägyptens Drehkreuz am Roten Meer: Boote zu den Riffen der Giftun-Insel, eine lebhafte Marina und die Wüste gleich hinter den Hotels.",
    },
    featured: {
      label: { en: "Giftun Island", de: "Giftun-Insel" },
      tone: "sea",
      motif: "wave",
    },
    spots: [
      {
        label: { en: "Coral reefs & snorkelling", de: "Korallenriffe & Schnorcheln" },
        tone: "night",
        motif: "wave",
      },
      { label: { en: "Hurghada Marina", de: "Marina von Hurghada" }, tone: "nile", motif: "palm" },
      { label: { en: "El Gouna", de: "El Gouna" }, tone: "sand", motif: "palm" },
      { label: { en: "Desert safari", de: "Wüstensafari" }, tone: "desert", motif: "dune" },
    ],
  },
  {
    id: "red-sea",
    coord: [34.89, 25.07],
    zoom: 2.4,
    kinds: ["sea", "nature"],
    title: { en: "Marsa Alam & the south", de: "Marsa Alam & der Süden" },
    region: { en: "Southern Red Sea", de: "Südliches Rotes Meer" },
    blurb: {
      en: "The quiet end of the Red Sea: dolphin reefs, turtles and sea-grass bays, and long beach days between temple weeks.",
      de: "Das ruhige Ende des Roten Meeres: Delfinriffe, Schildkröten und Seegrasbuchten, dazu lange Strandtage zwischen den Tempelwochen.",
    },
    featured: {
      label: { en: "Dolphin reefs", de: "Delfinriffe" },
      tone: "sea",
      motif: "wave",
    },
    spots: [
      { label: { en: "Abu Dabbab bay", de: "Bucht Abu Dabbab" }, tone: "night", motif: "wave" },
      {
        label: { en: "Wadi El Gemal National Park", de: "Nationalpark Wadi El Gemal" },
        tone: "desert",
        motif: "dune",
      },
      { label: { en: "Quiet beaches", de: "Ruhige Strände" }, tone: "nile", motif: "palm" },
    ],
  },
  {
    id: "abydos",
    coord: [32.3, 26.15],
    zoom: 2.9,
    kinds: ["ancient"],
    title: { en: "Abydos & Dendera", de: "Abydos & Dendera" },
    region: { en: "Upper Egypt", de: "Oberägypten" },
    blurb: {
      en: "Two temples that few visitors reach: a painted ceiling of the zodiac and a king list carved in stone.",
      de: "Zwei Tempel, die nur wenige erreichen: eine bemalte Zodiakdecke und eine in Stein gemeißelte Königsliste.",
    },
    featured: {
      label: { en: "Temple of Hathor, Dendera", de: "Hathor-Tempel, Dendera" },
      photo: "anubis-mural",
      tone: "desert",
      motif: "temple",
    },
    spots: [
      { label: { en: "Temple of Seti I", de: "Tempel Sethos’ I." }, tone: "sand", motif: "temple" },
      { label: { en: "The Osireion", de: "Das Osireion" }, tone: "night", motif: "obelisk" },
    ],
  },
  {
    id: "luxor",
    coord: [32.64, 25.7],
    zoom: 3.5,
    kinds: ["ancient", "culture"],
    title: { en: "Luxor", de: "Luxor" },
    region: { en: "Both banks of the Nile", de: "Beide Nilufer" },
    blurb: {
      en: "The world’s largest open-air museum: Karnak and Luxor Temple on the east, the Valley of the Kings on the west.",
      de: "Das größte Freilichtmuseum der Welt: Karnak und Luxor-Tempel im Osten, das Tal der Könige im Westen.",
    },
    featured: {
      label: { en: "Karnak Temple", de: "Karnak-Tempel" },
      photo: "karnak-columns",
      tone: "sand",
      motif: "temple",
    },
    spots: [
      {
        label: { en: "Obelisk of Karnak", de: "Obelisk von Karnak" },
        photo: "karnak-obelisk",
        tone: "sand",
        motif: "obelisk",
      },
      {
        label: { en: "Luxor Temple at dusk", de: "Luxor-Tempel am Abend" },
        photo: "luxor-temple-dusk",
        tone: "night",
        motif: "temple",
      },
      {
        label: { en: "Balloons at sunrise", de: "Ballons bei Sonnenaufgang" },
        photo: "luxor-balloons",
        tone: "rose",
        motif: "temple",
      },
      {
        label: { en: "Valley of the Kings", de: "Tal der Könige" },
        tone: "desert",
        motif: "mountain",
      },
    ],
  },
  {
    id: "edfu",
    coord: [32.88, 24.7],
    zoom: 3.0,
    kinds: ["ancient"],
    title: { en: "Edfu & Kom Ombo", de: "Edfu & Kom Ombo" },
    region: { en: "On the river road", de: "An der Nilstraße" },
    blurb: {
      en: "Two Ptolemaic temples on the way to Aswan, best met from the deck of a Nile boat.",
      de: "Zwei ptolemäische Tempel auf dem Weg nach Assuan, am besten vom Deck eines Nilschiffs aus.",
    },
    featured: {
      label: { en: "Temple of Horus, Edfu", de: "Horus-Tempel, Edfu" },
      tone: "sand",
      motif: "temple",
    },
    spots: [
      {
        label: { en: "Kom Ombo double temple", de: "Doppeltempel Kom Ombo" },
        tone: "rose",
        motif: "temple",
      },
      { label: { en: "Crocodile museum", de: "Krokodilmuseum" }, tone: "nile", motif: "obelisk" },
    ],
  },
  {
    id: "aswan",
    coord: [32.9, 24.09],
    zoom: 3.5,
    kinds: ["culture", "nature", "ancient"],
    title: { en: "Aswan", de: "Assuan" },
    region: { en: "The first cataract", de: "Der erste Katarakt" },
    blurb: {
      en: "Granite islands, feluccas at golden hour and Nubian villages painted in every colour.",
      de: "Granitinseln, Feluken im goldenen Licht und nubische Dörfer in allen Farben.",
    },
    featured: {
      label: { en: "The Nile at Aswan", de: "Der Nil bei Assuan" },
      photo: "aswan-nile",
      tone: "nile",
      motif: "wave",
    },
    spots: [
      { label: { en: "Philae Temple", de: "Philae-Tempel" }, tone: "sand", motif: "temple" },
      { label: { en: "Nubian village", de: "Nubisches Dorf" }, tone: "rose", motif: "palm" },
      {
        label: { en: "Elephantine Island", de: "Elephantine-Insel" },
        tone: "desert",
        motif: "palm",
      },
      {
        label: { en: "Unfinished Obelisk", de: "Unvollendeter Obelisk" },
        tone: "night",
        motif: "obelisk",
      },
    ],
  },
  {
    id: "abu-simbel",
    coord: [31.62, 22.34],
    zoom: 2.8,
    kinds: ["ancient"],
    title: { en: "Abu Simbel", de: "Abu Simbel" },
    region: { en: "Lake Nasser", de: "Nassersee" },
    blurb: {
      en: "Four colossal statues of Ramesses II, lifted stone by stone to save them from the rising lake.",
      de: "Vier kolossale Statuen Ramses’ II., Stein für Stein versetzt, um sie vor dem steigenden See zu retten.",
    },
    featured: {
      label: { en: "Great Temple of Ramesses II", de: "Großer Tempel Ramses’ II." },
      photo: "abu-simbel",
      tone: "sand",
      motif: "temple",
    },
    spots: [
      { label: { en: "Temple of Hathor", de: "Hathor-Tempel" }, tone: "rose", motif: "temple" },
      { label: { en: "Lake Nasser", de: "Nassersee" }, tone: "sea", motif: "wave" },
      { label: { en: "Sun festival", de: "Sonnenfest" }, tone: "desert", motif: "obelisk" },
    ],
  },
];
