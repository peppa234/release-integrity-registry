import { Check, X } from "lucide-react";
import Reveal from "./ui/Reveal";

const rows = [
  {
    normal: "The fingerprint can be swapped by a hacker",
    rir: "The fingerprint is locked on-chain",
  },
  { normal: "One account decides what is published", rir: "Two maintainers must agree" },
  { normal: "Bad releases silently stay online", rir: "Revoked releases point to a safe one" },
];

export default function WhyBlockchain() {
  return (
    <section aria-labelledby="why-title" className="shell py-24 sm:py-32">
      <div className="grid grid-cols-1 gap-14 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <p className="eyebrow">[04] // Why blockchain</p>
          <h2 id="why-title" className="display display-md mt-5 !leading-[1.08]">
            A hacked site can lie. <span className="text-lime">The chain can't.</span>
          </h2>
          <div className="mt-8 space-y-4 text-[17px] leading-relaxed text-fg-2">
            <p>
              <span className="font-mono text-[13px] text-lime">FEB 2016 · </span>
              Attackers broke into the Linux Mint website and pointed its download link to a copy of
              the system with a hidden backdoor. People who checked the fingerprint shown on the
              page had no defence: whoever controls the page controls that number too.
            </p>
            <p className="text-fg">
              RIR keeps the fingerprint somewhere a hacked website can't reach. It sits on a
              blockchain, approved by two maintainers, and can't be changed in secret. A swapped
              file simply fails the check.
            </p>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="card-chamfer card-chamfer-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">A normal download website compared with RIR</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="w-1/2 px-5 py-5 sm:px-7">
                    <span className="label">Normal website</span>
                  </th>
                  <th
                    scope="col"
                    className="w-1/2 border-l border-line bg-lime/[0.04] px-5 py-5 sm:px-7"
                  >
                    <span className="label !text-lime">RIR</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.rir} className="border-b border-line last:border-0">
                    <td className="px-5 py-6 align-top sm:px-7">
                      <span className="flex gap-3 text-[15px] leading-snug text-fg-2 sm:text-[16px]">
                        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-revoked/15 text-revoked">
                          <X className="size-3.5" strokeWidth={2.5} aria-hidden />
                        </span>
                        <span>
                          <span className="sr-only">Weakness: </span>
                          {r.normal}
                        </span>
                      </span>
                    </td>
                    <td className="border-l border-line bg-lime/[0.04] px-5 py-6 align-top sm:px-7">
                      <span className="flex gap-3 text-[15px] leading-snug font-medium text-fg sm:text-[16px]">
                        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-lime text-ink">
                          <Check className="size-3.5" strokeWidth={3} aria-hidden />
                        </span>
                        <span>
                          <span className="sr-only">Strength: </span>
                          {r.rir}
                        </span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
