import { ChevronRight, Clock, Heart, RefreshCw, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Footer } from "../components/Footer";
import { LightboxModal } from "../components/LightboxModal";
import { Navbar } from "../components/Navbar";
import { getItems, getLikes, toggleLike } from "../lib/catalogue";
import { getThumbnailUrl } from "../lib/image";
import type { Category, Item, JewelleryAvailability } from "../types";

interface CataloguePageProps {
  category: Category;
}

const CATEGORY_META: Record<
  Category,
  { eyebrow: string; title: string; subtitle: string }
> = {
  salon: {
    eyebrow: "Salon Rituals",
    title: "Salon",
    subtitle:
      "Hair, skin, nails, and pre-bridal rituals crafted for unhurried everyday care.",
  },
  makeup: {
    eyebrow: "Makeup Artistry",
    title: "Makeup",
    subtitle:
      "Bridal, engagement, HD, and airbrush looks tailored to your natural glow.",
  },
  jewellery: {
    eyebrow: "Heritage & Fine Pieces",
    title: "Jewellery",
    subtitle:
      "Curated bridal sets, necklaces, earrings, and bangles available to buy or rent.",
  },
};

function formatAvailabilityBadge(
  availability?: JewelleryAvailability[],
): string | null {
  if (!availability || availability.length === 0) return null;
  const hasBuy = availability.includes("buy");
  const hasRent = availability.includes("rent");
  if (hasBuy && hasRent) return "Buy / Rent";
  if (hasBuy) return "Buy";
  if (hasRent) return "Rent";
  return null;
}

