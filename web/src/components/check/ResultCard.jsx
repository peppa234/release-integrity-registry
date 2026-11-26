import {
  ArrowRight,
  CircleCheck,
  CircleHelp,
  ExternalLink,
  Hourglass,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { forwardRef } from "react";
import { formatDate, shortAddress, v } from "../../lib/format";
import { Link } from "../../lib/Link";
import { isZeroAddress, Status, verdictFor } from "../../services/registry";

/** The main moment of /check: big, unmistakable icon + word + colour. */
const ResultCard = forwardRef(function ResultCard({ outcome, onReset }, headingRef) {
  const { status, release, replacement, project, official } = outcome;
  const verdict = verdictFor(status);

  if (verdict === "GENUINE" && release) {
    return (
      <article className="card-chamfer card-chamfer-lg anim-fade-up anim-pulse-genuine relative overflow-hidden [--cut:28px] [--edge:rgba(212,255,0,0.6)] [--fill:#131609]">
        <Glow className="bg-lime/30" />
        <div className="relative p-6 sm:p-10">
          <Header
            ref={headingRef}
            icon={<CircleCheck className="size-10 sm:size-12" strokeWidth={1.8} aria-hidden />}
            iconCls="bg-lime text-ink shadow-[0_0_50px_rgba(212,255,0,0.55)]"
            word="Genuine"
            wordCls="text-genuine"
          >
            This file matches{" "}
            <strong className="text-fg">
              {project?.name} {v(release.version)}
            </strong>
            , approved by 2 maintainers.
          </Header>
          <Details release={release} project={project} />
          <Actions release={release} onReset={onReset} />
        </div>
      </article>
    );
  }

  if (verdict === "REVOKED" && release) {
    return (
      <article className="card-chamfer card-chamfer-lg anim-fade-up relative overflow-hidden shadow-[0_30px_90px_-40px_rgba(255,77,77,0.5)] [--cut:28px] [--edge:rgba(255,77,77,0.65)] [--fill:#1a1012]">
        <Glow className="bg-revoked/25" />
        <div className="relative p-6 sm:p-10">
          <Header
            ref={headingRef}
            icon={<TriangleAlert className="size-10 sm:size-12" strokeWidth={1.8} aria-hidden />}
            iconCls="bg-revoked text-ink shadow-[0_0_50px_rgba(255,77,77,0.5)]"
            word="Revoked"
            suffix="Do not install."
            wordCls="text-revoked"
          >
            <strong className="text-fg">
              {project?.name} {v(release.version)}
            </strong>{" "}
            was marked dangerous by its maintainers.
          </Header>

          <dl className="mt-8 grid gap-px overflow-hidden rounded-card border border-revoked/25 bg-revoked/20 sm:grid-cols-[2fr_1fr]">
            <div className="bg-[#1d1113] p-5">
              <dt className="label !text-revoked">Reason</dt>
              <dd className="mt-2 text-[18px] font-medium text-fg">{release.revokeReason || "—"}</dd>
            </div>
            <div className="bg-[#1d1113] p-5">
              <dt className="label !text-revoked">Revoked on</dt>
              <dd className="mt-2 text-[18px] font-medium text-fg">
                {release.revokedAt ? formatDate(release.revokedAt) : "—"}
              </dd>
            </div>
          </dl>

          {replacement ? (
            <Link
              to={`/release/${replacement.fileHash}`}
              className="group mt-5 flex items-center justify-between gap-4 rounded-card border border-lime/45 bg-lime/[0.08] px-5 py-4 transition-colors hover:bg-lime/[0.14]"
            >
              <span className="flex items-center gap-3">
                <CircleCheck className="size-6 shrink-0 text-lime" aria-hidden />
                <span>
                  <span className="block text-[18px] font-semibold text-lime">
                    Safe version: {v(replacement.version)}
                  </span>
                  <span className="block text-[14px] text-fg-2">
                    Approved replacement. Download it from the official link.
                  </span>
                </span>
              </span>
              <ArrowRight
                className="size-5 shrink-0 text-lime transition-transform group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
          ) : (
            <p className="mt-5 rounded-card border border-line px-5 py-4 text-[15px] text-fg-2">
              No safe replacement was named. Ask the maintainers before installing anything.
            </p>
          )}
          <Details release={release} project={project} compact />
          <Actions release={release} onReset={onReset} />
        </div>
      </article>
    );
  }

  // UNKNOWN: no record, or a record that is still only Proposed.
  return (
    <article className="card-chamfer card-chamfer-lg anim-fade-up relative overflow-hidden [--cut:28px] [--edge:rgba(155,161,170,0.45)] [--fill:#15171b]">
      <Glow className="bg-white/10" />
      <div className="relative p-6 sm:p-10">
        <Header
          ref={headingRef}
          icon={<CircleHelp className="size-10 sm:size-12" strokeWidth={1.8} aria-hidden />}
          iconCls="bg-unknown/20 text-unknown border border-unknown/40"
          word="Unknown"
          suffix="Not in the registry."
          wordCls="text-unknown"
        >
          We couldn't find an approved release with this fingerprint. The file may have been{" "}
          <strong className="text-fg">tampered with</strong>, corrupted or it may be{" "}
          <strong className="text-fg">fake</strong>. Don't install it.
        </Header>

        {Number(status) === Status.Proposed && release && (
          <p className="mt-6 flex items-start gap-3 rounded-card border border-pending/40 bg-pending/[0.08] px-4 py-3 text-[15px] leading-snug text-fg">
            <Hourglass className="mt-0.5 size-4 shrink-0 text-pending" aria-hidden />
            <span>
              <strong className="font-semibold text-pending">Pending · </strong>A release with this
              fingerprint ({project?.name} {v(release.version)}) is waiting for a second
              maintainer's approval. It isn't trusted yet.
            </span>
          </p>
        )}

        <div className="mt-8 rounded-card border border-line bg-bg/50 p-5">
          <p className="label">What to do</p>
          <p className="mt-2 text-[16px] text-fg">
            Delete this copy. Download the app again, only from the official link, and check the new
            file.
          </p>
          {official.length > 0 && (
            <ul className="mt-4 space-y-2">
              {official.map(({ project: p, release: r }) => (
                <li key={r.fileHash}>
                  <a
                    href={r.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link inline-flex items-center gap-2 text-[15px] font-medium"
                  >
                    Official link: {p.name} {v(r.version)}
                    <ExternalLink className="size-4" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={onReset}>
            <RotateCcw className="size-4" aria-hidden />
            Check another file
          </button>
          {release && (
            <Link to={`/release/${release.fileHash}`} className="btn btn-secondary">
              View pending release
            </Link>
          )}
        </div>
      </div>
    </article>
  );
});

export default ResultCard;

function Glow({ className }) {
  return (
    <div
      className={`pointer-events-none absolute -top-32 -left-20 size-[420px] rounded-full blur-[100px] ${className}`}
      aria-hidden
    />
  );
}

const Header = forwardRef(function Header({ icon, iconCls, word, suffix, wordCls, children }, ref) {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
      <span
        className={`grid size-20 shrink-0 place-items-center rounded-2xl sm:size-24 ${iconCls}`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h2 ref={ref} tabIndex={-1} className="rounded-md">
          <span className={`display block text-[clamp(38px,7vw,72px)] ${wordCls}`}>{word}</span>
          {suffix && (
            <span className="mt-3 block text-[22px] font-semibold text-fg sm:text-[26px]">
              {suffix}
            </span>
          )}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-fg-2 sm:text-[18px]">
          {children}
        </p>
      </div>
    </div>
  );
});

function Details({ release, project, compact = false }) {
  const items = [
    { label: "Project", value: project?.name ?? "—" },
    { label: "Version", value: v(release.version) },
    { label: "Published", value: formatDate(release.publishedAt) },
    { label: "Git commit", value: release.gitCommit, mono: true },
    {
      label: "Proposed by",
      value: <span title={release.proposedBy}>{shortAddress(release.proposedBy)}</span>,
      mono: true,
    },
    {
      label: "Approved by",
      value: !isZeroAddress(release.approvedBy) ? (
        <span title={release.approvedBy}>{shortAddress(release.approvedBy)}</span>
      ) : (
        "—"
      ),
      mono: true,
    },
  ];
  return (
    <dl
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3 ${compact ? "mt-5" : "mt-8"}`}
    >
      {items.map((it) => (
        <div key={it.label} className="bg-bg/80 px-4 py-4 sm:px-5">
          <dt className="label">{it.label}</dt>
          <dd
            className={`mt-1.5 truncate text-fg ${it.mono ? "font-mono text-[14px]" : "text-[16px] font-medium"}`}
          >
            {it.value}
          </dd>
        </div>
      ))}
      <div className="col-span-2 bg-bg/80 px-4 py-4 sm:col-span-3 sm:px-5">
        <dt className="label">Official download</dt>
        <dd className="mt-1.5 min-w-0">
          <a
            href={release.downloadUrl}
            target="_blank"
            rel="noreferrer"
            className="text-link inline-flex max-w-full items-center gap-2 font-mono text-[13px]"
          >
            <span className="truncate">{release.downloadUrl.replace(/^https?:\/\//, "")}</span>
            <ExternalLink className="size-3.5 shrink-0" aria-hidden />
          </a>
        </dd>
      </div>
    </dl>
  );
}

function Actions({ release, onReset }) {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link to={`/release/${release.fileHash}`} className="btn btn-primary">
        View release details
        <ArrowRight className="size-4" aria-hidden />
      </Link>
      <button type="button" className="btn btn-secondary" onClick={onReset}>
        <RotateCcw className="size-4" aria-hidden />
        Check another file
      </button>
    </div>
  );
}
