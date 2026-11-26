import { deployment } from "../contract";
import { shortAddress } from "../lib/format";
import { Link } from "../lib/Link";
import Logo from "./ui/Logo";

const columns = [
  {
    title: "Registry",
    links: [
      { to: "/check", label: "Check a file" },
      { to: "/history", label: "History" },
      { to: "/#how-it-works", label: "How it works" },
    ],
  },
  {
    title: "Team",
    links: [
      { to: "/maintainer", label: "Maintainer dashboard" },
      { to: "/admin", label: "Admin" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative mt-24 border-t border-line sm:mt-32">
      <div className="shell grid gap-12 py-14 md:grid-cols-[1.4fr_1fr] lg:py-20">
        <div className="max-w-md">
          <Logo />
          <p className="mt-5 text-[16px] leading-relaxed text-fg-2">
            Release Integrity Registry. Tamper-proof fingerprints, so every student can tell a real
            download from a fake one.
          </p>
          <p className="mt-6 font-mono text-[12px] text-fg-2">
            Contract{" "}
            {deployment ? (
              <span className="text-fg" title={deployment.address}>
                {shortAddress(deployment.address)}
              </span>
            ) : (
              <span className="text-pending">not deployed yet</span>
            )}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8">
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="label">{c.title}</p>
              <ul className="mt-4 space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.to}>
                    <Link
                      to={l.to}
                      className="rounded text-[15px] text-fg-2 transition-colors hover:text-lime"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="shell flex flex-col gap-2 py-6 font-mono text-[12px] text-fg-2 sm:flex-row sm:items-center sm:justify-between">
          <p>ENSIA · Introduction to Blockchain · 2026</p>
          <p className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-lime" aria-hidden />
            Local Hardhat network · no tokens, no real money
          </p>
        </div>
      </div>
    </footer>
  );
}
