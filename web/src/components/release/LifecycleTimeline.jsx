import { CheckCheck, PackagePlus, ShieldX } from "lucide-react";
import { formatDateTime, isoTime, shortAddress } from "../../lib/format";

export default function LifecycleTimeline({ release }) {
  const steps = [
    {
      key: "proposed",
      title: "Proposed",
      icon: PackagePlus,
      reached: true,
      who: release.proposedBy,
      when: release.publishedAt,
      note: "Fingerprint recorded by a maintainer",
      tone: "lime",
    },
    {
      key: "approved",
      title: "Approved",
      icon: CheckCheck,
      reached: !!release.approvedAt,
      who: release.approvedBy,
      when: release.approvedAt,
      note: release.approvedAt
        ? "Confirmed by a second maintainer"
        : "Waiting for a second maintainer",
      tone: "lime",
    },
    ...(release.revokedAt
      ? [
          {
            key: "revoked",
            title: "Revoked",
            icon: ShieldX,
            reached: true,
            who: release.revokedBy,
            when: release.revokedAt,
            note: release.revokeReason || "",
            tone: "red",
          },
        ]
      : []),
  ];

  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const red = s.tone === "red";
        return (
          <li
            key={s.key}
            className={`relative flex gap-5 pb-8 last:pb-0 ${s.reached ? "" : "opacity-45"}`}
            aria-current={s.reached && (last || !steps[i + 1].reached) ? "step" : undefined}
          >
            {!last && (
              <span
                className={`absolute top-12 bottom-0 left-[21px] w-px ${steps[i + 1].reached ? (steps[i + 1].tone === "red" ? "bg-revoked/50" : "bg-lime/50") : "border-l border-dashed border-line-strong"}`}
                aria-hidden
              />
            )}
            <span
              className={`relative grid size-11 shrink-0 place-items-center rounded-xl border ${
                !s.reached
                  ? "border-dashed border-line-strong text-fg-2"
                  : red
                    ? "border-revoked/50 bg-revoked/15 text-revoked"
                    : "border-lime/40 bg-lime/10 text-lime"
              }`}
            >
              <s.icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 pt-1">
              <p className={`text-[17px] font-semibold ${red ? "text-revoked" : "text-fg"}`}>
                {s.title}
                {!s.reached && (
                  <span className="ml-2 font-mono text-[12px] font-medium tracking-[0.06em] text-fg-2 uppercase">
                    Not yet
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-[14px] text-fg-2">{s.note}</p>
              {s.reached && s.who && s.when && (
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[12px] text-fg-2">
                  <span className="text-fg" title={s.who}>
                    {shortAddress(s.who)}
                  </span>
                  <time dateTime={isoTime(s.when)}>{formatDateTime(s.when)}</time>
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
