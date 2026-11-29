import { FlaskConical } from "lucide-react";
import { useRegistry } from "../../lib/hooks";

/**
 * Marks a page whose data comes from shared/mock/registry.mock.json (demo mode, ?demo=1),
 * so demo results are never mistaken for real blockchain data.
 * Shows nothing when the data comes from the contract.
 */
export default function DemoDataBadge({ className = "" }) {
  const { source } = useRegistry();
  if (source !== "mock") return null;
  return (
    <span
      className={`inline-flex items-center gap-2 self-start rounded-full border border-pending/40 bg-pending/[0.08] px-3 py-1.5 font-mono text-[12px] tracking-[0.04em] text-pending uppercase lg:self-auto ${className}`}
      title="Demo mode: data from shared/mock/registry.mock.json, nothing is sent to the blockchain"
    >
      <FlaskConical className="size-3.5" aria-hidden />
      Demo data · not on the blockchain
    </span>
  );
}
