import { ArrowLeft, ArrowRight, ExternalLink, Hourglass, ShieldX } from "lucide-react";
import LifecycleTimeline from "../components/release/LifecycleTimeline";
import AccessCard from "../components/ui/AccessCard";
import FingerprintBox from "../components/ui/FingerprintBox";
import { ReleaseBadge } from "../components/ui/StatusBadge";
import { formatDateTime, v } from "../lib/format";
import { useDocumentTitle, useRegistry } from "../lib/hooks";
import { Link } from "../lib/Link";
import AddressText from "../components/ui/AddressText";
import DemoDataBadge from "../components/ui/DemoDataBadge";
import { isZeroAddress, isZeroHash, normalizeFingerprint, Status } from "../services/registry";

export default function Release({ hash }) {
  const { releases, projects, ready } = useRegistry();
  // TODO(Sofia): replace mock with contract call. (getRelease + the release events)
  const fp = normalizeFingerprint(hash);
  const release = fp ? releases.find((r) => r.fileHash === fp) : undefined;
  const project = projects.find((p) => p.id === release?.projectId);
  const replacement =
    release && !isZeroHash(release.replacementHash)
      ? releases.find((r) => r.fileHash === release.replacementHash)
      : undefined;
  const status = Number(release?.status);
  useDocumentTitle(release ? `${project?.name} ${v(release.version)}` : "Release");

  if (!release) {
    if (!ready)
      return (
        <div className="shell py-24">
          <div className="skeleton h-80 rounded-card" />
        </div>
      );
    return (
      <AccessCard
        eyebrow="[?] // No record"
        title="Release not found"
        action={
          <Link to="/check" className="btn btn-primary">
            Check a file
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      >
        No release with this fingerprint is registered. If you downloaded a file with it, treat it
        as <strong className="text-fg">UNKNOWN</strong> and don't install it.
      </AccessCard>
    );
  }

  const meta = [
    {
      label: "Git commit",
      value: <span className="font-mono text-[15px]">{release.gitCommit}</span>,
    },
    { label: "Proposed by", value: <AddressText address={release.proposedBy} copy /> },
    {
      label: "Approved by",
      value: (
        <AddressText
          address={isZeroAddress(release.approvedBy) ? null : release.approvedBy}
          copy
        />
      ),
    },
    { label: "Proposed on", value: formatDateTime(release.publishedAt) },
    {
      label: "Approved on",
      value: release.approvedAt ? formatDateTime(release.approvedAt) : "Not yet",
    },
    ...(release.revokedAt
      ? [{ label: "Revoked on", value: formatDateTime(release.revokedAt) }]
      : []),
  ];

  return (
    <div className="shell pt-10 pb-8 sm:pt-14">
      <Link
        to="/history"
        className="inline-flex items-center gap-2 rounded text-[14px] font-medium text-fg-2 transition-colors hover:text-lime"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Registry history
      </Link>

      <header className="anim-fade-up mt-10 flex flex-col gap-6 border-b border-line pb-10 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">[R] // Release details</p>
          <p className="mt-5 text-[20px] font-semibold text-fg-2">{project?.name}</p>
          <h1 className="display mt-2 text-[clamp(64px,12vw,148px)]">
            <span className="sr-only">{project?.name} version </span>
            {v(release.version)}
          </h1>
        </div>
        <div className="flex flex-col items-start gap-3 md:items-end">
          <ReleaseBadge status={release.status} size="md" />
          <DemoDataBadge />
        </div>
      </header>

      {status === Status.Revoked && (
        <div
          role="alert"
          className="anim-fade-up mt-8 flex flex-col gap-4 rounded-card border border-revoked/50 bg-revoked/[0.09] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex items-start gap-4">
            <ShieldX className="mt-0.5 size-6 shrink-0 text-revoked" aria-hidden />
            <div>
              <p className="text-[18px] font-semibold text-fg">
                Revoked. Do not install this version.
              </p>
              <p className="mt-1 text-[15px] text-fg-2">
                Reason: <span className="text-fg">{release.revokeReason || "—"}</span>
              </p>
            </div>
          </div>
          {replacement && (
            <Link to={`/release/${replacement.fileHash}`} className="btn btn-primary shrink-0">
              Safe version: {v(replacement.version)}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      )}
      {status === Status.Proposed && (
        <div
          role="status"
          className="anim-fade-up mt-8 flex items-start gap-4 rounded-card border border-pending/40 bg-pending/[0.08] p-5 sm:p-6"
        >
          <Hourglass className="mt-0.5 size-5 shrink-0 text-pending" aria-hidden />
          <p className="text-[16px] text-fg">
            <strong className="font-semibold text-pending">Waiting for approval. </strong>A second
            maintainer hasn't confirmed this release, so it isn't trusted yet. A file with this
            fingerprint checks as UNKNOWN.
          </p>
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10">
        <div className="space-y-8">
          <section aria-labelledby="fp-title" className="card-chamfer card-chamfer-lg p-6 sm:p-8">
            <h2 id="fp-title" className="label">
              Fingerprint (SHA-256)
            </h2>
            <FingerprintBox
              value={release.fileHash}
              className="mt-3"
              tone={
                status === Status.Approved
                  ? "lime"
                  : status === Status.Revoked
                    ? "red"
                    : "default"
              }
            />
            <p className="mt-4 text-[14px] text-fg-2">
              A file is genuine only if its fingerprint is exactly this value and the release is
              approved.
            </p>
          </section>

          <section aria-labelledby="meta-title">
            <h2 id="meta-title" className="sr-only">
              Release metadata
            </h2>
            <dl className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
              {meta.map((m) => (
                <div key={m.label} className="bg-surface px-5 py-5">
                  <dt className="label">{m.label}</dt>
                  <dd className="mt-2 text-[16px] text-fg">{m.value}</dd>
                </div>
              ))}
              <div className="bg-surface px-5 py-5 sm:col-span-2">
                <dt className="label">Official download link</dt>
                <dd className="mt-2 min-w-0">
                  <a
                    href={release.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link inline-flex max-w-full items-center gap-2 font-mono text-[13px]"
                  >
                    <span className="truncate">{release.downloadUrl}</span>
                    <ExternalLink className="size-4 shrink-0" aria-hidden />
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <section aria-labelledby="life-title" className="card h-fit p-6 sm:p-8">
          <h2 id="life-title" className="flex items-center justify-between">
            <span className="display text-[18px]">Lifecycle</span>
            <span className="font-mono text-[12px] text-fg-2">on-chain</span>
          </h2>
          <div className="mt-8">
            <LifecycleTimeline release={release} />
          </div>
        </section>
      </div>
    </div>
  );
}
