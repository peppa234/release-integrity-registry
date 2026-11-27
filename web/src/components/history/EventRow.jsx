import { ArrowRight, ChevronRight } from "lucide-react";
import { formatDateTime, isoTime, shortHash, timeAgo, v } from "../../lib/format";
import { Link } from "../../lib/Link";

import CopyButton from "../ui/CopyButton";
import EventIcon from "../ui/EventIcon";
import EventSentence from "../ui/EventSentence";

export default function EventRow({ ev, project, replacement, now }) {
  const linked = !!ev.fileHash;
  const revoked = ev.name === "ReleaseRevoked";
  return (
    <div
      className={`group relative flex gap-4 rounded-card border bg-surface p-4 transition-[border-color,box-shadow] duration-300 sm:gap-5 sm:p-5 ${
        revoked ? "border-revoked/30" : "border-line"
      } ${linked ? "hover:border-lime/40 hover:shadow-[0_20px_50px_-30px_rgba(212,255,0,0.4)]" : ""}`}
    >
      <EventIcon name={ev.name} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <p className="text-[15px] leading-snug text-fg-2 sm:text-[16px]">
            {linked ? (
              <Link
                to={`/release/${ev.fileHash}`}
                className="rounded after:absolute after:inset-0 after:rounded-card after:content-['']"
              >
                <EventSentence ev={ev} project={project} />
              </Link>
            ) : (
              <EventSentence ev={ev} project={project} />
            )}
          </p>
          <time
            dateTime={isoTime(ev.timestamp)}
            title={formatDateTime(ev.timestamp)}
            className="relative z-10 shrink-0 cursor-help font-mono text-[12px] text-fg-2 sm:pt-0.5"
          >
            {timeAgo(ev.timestamp, now)}
          </time>
        </div>

        {revoked && (
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-revoked/25 bg-revoked/[0.07] px-3 py-2 text-[14px]">
            <span>
              <span className="text-fg-2">Reason: </span>
              <span className="text-fg">{ev.reason}</span>
            </span>
            {replacement && (
              <Link
                to={`/release/${replacement.fileHash}`}
                className="relative z-10 inline-flex items-center gap-1 rounded font-medium text-lime hover:underline"
              >
                Replacement: {v(replacement.version)}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            )}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[12px] text-fg-2">
          {ev.fileHash && (
            <span className="relative z-10 inline-flex items-center gap-1">
              <span title={ev.fileHash}>{shortHash(ev.fileHash, 8, 6)}</span>
              <CopyButton value={ev.fileHash} label="Copy fingerprint" className="!size-7" />
            </span>
          )}
          {ev.account && (
            <span className="relative z-10 inline-flex items-center gap-1">
              <span title={ev.account}>{ev.account.slice(0, 10)}…</span>
              <CopyButton value={ev.account} label="Copy address" className="!size-7" />
            </span>
          )}
          <span>block #{ev.blockNumber}</span>
        </div>
      </div>
      {linked && (
        <ChevronRight
          className="mt-3 hidden size-4 shrink-0 text-fg-2 transition-transform group-hover:translate-x-0.5 group-hover:text-lime sm:block"
          aria-hidden
        />
      )}
    </div>
  );
}
