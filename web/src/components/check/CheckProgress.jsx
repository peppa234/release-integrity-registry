import { Check } from "lucide-react";
import Spinner from "../ui/Spinner";

const fileSteps = [
  { id: "reading", label: "Reading file" },
  { id: "hashing", label: "Computing fingerprint (on your device)" },
  { id: "checking", label: "Checking the registry" },
];
const order = ["reading", "hashing", "checking", "done"];

export default function CheckProgress({ phase, pasted }) {
  const steps = pasted ? fileSteps.slice(2) : fileSteps;
  const at = order.indexOf(phase);
  return (
    <ol className="grid gap-2 sm:grid-cols-3 sm:gap-3" aria-label="Check progress">
      {steps.map((s, i) => {
        const idx = order.indexOf(s.id);
        const state = at > idx ? "done" : at === idx ? "active" : "todo";
        return (
          <li
            key={s.id}
            aria-current={state === "active" ? "step" : undefined}
            className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors duration-300 ${
              state === "active"
                ? "border-lime/40 bg-lime/[0.06]"
                : state === "done"
                  ? "border-line bg-white/[0.02]"
                  : "border-line opacity-50"
            } ${pasted ? "sm:col-span-3" : ""}`}
          >
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full font-mono text-[12px] ${state === "done" ? "bg-lime text-ink" : state === "active" ? "text-lime" : "border border-line-strong text-fg-2"}`}
            >
              {state === "done" ? (
                <Check className="size-4" strokeWidth={3} aria-hidden />
              ) : state === "active" ? (
                <Spinner className="size-5" />
              ) : (
                i + 1
              )}
            </span>
            <span
              className={`text-[14px] leading-snug ${state === "todo" ? "text-fg-2" : "text-fg"}`}
            >
              {s.label}
              <span className="sr-only">
                {state === "done" ? " (done)" : state === "active" ? " (in progress)" : ""}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
