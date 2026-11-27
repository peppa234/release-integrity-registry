import { useCallback, useEffect, useRef, useState } from "react";
import { computeFingerprint } from "../services/registry";

export const FILE_READ_ERROR = "Couldn't read this file. Try again.";

const IDLE = { file: null, phase: "idle", progress: 0, fingerprint: null, error: null };

/** "app-v1.2.apk" → "APK". Longer or missing extensions show "FILE". */
export function fileExtension(name = "") {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toUpperCase() : "";
  return ext && ext.length <= 4 ? ext : "FILE";
}

/**
 * Reads one file and computes its SHA-256 fingerprint in the browser.
 *
 * phase: "idle" → "reading" (real progress from FileReader) → "hashing"
 * (no progress: crypto.subtle.digest can't report it) → "done" | "error".
 * Choosing a new file cancels the previous one, so a slow old file can never
 * overwrite a newer result.
 */
export function useFileFingerprint() {
  const [state, setState] = useState(IDLE);
  const ticket = useRef(0);
  const reader = useRef(null);

  const stop = () => {
    ticket.current += 1;
    if (reader.current?.readyState === 1) reader.current.abort();
    reader.current = null;
  };
  useEffect(() => stop, []);

  /** Starts reading + fingerprinting. Resolves to the fingerprint, or null if it failed or was replaced. */
  const choose = useCallback((file) => {
    stop();
    const mine = ticket.current;
    const meta = { name: file.name, size: file.size, ext: fileExtension(file.name) };
    setState({ ...IDLE, file: meta, phase: "reading" });

    return new Promise((resolve) => {
      const fail = () => {
        if (ticket.current !== mine) return resolve(null);
        setState((s) => ({ ...s, phase: "error", error: FILE_READ_ERROR }));
        resolve(null);
      };
      const r = new FileReader();
      reader.current = r;
      r.onprogress = (e) => {
        if (ticket.current === mine && e.lengthComputable && e.total > 0) {
          setState((s) => ({ ...s, progress: e.loaded / e.total }));
        }
      };
      r.onerror = fail;
      r.onabort = () => resolve(null);
      r.onload = async () => {
        if (ticket.current !== mine) return resolve(null);
        setState((s) => ({ ...s, phase: "hashing", progress: 1 }));
        try {
          const fingerprint = await computeFingerprint(r.result);
          if (ticket.current !== mine) return resolve(null);
          setState((s) => ({ ...s, phase: "done", fingerprint }));
          resolve(fingerprint);
        } catch {
          fail();
        }
      };
      r.readAsArrayBuffer(file);
    });
  }, []);

  /** Removes the file and resets everything. */
  const clear = useCallback(() => {
    stop();
    setState(IDLE);
  }, []);

  /** Shows an already fingerprinted file (handed over from another page). */
  const restore = useCallback(({ name, size, fingerprint }) => {
    stop();
    setState({ ...IDLE, file: { name, size, ext: fileExtension(name) }, phase: "done", progress: 1, fingerprint });
  }, []);

  return { ...state, choose, clear, restore };
}
