import { ROUTE_ORDER } from "./route";

// The five destinations as dots on one line, north to south, with the ones a trip visits filled in.
// It is the same line as the route filter of the shop and the stops of the scroll journey, so a card
// tells at a glance where the trip goes. Decorative: the names are written next to it.
export function RouteStrip({ visits, className }: { visits: string[]; className?: string }) {
  const lit = ROUTE_ORDER.map((id, index) => (visits.includes(id) ? index : -1)).filter(
    (index) => index >= 0,
  );
  const x = (index: number) => 5 + index * 14;
  const first = lit[0];
  const last = lit[lit.length - 1];

  return (
    <svg viewBox="0 0 66 10" aria-hidden className={className ?? "h-2.5 w-[66px] shrink-0"}>
      <line x1={x(0)} x2={x(ROUTE_ORDER.length - 1)} y1={5} y2={5} className="stroke-fg/20" />
      {lit.length > 1 && (
        <line
          x1={x(first)}
          x2={x(last)}
          y1={5}
          y2={5}
          className="stroke-accent"
          strokeWidth={1.5}
        />
      )}
      {ROUTE_ORDER.map((id, index) =>
        lit.includes(index) ? (
          <circle key={id} cx={x(index)} cy={5} r={3.4} className="fill-accent" />
        ) : (
          <circle key={id} cx={x(index)} cy={5} r={2.6} className="fill-surface stroke-fg/35" />
        ),
      )}
    </svg>
  );
}
