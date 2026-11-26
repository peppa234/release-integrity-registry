import { ArrowRight, FileText, Fingerprint, RotateCcw } from "lucide-react";
import { useId, useState } from "react";
import { contractErrorMessages, FINGERPRINT_ERROR } from "../../data/errorMessages";
import { formatBytes, v } from "../../lib/format";
import { useRegistry } from "../../lib/hooks";
import { navigate } from "../../lib/router";
import { runTx } from "../../lib/tx";
import {
  computeFingerprint,
  isFingerprint,
  normalizeFingerprint,
  publishRelease,
} from "../../services/registry";
import ConfirmTxModal from "../ui/ConfirmTxModal";
import DropZone from "../ui/DropZone";
import Field from "../ui/Field";
import Spinner from "../ui/Spinner";
import ReleasePreview from "./ReleasePreview";

export default function PublishForm({ project, account, onPublished }) {
  const id = useId();
  const { releases } = useRegistry();
  const [version, setVersion] = useState("");
  const [fingerprint, setFingerprint] = useState("");
  const [file, setFile] = useState(null);
  const [hashing, setHashing] = useState(false);
  const [pasteMode, setPasteMode] = useState(false);
  const [gitCommit, setGitCommit] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [touched, setTouched] = useState({});
  const [confirming, setConfirming] = useState(false);
  const [published, setPublished] = useState(null);

  const cleanVersion = version.trim().replace(/^v/i, "");
  const errors = {
    version: !cleanVersion
      ? "Enter a version number."
      : !/^\d+(\.\d+){0,3}(-[0-9A-Za-z.]+)?$/.test(cleanVersion)
        ? "Use a version like 1.4.0"
        : releases.some((r) => r.projectId === project.id && v(r.version) === v(cleanVersion))
          ? `${v(cleanVersion)} already exists in ${project.name}.`
          : null,
    fingerprint: !fingerprint
      ? "Add the release file, or paste its fingerprint."
      : !isFingerprint(fingerprint)
        ? FINGERPRINT_ERROR
        : releases.some((r) => r.fileHash === normalizeFingerprint(fingerprint))
          ? contractErrorMessages.DuplicateFingerprint
          : null,
    gitCommit: !/^[0-9a-fA-F]{7,40}$/.test(gitCommit.trim())
      ? "Use 7 to 40 hex characters (0–9, a–f)."
      : null,
    downloadUrl: (() => {
      try {
        const u = new URL(downloadUrl.trim());
        return /^https?:$/.test(u.protocol) ? null : "Enter a full link that starts with https://";
      } catch {
        return "Enter a full link that starts with https://";
      }
    })(),
  };
  const show = (f) => (touched[f] ? errors[f] : null);
  const valid = Object.values(errors).every((e) => !e);

  async function onFile(f) {
    setHashing(true);
    setFile({ name: f.name, size: f.size });
    setFingerprint("");
    try {
      setFingerprint(await computeFingerprint(f));
      setTouched((t) => ({ ...t, fingerprint: true }));
    } finally {
      setHashing(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    setTouched({ version: true, fingerprint: true, gitCommit: true, downloadUrl: true });
    if (!valid) {
      const first = Object.keys(errors).find((k) => errors[k]);
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setConfirming(true);
  }

  function resetForm() {
    setVersion("");
    setFingerprint("");
    setFile(null);
    setGitCommit("");
    setDownloadUrl("");
    setTouched({});
    setPasteMode(false);
    setPublished(null);
  }

  const fpHash = normalizeFingerprint(fingerprint) ?? "";
  const aria = (f) => ({
    "aria-invalid": !!show(f),
    "aria-describedby": [`${id}-${f}-hint`, show(f) ? `${id}-${f}-err` : ""]
      .filter(Boolean)
      .join(" "),
  });

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10">
      <form
        onSubmit={submit}
        noValidate
        className="card-chamfer card-chamfer-lg space-y-7 p-6 sm:p-8"
      >
        <div>
          <h2 className="display text-[22px] sm:text-[24px]">Publish a release</h2>
          <p className="mt-2 text-[15px] text-fg-2">
            Records the release in <span className="text-fg">{project.name}</span>. A second
            maintainer must approve it before anyone sees it as genuine.
          </p>
        </div>

        <Field
          id={`${id}-version`}
          label="Version"
          required
          hint="For example 1.4.0"
          error={show("version")}
        >
          <input
            id={`${id}-version`}
            className="input max-w-xs font-mono"
            placeholder="1.4.0"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, version: true }))}
            autoComplete="off"
            {...aria("version")}
          />
        </Field>

        <Field
          id={`${id}-fingerprint`}
          label="Release file"
          required
          hint={
            pasteMode
              ? "Paste the SHA-256 fingerprint of the exact file you publish."
              : "The fingerprint is computed on this device. The file is not uploaded."
          }
          error={show("fingerprint")}
        >
          {!pasteMode && !file && (
            <DropZone
              onFile={onFile}
              title="Drop the release file"
              hint="Fingerprinted locally with SHA-256"
            />
          )}
          {!pasteMode && file && (
            <div className="mb-3 flex items-center gap-3 rounded-lg border border-line bg-white/[0.02] px-4 py-3">
              <FileText className="size-5 shrink-0 text-fg-2" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium text-fg">{file.name}</p>
                <p className="font-mono text-[12px] text-fg-2">
                  {hashing ? "Computing fingerprint…" : formatBytes(file.size)}
                </p>
              </div>
              {hashing ? (
                <Spinner className="size-5 text-lime" />
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => (setFile(null), setFingerprint(""))}
                >
                  <RotateCcw className="size-4" aria-hidden />
                  Replace
                </button>
              )}
            </div>
          )}
          {(pasteMode || file) && (
            <input
              id={`${id}-fingerprint`}
              className="input font-mono text-[13px]"
              readOnly={!pasteMode}
              value={fingerprint}
              placeholder={pasteMode ? "0x…" : "Computing…"}
              onChange={(e) => setFingerprint(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, fingerprint: true }))}
              spellCheck={false}
              autoComplete="off"
              aria-label={pasteMode ? "Fingerprint" : "Computed fingerprint (read-only)"}
              {...aria("fingerprint")}
            />
          )}
          <button
            type="button"
            onClick={() => {
              setPasteMode((p) => !p);
              setFile(null);
              setFingerprint("");
            }}
            className="mt-3 inline-flex items-center gap-2 rounded text-[14px] font-medium text-lime underline decoration-lime/35 underline-offset-4 hover:decoration-lime"
          >
            <Fingerprint className="size-4" aria-hidden />
            {pasteMode ? "Use a file instead" : "Paste a fingerprint instead"}
          </button>
        </Field>

        <div className="grid grid-cols-1 gap-7 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <Field
            id={`${id}-gitCommit`}
            label="Git commit"
            required
            hint="7 to 40 hex characters"
            error={show("gitCommit")}
          >
            <input
              id={`${id}-gitCommit`}
              className="input font-mono"
              placeholder="b7e21f4"
              value={gitCommit}
              onChange={(e) => setGitCommit(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, gitCommit: true }))}
              spellCheck={false}
              autoComplete="off"
              maxLength={40}
              {...aria("gitCommit")}
            />
          </Field>
          <Field
            id={`${id}-downloadUrl`}
            label="Download link"
            required
            hint="The official place to download it"
            error={show("downloadUrl")}
          >
            <input
              id={`${id}-downloadUrl`}
              type="url"
              className="input font-mono text-[13px]"
              placeholder="https://github.com/…/releases/…"
              value={downloadUrl}
              onChange={(e) => setDownloadUrl(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, downloadUrl: true }))}
              spellCheck={false}
              autoComplete="off"
              {...aria("downloadUrl")}
            />
          </Field>
        </div>

        <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] text-fg-2">You'll review everything before it's recorded.</p>
          <button type="submit" className="btn btn-primary btn-lg" disabled={hashing}>
            Review and publish
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </form>

      <div className="lg:sticky lg:top-28 lg:self-start">
        <ReleasePreview
          project={project.name}
          version={cleanVersion}
          fingerprint={isFingerprint(fingerprint) ? fpHash : ""}
          gitCommit={gitCommit.trim()}
          downloadUrl={downloadUrl.trim()}
          proposer={account}
        />
      </div>

      <ConfirmTxModal
        open={confirming}
        onClose={() => {
          setConfirming(false);
          if (published) resetForm();
        }}
        eyebrow="[TX] // publishRelease"
        title={`Publish ${v(cleanVersion)}?`}
        confirmLabel="Publish release"
        onConfirm={async () => {
          const res = await runTx(
            () =>
              publishRelease(project.id, v(cleanVersion), fpHash, gitCommit.trim(), downloadUrl.trim()),
            {
              pending: `Publishing ${v(cleanVersion)}`,
              success: `${v(cleanVersion)} published`,
              successMessage: "Waiting for a second maintainer.",
            },
          );
          if (res.ok) {
            setPublished({ fingerprint: fpHash, version: cleanVersion });
            onPublished();
          }
          return res;
        }}
        success={{
          title: "Published",
          body: (
            <>
              <p className="text-fg">
                Status: <strong className="text-pending">waiting for a second maintainer.</strong>
              </p>
              <p className="mt-1">
                {project.name} {v(published?.version ?? cleanVersion)} is on-chain. It checks as
                UNKNOWN until another maintainer approves it.
              </p>
            </>
          ),
          actions: (close) => (
            <>
              <button type="button" className="btn btn-secondary" onClick={close}>
                Publish another
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const fp = published?.fingerprint;
                  close();
                  if (fp) navigate(`/release/${fp}`);
                }}
              >
                View release
                <ArrowRight className="size-4" aria-hidden />
              </button>
            </>
          ),
        }}
      >
        <dl className="divide-y divide-line rounded-card border border-line">
          {[
            ["Project", project.name],
            ["Version", v(cleanVersion)],
            ["Fingerprint", fpHash],
            ["Git commit", gitCommit.trim()],
            ["Download link", downloadUrl.trim()],
          ].map(([k, val]) => (
            <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[130px_1fr] sm:gap-4">
              <dt className="label pt-0.5">{k}</dt>
              <dd
                className={`min-w-0 text-[14px] break-all text-fg ${k === "Project" || k === "Version" ? "font-medium" : "font-mono text-[13px]"}`}
              >
                {val}
              </dd>
            </div>
          ))}
        </dl>
      </ConfirmTxModal>
    </div>
  );
}
