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

/**
 * Colours for the results, only when printing to a terminal: piped into a file or another
 * program, the output stays plain text. NO_COLOR=1 turns them off too (a common convention).
 */
function color(code) {
  return (text) => (process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${code}m${text}\x1b[0m` : text)
}
export const green = color(32) // GENUINE
export const red = color(31) // REVOKED
export const yellow = color(33) // UNKNOWN
