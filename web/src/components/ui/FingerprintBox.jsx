import CopyButton from "./CopyButton";

/**
 * Mono box with a copy button. On narrow screens the middle of the hash is
 * truncated; hovering or focusing reveals the full value.
 */
export default function FingerprintBox({ value, label, tone = "default", className = "" }) {
  const head = value.slice(0, 18);
  const tail = value.slice(-12);
  const toneCls =
    tone === "lime"
      ? "border-lime/30"
      : tone === "red"
        ? "border-revoked/35"
        : "border-line-strong";
  return (
    <div className={className}>
      {label && <div className="label mb-2">{label}</div>}
      <div
        className={`group flex items-center gap-2 rounded-lg border bg-bg/60 py-2 pr-2 pl-4 ${toneCls}`}
      >
        <code
          tabIndex={0}
          title={value}
          className="min-w-0 flex-1 rounded font-mono text-[13px] leading-relaxed text-fg"
          aria-label={`Fingerprint ${value}`}
        >
          <span className="hidden break-all group-focus-within:inline group-hover:inline lg:inline">
            {value}
          </span>
          <span className="group-focus-within:hidden group-hover:hidden lg:hidden">
            {head}
            <span className="text-fg-2">…</span>
            {tail}
          </span>
        </code>
        <CopyButton value={value} label="Copy fingerprint" withText />
      </div>
    </div>
  );
}
