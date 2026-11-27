import { CircleCheck, CircleHelp, TriangleAlert } from "lucide-react";
import { shortHash, v } from "../lib/format";
import { useRegistry } from "../lib/hooks";
import { isZeroHash, Status, TAMPERED_DEMO_HASH } from "../services/registry";
import Reveal from "./ui/Reveal";

/** The three example cards, filled from the registry data (shared mock for now). */
function exampleResults({ releases, projects }) {
  const projectOf = (r) => projects.find((p) => p.id === r.projectId)?.name ?? `Project ${r.projectId}`;
  const newest = (status) =>
    releases
      .filter((r) => Number(r.status) === status)
      .sort((a, b) => b.publishedAt - a.publishedAt)[0];
  const genuine = newest(Status.Approved);
  const revoked = newest(Status.Revoked);
  const replacement =
    revoked && !isZeroHash(revoked.replacementHash)
      ? releases.find((r) => r.fileHash === revoked.replacementHash)
      : undefined;

  return [
    {
      word: "Genuine",
      icon: CircleCheck,
      line: "Matches an approved release",
      meta: genuine ? `${projectOf(genuine)} ${v(genuine.version)} · approved by a second maintainer` : "—",
      fp: genuine?.fileHash,
      card: "[--edge:rgba(212,255,0,0.45)] shadow-[0_30px_90px_-40px_rgba(212,255,0,0.55)]",
      tone: "text-genuine",
      glow: "bg-lime/25",
    },
    {
      word: "Revoked",
      icon: TriangleAlert,
      line: replacement
        ? `Marked dangerous, use ${v(replacement.version)} instead`
        : "Marked dangerous. Don't install it.",
      meta: revoked ? `${projectOf(revoked)} ${v(revoked.version)} · ${revoked.revokeReason}` : "—",
      fp: revoked?.fileHash,
      card: "[--edge:rgba(255,77,77,0.45)]",
      tone: "text-revoked",
      glow: "bg-revoked/20",
    },
    {
      word: "Unknown",
      icon: CircleHelp,
      line: "Not in the registry. Don't install it.",
      meta: "No matching record on-chain",
      fp: TAMPERED_DEMO_HASH,
      card: "[--edge:rgba(155,161,170,0.35)]",
      tone: "text-unknown",
      glow: "bg-white/10",
    },
  ];
}

export default function ResultCards() {
  const results = exampleResults(useRegistry());
  return (
    <section aria-labelledby="answers-title" className="border-y border-line bg-surface/40">
      <div className="shell py-24 sm:py-32">
        <Reveal className="grid gap-8 lg:grid-cols-[1fr_minmax(0,440px)] lg:items-end">
          <div>
            <p className="eyebrow">[03] // Results</p>
            <h2 id="answers-title" className="display display-lg mt-5">
              Three
              <br />
              answers
            </h2>
          </div>
          <p className="lede">
            Every check ends in one of these. Each comes with an icon and a word, so it reads the
            same for everyone.
          </p>
        </Reveal>
        <ul className="mt-14 grid gap-5 md:mt-20 md:grid-cols-3 md:gap-6">
          {results.map((r, i) => (
            <Reveal as="li" key={r.word} delay={i * 110}>
              <article
                className={`card-chamfer card-chamfer-lg hover-glow relative h-full overflow-hidden p-6 sm:p-8 ${r.card}`}
              >
                <div
                  className={`pointer-events-none absolute -top-16 -left-10 size-48 rounded-full blur-3xl ${r.glow}`}
                  aria-hidden
                />
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12px] text-fg-2">[0{i + 1}]</span>
                    <span className="font-mono text-[12px] text-fg-2">checkFile()</span>
                  </div>
                  <r.icon className={`mt-10 size-14 ${r.tone}`} strokeWidth={1.6} aria-hidden />
                  <h3 className={`display mt-6 text-[30px] sm:text-[34px] ${r.tone}`}>{r.word}</h3>
                  <p className="mt-3 text-[18px] font-medium text-fg">{r.line}</p>
                  <p className="mt-1 text-[15px] text-fg-2">{r.meta}</p>
                  <p className="mt-8 rounded-lg border border-line bg-bg/60 px-3 py-2 font-mono text-[12px] text-fg-2">
                    {shortHash(r.fp, 10, 8)}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
