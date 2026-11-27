import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { shortAddress } from "../lib/format";
import { Link } from "../lib/Link";
import { useLocation } from "../lib/router";
import { useWallet } from "../lib/hooks";
import { wallet } from "../services/wallet";
import ConnectButton from "./ConnectButton";
import CopyButton from "./ui/CopyButton";
import Logo from "./ui/Logo";
import WrongNetworkBanner from "./WrongNetworkBanner";

export function RoleBadge({ role }) {
  const cls =
    role === "Admin"
      ? "bg-lime text-ink border-lime"
      : role === "Maintainer"
        ? "border-lime/45 text-lime"
        : "border-line-strong text-fg-2";
  return (
    <span
      className={`inline-flex h-6 items-center rounded-full border px-2.5 font-mono text-[12px] font-medium tracking-[0.06em] uppercase ${cls}`}
    >
      {role}
    </span>
  );
}

export default function Nav() {
  const { pathname, hash } = useLocation();
  const w = useWallet();
  // The mobile menu remembers the page it was opened on, so navigating closes it.
  const here = `${pathname}#${hash}`;
  const [openAt, setOpenAt] = useState(null);
  const open = openAt === here;
  const setOpen = (value) => {
    const next = typeof value === "function" ? value(open) : value;
    setOpenAt(next ? here : null);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpenAt(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const links = [
    { to: "/check", label: "Check a file", active: pathname === "/check" },
    { to: "/history", label: "History", active: pathname === "/history" },
    { to: "/#how-it-works", label: "How it works", active: false },
    ...(w.isMaintainer
      ? [{ to: "/maintainer", label: "Maintainer", active: pathname === "/maintainer" }]
      : []),
    ...(w.isAdmin ? [{ to: "/admin", label: "Admin", active: pathname === "/admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-50">
      <WrongNetworkBanner />
      <div className="relative z-[51] border-b border-line bg-bg/75 backdrop-blur-xl backdrop-saturate-150">
        <nav aria-label="Main" className="shell flex h-[72px] items-center gap-6">
          <Logo />
          <ul className="ml-6 hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  aria-current={l.active ? "page" : undefined}
                  className={`relative inline-flex h-10 items-center rounded-md px-3.5 text-[15px] font-medium transition-colors ${l.active ? "text-fg" : "text-fg-2 hover:text-fg"}`}
                >
                  {l.label}
                  {l.active && (
                    <span
                      className="absolute inset-x-3.5 -bottom-[17px] h-px bg-lime shadow-[0_0_12px_rgba(212,255,0,0.8)]"
                      aria-hidden
                    />
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <div className="ml-auto hidden lg:block">
            {w.connected ? <AccountMenu /> : <ConnectButton size="sm" />}
          </div>
          <button
            type="button"
            className="ml-auto grid size-11 place-items-center rounded-md border border-line-strong text-fg lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </nav>
      </div>
      {open && (
        <>
          <div
            className="anim-fade fixed inset-0 z-40 bg-black/60 lg:hidden"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            id="mobile-menu"
            className="anim-sheet absolute inset-x-0 top-full z-50 border-b border-line bg-surface/[0.98] backdrop-blur-xl lg:hidden"
          >
            <div className="shell py-5">
              <ul className="flex flex-col">
                {links.map((l, i) => (
                  <li key={l.to} className="border-b border-line last:border-0">
                    <Link
                      to={l.to}
                      aria-current={l.active ? "page" : undefined}
                      className={`flex h-14 items-center justify-between rounded-md text-[18px] font-medium ${l.active ? "text-lime" : "text-fg"}`}
                    >
                      {l.label}
                      <span className="font-mono text-[12px] text-fg-2">
                        [{String(i + 1).padStart(2, "0")}]
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-5 border-t border-line pt-5">
                {w.connected ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <RoleBadge role={w.role} />
                      <span className="truncate font-mono text-[14px]" title={w.account}>
                        {shortAddress(w.account)}
                      </span>
                      <CopyButton value={w.account} label="Copy address" />
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => wallet.disconnect()}
                    >
                      <LogOut className="size-4" aria-hidden />
                      Disconnect
                    </button>
                  </div>
                ) : (
                  <ConnectButton className="w-full" />
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
}

function AccountMenu() {
  const w = useWallet();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-3 rounded-lg border border-line-strong bg-white/[0.02] pr-3 pl-2 transition-colors hover:border-lime/45"
      >
        <RoleBadge role={w.role} />
        <span className="flex items-center gap-2 font-mono text-[14px] text-fg" title={w.account}>
          <span
            className={`size-2 rounded-full ${w.wrongNetwork ? "bg-pending" : "bg-lime shadow-[0_0_8px_rgba(212,255,0,0.9)]"}`}
            aria-hidden
          />
          {shortAddress(w.account)}
        </span>
        <ChevronDown
          className={`size-4 text-fg-2 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {open && (
        <div className="anim-sheet absolute top-[calc(100%+10px)] right-0 w-[300px] rounded-card border border-line-strong bg-raised p-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
          <p className="label">Connected wallet</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 font-mono text-[12px] break-all text-fg">{w.account}</code>
            <CopyButton value={w.account} label="Copy address" />
          </div>
          <p className="mt-3 flex items-center gap-2 text-[13px] text-fg-2">
            <span
              className={`size-1.5 rounded-full ${w.wrongNetwork ? "bg-pending" : "bg-lime"}`}
              aria-hidden
            />
            {w.wrongNetwork ? "Wrong network" : "Hardhat local · chain 31337"}
          </p>
          <button
            type="button"
            onClick={() => wallet.disconnect()}
            className="btn btn-secondary btn-sm mt-4 w-full"
          >
            <LogOut className="size-4" aria-hidden />
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
