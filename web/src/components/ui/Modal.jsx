import { X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

export default function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  locked = false,
  tone = "default",
  size = "md",
}) {
  const id = useId();
  const panel = useRef(null);
  // Latest values for the keyboard handler below (updated after each render).
  const lockedRef = useRef(locked);
  const closeRef = useRef(onClose);
  useLayoutEffect(() => {
    lockedRef.current = locked;
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const node = panel.current;
    const focusables = () =>
      Array.from(
        node?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
    requestAnimationFrame(() => {
      const first =
        focusables().find((el) => el.dataset.autofocus !== undefined) ??
        focusables()[1] ??
        focusables()[0];
      first?.focus();
    });
    function onKey(e) {
      if (e.key === "Escape" && !lockedRef.current) closeRef.current();
      if (e.key === "Tab") {
        const els = focusables();
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      className="anim-fade fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && !locked && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        className={`card-chamfer card-chamfer-lg anim-fade-up relative max-h-[92vh] w-full overflow-y-auto shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] ${size === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg"} ${
          tone === "danger" ? "[--edge:rgba(255,77,77,0.35)]" : "[--edge:rgba(255,255,255,0.14)]"
        } [--fill:#15171b]`}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 sm:px-8 sm:pt-8">
          <div>
            {eyebrow && (
              <div className={`eyebrow mb-3 ${tone === "danger" ? "!text-revoked" : ""}`}>
                {eyebrow}
              </div>
            )}
            <h2 id={`${id}-title`} className="display text-[22px] leading-tight sm:text-[26px]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            aria-label="Close"
            className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-md text-fg-2 hover:bg-white/5 hover:text-fg disabled:opacity-30"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="px-6 pt-5 pb-6 sm:px-8 sm:pb-8">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-3 border-t border-line px-6 py-5 sm:flex-row sm:justify-end sm:px-8">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
