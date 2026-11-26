import { CheckCheck, PackagePlus, ScanSearch } from "lucide-react";
import Reveal from "./ui/Reveal";

const steps = [
  {
    n: "01",
    title: "Publish",
    icon: PackagePlus,
    text: "A maintainer records the release's fingerprint on-chain, together with its version, git commit and download link.",
    fn: "publishRelease()",
  },
  {
    n: "02",
    title: "Approve",
    icon: CheckCheck,
    text: "A second maintainer confirms it. Until then it is not trusted, so one hacked account is never enough.",
    fn: "approveRelease()",
  },
  {
    n: "03",
    title: "Check",
    icon: ScanSearch,
    text: "Anyone drops the file on this site. It is fingerprinted in the browser and compared with the record: instant answer.",
    fn: "checkFile()",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="shell py-24 sm:py-32">
      <Reveal className="grid gap-8 lg:grid-cols-[1fr_minmax(0,440px)] lg:items-end">
        <div>
          <p className="eyebrow">[02] // Process</p>
          <h2 id="how-title" className="display display-lg mt-5">
            How
            <br />
            RIR works
          </h2>
        </div>
        <p className="lede">
          Three steps, three smart contract calls. Nothing to install for students, and no single
          person can push a fake release.
        </p>
      </Reveal>

      <ol className="relative mt-14 grid gap-5 md:mt-20 md:grid-cols-3 md:gap-6">
        {/* Thin lime line linking the steps */}
        <span
          className="pointer-events-none absolute top-[54px] right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-lime/0 via-lime/70 to-lime/0 md:block"
          aria-hidden
        />
        <span
          className="pointer-events-none absolute top-6 bottom-6 left-[27px] w-px bg-gradient-to-b from-lime/0 via-lime/60 to-lime/0 md:hidden"
          aria-hidden
        />
        {steps.map((s, i) => (
          <Reveal as="li" key={s.n} delay={i * 110} className="relative">
            <article className="card-chamfer card-chamfer-lg hover-glow relative h-full p-6 sm:p-8">
              <div className="flex items-start justify-between">
                <span className="display text-[44px] text-fg sm:text-[52px]">{s.n}.</span>
                <span className="relative grid size-14 place-items-center rounded-xl border border-lime/30 bg-[radial-gradient(circle_at_30%_25%,rgba(212,255,0,0.28),rgba(212,255,0,0.04)_70%)] text-lime shadow-[0_0_30px_-6px_rgba(212,255,0,0.5)]">
                  <s.icon className="size-6" aria-hidden />
                </span>
              </div>
              <h3 className="mt-10 text-[24px] font-semibold tracking-[0.01em] text-fg sm:mt-14">
                {s.title}
              </h3>
              <p className="mt-3 text-[16px] leading-relaxed text-fg-2">{s.text}</p>
              <p className="mt-8 border-t border-line pt-4 font-mono text-[12px] text-lime/90">
                {s.fn}
              </p>
            </article>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
