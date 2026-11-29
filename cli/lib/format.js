// Small helpers for what the CLI prints. Shared by every command.

/** "0x32e294e5…1d06": first 10 and last 4 characters, easier to read in a terminal. */
export function short(hash) {
  return `${hash.slice(0, 10)}…${hash.slice(-4)}`
}

/**
 * A version with exactly one "v" in front, whether it was published as "1.2" or "v1.2"
 * (same helper as v() in web/src/lib/format.js).
 */
export function v(version) {
  return `v${String(version).replace(/^v/i, '')}`
}
