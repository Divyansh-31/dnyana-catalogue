import { ArrowRight, Heart, Menu, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import logoImg from "../assets/logo.jpg";
import { getItems, getLikes, pruneLikes, toggleLike } from "../lib/catalogue";
import { getThumbnailUrl } from "../lib/image";
import type { Category, Item } from "../types";

const desktopLinks = [
  { label: "Home", to: "/" },
  { label: "Salon", to: "/salon" },
  { label: "Makeup", to: "/makeup" },
  { label: "Jewellery", to: "/jewellery" },
];

const menuLinks = [
  { label: "Home", to: "/" },
  { label: "Salon", to: "/salon" },
  { label: "Makeup", to: "/makeup" },
  { label: "Jewellery", to: "/jewellery" },
];

const CATEGORY_LABELS: Record<Category, string> = {
  salon: "Salon",
  makeup: "Makeup",
  jewellery: "Jewellery",
};

export function Navbar(): JSX.Element {
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [likes, setLikes] = useState<string[]>(() => getLikes());
  const [items, setItems] = useState<Item[]>([]);
  const [itemsLoaded, setItemsLoaded] = useState(false);

  const { pathname } = useLocation();
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const loadActiveItemsAndPrune = useCallback(async () => {
    try {
      const fetched = await getItems();
      setItems(fetched);
      setItemsLoaded(true);
      const validIds = new Set(fetched.map((item) => item.id));
      const pruned = pruneLikes(validIds);
      setLikes(pruned);
    } catch {
      setLikes(getLikes());
    }
  }, []);

  useEffect(() => {
    void loadActiveItemsAndPrune();
  }, [loadActiveItemsAndPrune, pathname]);

  useEffect(() => {
    const syncLikes = () => setLikes(getLikes());
    const syncItems = () => {
      void loadActiveItemsAndPrune();
    };
    window.addEventListener("dnyana:likes-updated", syncLikes);
    window.addEventListener("dnyana:items-updated", syncItems);
    window.addEventListener("storage", syncLikes);
    return () => {
      window.removeEventListener("dnyana:likes-updated", syncLikes);
      window.removeEventListener("dnyana:items-updated", syncItems);
      window.removeEventListener("storage", syncLikes);
    };
  }, [loadActiveItemsAndPrune]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen]);

  const likedItems = useMemo(() => {
    const byId = new Map(items.map((item) => [item.id, item]));
    return likes
      .map((id) => byId.get(id))
      .filter((item): item is Item => item !== undefined);
  }, [items, likes]);

  const badgeCount = itemsLoaded ? likedItems.length : likes.length;

  function handleOpenLikedDrawer(): void {
    setMenuOpen(false);
    setDrawerOpen(true);
    void loadActiveItemsAndPrune();
  }

  function handleRemoveLike(id: string): void {
    setLikes(toggleLike(id));
  }

  return (
    <>
      <header className="relative z-30 border-b border-[#d6ad91]/40 bg-[#fff9f5]/95 backdrop-blur">
        <div
          ref={menuContainerRef}
          className="relative mx-auto flex h-20 max-w-[1280px] items-center justify-between px-6 lg:h-24 lg:px-10"
        >
          <Link
            to="/"
            className="flex items-center gap-3"
            aria-label="Dnyana’s Studio & Academy home"
          >
            <img
              src={logoImg}
              alt="Dnyana’s Studio & Academy"
              className="h-11 w-11 rounded-full border border-[#d6ad91] object-cover lg:h-12 lg:w-12"
            />
            <span className="hidden text-[11px] font-medium uppercase leading-[1.15] tracking-[0.18em] text-[#302126] sm:block">
              Dnyana&rsquo;s
              <br />
              Studio &amp; Academy
            </span>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex" aria-label="Main navigation">
            {desktopLinks.map((link) => {
              const active = pathname === link.to;
              return (
                <Link
                  key={link.label}
                  to={link.to}
                  className={`text-xs font-medium uppercase tracking-[0.15em] transition-colors hover:text-[#762f40] ${
                    active
                      ? "text-[#762f40] underline decoration-[#d6ad91] decoration-2 underline-offset-8"
                      : "text-[#302126]/70"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-label={
                menuOpen
                  ? "Close menu"
                  : `Open menu${badgeCount > 0 ? ` (${badgeCount} liked)` : ""}`
              }
              className="relative inline-flex rounded-full p-2.5 text-[#302126] transition-colors hover:bg-[#f5e9e4]"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.5} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.5} />
              )}
              {badgeCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#762f40] px-1 text-[10px] font-semibold leading-none text-[#fff9f5]"
                >
                  {badgeCount}
                </span>
              )}
            </button>
          </div>

          {menuOpen && (
            <div
              role="region"
              aria-label="Hamburger menu"
              className="absolute left-0 right-0 top-full z-30 border-b border-t border-[#d6ad91]/40 bg-[#fff9f5] px-6 py-6 shadow-lg lg:left-auto lg:right-10 lg:w-72 lg:border"
            >
              <nav className="flex flex-col gap-4" aria-label="Menu navigation">
                {menuLinks.map((link) => {
                  const active = pathname === link.to;
                  return (
                    <Link
                      key={link.label}
                      to={link.to}
                      onClick={() => setMenuOpen(false)}
                      className={`w-fit text-xs font-medium uppercase tracking-[0.15em] transition-colors hover:text-[#762f40] ${
                        active
                          ? "text-[#762f40] underline decoration-[#d6ad91] decoration-2 underline-offset-8"
                          : "text-[#302126]/75"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-5 border-t border-[#d6ad91]/40 pt-5">
                <p className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#a85d70]">
                  Saved
                </p>
                <button
                  type="button"
                  onClick={handleOpenLikedDrawer}
                  className="flex w-full items-center justify-between border border-[#d6ad91]/60 bg-[#f5e9e4]/60 px-4 py-3 text-left transition-colors hover:border-[#762f40]/50 hover:bg-[#f5e9e4]"
                >
                  <span className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#762f40]">
                    <Heart
                      className={`h-4 w-4 ${
                        badgeCount > 0 ? "fill-[#762f40]" : ""
                      }`}
                      strokeWidth={1.6}
                    />
                    Liked items
                  </span>
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#762f40] px-1.5 text-[10px] font-semibold text-[#fff9f5]">
                    {badgeCount}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-[#302126]/45 backdrop-blur-[2px]"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Liked items"
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#d6ad91]/50 bg-[#fff9f5] text-[#302126] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#d6ad91]/40 px-6 py-5">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#a85d70]">
                  Your favourites
                </p>
                <h2 className="mt-1 font-heading text-3xl text-[#762f40]">
                  Liked items ({likedItems.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close liked items drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#302126] transition-colors hover:bg-[#f5e9e4]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {!itemsLoaded && likes.length > 0 ? (
                <ul className="space-y-4">
                  {likes.map((id) => (
                    <li
                      key={id}
                      className="flex animate-pulse gap-4 border border-[#d6ad91]/40 bg-[#fff9f5] p-3.5"
                    >
                      <div className="h-24 w-20 shrink-0 bg-[#f5e9e4]" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-3 w-16 bg-[#f5e9e4]" />
                        <div className="h-5 w-3/4 bg-[#f5e9e4]" />
                        <div className="h-3 w-20 bg-[#f5e9e4]" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : likedItems.length === 0 ? (
                <div className="border border-[#d6ad91]/50 bg-[#f5e9e4]/45 px-5 py-10 text-center">
                  <Heart
                    className="mx-auto h-7 w-7 text-[#a85d70]"
                    strokeWidth={1.4}
                  />
                  <p className="mt-3 font-heading text-2xl text-[#762f40]">
                    No liked items yet
                  </p>
                  <p className="mt-2 text-xs leading-6 text-[#302126]/65">
                    Tap the heart on any piece across Salon, Makeup, or Jewellery to save it here.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {menuLinks
                      .filter((link) => link.to !== "/")
                      .map((link) => (
                        <Link
                          key={link.to}
                          to={link.to}
                          onClick={() => setDrawerOpen(false)}
                          className="border border-[#d6ad91] px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-[#762f40] transition-colors hover:bg-[#762f40] hover:text-[#fff9f5]"
                        >
                          {link.label}
                        </Link>
                      ))}
                  </div>
                </div>
              ) : (
                <ul className="space-y-4">
                  {likedItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex gap-4 border border-[#d6ad91]/45 bg-[#fff9f5] p-3.5"
                    >
                      <Link
                        to={`/${item.category}`}
                        onClick={() => setDrawerOpen(false)}
                        className="h-24 w-20 shrink-0 overflow-hidden bg-[#f5e9e4]"
                      >
                        {item.images[0] && (
                          <img
                            src={getThumbnailUrl(item.images[0])}
                            alt={item.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#a85d70]">
                              {CATEGORY_LABELS[item.category]}
                            </p>
                            <h3 className="mt-0.5 font-heading text-xl text-[#762f40]">
                              {item.name}
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveLike(item.id)}
                            aria-label={`Remove ${item.name} from liked items`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#762f40] transition-colors hover:bg-[#f5e9e4]"
                          >
                            <Heart className="h-4 w-4 fill-[#762f40]" strokeWidth={1.6} />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold tabular-nums text-[#302126]">
                            ₹{item.price.toLocaleString("en-IN")}
                          </span>

                          <Link
                            to={`/${item.category}`}
                            onClick={() => setDrawerOpen(false)}
                            className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[#762f40] underline decoration-[#d6ad91] underline-offset-4 hover:text-[#a85d70]"
                          >
                            {CATEGORY_LABELS[item.category]}
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
