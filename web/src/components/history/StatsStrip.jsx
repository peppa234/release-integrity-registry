import { useRegistry } from "../../lib/hooks";
import { Status } from "../../services/registry";

export default function StatsStrip() {
  const { releases, projects, ready } = useRegistry();
  const maintainers = new Set(projects.flatMap((p) => p.maintainers.map((m) => m.toLowerCase())))
    .size;
  const stats = [
    { label: "Releases", value: releases.length, cls: "text-fg" },
    {
      label: "Approved",
      value: releases.filter((r) => Number(r.status) === Status.Approved).length,
      cls: "text-lime [text-shadow:0_0_30px_rgba(212,255,0,0.35)]",
    },
    {
      label: "Revoked",
      value: releases.filter((r) => Number(r.status) === Status.Revoked).length,
      cls: "text-revoked",
    },
    { label: "Maintainers", value: maintainers, cls: "text-fg" },
  ];
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-card border border-line md:grid-cols-4">
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={`relative px-5 py-6 sm:px-7 sm:py-8 ${i % 2 ? "border-l" : ""} ${i >= 2 ? "border-t md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""} border-line`}
        >
          <dt className="label">
            <span className="text-fg-2">[0{i + 1}]</span> {s.label}
          </dt>
          <dd
            className={`mt-3 text-[52px] leading-none font-bold tracking-[-0.02em] tabular-nums sm:text-[64px] ${s.cls}`}
          >
            {ready ? (
              s.value
            ) : (
              <span
                className="skeleton inline-block h-[52px] w-16 align-middle"
                aria-label="Loading"
              />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
