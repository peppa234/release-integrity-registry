import { ArrowRight, FlaskConical } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import HowWeChecked from "../components/check/HowWeChecked";
import ResultCard from "../components/check/ResultCard";
import FileDrop from "../components/ui/FileDrop";
import DemoDataBadge from "../components/ui/DemoDataBadge";
import PageHeader from "../components/ui/PageHeader";
import Spinner from "../components/ui/Spinner";
import Tabs, { TabPanel } from "../components/ui/Tabs";
import { FINGERPRINT_ERROR, messageFor } from "../data/errorMessages";
import { takePendingFile } from "../lib/handoff";
import { useDocumentTitle, useRegistry } from "../lib/hooks";
import { navigate } from "../lib/router";
import { useFileFingerprint } from "../lib/useFileFingerprint";
import {
  checkFile,
  demoFiles,
  getReleaseDetails,
  getSnapshot,
  isFingerprint,
  isZeroHash,
  normalizeFingerprint,
  Status,
  verdictFor,
} from "../services/registry";

const step = (ms) => new Promise((r) => setTimeout(r, ms));
const demoDots = {
  genuine: "bg-genuine",
  revoked: "bg-revoked",
  pending: "bg-pending",
  unknown: "bg-unknown",
};

export default function Check() {
  useDocumentTitle("Check a file");
  const { loadError } = useRegistry();
  // A ?fp= link (from the home page quick check, or shared) opens the paste tab filled in.
  const [linkedFp] = useState(() => new URLSearchParams(window.location.search).get("fp") ?? "");
  const [mode, setMode] = useState(linkedFp ? "paste" : "file");
  const fp = useFileFingerprint();
  const [lookupPhase, setLookupPhase] = useState("idle"); // idle | checking | done
  const [lookupError, setLookupError] = useState(null);
  const [pastedFp, setPastedFp] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [blockAt, setBlockAt] = useState(0);
  const [paste, setPaste] = useState(linkedFp);
  const [pasteTouched, setPasteTouched] = useState(!!linkedFp);
  const run = useRef(0);
  const resultHeading = useRef(null);
  const id = useId();

  async function lookup(fingerprint, ticket) {
    setLookupError(null);
    setLookupPhase("checking");
    try {
      const [check] = await Promise.all([checkFile(fingerprint), step(350)]);
      // ethers returns the status as a BigInt: always Number() it before comparing.
      const status = Number(check.status);
      // getRelease fails for an unknown fingerprint, so only ask when checkFile found it.
      const release = status === Status.None ? null : await getReleaseDetails(fingerprint);
      const replacement =
        status === Status.Revoked && !isZeroHash(check.replacementHash)
          ? await getReleaseDetails(check.replacementHash)
          : null;
      if (run.current !== ticket) return;
      const snap = getSnapshot();
      const project = snap.projects.find((p) => p.id === Number(check.projectId)) ?? null;
      const official = snap.projects.flatMap((p) => {
        const approved = snap.releases
          .filter((r) => r.projectId === p.id && Number(r.status) === Status.Approved)
          .sort((a, b) => b.publishedAt - a.publishedAt);
        return approved[0] ? [{ project: p, release: approved[0] }] : [];
      });
      setBlockAt(snap.blockNumber);
      setOutcome({ status, release, replacement, project, official });
      setLookupPhase("done");
      requestAnimationFrame(() => resultHeading.current?.focus());
    } catch (error) {
      if (run.current !== ticket) return;
      setLookupError(messageFor(error));
      setLookupPhase("idle");
    }
  }

  function clearResult() {
    run.current += 1;
    setOutcome(null);
    setLookupPhase("idle");
  }

  /** A chosen or dropped file: fingerprint it (progress shows in the file row), then look it up. */
  async function checkUpload(file) {
    clearResult();
    const ticket = run.current;
    setMode("file");
    const fingerprint = await fp.choose(file);
    if (fingerprint && run.current === ticket) await lookup(fingerprint, ticket);
  }

  function removeFile() {
    clearResult();
    fp.clear();
  }

  function checkPasted(value) {
    const fingerprint = normalizeFingerprint(value);
    if (!fingerprint) return;
    clearResult();
    setMode("paste");
    setPastedFp(fingerprint);
    lookup(fingerprint, run.current);
  }

  function reset(nextMode = "file") {
    removeFile();
    setPastedFp(null);
    setMode(nextMode);
    setPaste("");
    setPasteTouched(false);
    navigate("/check", { replace: true });
  }

  function loadDemo(d) {
    checkUpload(new File([d.text], d.fileName, { type: "text/plain" }));
  }

  // Handoff from the home page (file already fingerprinted) or a ?fp= deep link:
  // start once, right after the first render.
  useEffect(() => {
    const timer = setTimeout(() => {
      const pending = takePendingFile();
      if (pending) {
        const { file, fingerprint } = pending;
        clearResult();
        setMode("file");
        fp.restore({ name: file.name, size: file.size, fingerprint });
        lookup(fingerprint, run.current);
      } else if (isFingerprint(linkedFp)) {
        checkPasted(linkedFp);
      }
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fingerprint = mode === "file" ? fp.fingerprint : pastedFp;
  const fileBusy = fp.phase === "reading" || fp.phase === "hashing";
  const busy = fileBusy || lookupPhase === "checking";
  const pasteInvalid = pasteTouched && !isFingerprint(paste);
  const verdict = outcome ? verdictFor(outcome.status) : null;

  return (
    <div className="shell pt-14 pb-8 sm:pt-20">
      <PageHeader
        eyebrow="[02] // Verify"
        title="Is this file genuine?"
        lede="Drop the file you downloaded, or paste its fingerprint. We compare it with the approved record on the blockchain."
        aside={<DemoDataBadge />}
      />

      <div className="mt-12 max-w-[960px] sm:mt-16">
        <Tabs
          idBase={id}
          label="How do you want to check?"
          value={mode}
          onChange={(m) => reset(m)}
          tabs={[
            { id: "file", label: "Drop a file" },
            { id: "paste", label: "Paste a fingerprint" },
          ]}
        />

        <div className="pt-6">
          <TabPanel idBase={id} id="file" active={mode === "file"}>
            <FileDrop fp={fp} size="full" onFile={checkUpload} onRemove={removeFile} />
          </TabPanel>
          <TabPanel idBase={id} id="paste" active={mode === "paste"}>
            <form
              noValidate
              className="card-chamfer card-chamfer-lg p-6 sm:p-8"
              onSubmit={(e) => {
                e.preventDefault();
                setPasteTouched(true);
                const normalized = normalizeFingerprint(paste);
                if (normalized) {
                  setPaste(normalized);
                  navigate(`/check?fp=${normalized}`, { replace: true });
                  checkPasted(normalized);
                }
              }}
            >
              <label htmlFor={`${id}-fp`} className="text-[18px] font-semibold text-fg">
                SHA-256 fingerprint
              </label>
              <p id={`${id}-fp-help`} className="mt-1 text-[15px] text-fg-2">
                Starts with 0x, followed by 64 characters (0–9 and a–f).
              </p>
              <div className="mt-5 flex flex-col gap-3 md:flex-row">
                <input
                  id={`${id}-fp`}
                  value={paste}
                  onChange={(e) => setPaste(e.target.value)}
                  onBlur={() => paste && setPasteTouched(true)}
                  placeholder="0x3f9a…"
                  spellCheck={false}
                  autoComplete="off"
                  className="input h-14 font-mono text-[14px]"
                  aria-invalid={pasteInvalid}
                  aria-describedby={`${id}-fp-help${pasteInvalid ? ` ${id}-fp-err` : ""}`}
                />
                <button type="submit" className="btn btn-primary btn-lg shrink-0">
                  Check fingerprint
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
              <p className="mt-2 flex justify-between gap-4 font-mono text-[12px]">
                <span id={`${id}-fp-err`} className="text-revoked">
                  {pasteInvalid ? FINGERPRINT_ERROR : ""}
                </span>
                <span className={isFingerprint(paste) ? "text-lime" : "text-fg-2"}>
                  {paste.trim().replace(/^0x/i, "").length}/64
                </span>
              </p>
            </form>
          </TabPanel>

          <div role="status" aria-live="polite" className="sr-only">
            {lookupPhase === "checking" && "Checking the registry"}
            {lookupPhase === "done" && verdict && `Result: ${verdict}`}
          </div>

          {(loadError || lookupError) && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-lg border border-revoked/45 bg-revoked/10 px-4 py-3 text-[15px] text-fg"
            >
              <div>
                {loadError && (
                  <p>{messageFor({ code: loadError })}</p>
                )}
                {lookupError && <p>{lookupError}</p>}
              </div>
            </div>
          )}

          {lookupPhase === "checking" && (
            <div className="mt-6" aria-hidden>
              <p className="mb-3 flex items-center gap-2 font-mono text-[12px] text-fg-2">
                <Spinner className="size-3.5" />
                Checking the registry…
              </p>
              <div className="skeleton h-[220px] rounded-card" />
            </div>
          )}

          {lookupPhase === "done" && outcome && fingerprint && (
            <div className="mt-6">
              <ResultCard ref={resultHeading} outcome={outcome} onReset={() => reset("file")} />
              <HowWeChecked
                fingerprint={fingerprint}
                release={outcome.release}
                status={outcome.status}
                blockNumber={blockAt}
              />
            </div>
          )}
        </div>

        <section
          aria-labelledby={`${id}-demo`}
          className="mt-10 flex flex-col gap-4 border-t border-line pt-8 md:flex-row md:items-center md:gap-6"
        >
          <h2 id={`${id}-demo`} className="label flex shrink-0 items-center gap-2 !text-fg">
            <FlaskConical className="size-4 text-lime" aria-hidden />
            Try with demo files
          </h2>
          <ul className="flex flex-wrap gap-2.5">
            {demoFiles().map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => loadDemo(d)}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-[14px] font-medium text-fg transition-colors hover:border-lime/50 hover:text-lime disabled:opacity-40"
                >
                  <span className={`size-2 rounded-full ${demoDots[d.tone]}`} aria-hidden />
                  {d.label}
                </button>
              </li>
            ))}
          </ul>
          <p className="text-[13px] text-fg-2 md:ml-auto">
            Small text files built in your browser, then fingerprinted.
          </p>
        </section>
      </div>
    </div>
  );
}