export function CataloguePage({ category }: CataloguePageProps): JSX.Element {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [likes, setLikes] = useState<string[]>(() => getLikes());
  const [search, setSearch] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [imageIndexes, setImageIndexes] = useState<Record<string, number>>({});
  const [lightbox, setLightbox] = useState<{
    item: Item;
    initialIndex: number;
  } | null>(null);
  const swipeStartRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const didSwipeRef = useRef(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getItems(category);
      setItems(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn't load the catalogue right now. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    setSearch("");
    setSelectedTags([]);
    setImageIndexes({});
    setLightbox(null);
    setLikes(getLikes());
    void loadItems();
  }, [category, loadItems]);

  useEffect(() => {
    const syncLikes = () => setLikes(getLikes());
    const syncItems = () => {
      void loadItems();
    };
    window.addEventListener("dnyana:likes-updated", syncLikes);
    window.addEventListener("dnyana:items-updated", syncItems);
    window.addEventListener("storage", syncLikes);
    return () => {
      window.removeEventListener("dnyana:likes-updated", syncLikes);
      window.removeEventListener("dnyana:items-updated", syncItems);
      window.removeEventListener("storage", syncLikes);
    };
  }, [loadItems]);

  const meta = CATEGORY_META[category];

  const allTags = useMemo(() => {
    const seen = new Set<string>();
    const tags: string[] = [];
    for (const item of items) {
      for (const tag of item.tags) {
        if (!seen.has(tag)) {
          seen.add(tag);
          tags.push(tag);
        }
      }
    }
    return tags;
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = items.filter((item) => {
      if (selectedTags.length > 0) {
        const matchesTag = selectedTags.some((tag) => item.tags.includes(tag));
        if (!matchesTag) return false;
      }

      if (query) {
        const inName = item.name.toLowerCase().includes(query);
        const inDesc = item.description.toLowerCase().includes(query);
        const inTags = item.tags.some((t) => t.toLowerCase().includes(query));
        if (!inName && !inDesc && !inTags) return false;
      }

      return true;
    });

    return [...filtered].sort(
      (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt),
    );
  }, [items, search, selectedTags]);

  function handleToggleTag(tag: string): void {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((entry) => entry !== tag) : [...prev, tag],
    );
  }

  function handleToggleLike(id: string): void {
    setLikes(toggleLike(id));
  }

  function handleNextImage(item: Item): void {
    if (item.images.length <= 1) return;
    setImageIndexes((prev) => {
      const current = prev[item.id] ?? 0;
      return { ...prev, [item.id]: (current + 1) % item.images.length };
    });
  }

  function handlePrevImage(item: Item): void {
    if (item.images.length <= 1) return;
    setImageIndexes((prev) => {
      const current = prev[item.id] ?? 0;
      return {
        ...prev,
        [item.id]: (current - 1 + item.images.length) % item.images.length,
      };
    });
  }

  function handleCardTouchStart(
    item: Item,
    event: React.TouchEvent<HTMLDivElement>,
  ): void {
    if (item.images.length <= 1 || event.touches.length !== 1) return;
    const touch = event.touches[0];
    didSwipeRef.current = false;
    swipeStartRef.current = { id: item.id, x: touch.clientX, y: touch.clientY };
  }

  function handleCardTouchEnd(
    item: Item,
    event: React.TouchEvent<HTMLDivElement>,
  ): void {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || start.id !== item.id || event.changedTouches.length !== 1) {
      return;
    }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
      didSwipeRef.current = true;
      if (dx < 0) {
        handleNextImage(item);
      } else {
        handlePrevImage(item);
      }
    }
  }

  function handleClearFilters(): void {
    setSearch("");
    setSelectedTags([]);
  }

  const hasActiveFilters = search.trim().length > 0 || selectedTags.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-12 sm:py-16 lg:px-10">
        <header className="border-b border-[#d6ad91]/40 pb-10">
          <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-[#a85d70]">
            {meta.eyebrow}
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="font-heading text-5xl text-[#762f40] sm:text-6xl">
              {meta.title}
            </h1>
            <p className="max-w-md text-sm leading-6 text-[#302126]/65">
              {meta.subtitle}
            </p>
          </div>
        </header>

        <section
          aria-label="Catalogue filters"
          className="mt-8 space-y-5 border-b border-[#d6ad91]/30 pb-8"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a85d70]"
                strokeWidth={1.6}
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${meta.title.toLowerCase()}...`}
                aria-label={`Search ${meta.title.toLowerCase()}`}
                className="h-11 w-full border border-[#d6ad91]/70 bg-[#fff9f5] pl-10 pr-9 text-sm text-[#302126] placeholder:text-[#302126]/40 focus:border-[#762f40] focus-visible:ring-2 focus-visible:ring-[#762f40]/35"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#302126]/50 hover:bg-[#f5e9e4] hover:text-[#762f40]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {!loading && !error && (
              <span className="text-xs text-[#302126]/55">
                {filteredItems.length}{" "}
                {filteredItems.length === 1 ? "item" : "items"}
              </span>
            )}
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by tags">
              {allTags.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleTag(tag)}
                    className={`rounded-full border px-3.5 py-1.5 text-[11px] font-medium capitalize tracking-[0.06em] transition-colors ${
                      active
                        ? "border-[#762f40] bg-[#762f40] text-[#fff9f5]"
                        : "border-[#d6ad91]/60 bg-[#f5e9e4]/55 text-[#302126]/80 hover:border-[#762f40]/50 hover:text-[#762f40]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="ml-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[#762f40] underline decoration-[#d6ad91] underline-offset-4 hover:text-[#a85d70]"
                >
                  Clear all
                </button>
              )}
            </div>
          )}
        </section>

        {loading ? (
          <section
            aria-label={`Loading ${meta.title} items`}
            className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex animate-pulse flex-col border border-[#d6ad91]/40 bg-[#fff9f5]"
              >
                <div className="aspect-[4/5] bg-[#f5e9e4]" />
                <div className="space-y-3 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="h-6 w-2/3 bg-[#f5e9e4]" />
                    <div className="h-5 w-16 bg-[#f5e9e4]" />
                  </div>
                  <div className="h-3.5 w-full bg-[#f5e9e4]/80" />
                  <div className="h-3.5 w-4/5 bg-[#f5e9e4]/80" />
                  <div className="flex gap-2 pt-3">
                    <div className="h-5 w-14 rounded-full bg-[#f5e9e4]" />
                    <div className="h-5 w-16 rounded-full bg-[#f5e9e4]" />
                  </div>
                </div>
              </div>
            ))}
          </section>
        ) : error ? (
          <div
            role="alert"
            className="my-16 border border-[#d6ad91]/60 bg-[#f5e9e4]/45 px-6 py-14 text-center"
          >
            <p className="font-heading text-3xl text-[#762f40]">
              Unable to load {meta.title.toLowerCase()}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#302126]/65">
              Something went wrong while fetching this collection. Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => void loadItems()}
              className="mt-6 inline-flex h-11 items-center gap-2 bg-[#762f40] px-6 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="my-16 border border-[#d6ad91]/50 bg-[#f5e9e4]/40 px-6 py-16 text-center">
            <p className="font-heading text-3xl text-[#762f40]">
              No items in {meta.title} yet
            </p>
            <p className="mt-2 text-sm text-[#302126]/65">
              This collection is currently empty. Check back soon for curated pieces.
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="my-16 border border-[#d6ad91]/50 bg-[#f5e9e4]/40 px-6 py-16 text-center">
            <p className="font-heading text-3xl text-[#762f40]">
              No matching pieces found
            </p>
            <p className="mt-2 text-sm text-[#302126]/65">
              Try adjusting your search or clearing the selected tag filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-6 inline-flex h-10 items-center bg-[#762f40] px-6 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70]"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <section
            aria-label={`${meta.title} items`}
            className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
          >
            {filteredItems.map((item) => {
              const activeImgIndex =
                item.images.length > 0
                  ? (imageIndexes[item.id] ?? 0) % item.images.length
                  : 0;
              const fullImg = item.images[activeImgIndex] ?? "";
              const thumbImg = fullImg ? getThumbnailUrl(fullImg) : "";
              const isLiked = likes.includes(item.id);
              const availabilityBadge =
                item.category === "jewellery"
                  ? formatAvailabilityBadge(item.availability)
                  : null;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col border border-[#d6ad91]/50 bg-[#fff9f5] transition-colors hover:border-[#762f40]/45"
                >
                  <div
                    onTouchStart={(event) => handleCardTouchStart(item, event)}
                    onTouchEnd={(event) => handleCardTouchEnd(item, event)}
                    className="relative aspect-[4/5] touch-pan-y overflow-hidden bg-[#f5e9e4]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (didSwipeRef.current) {
                          didSwipeRef.current = false;
                          return;
                        }
                        setLightbox({ item, initialIndex: activeImgIndex });
                      }}
                      aria-label={`Open ${item.name} photos`}
                      className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#762f40]"
                    >
                      {thumbImg ? (
                        <img
                          src={thumbImg}
                          alt={
                            item.images.length > 1
                              ? `${item.name} — photo ${activeImgIndex + 1} of ${item.images.length}`
                              : item.name
                          }
                          width={600}
                          height={750}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.16em] text-[#302126]/45">
                          No photo
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleLike(item.id)}
                      aria-pressed={isLiked}
                      aria-label={
                        isLiked
                          ? `Remove ${item.name} from favourites`
                          : `Like ${item.name}`
                      }
                      className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#302126] shadow-sm backdrop-blur-sm transition hover:bg-white"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isLiked
                            ? "fill-[#762f40] text-[#762f40]"
                            : "text-[#302126]"
                        }`}
                        strokeWidth={1.7}
                      />
                    </button>

                    {item.images.length > 1 && (
                      <>
                        <div className="pointer-events-none absolute bottom-3.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#302126]/35 px-2.5 py-1 backdrop-blur-sm">
                          {item.images.map((_, dotIndex) => (
                            <span
                              key={dotIndex}
                              className={`h-1.5 rounded-full transition-all ${
                                dotIndex === activeImgIndex
                                  ? "w-3.5 bg-[#fff9f5]"
                                  : "w-1.5 bg-[#fff9f5]/50"
                              }`}
                            />
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleNextImage(item)}
                          aria-label={`Next image for ${item.name}`}
                          className="absolute bottom-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/75 text-[#302126] shadow-sm backdrop-blur-sm transition hover:bg-white"
                        >
                          <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="min-w-0 font-heading text-2xl leading-snug text-[#762f40]">
                          {item.name}
                        </h2>
                        <span className="shrink-0 pt-0.5 text-sm font-semibold tabular-nums text-[#302126]">
                          ₹{item.price.toLocaleString("en-IN")}
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs leading-6 text-[#302126]/65">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-[#d6ad91]/35 pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {(item.category === "salon" ||
                          item.category === "makeup") &&
                          item.durationMins !== undefined && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#a85d70]">
                              <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                              {item.durationMins} min
                            </span>
                          )}

                        {availabilityBadge && (
                          <span className="inline-flex items-center border border-[#762f40]/30 bg-[#762f40]/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#762f40]">
                            {availabilityBadge}
                          </span>
                        )}
                      </div>

                      {item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-[#f5e9e4] px-2.5 py-0.5 text-[10px] font-medium capitalize tracking-[0.06em] text-[#302126]/75"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      <Footer />

      {lightbox && (
        <LightboxModal
          item={lightbox.item}
          initialIndex={lightbox.initialIndex}
          isLiked={likes.includes(lightbox.item.id)}
          onToggleLike={handleToggleLike}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
