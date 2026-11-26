import { ArrowLeft } from "lucide-react";
import BrokenCube from "../components/BrokenCube";
import { useDocumentTitle } from "../lib/hooks";
import { Link } from "../lib/Link";
import { useLocation } from "../lib/router";

export default function NotFound() {
  useDocumentTitle("Page not found");
  const { pathname } = useLocation();
  return (
    <section className="relative overflow-hidden">
      <div
        className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_40%,#000_20%,transparent_75%)]"
        aria-hidden
      />
      <div className="shell relative flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
        <div className="relative">
          <div className="absolute inset-[20%] rounded-full bg-lime/20 blur-[60px]" aria-hidden />
          <BrokenCube className="animate-float relative size-44 sm:size-56" />
        </div>
        <p className="eyebrow mt-6">[ERR] // Block not found</p>
        <h1 className="display mt-5 text-[clamp(96px,20vw,220px)] leading-[0.9]">
          4<span className="text-lime [text-shadow:0_0_60px_rgba(212,255,0,0.4)]">0</span>4
        </h1>
        <p className="mt-6 text-[22px] font-semibold text-fg sm:text-[26px]">
          This block doesn't exist.
        </p>
        <p className="mt-2 max-w-md font-mono text-[13px] break-all text-fg-2">{pathname}</p>
        <Link to="/" className="btn btn-primary btn-lg mt-10">
          <ArrowLeft className="size-4" aria-hidden />
          Back to home
        </Link>
      </div>
    </section>
  );
}
