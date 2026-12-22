import { useId } from "react";
import type { Motif, Tone } from "./stops";

/**
 * A designed tile used where a sight has no photo yet: a tonal gradient with a quiet line motif.
 * Drawn from SVG only, so it costs nothing to load. It is decoration (aria-hidden); the label is
 * always rendered as text by the caller.
 */

const tones: Record<Tone, { from: string; to: string; ink: string }> = {
  sand: { from: "#e8d3a6", to: "#b98a4a", ink: "#5a3b17" },
  sea: { from: "#2aa6ab", to: "#14395e", ink: "#d9f4f2" },
  desert: { from: "#e0a45c", to: "#8f4a24", ink: "#fbe7c3" },
  nile: { from: "#3c8f86", to: "#1e3a2b", ink: "#e1f5ee" },
  night: { from: "#2f5a45", to: "#12271c", ink: "#d9a93f" },
  rose: { from: "#d98a64", to: "#6b2c3a", ink: "#fde6d6" },
};

const motifs: Record<Motif, React.ReactNode> = {
  temple: (
    <>
      <path d="M20 150h160M30 150V70M70 150V70M110 150V70M150 150V70M24 70h132l-8-18H32z" />
      <path d="M36 52l54-26 54 26" />
    </>
  ),
  dune: (
    <>
      <path d="M0 140c30-40 60-40 90-8s60 26 110-20" />
      <path d="M0 165c40-30 80-22 110 0s50 6 90-14" />
      <circle cx="140" cy="48" r="16" />
    </>
  ),
  wave: (
    <>
      <path d="M0 90c20-20 40-20 60 0s40 20 60 0 40-20 60 0" />
      <path d="M0 120c20-20 40-20 60 0s40 20 60 0 40-20 60 0" />
      <path d="M0 150c20-20 40-20 60 0s40 20 60 0 40-20 60 0" />
      <circle cx="150" cy="44" r="14" />
    </>
  ),
  mountain: (
    <>
      <path d="M0 160l50-80 30 40 40-70 80 110z" />
      <path d="M108 76l12 18 12-18" />
      <circle cx="40" cy="40" r="12" />
    </>
  ),
  dome: (
    <>
      <path d="M50 160v-60a50 50 0 0 1 100 0v60M40 160h120" />
      <path d="M100 50V24M92 30h16" />
      <path d="M170 160V70M170 70l-6-16h12z" />
    </>
  ),
  oasis: (
    <>
      <path d="M100 160V80M100 80c-24-6-40 4-50 22M100 80c24-6 40 4 50 22M100 80c-10-22-30-26-44-18M100 80c10-22 30-26 44-18" />
      <path d="M20 160c40-14 120-14 160 0" />
    </>
  ),
  obelisk: (
    <>
      <path d="M92 160l6-96 4-14 4 14 6 96zM70 160h60" />
      <path d="M40 160V110M160 160V120" />
    </>
  ),
  palm: (
    <>
      <path d="M96 160c4-30 6-50 2-84" />
      <path d="M98 76c-22-10-42-4-52 14M98 76c22-10 42-4 52 14M98 76c-6-24-22-34-40-30M98 76c6-24 22-34 40-30" />
      <path d="M30 160h140" />
    </>
  ),
};

export function SpotArt({
  tone,
  motif,
  className,
}: {
  tone: Tone;
  motif: Motif;
  className?: string;
}) {
  const t = tones[tone];
  // One gradient per tile: a shared id could resolve to a copy inside a hidden panel and render blank.
  const id = `spot-${useId().replace(/:/g, "")}`;
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 160"
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.from} />
          <stop offset="1" stopColor={t.to} />
        </linearGradient>
      </defs>
      <rect width="200" height="160" fill={`url(#${id})`} />
      <g
        fill="none"
        stroke={t.ink}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      >
        {motifs[motif]}
      </g>
    </svg>
  );
}
