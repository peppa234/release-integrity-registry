import { eventMeta } from "../../lib/events";

export default function EventIcon({ name, size = "md" }) {
  const { icon: Icon, tone, label } = eventMeta[name];
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-lg border ${tone} ${size === "sm" ? "size-9" : "size-11"}`}
      title={label}
    >
      <Icon className={size === "sm" ? "size-4" : "size-5"} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}
