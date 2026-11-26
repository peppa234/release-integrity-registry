import { useRef } from "react";

/** WAI-ARIA tabs with arrow-key navigation. Pair with <TabPanel>. */
export default function Tabs({ tabs, value, onChange, label, idBase, className = "" }) {
  const refs = useRef([]);
  function onKey(e, i) {
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = tabs.length - 1;
    if (next >= 0) {
      e.preventDefault();
      onChange(tabs[next].id);
      refs.current[next]?.focus();
    }
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      className={`no-scrollbar flex gap-1 overflow-x-auto border-b border-line ${className}`}
    >
      {tabs.map((t, i) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`${idBase}-tab-${t.id}`}
            aria-selected={active}
            aria-controls={`${idBase}-panel-${t.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`relative -mb-px inline-flex h-12 shrink-0 items-center gap-2 rounded-t-md border-b-2 px-4 text-[15px] font-medium transition-colors ${
              active ? "border-lime text-fg" : "border-transparent text-fg-2 hover:text-fg"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 font-mono text-[12px] ${active ? "bg-lime text-ink" : "bg-white/10 text-fg-2"}`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ idBase, id, active, children }) {
  if (!active) return null;
  return (
    <div
      role="tabpanel"
      id={`${idBase}-panel-${id}`}
      aria-labelledby={`${idBase}-tab-${id}`}
      tabIndex={0}
      className="rounded-md"
    >
      {children}
    </div>
  );
}
