import { messageFor } from "../data/errorMessages";
import { WRITES_ARE_DEMO } from "../services/registry";
import { toast } from "./toast";

/**
 * Runs a registry transaction with pending / success / error toasts.
 * Resolves to the result, or `null` if it failed (the error is already shown).
 */
export async function runTx(fn, labels) {
  const id = toast.show({
    kind: "pending",
    title: labels.pending,
    message: WRITES_ARE_DEMO ? "Demo: updating the demo data…" : "Confirm in MetaMask…",
  });
  try {
    const result = await fn();
    toast.update(id, {
      kind: "success",
      title: labels.success,
      message: WRITES_ARE_DEMO
        ? `${labels.successMessage ?? ""} (Demo data only, not on the blockchain.)`.trim()
        : (labels.successMessage ?? "Recorded on the blockchain."),
    });
    return { ok: true, result };
  } catch (error) {
    const message = messageFor(error);
    toast.update(id, { kind: "error", title: "Transaction failed", message });
    return { ok: false, error, message };
  }
}
