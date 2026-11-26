import { CircleCheck, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { WRITES_ARE_DEMO } from "../../services/registry";
import Modal from "./Modal";
import Spinner from "./Spinner";

/** Confirmation → "Waiting for confirmation…" → success/error, for any contract write. */
export default function ConfirmTxModal({
  open,
  onClose,
  eyebrow,
  title,
  children,
  confirmLabel,
  tone = "default",
  canConfirm = true,
  onConfirm,
  success,
  note,
}) {
  const [state, setState] = useState("confirm");
  const [error, setError] = useState(null);

  // Start fresh each time the dialog opens (React's "reset state when a prop changes" pattern).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setState("confirm");
      setError(null);
    }
  }

  async function confirm() {
    setError(null);
    setState("pending");
    const res = await onConfirm();
    if (!res.ok) {
      setState("confirm");
      setError(res.message ?? null);
      return;
    }
    if (success) setState("success");
    else onClose();
  }

  if (state === "success" && success) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        eyebrow={WRITES_ARE_DEMO ? "[OK] // Saved in demo data" : "[OK] // Recorded on-chain"}
        title={success.title}
        footer={success.actions(onClose)}
      >
        <div className="flex items-start gap-4" role="status">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lime text-ink shadow-[0_0_40px_rgba(212,255,0,0.5)]">
            <CircleCheck className="size-6" aria-hidden />
          </span>
          <div className="text-[16px] leading-relaxed text-fg-2">{success.body}</div>
        </div>
      </Modal>
    );
  }

  const pending = state === "pending";
  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={pending}
      eyebrow={eyebrow}
      title={title}
      tone={tone}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={pending}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${tone === "danger" ? "btn-danger-solid" : "btn-primary"}`}
            onClick={confirm}
            disabled={pending || !canConfirm}
          >
            {pending && <Spinner />}
            {pending ? "Waiting for confirmation…" : confirmLabel}
          </button>
        </>
      }
    >
      {pending ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center py-8 text-center"
        >
          <span className="relative grid size-20 place-items-center">
            <span className="absolute inset-0 rounded-full bg-lime/20 blur-xl" aria-hidden />
            <Spinner className="relative size-14 text-lime" />
          </span>
          <p className="mt-6 text-[19px] font-semibold text-fg">Waiting for confirmation…</p>
          <p className="mt-1 max-w-sm text-[15px] text-fg-2">
            {WRITES_ARE_DEMO
              ? "Demo: no MetaMask popup. The change is only kept in this browser tab."
              : "Confirm the transaction in MetaMask. It's recorded in the next block."}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {children}
          {note ?? (
            <p className="rounded-lg border border-line bg-white/[0.02] px-4 py-3 text-[14px] leading-relaxed text-fg-2">
              {WRITES_ARE_DEMO
                ? "Demo: this only changes the demo data in this browser tab. Nothing is sent to MetaMask or the blockchain, and reloading the page resets it."
                : "MetaMask will ask you to confirm. This is recorded on the blockchain and can't be edited."}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-revoked/45 bg-revoked/10 px-4 py-3 text-[15px] text-fg"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-revoked" aria-hidden />
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
