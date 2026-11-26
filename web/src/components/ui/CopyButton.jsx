import { Check, Copy } from "lucide-react";
import { useState } from "react";

export default function CopyButton({ value, label = "Copy", withText = false, className = "" }) {
  const [copied, setCopied] = useState(false);
  async function copy(e) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : label}
      title={copied ? "Copied" : label}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md text-fg-2 transition-colors hover:text-lime ${
        withText
          ? "h-9 border border-line-strong px-3 text-[13px] font-medium hover:border-lime/50"
          : "size-8 justify-center hover:bg-white/5"
      } ${className}`}
    >
      {copied ? (
        <Check className="size-4 text-lime" aria-hidden />
      ) : (
        <Copy className="size-4" aria-hidden />
      )}
      {withText && <span>{copied ? "Copied" : "Copy"}</span>}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </button>
  );
}
