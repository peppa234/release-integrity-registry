import { FolderPlus, Plus } from "lucide-react";
import { useId, useState } from "react";
import MaintainersPanel from "../components/admin/MaintainersPanel";
import ConnectButton from "../components/ConnectButton";
import AccessCard from "../components/ui/AccessCard";
import AddressText from "../components/ui/AddressText";
import DemoDataBadge from "../components/ui/DemoDataBadge";
import ConfirmTxModal from "../components/ui/ConfirmTxModal";
import { shortAddress } from "../lib/format";
import { useDocumentTitle, useRegistry, useWallet } from "../lib/hooks";
import { runTx } from "../lib/tx";
import { createProject } from "../services/registry";

export default function Admin() {
  useDocumentTitle("Admin");
  const w = useWallet();
  const { projects, releases } = useRegistry();
  const id = useId();
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [selected, setSelected] = useState(null);
  // TODO(Sofia): replace mock with contract call. (projects and maintainers come from the shared mock)
  const project = projects.find((p) => p.id === selected) ?? projects[0];

  if (!w.connected) {
    return (
      <AccessCard
        eyebrow="[05] // Admin"
        title="Connect your wallet to continue"
        action={<ConnectButton size="lg" />}
      >
        The admin page manages projects and maintainers.
      </AccessCard>
    );
  }
  if (!w.isAdmin) {
    return (
      <AccessCard eyebrow="[05] // Admin" title="Admins only">
        Your address{" "}
        <span className="font-mono text-fg" title={w.account}>
          {shortAddress(w.account)}
        </span>{" "}
        isn't the registry admin. Only the admin can create projects and choose maintainers.
      </AccessCard>
    );
  }

  const nameError =
    touched && !name.trim()
      ? "Enter a project name."
      : touched && projects.some((p) => p.name.toLowerCase() === name.trim().toLowerCase())
        ? "A project with this name already exists."
        : null;

  return (
    <div className="shell pt-14 pb-8 sm:pt-20">
      <header className="anim-fade-up flex flex-col gap-6 border-b border-line pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">[05] // Registry admin</p>
          <h1 className="display display-lg mt-5">Admin</h1>
          <p className="lede mt-5">Manage projects and who can publish releases.</p>
          <DemoDataBadge className="mt-5" />
        </div>
        <div>
          <p className="label mb-2">Connected as</p>
          <div className="flex h-12 items-center rounded-lg border border-line-strong bg-white/[0.02] pr-1 pl-3.5">
            <span
              className="mr-2 size-2 rounded-full bg-lime shadow-[0_0_8px_rgba(212,255,0,0.9)]"
              aria-hidden
            />
            <AddressText address={w.account} copy />
          </div>
        </div>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-10">
        <div className="space-y-8">
          <form
            noValidate
            className="card p-6 sm:p-7"
            onSubmit={(e) => {
              e.preventDefault();
              setTouched(true);
              if (
                name.trim() &&
                !projects.some((p) => p.name.toLowerCase() === name.trim().toLowerCase())
              )
                setConfirming(true);
            }}
          >
            <h2 className="flex items-center gap-2.5 text-[18px] font-semibold text-fg">
              <FolderPlus className="size-5 text-lime" aria-hidden />
              Create project
            </h2>
            <label htmlFor={`${id}-name`} className="label mt-5 block">
              Project name
            </label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <input
                id={`${id}-name`}
                className="input"
                placeholder="e.g. ETC Event Pass"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={48}
                aria-invalid={!!nameError}
                aria-describedby={nameError ? `${id}-name-err` : undefined}
              />
              <button type="submit" className="btn btn-primary shrink-0">
                <Plus className="size-4" aria-hidden />
                Create project
              </button>
            </div>
            {nameError && (
              <p id={`${id}-name-err`} className="mt-2 text-[14px] text-revoked">
                {nameError}
              </p>
            )}
          </form>

          <section aria-labelledby={`${id}-projects`}>
            <h2 id={`${id}-projects`} className="label mb-4 flex items-center justify-between">
              <span>Projects</span>
              <span>{projects.length} total</span>
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {projects.map((p) => {
                const active = p.id === project?.id;
                const count = releases.filter((r) => r.projectId === p.id).length;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelected(p.id)}
                      className={`card-chamfer hover-glow w-full p-5 text-left ${active ? "[--edge:rgba(212,255,0,0.6)] shadow-[0_20px_50px_-30px_rgba(212,255,0,0.5)] [--fill:#151a0b]" : ""}`}
                    >
                      <span className="flex items-center justify-between">
                        <span
                          className={`font-mono text-[13px] ${active ? "text-lime" : "text-fg-2"}`}
                        >
                          [{String(p.id).padStart(2, "0")}]
                        </span>
                        {active && (
                          <span className="font-mono text-[12px] tracking-[0.06em] text-lime uppercase">
                            Selected
                          </span>
                        )}
                      </span>
                      <span className="mt-4 block text-[19px] font-semibold text-fg">{p.name}</span>
                      <span className="mt-3 flex gap-5 text-[14px] text-fg-2">
                        <span>
                          <strong className="text-[18px] font-bold text-fg tabular-nums">
                            {p.maintainers.length}
                          </strong>{" "}
                          maintainers
                        </span>
                        <span>
                          <strong className="text-[18px] font-bold text-fg tabular-nums">
                            {count}
                          </strong>{" "}
                          releases
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          {project && <MaintainersPanel key={project.id} project={project} account={w.account} />}
        </div>
      </div>

      <ConfirmTxModal
        open={confirming}
        onClose={() => setConfirming(false)}
        eyebrow="[TX] // createProject"
        title="Create project?"
        confirmLabel="Create project"
        onConfirm={async () => {
          const res = await runTx(() => createProject(name), {
            pending: `Creating ${name.trim()}`,
            success: "Project created",
            successMessage: `${name.trim()} is ready. Add its maintainers next.`,
          });
          if (res.ok) {
            setSelected(res.result.projectId);
            setName("");
            setTouched(false);
          }
          return res;
        }}
      >
        <dl className="rounded-card border border-line px-4 py-3">
          <dt className="label">Project name</dt>
          <dd className="mt-1 text-[18px] font-semibold text-fg">{name.trim()}</dd>
        </dl>
      </ConfirmTxModal>
    </div>
  );
}
