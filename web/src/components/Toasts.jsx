import { CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { toast, useToasts } from "../lib/toast";
import Spinner from "./ui/Spinner";

const tone = {
  pending: "border-line-strong",
  success: "border-lime/40 shadow-[0_20px_60px_-24px_rgba(212,255,0,0.45)]",
  error: "border-revoked/50 shadow-[0_20px_60px_-24px_rgba(255,77,77,0.45)]",
  info: "border-line-strong",
};

/** Transaction toasts, bottom-right. Errors are announced assertively. */
export default function Toasts() {
  const items = useToasts();
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[90] flex w-[min(380px,calc(100vw-32px))] flex-col gap-3 sm:right-6 sm:bottom-6">
      <div aria-live="polite" className="contents">
        {items
          .filter((t) => t.kind !== "error")
          .map((t) => (
            <ToastItem key={t.id} {...t} />
          ))}
      </div>
      <div aria-live="assertive" role="alert" className="contents">
        {items
          .filter((t) => t.kind === "error")
          .map((t) => (
            <ToastItem key={t.id} {...t} />
          ))}
      </div>
    </div>
  );
}

function ToastItem({ id, kind, title, message }) {
  return (
    <div
      className={`anim-toast pointer-events-auto flex items-start gap-3 rounded-card border bg-raised/95 p-4 backdrop-blur-md ${tone[kind]}`}
    >
      <span className="mt-0.5 shrink-0">
        {kind === "pending" && <Spinner className="size-5 text-lime" />}
        {kind === "success" && <CircleCheck className="size-5 text-lime" aria-hidden />}
        {kind === "error" && <TriangleAlert className="size-5 text-revoked" aria-hidden />}
        {kind === "info" && <Info className="size-5 text-fg-2" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-fg">
          <span className="sr-only">
            {kind === "error" ? "Error: " : kind === "success" ? "Success: " : ""}
          </span>
          {title}
        </p>
        {message && <p className="mt-0.5 text-[14px] leading-snug text-fg-2">{message}</p>}
      </div>
      {kind !== "pending" && (
        <button
          type="button"
          onClick={() => toast.dismiss(id)}
          aria-label="Dismiss notification"
          className="-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-md text-fg-2 hover:bg-white/5 hover:text-fg"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
