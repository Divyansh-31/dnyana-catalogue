import { Footer } from "../components/Footer";
import { Navbar } from "../components/Navbar";

interface PlaceholderPageProps {
  title: string;
  eyebrow: string;
}

export function PlaceholderPage({ title, eyebrow }: PlaceholderPageProps): JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center px-6 py-24 lg:px-10">
        <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-[#a85d70]">
          {eyebrow}
        </p>
        <h1 className="mt-4 font-heading text-5xl text-[#762f40] sm:text-6xl">
          {title}
        </h1>
        <p className="mt-4 max-w-md text-sm leading-7 text-[#302126]/65">
          Placeholder page for the {title.toLowerCase()} section.
        </p>
      </main>
      <Footer />
    </div>
  );
}
