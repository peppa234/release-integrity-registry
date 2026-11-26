import { ChevronDown, FlaskConical, LogOut } from "lucide-react";
import { useId, useState } from "react";
import { shortAddress } from "../lib/format";
import { useWallet } from "../lib/hooks";
import { demoPersonas, wallet } from "../services/wallet";

/**
 * Demo-only control to show every page state without a real wallet.
 * Rendered only in demo mode (open the site with ?demo=1), see services/wallet.js.
 */
export default function DemoRoleSwitcher() {
  const w = useWallet();
  const [open, setOpen] = useState(false);
  const id = useId();
  const personas = demoPersonas();
  const current = w.connected
    ? (personas.find((p) => p.address === w.account)?.label ?? "Custom")
    : "Not connected";

  function choose(value) {
    if (value === "none") wallet.disconnect();
    else {
      if (!w.installed) wallet.setInstalled(true);
      wallet.usePersona(value);
    }
  }

  return (
    <div className="fixed bottom-4 left-4 z-[70] sm:bottom-6 sm:left-6">
      {open && (
        <div
          id={`${id}-panel`}
          className="anim-sheet mb-3 w-[min(300px,calc(100vw-32px))] rounded-card border border-line-strong bg-raised/95 p-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl"
        >
          <fieldset>
            <legend className="label">Demo role</legend>
            <div className="mt-3 space-y-1">
              {[
                { id: "none", label: "Not connected", address: "", hint: "No wallet" },
                ...personas,
              ].map((p) => {
                const checked =
                  p.id === "none" ? !w.connected : w.connected && w.account === p.address;
                return (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lime ${
                      checked
                        ? "border-lime/45 bg-lime/[0.07]"
                        : "border-transparent hover:bg-white/[0.04]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${id}-role`}
                      className="sr-only"
                      checked={checked}
                      onChange={() => choose(p.id)}
                    />
                    <span
                      className={`grid size-4 shrink-0 place-items-center rounded-full border ${checked ? "border-lime" : "border-line-strong"}`}
                      aria-hidden
                    >
                      {checked && <span className="size-2 rounded-full bg-lime" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-medium text-fg">{p.label}</span>
                      <span className="block truncate font-mono text-[12px] text-fg-2">
                        {p.address ? shortAddress(p.address) : p.hint}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="mt-4 border-t border-line pt-4">
            <legend className="label float-left mb-3 w-full">Wallet simulation</legend>
            <div className="clear-both space-y-2.5">
              <Toggle
                label="MetaMask installed"
                checked={w.installed}
                onChange={(v) => wallet.setInstalled(v)}
              />
              <Toggle
                label="Wrong network"
                checked={!w.correctNetwork}
                onChange={(v) => wallet.setWrongNetwork(v)}
              />
              <Toggle
                label="Reject next transaction"
                checked={w.rejectNext}
                onChange={(v) => wallet.setRejectNext(v)}
              />
            </div>
          </fieldset>
          <a
            href="/?demo=0"
            className="mt-4 flex items-center gap-2 border-t border-line pt-4 text-[14px] font-medium text-fg-2 hover:text-lime"
          >
            <LogOut className="size-4" aria-hidden />
            Exit demo mode (use real MetaMask)
          </a>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2.5 rounded-full border border-line-strong bg-raised/90 pr-3.5 pl-3 text-[13px] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-colors hover:border-lime/50"
      >
        <FlaskConical className="size-4 text-lime" aria-hidden />
        <span className="font-mono text-[12px] tracking-[0.06em] text-fg-2 uppercase max-sm:sr-only">
          Demo role
        </span>
        <span className="font-medium text-fg">{current}</span>
        <ChevronDown
          className={`size-4 text-fg-2 transition-transform ${open ? "" : "rotate-180"}`}
          aria-hidden
        />
      </button>
    </div>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md text-[14px] text-fg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-lime">
      {label}
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? "bg-lime" : "bg-white/15"}`}
        aria-hidden
      >
        <span
          className={`absolute top-0.5 size-4 rounded-full transition-transform ${checked ? "translate-x-[18px] bg-ink" : "translate-x-0.5 bg-fg-2"}`}
        />
      </span>
    </label>
  );
}
