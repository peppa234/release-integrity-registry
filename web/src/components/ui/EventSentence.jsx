import { shortAddress, v } from "../../lib/format";

const Addr = ({ a }) => (
  <span className="font-mono text-[0.92em] text-fg" title={a}>
    {shortAddress(a)}
  </span>
);

/** Plain-English sentence for a contract event. */
export default function EventSentence({ ev, project }) {
  const release = (
    <strong className="font-semibold text-fg">
      {project} {ev.version ? v(ev.version) : ""}
    </strong>
  );
  switch (ev.name) {
    case "ReleaseProposed":
      return (
        <>
          Maintainer <Addr a={ev.actor} /> published {release}
        </>
      );
    case "ReleaseApproved":
      return (
        <>
          Maintainer <Addr a={ev.actor} /> approved {release}
        </>
      );
    case "ReleaseRevoked":
      return (
        <>
          Maintainer <Addr a={ev.actor} /> revoked {release}
        </>
      );
    case "MaintainerAdded":
      return (
        <>
          Admin <Addr a={ev.actor} /> added maintainer <Addr a={ev.account} /> to{" "}
          <strong className="font-semibold text-fg">{project}</strong>
        </>
      );
    case "MaintainerRemoved":
      return (
        <>
          Admin <Addr a={ev.actor} /> removed maintainer <Addr a={ev.account} /> from{" "}
          <strong className="font-semibold text-fg">{project}</strong>
        </>
      );
    case "ProjectCreated":
      return (
        <>
          Admin <Addr a={ev.actor} /> created project{" "}
          <strong className="font-semibold text-fg">{ev.projectName ?? project}</strong>
        </>
      );
  }
}
