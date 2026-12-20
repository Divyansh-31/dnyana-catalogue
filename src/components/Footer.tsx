import { Link } from "react-router-dom";

export function Footer(): JSX.Element {
  return (
    <footer id="contact" className="bg-[#302126] text-[#fff9f5]">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-6 py-14 md:grid-cols-[1.2fr_1fr_1fr_1fr] md:px-10 md:py-16">
        <div>
          <p className="font-heading text-3xl italic text-[#f5e9e4]">Dnyana&apos;s</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-[#d6ad91]">
            Salon · Makeup · Jewellery
          </p>
          <div className="mt-5 flex flex-wrap gap-5 text-xs uppercase tracking-[0.14em] text-[#fff9f5]/70">
            <Link to="/salon" className="transition-colors hover:text-[#fff9f5]">
              Salon
            </Link>
            <Link to="/makeup" className="transition-colors hover:text-[#fff9f5]">
              Makeup
            </Link>
            <Link to="/jewellery" className="transition-colors hover:text-[#fff9f5]">
              Jewellery
            </Link>
          </div>
        </div>

        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#d6ad91]">
            Address
          </p>
          <p className="text-sm leading-7 text-[#fff9f5]/75">
            18, Crescent Avenue
            <br />
            Kalyani Nagar, Pune
            <br />
            Maharashtra 411006
          </p>
        </div>

        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#d6ad91]">
            Hours
          </p>
          <p className="text-sm leading-7 text-[#fff9f5]/75">
            Tuesday – Sunday
            <br />
            10:00 AM – 7:00 PM
            <br />
            Monday Closed
          </p>
        </div>

        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#d6ad91]">
            Phone
          </p>
          <p className="text-sm leading-7 text-[#fff9f5]/75">
            +91 98000 00000
          </p>
          <p className="mt-1 text-xs text-[#fff9f5]/50">
            hello@dnyanasstudio.in
          </p>
        </div>
      </div>

      <div className="border-t border-[#fff9f5]/10">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-6 py-5 text-[10px] uppercase tracking-[0.14em] text-[#fff9f5]/45 sm:flex-row sm:items-center sm:justify-between md:px-10">
          <span>© 2025 Dnyana&apos;s Catalogue</span>
          <span>Pune · India</span>
        </div>
      </div>
    </footer>
  );
}
