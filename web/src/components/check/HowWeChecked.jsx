import { ChevronDown } from "lucide-react";
import { statusName } from "../../services/registry";

export default function HowWeChecked({ fingerprint, release, status, blockNumber }) {
  const match = !!release && release.fileHash === fingerprint.toLowerCase();
  return (
    <details className="group card mt-5 overflow-hidden">
      <summary className="flex items-center justify-between gap-4 rounded-card px-5 py-4 text-[15px] font-medium text-fg hover:bg-white/[0.02] sm:px-6">
        <span className="flex items-center gap-3">
          <span className="font-mono text-[12px] text-lime">[?]</span>
          How we checked
        </span>
        <ChevronDown
          className="size-4 text-fg-2 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="border-t border-line px-5 py-5 sm:px-6">
        <dl className="space-y-4">
          <Row label="Your fingerprint" hint="SHA-256, computed on your device">
            {fingerprint}
          </Row>
          <Row label="On-chain record" hint={`checkFile() · block #${blockNumber}`}>
            {release
              ? `${release.fileHash} · status ${statusName(status)}`
              : "No record with this fingerprint"}
          </Row>
          <div className="grid gap-1 sm:grid-cols-[200px_1fr] sm:gap-6">
            <dt className="label pt-0.5">Match</dt>
            <dd
              className={`font-mono text-[14px] font-semibold ${match ? "text-lime" : "text-revoked"}`}
            >
              {match ? "Yes · identical bytes" : "No"}
            </dd>
          </div>
        </dl>
        <p className="mt-5 text-[14px] text-fg-2">
          Any change to a file, even a single byte, produces a completely different fingerprint.
          Only the fingerprint is compared; your file was never uploaded.
        </p>
      </div>
    </details>
  );
}

function Row({ label, hint, children }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[200px_1fr] sm:gap-6">
      <dt>
        <span className="label block">{label}</span>
        <span className="mt-0.5 block text-[12px] text-fg-2">{hint}</span>
      </dt>
      <dd className="font-mono text-[13px] break-all text-fg">{children}</dd>
    </div>
  );
}
