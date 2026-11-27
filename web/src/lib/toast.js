import { useSyncExternalStore } from "react";

let toasts = [];
let seq = 0;
const listeners = new Set();
const timers = new Map();

function emit() {
  listeners.forEach((l) => l());
}
function schedule(t) {
  clearTimeout(timers.get(t.id));
  if (t.kind === "pending") return;
  timers.set(
    t.id,
    setTimeout(() => toast.dismiss(t.id), t.kind === "error" ? 7000 : 5000),
  );
}

export const toast = {
  show(t) {
    const item = { ...t, id: ++seq };
    toasts = [...toasts.slice(-3), item];
    schedule(item);
    emit();
    return item.id;
  },
  update(id, patch) {
    toasts = toasts.map((t) => (t.id === id ? { ...t, ...patch } : t));
    const t = toasts.find((x) => x.id === id);
    if (t) schedule(t);
    emit();
  },
  dismiss(id) {
    clearTimeout(timers.get(id));
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  },
};

export function useToasts() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
  );
}
