import { ArrowRight, ChevronRight } from "lucide-react";
import { formatDateTime, isoTime, shortHash, timeAgo } from "../lib/format";
import { useNow, useRegistry } from "../lib/hooks";
import { Link } from "../lib/Link";
import EventIcon from "./ui/EventIcon";
import EventSentence from "./ui/EventSentence";
import Reveal from "./ui/Reveal";

export default function ActivityPreview() {
  const { events, projects, ready } = useRegistry();
  const now = useNow();
  const latest = events.slice(0, 4);
  const name = (id) => projects.find((p) => p.id === id)?.name ?? `Project ${id}`;

  return (
    <section aria-labelledby="activity-title" className="shell py-24 sm:py-32">
      <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">[05] // Live registry</p>
          <h2 id="activity-title" className="display display-lg mt-5">
            Latest
            <br />
            activity
          </h2>
        </div>
        <Link to="/history" className="btn btn-secondary self-start sm:self-auto">
          View full history
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Reveal>

      <Reveal delay={100} className="mt-12">
        <ul className="card overflow-hidden">
          {!ready
            ? Array.from({ length: 4 }, (_, i) => (
                <li
                  key={i}
                  className="flex items-center gap-4 border-b border-line px-5 py-5 last:border-0 sm:px-6"
                >
                  <span className="skeleton size-11 shrink-0 rounded-lg" />
                  <span className="flex-1 space-y-2">
                    <span className="skeleton block h-4 w-2/3" />
                    <span className="skeleton block h-3 w-1/3" />
                  </span>
                </li>
              ))
            : latest.map((ev) => {
                const body = (
                  <>
                    <EventIcon name={ev.name} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] leading-snug text-fg-2 sm:text-[16px]">
                        <EventSentence ev={ev} project={name(ev.projectId)} />
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] text-fg-2">
                        {ev.fileHash && <span>{shortHash(ev.fileHash)}</span>}
                        <span className="sm:hidden" title={formatDateTime(ev.timestamp)}>
                          {timeAgo(ev.timestamp, now)}
                        </span>
                      </p>
                    </div>
                    <time
                      dateTime={isoTime(ev.timestamp)}
                      title={formatDateTime(ev.timestamp)}
                      className="hidden shrink-0 font-mono text-[12px] text-fg-2 sm:block"
                    >
                      {timeAgo(ev.timestamp, now)}
                    </time>
                    {ev.fileHash && (
                      <ChevronRight
                        className="size-4 shrink-0 text-fg-2 transition-transform group-hover:translate-x-0.5 group-hover:text-lime"
                        aria-hidden
                      />
                    )}
                  </>
                );
                return (
                  <li key={ev.id} className="border-b border-line last:border-0">
                    {ev.fileHash ? (
                      <Link
                        to={`/release/${ev.fileHash}`}
                        className="group flex items-center gap-4 rounded-none px-5 py-5 transition-colors hover:bg-white/[0.025] sm:px-6"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-4 px-5 py-5 sm:px-6">{body}</div>
                    )}
                  </li>
                );
              })}
        </ul>
      </Reveal>
    </section>
  );
}
