import { Info, UserMinus, UserPlus } from "lucide-react";
import { useId, useState } from "react";
import { shortAddress } from "../../lib/format";
import { useRegistry } from "../../lib/hooks";
import { runTx } from "../../lib/tx";
import { addMaintainer, isAddress, removeMaintainer, sameAddress } from "../../services/registry";
import ConfirmTxModal from "../ui/ConfirmTxModal";
import CopyButton from "../ui/CopyButton";
import Spinner from "../ui/Spinner";

export default function MaintainersPanel({ project, account }) {
  const id = useId();
  const { releases } = useRegistry();
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);
  const [info, setInfo] = useState(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const releaseCount = releases.filter((r) => r.projectId === project.id).length;

  const invalid = touched && !isAddress(value);

  async function add(e) {
    e.preventDefault();
    setTouched(true);
    setInfo(null);
    if (!isAddress(value)) return;
    const addr = value.trim();
    if (project.maintainers.some((m) => sameAddress(m, addr))) {
      // Rule 10 (docs/CONTRACT_API.md): adding an existing maintainer changes nothing.
      setInfo("Already a maintainer of this project. Nothing to change.");
      return;
    }
    setAdding(true);
    const res = await runTx(() => addMaintainer(project.id, addr), {
      pending: "Adding maintainer",
      success: "Maintainer added",
      successMessage: `${shortAddress(addr)} can now publish and approve releases in ${project.name}.`,
    });
    setAdding(false);
    if (res.ok) {
      setValue("");
      setTouched(false);
    }
  }

  return (
    <section aria-labelledby={`${id}-title`} className="card-chamfer card-chamfer-lg p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] text-lime">[{String(project.id).padStart(2, "0")}]</p>
          <h2 id={`${id}-title`} className="display mt-2 text-[24px] sm:text-[28px]">
            {project.name}
          </h2>
          <p className="mt-2 text-[15px] text-fg-2">
            {project.maintainers.length}{" "}
            {project.maintainers.length === 1 ? "maintainer" : "maintainers"} · {releaseCount}{" "}
            {releaseCount === 1 ? "release" : "releases"}
          </p>
        </div>
      </div>

      <h3 className="label mt-8">Maintainers</h3>
      {project.maintainers.length === 0 ? (
        <p className="mt-3 rounded-card border border-dashed border-line-strong px-5 py-6 text-center text-[15px] text-fg-2">
          No maintainers yet. Add at least two so releases can be approved.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-card border border-line">
          {project.maintainers.map((m) => {
            const you = sameAddress(m, account);
            return (
              <li key={m} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <code className="truncate font-mono text-[13px] text-fg" title={m}>
                    <span className="hidden xl:inline">{m}</span>
                    <span className="xl:hidden">{shortAddress(m)}</span>
                  </code>
                  <CopyButton value={m} label="Copy address" />
                  {you && (
                    <span className="rounded-full border border-lime/40 px-2 py-0.5 font-mono text-[12px] text-lime">
                      you
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setRemoving(m)}
                >
                  <UserMinus className="size-4" aria-hidden />
                  Remove <span className="sr-only">{shortAddress(m)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={add} noValidate className="mt-8 border-t border-line pt-6">
        <label htmlFor={`${id}-addr`} className="text-[15px] font-semibold text-fg">
          Add maintainer
        </label>
        <p id={`${id}-hint`} className="mt-1 text-[14px] text-fg-2">
          Paste their wallet address (0x followed by 40 characters).
        </p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            id={`${id}-addr`}
            className="input font-mono text-[13px]"
            placeholder="0x…"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setInfo(null);
            }}
            onBlur={() => value && setTouched(true)}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={invalid}
            aria-describedby={`${id}-hint${invalid ? ` ${id}-err` : ""}${info ? ` ${id}-info` : ""}`}
          />
          <button type="submit" className="btn btn-primary shrink-0" disabled={adding}>
            {adding ? <Spinner /> : <UserPlus className="size-4" aria-hidden />}
            {adding ? "Adding…" : "Add maintainer"}
          </button>
        </div>
        {invalid && (
          <p id={`${id}-err`} className="mt-2 text-[14px] text-revoked">
            That doesn't look like a wallet address
          </p>
        )}
        {info && (
          <p
            id={`${id}-info`}
            role="status"
            className="mt-3 flex items-center gap-2 rounded-lg border border-line-strong bg-white/[0.03] px-3 py-2.5 text-[14px] text-fg"
          >
            <Info className="size-4 shrink-0 text-fg-2" aria-hidden />
            {info}
          </p>
        )}
      </form>

      <ConfirmTxModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        tone="danger"
        eyebrow="[TX] // removeMaintainer"
        title="Remove maintainer?"
        confirmLabel="Remove maintainer"
        onConfirm={async () => {
          if (!removing) return { ok: false };
          return runTx(() => removeMaintainer(project.id, removing), {
            pending: "Removing maintainer",
            success: "Maintainer removed",
            successMessage: `${shortAddress(removing)} can no longer publish or approve in ${project.name}.`,
          });
        }}
      >
        <p className="text-[16px] leading-relaxed text-fg-2">
          <span className="font-mono text-[14px] break-all text-fg">{removing}</span> will no longer
          be able to publish, approve or revoke releases in{" "}
          <span className="text-fg">{project.name}</span>. Releases they already signed stay
          on-chain.
        </p>
      </ConfirmTxModal>
    </section>
  );
}
