import { useId, useState } from "react";
import ConnectButton from "../components/ConnectButton";
import PendingList from "../components/maintainer/PendingList";
import PublishForm from "../components/maintainer/PublishForm";
import ReleasesTable from "../components/maintainer/ReleasesTable";
import AccessCard from "../components/ui/AccessCard";
import AddressText from "../components/ui/AddressText";
import DemoDataBadge from "../components/ui/DemoDataBadge";
import Tabs, { TabPanel } from "../components/ui/Tabs";
import { shortAddress } from "../lib/format";
import { useDocumentTitle, useRegistry, useWallet } from "../lib/hooks";
import { Status } from "../services/registry";

export default function Maintainer() {
  useDocumentTitle("Maintainer");
  const w = useWallet();
  const { releases } = useRegistry();
  const id = useId();
  const [tab, setTab] = useState("publish");
  const [projectId, setProjectId] = useState(null);
  // TODO(Sofia): replace mock with contract call. (projects and releases come from the shared mock)
  const project = w.maintainedProjects.find((p) => p.id === projectId) ?? w.maintainedProjects[0];

  if (!w.connected) {
    return (
      <AccessCard
        eyebrow="[04] // Maintainers"
        title="Connect your wallet to continue"
        action={<ConnectButton size="lg" />}
      >
        The maintainer dashboard is for people who publish and approve releases. Checking a file
        doesn't need a wallet.
      </AccessCard>
    );
  }
  if (!project) {
    return (
      <AccessCard eyebrow="[04] // Maintainers" title="Maintainers only">
        Your address{" "}
        <span className="font-mono text-fg" title={w.account}>
          {shortAddress(w.account)}
        </span>{" "}
        isn't a maintainer of any project. Ask the admin to add you.
      </AccessCard>
    );
  }

  const projectReleases = releases.filter((r) => r.projectId === project.id);
  const pending = projectReleases
    .filter((r) => Number(r.status) === Status.Proposed)
    .sort((a, b) => b.publishedAt - a.publishedAt);

  return (
    <div className="shell pt-14 pb-8 sm:pt-20">
      <header className="anim-fade-up flex flex-col gap-8 border-b border-line pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">[04] // Dashboard</p>
          <h1 className="display display-lg mt-5">Maintainer</h1>
          <DemoDataBadge className="mt-5" />
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div>
            <label htmlFor={`${id}-project`} className="label mb-2 block">
              Project
            </label>
            <select
              id={`${id}-project`}
              className="input sm:w-60"
              value={project.id}
              onChange={(e) => setProjectId(Number(e.target.value))}
            >
              {w.maintainedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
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
        </div>
      </header>

      <Tabs
        idBase={id}
        label="Maintainer sections"
        value={tab}
        onChange={setTab}
        className="mt-8"
        tabs={[
          { id: "publish", label: "Publish" },
          { id: "pending", label: "Waiting for approval", count: pending.length },
          { id: "releases", label: "Releases", count: projectReleases.length },
        ]}
      />
      <div className="pt-8">
        <TabPanel idBase={id} id="publish" active={tab === "publish"}>
          <PublishForm
            key={project.id}
            project={project}
            account={w.account}
            onPublished={() => undefined}
          />
        </TabPanel>
        <TabPanel idBase={id} id="pending" active={tab === "pending"}>
          <PendingList project={project} releases={pending} account={w.account} />
        </TabPanel>
        <TabPanel idBase={id} id="releases" active={tab === "releases"}>
          <ReleasesTable releases={projectReleases} />
        </TabPanel>
      </div>
    </div>
  );
}
