import { CircleAlert, CircleCheck, Fingerprint, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { formatBytes } from "../../lib/format";
import CopyButton from "./CopyButton";
import Spinner from "./Spinner";

/**
 * The one file picker of the site (Home quick check, Check page, Maintainer publish form).
 *
 * Shows a dashed drop zone, then a row for the chosen file with its real read
 * progress, and the fingerprint once it's ready. The reading and hashing itself
 * happens in useFileFingerprint(); pass its result as `fp`.
 *
 *   const fp = useFileFingerprint();
 *   <FileDrop fp={fp} size="full" onFile={(file) => fp.choose(file)} />
 */
export default function FileDrop({
  fp,
  id: zoneId,
  size = "full",
  onFile = (file) => fp.choose(file),
  onRemove = () => fp.clear(),
  disabled = false,
  hint = "Any file type · it never leaves your device",
}) {
  const input = useRef(null);
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  const id = useId();
  const full = size === "full";

  function pick() {
    if (!disabled) input.current?.click();
  }
  function take(files) {
    const file = files?.[0];
    if (file && !disabled) onFile(file);
  }

  return (
    <div>
      <div
        id={zoneId}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-label="Choose a file, or drag and drop it here"
        aria-describedby={`${id}-hint`}
        onClick={pick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pick();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          depth.current += 1;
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
        className={`group flex w-full flex-col items-center justify-center rounded-card border border-dashed text-center transition-[border-color,background-color] duration-200 ${
          over
            ? "border-lime bg-lime/[0.04]"
            : "border-line-strong bg-white/[0.012] hover:border-white/25"
        } ${full ? "min-h-[260px] gap-5 px-6 py-10" : "min-h-[150px] gap-3.5 px-5 py-6"} ${
          disabled ? "pointer-events-none opacity-50" : "cursor-pointer"
        }`}
      >
        <FileTile
          className={`transition-transform duration-200 ${over ? "-translate-y-1" : ""} ${full ? "h-[60px] w-[50px]" : "h-12 w-10"}`}
        >
          <Fingerprint className={`text-lime ${full ? "size-6" : "size-5"}`} strokeWidth={1.6} aria-hidden />
        </FileTile>
        <p className={full ? "text-[18px]" : "text-[16px]"}>
          {over ? (
            <span className="font-semibold text-lime">Drop to fingerprint</span>
          ) : (
            <>
              <span className="font-semibold text-fg underline-offset-4 group-hover:underline">
                Choose a file
              </span>{" "}
              <span className="text-fg-2">or drag and drop</span>
            </>
          )}
        </p>
        <p id={`${id}-hint`} className="-mt-1 font-mono text-[12px] text-fg-2">
          {hint}
        </p>
        <input
          ref={input}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            take(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {fp.file && <FileRow fp={fp} onRemove={onRemove} />}
      {fp.phase === "done" && fp.fingerprint && <FingerprintLine value={fp.fingerprint} />}

      <p role="status" aria-live="polite" className="sr-only">
        {announce(fp)}
      </p>
    </div>
  );
}

/** What screen readers hear when the status changes (not every percent). */
function announce({ file, phase, error }) {
  if (!file) return "";
  if (phase === "reading") return `Reading ${file.name}`;
  if (phase === "hashing") return "Computing fingerprint";
  if (phase === "done") return "Fingerprint ready";
  if (phase === "error") return error;
  return "";
}

/** Dark document tile with a folded top-right corner. */
function FileTile({ className = "", children }) {
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`} aria-hidden>
      <svg viewBox="0 0 40 48" className="absolute inset-0 size-full" fill="none">
        <path
          d="M5 .75h21.7L39.25 13.3V43A4.25 4.25 0 0 1 35 47.25H5A4.25 4.25 0 0 1 .75 43V5A4.25 4.25 0 0 1 5 .75Z"
          fill="#1a1d22"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.5"
        />
        <path d="M26.75 .75V10a3.25 3.25 0 0 0 3.25 3.25h9.25" fill="#23272e" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
      </svg>
      <span className="relative mt-1.5">{children}</span>
    </span>
  );
}

function FileRow({ fp, onRemove }) {
  const { file, phase, progress, error } = fp;
  const fill = phase === "reading" ? progress : phase === "hashing" ? 1 : 0;
  return (
    <div className="anim-fade relative mt-3 overflow-hidden rounded-card border border-line bg-surface">
      {/* Progress is the row's own background filling up (real FileReader progress). */}
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 bg-lime/[0.06] transition-[width,opacity] duration-200 ${
          phase === "hashing" ? "animate-pulse" : ""
        } ${fill ? "opacity-100" : "opacity-0"}`}
        style={{ width: `${Math.round(fill * 100)}%` }}
        aria-hidden
      />
      <div className="relative flex items-center gap-4 px-4 py-3.5">
        <FileTile className="h-12 w-10">
          <span className="font-mono text-[12px] leading-none font-bold tracking-[0.04em] text-fg">
            {file.ext}
          </span>
        </FileTile>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium text-fg" title={file.name}>
            {file.name}
          </p>
          <p className="mt-1 flex items-center gap-2 font-mono text-[12px] text-fg-2">
            <span className="shrink-0">{formatBytes(file.size)}</span>
            <span className="h-3 w-px shrink-0 bg-line-strong" aria-hidden />
            <Status phase={phase} progress={progress} error={error} />
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${file.name}`}
          className="grid size-9 shrink-0 place-items-center rounded-md text-fg-2 transition-colors hover:bg-white/5 hover:text-revoked"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

function Status({ phase, progress, error }) {
  if (phase === "reading") {
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        <Spinner className="size-3.5 shrink-0" />
        <span className="tabular-nums">Reading… {Math.round(progress * 100)}%</span>
      </span>
    );
  }
  if (phase === "hashing") {
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        <Spinner className="size-3.5 shrink-0" />
        <span className="truncate">Computing fingerprint…</span>
      </span>
    );
  }
  if (phase === "done") {
    return (
      <span className="flex min-w-0 items-center gap-1.5 text-fg">
        <CircleCheck className="size-3.5 shrink-0 text-lime" aria-hidden />
        <span className="truncate">Fingerprint ready</span>
      </span>
    );
  }
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-revoked">
      <CircleAlert className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{error}</span>
    </span>
  );
}

/** The fingerprint, middle-truncated; hover or focus shows the full value. */
function FingerprintLine({ value }) {
  return (
    <div className="group mt-2 flex items-center gap-3 px-1">
      <span className="font-mono text-[12px] tracking-[0.06em] text-fg-2 uppercase">SHA-256</span>
      <code
        tabIndex={0}
        title={value}
        aria-label={`Fingerprint ${value}`}
        className="min-w-0 flex-1 rounded font-mono text-[13px] text-fg"
      >
        <span className="hidden break-all group-focus-within:inline group-hover:inline">{value}</span>
        <span className="group-focus-within:hidden group-hover:hidden">
          {value.slice(0, 12)}
          <span className="text-fg-2">…</span>
          {value.slice(-10)}
        </span>
      </code>
      <CopyButton value={value} label="Copy fingerprint" />
    </div>
  );
}
