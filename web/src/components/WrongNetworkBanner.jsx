import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { messageFor } from "../data/errorMessages";
import { useWallet } from "../lib/hooks";
import { toast } from "../lib/toast";
import { wallet } from "../services/wallet";
import Spinner from "./ui/Spinner";

export default function WrongNetworkBanner() {
  const { wrongNetwork } = useWallet();
  const [busy, setBusy] = useState(false);
  if (!wrongNetwork) return null;
  return (
    <div role="status" className="border-b border-pending/30 bg-pending/[0.12] text-fg">
      <div className="shell flex flex-col gap-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2.5 text-[14px] leading-snug sm:items-center">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-pending sm:mt-0" aria-hidden />
          <span>
            <strong className="font-semibold text-pending">Wrong network.</strong> Switch MetaMask
            to the local Hardhat network (chain ID 31337)
          </span>
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await wallet.switchNetwork();
            } catch (error) {
              toast.show({
                kind: "error",
                title: "Network not switched",
                message: messageFor(error, "connect"),
              });
            } finally {
              setBusy(false);
            }
          }}
          className="btn btn-sm shrink-0 self-start border border-pending/60 text-pending hover:bg-pending/10 sm:self-auto"
        >
          {busy && <Spinner />}
          {busy ? "Switching…" : "Switch network"}
        </button>
      </div>
    </div>
  );
}
