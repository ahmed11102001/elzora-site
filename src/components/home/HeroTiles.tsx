import { Photo } from "@/components/ui/Photo";
import { cn } from "@/lib/utils";
import { COLUMN_SECONDS, HERO_PHOTOS, TILES_PER_COLUMN, TILE_ASPECTS } from "./hero-tiles";

// Full-bleed hero background: a tilted wall of photo cards in columns that scroll up and down in
// turn. Pure CSS (see .tile-col in globals.css): no client JavaScript, nothing to hydrate. It is
// decoration, so it is hidden from screen readers. With reduced motion the columns stand still.
export function HeroTiles() {
  return (
    <div aria-hidden className="absolute inset-0 -z-20 overflow-hidden">
      <div className="absolute -inset-[35%] flex -rotate-12 justify-center gap-4 sm:gap-5">
        {COLUMN_SECONDS.map((seconds, column) => {
          const tiles = Array.from(
            { length: TILES_PER_COLUMN },
            (_, k) => HERO_PHOTOS[(column * 3 + k) % HERO_PHOTOS.length],
          );
          return (
            <div
              key={column}
              className={cn(
                "w-40 shrink-0 overflow-visible sm:w-52 lg:w-60",
                column >= 4 && "hidden md:block",
                column === 6 && "md:hidden xl:block",
                column === 7 && "md:hidden 2xl:block",
              )}
            >
              <div
                className={cn("tile-col", column % 2 === 0 ? "tile-col-up" : "tile-col-down")}
                style={{ animationDuration: `${seconds}s` }}
              >
                {[0, 1].map((copy) =>
                  tiles.map((id, k) => (
                    <div key={`${copy}-${k}`} className="pb-4 sm:pb-5">
                      <div
                        className={cn(
                          "overflow-hidden rounded-2xl shadow-lg ring-1 ring-white/10",
                          TILE_ASPECTS[(column + k) % TILE_ASPECTS.length],
                        )}
                      >
                        <Photo
                          id={id}
                          alt=""
                          sizes="(min-width: 1024px) 240px, 160px"
                          eager={copy === 0 && k < 2}
                          className="h-full w-full"
                        />
                      </div>
                    </div>
                  )),
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
