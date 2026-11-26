import { ArrowRight, FileText, FlaskConical } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import CheckProgress from "../components/check/CheckProgress";
import HowWeChecked from "../components/check/HowWeChecked";
import ResultCard from "../components/check/ResultCard";
import DemoDataBadge from "../components/ui/DemoDataBadge";
import DropZone from "../components/ui/DropZone";
import FingerprintBox from "../components/ui/FingerprintBox";
import PageHeader from "../components/ui/PageHeader";
import Tabs, { TabPanel } from "../components/ui/Tabs";
import { FINGERPRINT_ERROR } from "../data/errorMessages";
import { formatBytes } from "../lib/format";
import { takePendingFile } from "../lib/handoff";
import { useDocumentTitle } from "../lib/hooks";
import { navigate } from "../lib/router";
import {
  checkFile,
  computeFingerprint,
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
  // A ?fp= link (from the home page quick check, or shared) opens the paste tab filled in.
  const [linkedFp] = useState(() => new URLSearchParams(window.location.search).get("fp") ?? "");
  const [mode, setMode] = useState(linkedFp ? "paste" : "file");
  const [phase, setPhase] = useState("idle");
  const [file, setFile] = useState(null);
  const [fingerprint, setFingerprint] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [blockAt, setBlockAt] = useState(0);
  const [paste, setPaste] = useState(linkedFp);
  const [pasteTouched, setPasteTouched] = useState(!!linkedFp);
  const [error, setError] = useState(null);
  const run = useRef(0);
  const resultHeading = useRef(null);
  const id = useId();

  async function lookup(fp, ticket) {
    setPhase("checking");
    const [check] = await Promise.all([checkFile(fp), step(350)]);
    // ethers returns the status as a BigInt: always Number() it before comparing.
    const status = Number(check.status);
    // getRelease fails for an unknown fingerprint, so only ask when checkFile found it.
    const release = status === Status.None ? null : await getReleaseDetails(fp);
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
    setPhase("done");
    requestAnimationFrame(() => resultHeading.current?.focus());
  }

  async function checkUpload(f) {
    const ticket = ++run.current;
    setError(null);
    setMode("file");
    setOutcome(null);
    setFingerprint(null);
    setFile({ name: f.name, size: f.size });
    try {
      setPhase("reading");
      const [buffer] = await Promise.all([f.arrayBuffer(), step(400)]);
      if (run.current !== ticket) return;
      setPhase("hashing");
      const [fp] = await Promise.all([computeFingerprint(buffer), step(450)]);
      if (run.current !== ticket) return;
      setFingerprint(fp);
      await lookup(fp, ticket);
    } catch {
      if (run.current !== ticket) return;
      setPhase("idle");
      setError("We couldn't read that file. Try again, or paste its fingerprint instead.");
    }
  }

  function checkPasted(value) {
    const fp = normalizeFingerprint(value);
    if (!fp) return;
    const ticket = ++run.current;
    setError(null);
    setMode("paste");
    setFile(null);
    setOutcome(null);
    setFingerprint(fp);
    lookup(fp, ticket);
  }

  function reset(nextMode = "file") {
    run.current++;
    setPhase("idle");
    setOutcome(null);
    setFingerprint(null);
    setFile(null);
    setError(null);
    setMode(nextMode);
    setPaste("");
    setPasteTouched(false);
    navigate("/check", { replace: true });
  }

  function loadDemo(d) {
    checkUpload(new File([d.text], d.fileName, { type: "text/plain" }));
  }

  // Handoff from the home page (dropped file) or a ?fp= deep link: start the
  // check once, right after the first render.
  useEffect(() => {
    const timer = setTimeout(() => {
      const pending = takePendingFile();
      if (pending) checkUpload(pending.file);
      else if (isFingerprint(linkedFp)) checkPasted(linkedFp);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const busy = phase !== "idle" && phase !== "done";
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
          onChange={(m) => (phase === "idle" ? setMode(m) : reset(m))}
          tabs={[
            { id: "file", label: "Drop a file" },
            { id: "paste", label: "Paste a fingerprint" },
          ]}
        />

        <div className="pt-6">
          {phase === "idle" && (
            <>
              <TabPanel idBase={id} id="file" active={mode === "file"}>
                <DropZone
                  size="lg"
                  cube
                  onFile={checkUpload}
                  hint="Your file never leaves your device. Only its fingerprint is compared."
                />
              </TabPanel>
              <TabPanel idBase={id} id="paste" active={mode === "paste"}>
                <form
                  noValidate
                  className="card-chamfer card-chamfer-lg p-6 sm:p-8"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setPasteTouched(true);
                    const fp = normalizeFingerprint(paste);
                    if (fp) {
                      setPaste(fp);
                      navigate(`/check?fp=${fp}`, { replace: true });
                      checkPasted(fp);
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
              {error && (
                <p role="alert" className="mt-4 text-[15px] text-revoked">
                  {error}
                </p>
              )}
            </>
          )}

          {phase !== "idle" && (
            <div className="space-y-5">
              <div role="status" aria-live="polite" className="sr-only">
                {phase === "reading" && "Reading file"}
                {phase === "hashing" && "Computing fingerprint on your device"}
                {phase === "checking" && "Checking the registry"}
                {phase === "done" && verdict && `Result: ${verdict}`}
              </div>
              <CheckProgress phase={phase} pasted={mode === "paste"} />

              {(file || fingerprint) && (
                <div className="card anim-fade p-5 sm:p-6">
                  {file && (
                    <div className="mb-4 flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-line-strong bg-raised text-fg-2">
                        <FileText className="size-5" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[16px] font-semibold text-fg">{file.name}</p>
                        <p className="font-mono text-[12px] text-fg-2">{formatBytes(file.size)}</p>
                      </div>
                    </div>
                  )}
                  {fingerprint ? (
                    <FingerprintBox
                      label={file ? "Fingerprint (SHA-256)" : "Pasted fingerprint"}
                      value={fingerprint}
                    />
                  ) : (
                    <div>
                      <div className="label mb-2">Fingerprint (SHA-256)</div>
                      <div className="skeleton h-[52px] w-full rounded-lg" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {busy && (
            <div
              className="mt-5 h-[220px] rounded-card border border-line bg-surface/50 skeleton"
              aria-hidden
            />
          )}

          {phase === "done" && outcome && fingerprint && (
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
                  <span
                    className={`size-2 rounded-full ${demoDots[d.tone]}`}
                    aria-hidden
                  />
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
