import { shortAddress } from "../../lib/format";
import CopyButton from "./CopyButton";

export default function AddressText({ address, copy = false, full = false, className = "" }) {
  if (!address) return <span className="text-fg-2">—</span>;
  return (
    <span className={`inline-flex min-w-0 items-center gap-1 ${className}`}>
      <span className="truncate font-mono text-[13px] text-fg" title={address}>
        {full ? address : shortAddress(address)}
      </span>
      {copy && <CopyButton value={address} label="Copy address" />}
    </span>
  );
}
