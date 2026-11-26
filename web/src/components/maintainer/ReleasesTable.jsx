import { ShieldX } from "lucide-react";
import { useState } from "react";
import { formatDate, shortAddress, shortHash, v } from "../../lib/format";
import { Link } from "../../lib/Link";
import { Status } from "../../services/registry";
import CopyButton from "../ui/CopyButton";
import { ReleaseBadge } from "../ui/StatusBadge";
import RevokeModal from "./RevokeModal";

const cell =
  "max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:py-1.5 max-md:before:font-mono max-md:before:text-[12px] max-md:before:font-medium max-md:before:tracking-[0.08em] max-md:before:text-fg-2 max-md:before:uppercase max-md:before:content-[attr(data-label)] md:px-5 md:py-4";

export default function ReleasesTable({ releases }) {
  const [target, setTarget] = useState(null);
  const sorted = [...releases].sort((a, b) => b.publishedAt - a.publishedAt);

  return (
    <>
      <div className="md:overflow-hidden md:rounded-card md:border md:border-line md:bg-surface">
        <table className="w-full border-collapse text-left max-md:block">
          <caption className="sr-only">All releases in this project</caption>
          <thead className="max-md:sr-only">
            <tr className="border-b border-line">
              {["Version", "Status", "Fingerprint", "Proposed by", "Published", ""].map((h, i) => (
                <th key={i} scope="col" className="label px-5 py-4 font-medium">
                  {h || <span className="sr-only">Actions</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-md:block max-md:space-y-3">
            {sorted.map((r) => {
              const revocable =
                Number(r.status) === Status.Proposed || Number(r.status) === Status.Approved;
              return (
                <tr
                  key={r.fileHash}
                  className="border-line transition-colors max-md:block max-md:rounded-card max-md:border max-md:border-line max-md:bg-surface max-md:p-4 md:border-b md:last:border-0 md:hover:bg-white/[0.02]"
                >
                  <td data-label="Version" className={cell}>
                    <Link
                      to={`/release/${r.fileHash}`}
                      className="display rounded text-[18px] hover:text-lime"
                    >
                      {v(r.version)}
                    </Link>
                  </td>
                  <td data-label="Status" className={cell}>
                    <ReleaseBadge status={r.status} />
                  </td>
                  <td data-label="Fingerprint" className={cell}>
                    <span className="inline-flex items-center gap-1">
                      <span className="font-mono text-[13px] text-fg" title={r.fileHash}>
                        {shortHash(r.fileHash)}
                      </span>
                      <CopyButton value={r.fileHash} label="Copy fingerprint" />
                    </span>
                  </td>
                  <td data-label="Proposed by" className={cell}>
                    <span className="font-mono text-[13px] text-fg" title={r.proposedBy}>
                      {shortAddress(r.proposedBy)}
                    </span>
                  </td>
                  <td
                    data-label="Published"
                    className={`${cell} text-[14px] whitespace-nowrap text-fg-2`}
                  >
                    {formatDate(r.publishedAt)}
                  </td>
                  <td className="max-md:mt-3 max-md:block max-md:border-t max-md:border-line max-md:pt-3 md:px-5 md:py-4 md:text-right">
                    <div className="flex items-center gap-2 md:justify-end">
                      <Link to={`/release/${r.fileHash}`} className="btn btn-ghost btn-sm">
                        View <span className="sr-only">{v(r.version)}</span>
                      </Link>
                      {revocable && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm max-md:ml-auto"
                          onClick={() => setTarget(r)}
                        >
                          <ShieldX className="size-4" aria-hidden />
                          Revoke <span className="sr-only">{v(r.version)}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <RevokeModal
        key={target?.fileHash ?? "none"}
        release={target}
        releases={releases}
        onClose={() => setTarget(null)}
      />
    </>
  );
}
