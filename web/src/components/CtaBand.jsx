import { ArrowRight } from "lucide-react";
import { Link } from "../lib/Link";
import Reveal from "./ui/Reveal";

export default function CtaBand() {
  return (
    <section aria-labelledby="cta-title" className="shell">
      <Reveal className="hover:drop-shadow-[0_0_48px_rgba(212,255,0,0.3)]">
        <Link
          to="/check"
          className="stripes-dark group relative flex flex-col gap-10 overflow-hidden rounded-card rounded-tr-none bg-lime px-6 py-10 text-ink [clip-path:polygon(0_0,calc(100%-28px)_0,100%_28px,100%_100%,0_100%)] hover:bg-lime-hover focus-visible:outline-offset-[-6px] focus-visible:outline-ink sm:px-10 sm:py-14 md:flex-row md:items-end md:justify-between lg:px-14 lg:py-16"
        >
          <div>
            <p className="font-mono text-[12px] font-semibold tracking-[0.1em] uppercase">
              [06] // Quick start
            </p>
            <h2 id="cta-title" className="display mt-5 text-[clamp(30px,5.4vw,76px)]">
              Got a file?
              <br />
              Check it now.
            </h2>
          </div>
          <span className="grid size-20 shrink-0 place-items-center self-end rounded-full bg-ink text-lime transition-transform duration-300 group-hover:translate-x-1 group-hover:-rotate-12 sm:size-24 md:self-auto">
            <ArrowRight className="size-8 sm:size-9" aria-hidden />
            <span className="sr-only">Go to Check a file</span>
          </span>
        </Link>
      </Reveal>
    </section>
  );
}
