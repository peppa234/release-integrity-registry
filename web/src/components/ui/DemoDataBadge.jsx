import { FlaskConical } from "lucide-react";

/**
 * Marks a page whose data comes from shared/mock/registry.mock.json,
 * so mock results are never mistaken for real blockchain data.
 * Remove it from a page once that page calls the real contract.
 */
export default function DemoDataBadge({ className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-2 self-start rounded-full border border-pending/40 bg-pending/[0.08] px-3 py-1.5 font-mono text-[12px] tracking-[0.04em] text-pending uppercase lg:self-auto ${className}`}
      title="Data from shared/mock/registry.mock.json until the contract is connected"
    >
      <FlaskConical className="size-3.5" aria-hidden />
      Demo data · contract not connected
    </span>
  );
}
