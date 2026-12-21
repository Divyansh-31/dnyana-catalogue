import { ArrowUpRight, Instagram } from "lucide-react";
import { Link } from "react-router-dom";
import logoImg from "../assets/logo.jpg";

const INSTAGRAM_ACCOUNTS = [
  {
    handle: "@makeupwaliartist_dnyana",
    url: "https://www.instagram.com/makeupwaliartist_dnyana/",
  },
  {
    handle: "@nails_by_dnyana",
    url: "https://www.instagram.com/nails_by_dnyana/",
  },
  {
    handle: "@dnyanas_studio_academy",
    url: "https://www.instagram.com/dnyanas_studio_academy/",
  },
];

export function Footer(): JSX.Element {
  return (
    <footer id="contact" className="bg-[#302126] text-[#fff9f5]">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-6 py-14 md:grid-cols-[1.2fr_1.1fr_0.9fr_1fr] md:px-10 md:py-16">
        <div>
          <div className="flex items-center gap-3.5">
            <img
              src={logoImg}
              alt="Dnyana’s Studio & Academy"
              loading="lazy"
              className="h-14 w-14 rounded-full border border-[#d6ad91]/70 object-cover"
            />
            <div>
              <p className="font-heading text-3xl italic text-[#f5e9e4]">
                Dnyana&rsquo;s
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-[#d6ad91]">
                Studio &amp; Academy
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-5 text-xs uppercase tracking-[0.14em] text-[#fff9f5]/70">
            <Link to="/salon" className="transition-colors hover:text-[#fff9f5]">
              Salon
            </Link>
            <Link to="/makeup" className="transition-colors hover:text-[#fff9f5]">
              Makeup
            </Link>
            <Link
              to="/jewellery"
              className="transition-colors hover:text-[#fff9f5]"
            >
              Jewellery
            </Link>
          </div>
        </div>

        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#d6ad91]">
            Address
          </p>
          <p className="text-sm leading-7 text-[#fff9f5]/75">
            Shop No 24, Kodre Plaza,
            <br />
            Riverfront Rd, Santipur, Kharadi,
            <br />
            Pune (CB, Pune, Maharashtra 411014
          </p>
        </div>

        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#d6ad91]">
            Hours
          </p>
          <p className="text-sm leading-7 text-[#fff9f5]/75">
            Monday – Saturday
            <br />
            10:00 AM – 9:00 PM
            <br />
            Sunday: 9:00 AM – 9:00 PM
          </p>
        </div>

        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#d6ad91]">
            Contact
          </p>
          <a
            href="tel:9923796386"
            className="inline-block text-sm leading-7 text-[#fff9f5]/85 transition-colors hover:text-[#f5e9e4]"
          >
            9923796386
          </a>

          <p className="mb-2.5 mt-5 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#d6ad91]">
            <Instagram className="h-3.5 w-3.5" />
            Instagram
          </p>
          <div className="flex flex-col gap-2 text-xs text-[#fff9f5]/75">
            {INSTAGRAM_ACCOUNTS.map((account) => (
              <a
                key={account.url}
                href={account.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-fit items-center gap-1.5 transition-colors hover:text-[#f5e9e4]"
              >
                <span>{account.handle}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-[#fff9f5]/10">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-6 py-5 text-[10px] uppercase tracking-[0.14em] text-[#fff9f5]/45 sm:flex-row sm:items-center sm:justify-between md:px-10">
          <span>© 2026 Dnyana&rsquo;s Studio &amp; Academy</span>
          <span>Kharadi · Pune</span>
        </div>
      </div>
    </footer>
  );
}
