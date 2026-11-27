import { TriangleAlert } from "lucide-react";
import { useId, useState } from "react";
import { shortHash, v } from "../../lib/format";
import { runTx } from "../../lib/tx";
import { revokeRelease, Status, ZERO_HASH } from "../../services/registry";
import ConfirmTxModal from "../ui/ConfirmTxModal";

export default function RevokeModal({ release, releases, onClose }) {
  const id = useId();
  const [reason, setReason] = useState("");
  const [replacement, setReplacement] = useState("");
  // The parent gives this component a new key per release, so the form starts empty each time.

  // Only approved releases of the same project can be a safe replacement.
  const options = release
    ? releases.filter(
        (r) =>
          r.projectId === release.projectId &&
          Number(r.status) === Status.Approved &&
          r.fileHash !== release.fileHash,
      )
    : [];

  return (
    <ConfirmTxModal
      open={!!release}
      onClose={onClose}
      tone="danger"
      eyebrow="[TX] // revokeRelease"
      title={release ? `Revoke ${v(release.version)}?` : ""}
      confirmLabel={release ? `Revoke ${v(release.version)}` : "Revoke"}
      canConfirm={reason.trim().length > 0}
      note={<RevokeWarning />}
      onConfirm={async () => {
        if (!release) return { ok: false };
        return runTx(() => revokeRelease(release.fileHash, reason, replacement || ZERO_HASH), {
          pending: `Revoking ${v(release.version)}`,
          success: `${v(release.version)} revoked`,
          successMessage: "Anyone checking this file now sees REVOKED.",
        });
      }}
    >
      {release && (
        <div className="space-y-5">
          <p className="rounded-lg border border-line bg-white/[0.02] px-4 py-3 font-mono text-[13px] text-fg-2">
            <span className="text-fg">{v(release.version)}</span> ·{" "}
            {shortHash(release.fileHash, 10, 8)}
          </p>
          <div>
            <label
              htmlFor={`${id}-reason`}
              className="flex items-baseline gap-2 text-[15px] font-semibold text-fg"
            >
              Reason <span className="font-mono text-[12px] font-medium text-lime">required</span>
            </label>
            <p id={`${id}-reason-hint`} className="mt-1 text-[14px] text-fg-2">
              Shown publicly to everyone who checks this file.
            </p>
            <textarea
              id={`${id}-reason`}
              rows={3}
              className="input mt-2.5"
              placeholder="e.g. Security bug in login"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-describedby={`${id}-reason-hint`}
              data-autofocus
              maxLength={140}
              required
            />
          </div>
          <div>
            <label htmlFor={`${id}-rep`} className="text-[15px] font-semibold text-fg">
              Safe replacement
            </label>
            <p id={`${id}-rep-hint`} className="mt-1 text-[14px] text-fg-2">
              Only approved releases of this project can be chosen.
            </p>
            <select
              id={`${id}-rep`}
              className="input mt-2.5"
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
              aria-describedby={`${id}-rep-hint`}
            >
              <option value="">No replacement</option>
              {options.map((r) => (
                <option key={r.fileHash} value={r.fileHash}>
                  {v(r.version)} · approved · {shortHash(r.fileHash)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {release && (
        <span className="sr-only" aria-live="polite">
          {reason.trim() ? "" : "Enter a reason to enable the revoke button."}
        </span>
      )}
    </ConfirmTxModal>
  );
}

export function RevokeWarning() {
  return (
    <p className="flex items-start gap-2.5 rounded-lg border border-revoked/45 bg-revoked/10 px-4 py-3 text-[14px] font-medium text-fg">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-revoked" aria-hidden />
      Revoking is permanent and can't be undone.
    </p>
  );
}
