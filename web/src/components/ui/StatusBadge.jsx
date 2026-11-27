import { kindForRelease, statusIcons } from "../../lib/status";

const styles = {
  genuine: "text-genuine border-genuine/35 bg-genuine/10",
  revoked: "text-revoked border-revoked/40 bg-revoked/10",
  unknown: "text-unknown border-unknown/30 bg-unknown/10",
  pending: "text-pending border-pending/40 bg-pending/10",
};

/** Status is always icon + word + colour, never colour alone. */
export default function StatusBadge({ kind, label, size = "sm", className = "" }) {
  const Icon = statusIcons[kind];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-mono font-medium tracking-[0.06em] uppercase ${
        size === "md" ? "h-8 px-3 text-[12px]" : "h-6 px-2.5 text-[12px]"
      } ${styles[kind]} ${className}`}
    >
      <Icon className={size === "md" ? "size-4" : "size-3.5"} aria-hidden strokeWidth={2} />
      {label}
    </span>
  );
}

export function ReleaseBadge({ status, size }) {
  const { kind, label } = kindForRelease(status);
  return <StatusBadge kind={kind} label={label} size={size} />;
}
