import { Link } from "../../lib/Link";
import CubeIcon from "./CubeIcon";

export default function Logo({ onClick }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className="group inline-flex items-center gap-2.5 rounded-md"
      aria-label="RIR, Release Integrity Registry, home"
    >
      <span className="relative grid size-8 place-items-center">
        <span
          className="absolute inset-0 rounded-full bg-lime/25 opacity-0 blur-md transition-opacity group-hover:opacity-100"
          aria-hidden
        />
        <CubeIcon className="relative size-7" />
      </span>
      <span className="font-display text-[19px] tracking-[0.04em] text-fg">RIR</span>
    </Link>
  );
}
