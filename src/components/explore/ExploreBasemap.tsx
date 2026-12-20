import {
  CANAL_PATH,
  EGYPT_PATH,
  LAKES_PATH,
  MAP_H,
  MAP_W,
  NEIGHBOURS_PATH,
  NILE_PATH,
  project,
} from "./egypt-geo";

// Graticule every two degrees: it is what makes the picture read as a map rather than an illustration.
const meridians = [24, 26, 28, 30, 32, 34, 36];
const parallels = [22, 24, 26, 28, 30, 32];

const seaLabel = (lon: number, lat: number, text: string, rotate = 0) => {
  const [x, y] = project(lon, lat);
  return (
    <text
      x={x}
      y={y}
      transform={`rotate(${rotate} ${x} ${y})`}
      textAnchor="middle"
      fill="#f3e9d7"
      fillOpacity={0.16}
      fontSize={14}
      letterSpacing={5}
      fontStyle="italic"
      fontFamily="var(--font-cormorant), Georgia, serif"
    >
      {text.toUpperCase()}
    </text>
  );
};

/** The static map layers, in map units. Rendered on the server; the stage only moves it. */
export function ExploreBasemap() {
  return (
    <>
      <defs>
        <linearGradient id="egypt-land" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#2a3a86" />
          <stop offset="1" stopColor="#1c2a66" />
        </linearGradient>
      </defs>

      <path d={NEIGHBOURS_PATH} fill="#10173b" stroke="#232f68" className="xs-thin" />

      <g stroke="#f3e9d7" strokeOpacity={0.05} className="xs-thin">
        {meridians.map((lon) => {
          const [x] = project(lon, 0);
          return <line key={lon} x1={x} x2={x} y1={-400} y2={MAP_H + 400} />;
        })}
        {parallels.map((lat) => {
          const [, y] = project(0, lat);
          return <line key={lat} y1={y} y2={y} x1={-400} x2={MAP_W + 400} />;
        })}
      </g>

      <path
        d={EGYPT_PATH}
        fill="url(#egypt-land)"
        stroke="#d9a93f"
        strokeOpacity={0.9}
        className="xs-coast"
        strokeLinejoin="round"
      />

      {/* Nile: a soft wide stroke under a crisp thin one. */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={NILE_PATH} stroke="#2aa6ab" strokeOpacity={0.2} className="xs-glow" />
        <path d={NILE_PATH} stroke="#47c5c4" className="xs-river" />
        <path d={CANAL_PATH} stroke="#47c5c4" className="xs-canal" />
      </g>
      <path d={LAKES_PATH} fill="#2aa6ab" fillOpacity={0.75} stroke="#47c5c4" className="xs-thin" />

      {seaLabel(28.4, 32.15, "Mediterranean Sea")}
      {seaLabel(35.55, 25.4, "Red Sea", 52)}
      {seaLabel(24.15, 27.2, "Libya", -90)}
      {seaLabel(29.5, 21.1, "Sudan")}
    </>
  );
}
