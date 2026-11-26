import { ArrowRight } from "lucide-react";
import { shortAddress, shortHash, v } from "../../lib/format";
import StatusBadge from "../ui/StatusBadge";

export default function ReleasePreview({
  project,
  version,
  fingerprint,
  gitCommit,
  downloadUrl,
  proposer,
}) {
  let host = "";
  try {
    host = downloadUrl ? new URL(downloadUrl).host : "";
  } catch {
    host = "";
  }
  const rows = [
    { label: "Fingerprint", value: fingerprint ? shortHash(fingerprint, 10, 8) : null },
    { label: "Git commit", value: gitCommit || null },
    { label: "Download", value: host || null },
    { label: "Proposed by", value: `${shortAddress(proposer)} (you)` },
  ];
  return (
    <aside
      aria-label="Live preview"
      className="card-chamfer card-chamfer-lg relative overflow-hidden p-6 [--edge:rgba(212,255,0,0.25)] sm:p-8"
    >
      <div
        className="stripes-lime pointer-events-none absolute inset-x-0 top-0 h-28 [mask-image:linear-gradient(#000,transparent)]"
        aria-hidden
      />
      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="label">[Preview] How it will appear</p>
        </div>
        <p className="mt-6 text-[16px] font-semibold text-fg-2">{project}</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <p className={`display text-[48px] sm:text-[56px] ${version ? "text-fg" : "text-fg-3"}`}>
            {version ? v(version) : "v—"}
          </p>
          <StatusBadge kind="pending" label="Proposed" />
        </div>
        <dl className="mt-6 divide-y divide-line border-y border-line">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-4 py-3">
              <dt className="label">{r.label}</dt>
              <dd className={`truncate font-mono text-[13px] ${r.value ? "text-fg" : "text-fg-2"}`}>
                {r.value ?? "Not set"}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex items-center gap-3 font-mono text-[12px]">
          <span className="rounded-md border border-pending/40 bg-pending/10 px-2 py-1 text-pending">
            Proposed
          </span>
          <ArrowRight className="size-3.5 text-fg-2" aria-hidden />
          <span className="rounded-md border border-dashed border-line-strong px-2 py-1 text-fg-2">
            Approved
          </span>
          <ArrowRight className="size-3.5 text-fg-2" aria-hidden />
          <span className="rounded-md border border-dashed border-line-strong px-2 py-1 text-fg-2">
            Genuine
          </span>
        </div>
        <p className="mt-4 text-[14px] text-fg-2">
          Files with this fingerprint check as UNKNOWN until a second maintainer approves.
        </p>
      </div>
    </aside>
  );
}
