// A thin strip above the header with the promises that matter most. Pure CSS, no JavaScript.
// Wide screens: a slow, looping marquee that pauses on hover. Phones: one message at a time that
// fades in and out. Reduced motion: no movement (wide screens show the messages as a centred row,
// phones show the first message only). Screen readers get the list once, from the hidden <ul>.
// Each half of the strip holds COPIES / 2 copies of the messages, so even a very wide screen never
// sees the end of the text; the loop moves exactly half the strip, so it restarts without a jump.
const COPIES = 12;

export function TrustTicker({ items, label }: { items: string[]; label: string }) {
  return (
    <div
      role="region"
      aria-label={label}
      className="dark-zone ticker bg-surface text-xs font-medium"
    >
      <ul className="sr-only">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <div aria-hidden className="hidden overflow-hidden py-2 sm:block">
        <div className="ticker-track">
          {Array.from({ length: COPIES }, (_, copy) => (
            <div key={copy} className="ticker-copy flex shrink-0 items-center gap-10 pr-10">
              {items.map((item) => (
                <span key={item} className="flex items-center gap-2 whitespace-nowrap">
                  <span className="size-1.5 rounded-full bg-accent" />
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden className="relative h-8 sm:hidden">
        {items.map((item, index) => (
          <span
            key={item}
            className="ticker-rot absolute inset-0 flex items-center justify-center px-4 text-center opacity-0"
            style={{ animationDelay: `${index * 4}s` }}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
