import { Search, SearchX } from "lucide-react";
import { useId, useMemo, useState } from "react";
import EventRow from "../components/history/EventRow";
import StatsStrip from "../components/history/StatsStrip";
import CubeIcon from "../components/ui/CubeIcon";
import DemoDataBadge from "../components/ui/DemoDataBadge";
import PageHeader from "../components/ui/PageHeader";
import { formatDate, toDate } from "../lib/format";
import { useDocumentTitle, useNow, useRegistry } from "../lib/hooks";
import { isZeroHash } from "../services/registry";

const filters = [
  { id: "all", label: "All", names: null },
  { id: "published", label: "Published", names: ["ReleaseProposed"] },
  { id: "approved", label: "Approved", names: ["ReleaseApproved"] },
  { id: "revoked", label: "Revoked", names: ["ReleaseRevoked"] },
  { id: "maintainers", label: "Maintainers", names: ["MaintainerAdded", "MaintainerRemoved"] },
  { id: "projects", label: "Projects", names: ["ProjectCreated"] },
];

/** `ts` is a block timestamp in seconds, `now` is Date.now() in milliseconds. */
function dayLabel(ts, now) {
  const d = toDate(ts).toDateString();
  if (d === new Date(now).toDateString()) return "Today";
  if (d === new Date(now - 86_400_000).toDateString()) return "Yesterday";
  return formatDate(ts);
}

export default function History() {
  useDocumentTitle("History");
  // TODO(Noor & Amani): replace mock with contract call. (events come from the shared mock;
  // read them with contract.queryFilter and map them like toViewEvent() in services/registry.js)
  const { events, projects, releases, ready } = useRegistry();
  const now = useNow();
  const id = useId();
  const [type, setType] = useState("all");
  const [project, setProject] = useState("all");
  const [query, setQuery] = useState("");

  const name = (pid) => projects.find((p) => p.id === pid)?.name ?? `Project ${pid}`;

  const filtered = useMemo(() => {
    const names = filters.find((f) => f.id === type)?.names;
    const q = query
      .trim()
      .toLowerCase()
      .replace(/^v(?=\d)/, "");
    return events.filter((ev) => {
      if (names && !names.includes(ev.name)) return false;
      if (project !== "all" && String(ev.projectId) !== project) return false;
      if (!q) return true;
      return [ev.version, ev.fileHash, ev.actor, ev.account, ev.txHash].some((f) =>
        f?.toLowerCase().includes(q),
      );
    });
  }, [events, type, project, query]);

  const groups = useMemo(() => {
    const out = [];
    for (const ev of filtered) {
      const label = dayLabel(ev.timestamp, now);
      const last = out[out.length - 1];
      if (last?.label === label) last.items.push(ev);
      else out.push({ label, items: [ev] });
    }
    return out;
  }, [filtered, now]);

  const clear = () => {
    setType("all");
    setProject("all");
    setQuery("");
  };

  return (
    <div className="shell pt-14 pb-8 sm:pt-20">
      <PageHeader
        eyebrow="[03] // Public ledger"
        title={
          <>
            Every release.
            <br />
            Every change.
          </>
        }
        lede="This list comes straight from the blockchain. Nobody can edit or delete it."
        aside={<DemoDataBadge />}
      />

      <div className="mt-12 sm:mt-16">
        <StatsStrip />
      </div>

      <div className="sticky top-[72px] z-30 -mx-5 mt-10 border-y border-line bg-bg/85 px-5 py-4 backdrop-blur-xl md:mx-0 md:rounded-card md:border md:px-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div
            role="group"
            aria-label="Event type"
            className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-0.5"
          >
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={type === f.id}
                onClick={() => setType(f.id)}
                className={`h-9 shrink-0 rounded-full border px-4 text-[14px] font-medium transition-colors ${
                  type === f.id
                    ? "border-lime bg-lime text-ink"
                    : "border-line-strong text-fg-2 hover:border-lime/45 hover:text-fg"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row xl:ml-auto">
            <label className="sr-only" htmlFor={`${id}-project`}>
              Project
            </label>
            <select
              id={`${id}-project`}
              value={project}
              onChange={(e) => setProject(e.target.value)}
              className="input h-10 sm:w-48"
            >
              <option value="all">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <div className="relative sm:w-80">
              <label className="sr-only" htmlFor={`${id}-q`}>
                Search by version, fingerprint or address
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-2"
                aria-hidden
              />
              <input
                id={`${id}-q`}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Version, fingerprint or address"
                className="input h-10 pl-10 text-[14px]"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10" aria-live="polite" aria-busy={!ready}>
        {!ready ? (
          <ul className="space-y-3" aria-label="Loading events">
            {Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="flex gap-4 rounded-card border border-line bg-surface p-5">
                <span className="skeleton size-11 shrink-0 rounded-lg" />
                <span className="flex-1 space-y-2.5 pt-1">
                  <span className="skeleton block h-4 w-3/5" />
                  <span className="skeleton block h-3 w-1/4" />
                </span>
              </li>
            ))}
          </ul>
        ) : groups.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <span className="relative">
              <CubeIcon outline className="size-14 text-fg-2" />
              <SearchX
                className="absolute -right-2 -bottom-1 size-6 rounded-full bg-bg p-0.5 text-lime"
                aria-hidden
              />
            </span>
            <p className="mt-6 text-[20px] font-semibold text-fg">No events match these filters</p>
            <p className="mt-2 max-w-sm text-[15px] text-fg-2">
              Try another event type or project, or search for a different version, fingerprint or
              address.
            </p>
            <button type="button" onClick={clear} className="btn btn-secondary btn-sm mt-6">
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <p className="sr-only">{filtered.length} events shown</p>
            <div className="space-y-12">
              {groups.map((g) => (
                <section key={g.label} aria-label={g.label} className="relative">
                  <h2 className="mb-5 flex items-center gap-4">
                    <span className="font-mono text-[12px] font-medium tracking-[0.08em] text-lime uppercase">
                      {g.label}
                    </span>
                    <span className="h-px flex-1 bg-line" aria-hidden />
                    <span className="font-mono text-[12px] text-fg-2">
                      {g.items.length} {g.items.length === 1 ? "event" : "events"}
                    </span>
                  </h2>
                  <ol className="relative space-y-3 pl-7 sm:pl-10">
                    <span
                      className="absolute top-2 bottom-2 left-[7px] w-px bg-line-strong sm:left-[11px]"
                      aria-hidden
                    />
                    {g.items.map((ev) => (
                      <li key={ev.id} className="relative">
                        <span
                          className={`absolute top-7 -left-7 size-[15px] rounded-full border-2 border-bg sm:-left-10 sm:size-[23px] sm:border-[6px] ${
                            ev.name === "ReleaseRevoked"
                              ? "bg-revoked"
                              : ev.name === "ReleaseApproved"
                                ? "bg-lime"
                                : "bg-fg-3"
                          }`}
                          aria-hidden
                        />
                        <EventRow
                          ev={ev}
                          project={name(ev.projectId)}
                          now={now}
                          replacement={
                            !isZeroHash(ev.replacementHash)
                              ? releases.find((r) => r.fileHash === ev.replacementHash)
                              : undefined
                          }
                        />
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
