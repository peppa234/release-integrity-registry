import { Lock, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import CubeIcon from "./CubeIcon";

/** Keyboard-accessible drag-and-drop zone that also opens the file picker. */
export default function DropZone({
  onFile,
  title = "Drop a file to verify",
  hint,
  size = "md",
  cube = false,
  disabled = false,
  footer,
}) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const id = useId();
  const depth = useRef(0);

  function pick() {
    if (!disabled) input.current?.click();
  }
  function take(files) {
    const f = files?.[0];
    if (f && !disabled) onFile(f);
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-describedby={`${id}-hint`}
        aria-label={`${title}. Press Enter to choose a file.`}
        onClick={pick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pick();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          depth.current++;
          setOver(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => {
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          depth.current = 0;
          setOver(false);
          take(e.dataTransfer.files);
        }}
        className={`group relative flex w-full flex-col items-center justify-center rounded-card text-center transition-[background-color,box-shadow] duration-300 ${
          over
            ? "dashed-zone-active bg-lime/[0.07] shadow-[0_0_60px_-20px_rgba(212,255,0,0.5)]"
            : "dashed-zone bg-white/[0.015] hover:bg-lime/[0.04]"
        } ${size === "lg" ? "min-h-[300px] gap-5 px-6 py-12 sm:min-h-[340px]" : "min-h-[200px] gap-4 px-5 py-8"} ${disabled ? "opacity-50" : ""}`}
      >
        {cube ? (
          <span className="relative grid place-items-center">
            <span
              className="absolute size-24 rounded-full bg-lime/20 blur-2xl transition-opacity group-hover:opacity-100 sm:opacity-60"
              aria-hidden
            />
            <CubeIcon
              outline
              className={`relative size-20 text-lime transition-transform duration-500 sm:size-24 ${over ? "-translate-y-1 scale-105" : ""}`}
            />
          </span>
        ) : (
          <span
            className={`grid size-14 place-items-center rounded-full border border-lime/30 bg-lime/10 text-lime transition-transform duration-300 ${over ? "scale-110" : "group-hover:-translate-y-0.5"}`}
          >
            <Upload className="size-6" aria-hidden />
          </span>
        )}
        <span className="block">
          <span
            className={`block font-semibold text-fg ${size === "lg" ? "text-[22px] sm:text-[24px]" : "text-[19px]"}`}
          >
            {over ? "Release to check it" : title}
          </span>
          <span className="mt-1 block text-[15px] text-fg-2">
            or{" "}
            <span className="text-lime underline decoration-lime/40 underline-offset-4 group-hover:decoration-lime">
              browse
            </span>{" "}
            your device
          </span>
        </span>
        <span
          id={`${id}-hint`}
          className="inline-flex items-center gap-2 font-mono text-[12px] text-fg-2"
        >
          <Lock className="size-3.5 text-lime" aria-hidden />
          {hint ?? "Your file never leaves your device"}
        </span>
        <input
          ref={input}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => (take(e.target.files), (e.target.value = ""))}
        />
      </div>
      {footer}
    </div>
  );
}
