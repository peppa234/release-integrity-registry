import { CheckCheck, Inbox } from "lucide-react";
import { useId, useState } from "react";
import { formatDateTime, isoTime, shortAddress, timeAgo, v } from "../../lib/format";
import { useNow } from "../../lib/hooks";
import { runTx } from "../../lib/tx";
import { approveRelease, sameAddress } from "../../services/registry";
import ConfirmTxModal from "../ui/ConfirmTxModal";
import FingerprintBox from "../ui/FingerprintBox";
import StatusBadge from "../ui/StatusBadge";
import CopyButton from "../ui/CopyButton";

export default function PendingList({ project, releases, account }) {
  const [target, setTarget] = useState(null);
  const now = useNow();

  if (releases.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-16 text-center">
        <Inbox className="size-10 text-fg-2" aria-hidden />
        <p className="mt-5 text-[20px] font-semibold text-fg">Nothing waiting for approval</p>
        <p className="mt-2 max-w-md text-[15px] text-fg-2">
          New releases in {project.name} appear here until a second maintainer confirms them.
        </p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-4">
        {releases.map((r) => {
          const own = sameAddress(r.proposedBy, account);
          return (
            <li
              key={r.fileHash}
              className="card-chamfer hover-glow flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:gap-8"
            >
              <div className="flex items-center gap-4 lg:w-44 lg:shrink-0 lg:flex-col lg:items-start lg:gap-2">
                <span className="display text-[32px]">{v(r.version)}</span>
                <StatusBadge kind="pending" label="Proposed" />
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="label shrink-0">Fingerprint</span>
                  <code className="truncate font-mono text-[13px] text-fg" title={r.fileHash}>
                    {r.fileHash}
                  </code>
                  <CopyButton value={r.fileHash} label="Copy fingerprint" />
                </div>
                <p className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-fg-2">
                  <span>
                    Proposed by{" "}
                    <span className="font-mono text-fg" title={r.proposedBy}>
                      {shortAddress(r.proposedBy)}
                    </span>
                    {own && (
                      <span className="ml-2 rounded-full border border-lime/40 px-2 py-0.5 font-mono text-[12px] text-lime">
                        you
                      </span>
                    )}
                  </span>
                  <time
                    dateTime={isoTime(r.publishedAt)}
                    title={formatDateTime(r.publishedAt)}
                  >
                    {timeAgo(r.publishedAt, now)}
                  </time>
                </p>
              </div>
              <ApproveButton own={own} onClick={() => setTarget(r)} version={r.version} />
            </li>
          );
        })}
      </ul>

      <ConfirmTxModal
        open={!!target}
        onClose={() => setTarget(null)}
        eyebrow="[TX] // approveRelease"
        title={target ? `Approve ${v(target.version)}?` : ""}
        confirmLabel="Approve release"
        onConfirm={async () => {
          if (!target) return { ok: false };
          return runTx(() => approveRelease(target.fileHash), {
            pending: `Approving ${v(target.version)}`,
            success: `${v(target.version)} approved`,
            successMessage: "Files with this fingerprint now check as GENUINE.",
          });
        }}
      >
        {target && (
          <div className="space-y-4">
            <p className="text-[16px] leading-relaxed text-fg-2">
              Only approve if you verified that this fingerprint belongs to the official{" "}
              <span className="text-fg">{project.name}</span> build of commit{" "}
              <span className="font-mono text-fg">{target.gitCommit}</span>.
            </p>
            <FingerprintBox value={target.fileHash} label="Fingerprint" />
          </div>
        )}
      </ConfirmTxModal>
    </>
  );
}

function ApproveButton({ own, onClick, version }) {
  const tip = useId();
  if (!own) {
    return (
      <button type="button" className="btn btn-primary shrink-0" onClick={onClick}>
        <CheckCheck className="size-4" aria-hidden />
        Approve <span className="sr-only">{v(version)}</span>
      </button>
    );
  }
  return (
    <span className="group/tip relative shrink-0">
      <button
        type="button"
        className="btn btn-primary w-full"
        aria-disabled="true"
        aria-describedby={tip}
        onClick={(e) => e.preventDefault()}
      >
        <CheckCheck className="size-4" aria-hidden />
        Approve <span className="sr-only">{v(version)}</span>
      </button>
      <span
        id={tip}
        role="tooltip"
        className="pointer-events-none absolute right-0 bottom-[calc(100%+10px)] z-20 w-64 rounded-lg border border-line-strong bg-raised px-3 py-2.5 text-[13px] leading-snug text-fg opacity-0 shadow-xl transition-opacity group-focus-within/tip:opacity-100 group-hover/tip:opacity-100"
      >
        You can't approve your own release. A second maintainer must confirm it.
      </span>
    </span>
  );
}
