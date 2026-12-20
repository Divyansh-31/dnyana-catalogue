import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Footer } from "../components/Footer";
import { Navbar } from "../components/Navbar";

export function NotFoundPage(): JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-start justify-center px-6 py-24 lg:px-10">
        <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-[#a85d70]">
          404
        </p>
        <h1 className="mt-3 font-heading text-5xl text-[#762f40] sm:text-6xl">
          Page not found
        </h1>
        <p className="mt-4 max-w-md text-sm leading-7 text-[#302126]/65">
          The page you are looking for does not exist or may have moved.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex h-11 items-center gap-2 bg-[#762f40] px-6 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>
      </main>
      <Footer />
    </div>
  );
}
