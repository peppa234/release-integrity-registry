import { ArrowRight, Fingerprint } from "lucide-react";
import { useId, useRef, useState } from "react";
import { FINGERPRINT_ERROR } from "../data/errorMessages";
import { setPendingFile } from "../lib/handoff";
import { navigate } from "../lib/router";
import { useFileFingerprint } from "../lib/useFileFingerprint";
import { isFingerprint, normalizeFingerprint } from "../services/registry";
import FileDrop from "./ui/FileDrop";

/**
 * Hero quick check: choose a file (fingerprinted here, then the result opens on /check)
 * or paste a fingerprint.
 */
export default function QuickCheck() {
  const [paste, setPaste] = useState(false);
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);
  const id = useId();
  const invalid = touched && !isFingerprint(value);
  const fp = useFileFingerprint();
  const run = useRef(0);

  async function checkFile(file) {
    const mine = ++run.current;
    const fingerprint = await fp.choose(file);
    if (!fingerprint || run.current !== mine) return;
    // Let "Fingerprint ready" show for a moment, then open the result.
    await new Promise((resolve) => setTimeout(resolve, 650));
    if (run.current !== mine) return; // removed or replaced meanwhile
    setPendingFile({ file, fingerprint });
    navigate("/check");
  }

  function removeFile() {
    run.current += 1;
    fp.clear();
  }

  function submit(e) {
    e.preventDefault();
    setTouched(true);
    const fp = normalizeFingerprint(value);
    if (fp) navigate(`/check?fp=${fp}`);
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="card-chamfer card-chamfer-lg relative p-4 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9)] [--edge:rgba(212,255,0,0.28)] [--fill:rgba(18,20,24,0.92)] sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3 px-1">
        <h2
          id={`${id}-title`}
          className="flex items-center gap-2 font-mono text-[12px] font-medium tracking-[0.08em] text-fg uppercase"
        >
          <span
            className="size-1.5 rounded-full bg-lime shadow-[0_0_10px_rgba(212,255,0,0.9)]"
            aria-hidden
          />
          Quick check
        </h2>
        <span className="font-mono text-[12px] tracking-[0.06em] text-fg-2 uppercase">
          SHA-256 · on device
        </span>
      </div>

      {!paste ? (
        <FileDrop fp={fp} size="compact" onFile={checkFile} onRemove={removeFile} />
      ) : (
        <form
          onSubmit={submit}
          noValidate
          className="anim-fade rounded-card border border-line bg-white/[0.015] p-5"
        >
          <label htmlFor={`${id}-fp`} className="label">
            Paste a SHA-256 fingerprint
          </label>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              id={`${id}-fp`}
              className="input font-mono text-[13px]"
              placeholder="0x…"
              autoFocus
              spellCheck={false}
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onBlur={() => value && setTouched(true)}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${id}-err` : undefined}
            />
            <button type="submit" className="btn btn-primary shrink-0">
              Check
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
          {invalid && (
            <p id={`${id}-err`} className="mt-2 text-[14px] text-revoked">
              {FINGERPRINT_ERROR}
            </p>
          )}
        </form>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={() => setPaste((p) => !p)}
          className="inline-flex items-center gap-2 rounded text-[15px] font-medium text-lime underline decoration-lime/35 underline-offset-4 hover:decoration-lime"
        >
          <Fingerprint className="size-4" aria-hidden />
          {paste ? "Drop a file instead" : "Paste a fingerprint instead"}
        </button>
        <span className="font-mono text-[12px] text-fg-2">No account needed</span>
      </div>
    </section>
  );
}
