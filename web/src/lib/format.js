// Display helpers.
//
// Times are Unix timestamps in SECONDS, exactly like the contract returns them
// (`publishedAt`, block timestamps). Convert with Number() first if a value is a BigInt.

export function shortAddress(addr) {
  if (!addr) return ''
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

export function shortHash(hash, head = 6, tail = 4) {
  if (!hash) return ''
  return `${hash.slice(0, head + 2)}…${hash.slice(-tail)}`
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}

/** Seconds → JS Date. */
export const toDate = (seconds) => new Date(Number(seconds) * 1000)

/** Seconds → value for <time dateTime>. */
export const isoTime = (seconds) => toDate(seconds).toISOString()

export function formatDate(seconds) {
  return toDate(seconds).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(seconds) {
  return toDate(seconds).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** `seconds` is a contract timestamp; `nowMs` is Date.now() (milliseconds). */
export function timeAgo(seconds, nowMs = Date.now()) {
  const s = Math.max(0, Math.round(nowMs / 1000 - Number(seconds)))
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  if (d < 30) return d === 1 ? 'yesterday' : `${d} days ago`
  const mo = Math.round(d / 30)
  return mo === 1 ? '1 month ago' : `${mo} months ago`
}

/** "1.2" or "v1.2" → "v1.2" (the mock data already uses "v1.2"). */
export const v = (version) => `v${String(version).replace(/^v/i, '')}`
