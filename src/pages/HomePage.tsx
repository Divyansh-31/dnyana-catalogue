import { ArrowRight, Sparkles, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { Footer } from "../components/Footer";
import { Navbar } from "../components/Navbar";

const CATEGORIES = [
  {
    title: "Salon",
    description: "Hair rituals, luminous facials, nails, and pre-bridal care.",
    to: "/salon",
    image:
      "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=85",
    alt: "Warm sunlit salon interior with styling chairs and mirrors",
  },
  {
    title: "Makeup",
    description: "Bridal, engagement, HD, and airbrush artistry tailored to you.",
    to: "/makeup",
    image:
      "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=900&q=85",
    alt: "Luminous bridal makeup look and soft hairstyling",
  },
  {
    title: "Jewellery",
    description: "Curated kundan, temple, and heritage pieces to buy or rent.",
    to: "/jewellery",
    image:
      "https://images.unsplash.com/photo-1611085583191-a3b181a88401?auto=format&fit=crop&w=900&q=85",
    alt: "Traditional gold and kundan bridal jewellery set",
  },
];

export function HomePage(): JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
      <div className="bg-[#762f40] px-6 py-2.5 text-center text-[9px] font-medium uppercase tracking-[0.2em] text-[#fff9f5]">
        Curated Catalogue · Salon, Makeup &amp; Jewellery
      </div>
      <Navbar />

      <main className="flex-1">
        <section className="mx-auto grid max-w-[1280px] items-stretch gap-8 px-6 pb-16 pt-8 sm:pt-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12 lg:px-10 lg:pb-24 lg:pt-16">
          <div className="flex flex-col justify-center py-8 lg:py-16">
            <div className="mb-7 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.25em] text-[#a85d70]">
              <span className="h-px w-8 bg-[#d6ad91]" /> The studio lookbook
            </div>
            <h1 className="max-w-[580px] font-heading text-[3.1rem] leading-[0.92] text-[#762f40] sm:text-7xl lg:text-[6.5rem]">
              Beauty, <span className="italic text-[#a85d70]">beautifully</span> curated.
            </h1>
            <p className="mt-8 max-w-[420px] text-sm leading-7 text-[#302126]/65 sm:text-base">
              Browse our signature salon rituals, bridal makeup artistry, and heritage jewellery pieces in one unhurried collection.
            </p>
            <div className="mt-9">
              <a
                href="#categories"
                onClick={(event) => {
                  event.preventDefault();
                  document
                    .getElementById("categories")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex h-12 items-center gap-2 bg-[#762f40] px-7 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70]"
              >
                Explore <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="mt-14 flex items-center gap-6 border-t border-[#d6ad91]/50 pt-6 text-xs text-[#302126]/55">
              <span className="flex items-center gap-2">
                <Star className="h-3.5 w-3.5 fill-[#d6ad91] text-[#d6ad91]" /> Salon · Makeup · Jewellery
              </span>
              <span className="hidden h-4 w-px bg-[#d6ad91] sm:block" />
              <span className="hidden sm:block">Pune Studio</span>
            </div>
          </div>

          <div className="relative min-h-[470px] overflow-hidden bg-[#f5e9e4] sm:min-h-[600px]">
            <img
              src="https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1400&q=88"
              alt="Woman with softly styled hair in warm natural light"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#302126]/35 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between text-[#fff9f5] sm:bottom-8 sm:left-8 sm:right-8">
              <div>
                <p className="font-heading text-2xl italic">Come as you are.</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#fff9f5]/75">
                  Leave feeling luminous
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#fff9f5]/60">
                <Sparkles className="h-4 w-4" />
              </div>
            </div>
          </div>
        </section>

        <section
          id="categories"
          className="scroll-mt-24 border-t border-[#d6ad91]/40 bg-[#f5e9e4]/45 lg:scroll-mt-28"
        >
          <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10 lg:py-24">
            <div className="mb-12 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-[#a85d70]">
                  Browse by category
                </p>
                <h2 className="mt-3 font-heading text-4xl text-[#762f40] sm:text-5xl">
                  The Studio Catalogue
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-6 text-[#302126]/65">
                Explore each collection for transparent pricing, durations, and curated looks.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              {CATEGORIES.map((category) => (
                <Link
                  key={category.title}
                  to={category.to}
                  className="group flex h-full flex-col border border-[#d6ad91]/50 bg-[#fff9f5] transition-colors hover:border-[#762f40]/50"
                >
                  <div className="aspect-[3/4] overflow-hidden bg-[#f5e9e4]">
                    <img
                      src={category.image}
                      alt={category.alt}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 items-start justify-between gap-4 p-6">
                    <div className="min-w-0">
                      <h3 className="font-heading text-3xl text-[#762f40]">
                        {category.title}
                      </h3>
                      <p className="mt-2 text-xs leading-6 text-[#302126]/65">
                        {category.description}
                      </p>
                    </div>
                    <ArrowRight
                      className="mt-2 h-4 w-4 shrink-0 text-[#a85d70] transition-transform group-hover:translate-x-1 group-hover:text-[#762f40]"
                      strokeWidth={1.5}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
