import heroCubes from "../assets/hero-cubes.webp";
import { shortHash } from "../lib/format";
import { useRegistry } from "../lib/hooks";
import { Status } from "../services/registry";
import QuickCheck from "./QuickCheck";

export default function Hero() {
  const { blockNumber, releases } = useRegistry();
  // Decorative tag: the fingerprint of the newest approved release.
  const approved = releases
    .filter((r) => Number(r.status) === Status.Approved)
    .sort((a, b) => b.publishedAt - a.publishedAt)[0];
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden border-b border-line">
      <div
        className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_80%_70%_at_60%_40%,#000_30%,transparent_80%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute top-[8%] right-[-10%] size-[720px] rounded-full bg-[radial-gradient(circle,rgba(212,255,0,0.25),transparent_62%)] blur-3xl max-lg:top-[16%] max-lg:right-1/2 max-lg:size-[420px] max-lg:translate-x-1/2"
        aria-hidden
      />

      <div className="shell relative grid grid-cols-1 gap-x-12 pt-12 pb-16 sm:pt-16 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:[grid-template-areas:'head_visual'_'body_visual'] lg:pt-24 lg:pb-28">
        <div className="anim-fade-up lg:[grid-area:head]">
          <p className="eyebrow">[01] // Software supply-chain security</p>
          <h1
            id="hero-title"
            className="display mt-6 text-[clamp(34px,9.4vw,72px)] lg:mt-8 lg:text-[clamp(50px,4.95vw,72px)]"
          >
            <span className="block">Verify</span>
            <span className="block">before you</span>
            <span className="block text-lime [text-shadow:0_0_40px_rgba(212,255,0,0.35)]">
              install.
            </span>
          </h1>
        </div>

        <div
          className="relative mx-auto my-8 w-[min(78vw,360px)] sm:w-[min(60vw,420px)] lg:my-0 lg:w-full lg:max-w-[560px] lg:self-center lg:[grid-area:visual]"
          aria-hidden={false}
        >
          <div className="absolute inset-[12%] rounded-full bg-lime/25 blur-[70px]" aria-hidden />
          <img
            src={heroCubes}
            alt="Stacked glass blocks joined by glowing lime lines, with a padlock on the front block: a chain of sealed records"
            width={816}
            height={960}
            fetchPriority="high"
            className="animate-float relative w-full drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]"
          />
          <Tag className="top-[6%] -left-[4%] max-sm:hidden">[block #{blockNumber}] sealed</Tag>
          {approved && (
            <Tag className="right-[-2%] bottom-[14%] max-sm:hidden">
              sha-256 · {shortHash(approved.fileHash, 4, 4)}
            </Tag>
          )}
        </div>

        <div className="anim-fade-up [animation-delay:120ms] lg:[grid-area:body]">
          <p className="lede max-w-[540px] lg:mt-8 lg:text-[18px]">
            Drop any file you downloaded. We fingerprint it on your device and check it against an
            approved, tamper-proof record on the blockchain.
          </p>
          <div className="mt-8 max-w-[600px] lg:mt-10">
            <QuickCheck />
          </div>
        </div>
      </div>
    </section>
  );
}

function Tag({ children, className }) {
  return (
    <span
      className={`absolute flex items-center gap-2 rounded-md border border-line-strong bg-bg/70 px-2.5 py-1.5 font-mono text-[12px] tracking-[0.04em] text-fg-2 uppercase backdrop-blur-md ${className}`}
      aria-hidden
    >
      <span className="size-1.5 rounded-full bg-lime" />
      {children}
    </span>
  );
}
