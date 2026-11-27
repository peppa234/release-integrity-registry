import { useEffect, useSyncExternalStore } from "react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const listeners = new Set();
const notify = () => listeners.forEach((l) => l());
window.addEventListener("popstate", notify);

export const href = (to) => (to.startsWith("http") ? to : BASE + to);

function current() {
  const path = window.location.pathname.slice(BASE.length) || "/";
  return path + window.location.search + window.location.hash;
}

export function navigate(to, opts = {}) {
  if (opts.replace) window.history.replaceState(null, "", href(to));
  else window.history.pushState(null, "", href(to));
  notify();
}

export function useLocation() {
  const full = useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, current);
  const url = new URL(full, "http://x");
  return {
    pathname: url.pathname.replace(/\/+$/, "") || "/",
    search: url.searchParams,
    hash: url.hash.slice(1),
    full,
  };
}

export function matchRoute(pathname) {
  if (pathname === "/") return { name: "home" };
  if (pathname === "/check") return { name: "check" };
  if (pathname === "/history") return { name: "history" };
  if (pathname === "/maintainer") return { name: "maintainer" };
  if (pathname === "/admin") return { name: "admin" };
  const m = pathname.match(/^\/release\/([^/]+)$/);
  if (m) return { name: "release", hash: decodeURIComponent(m[1]) };
  return { name: "notFound" };
}

/** Scrolls to the top (or to #hash) and moves focus to <main> on navigation. */
export function useRouteEffects(pathname, hash) {
  useEffect(() => {
    if (hash) {
      requestAnimationFrame(() =>
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
      return;
    }
    window.scrollTo({ top: 0 });
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [pathname, hash]);
}
