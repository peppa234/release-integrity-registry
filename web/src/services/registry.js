/**
 * ReleaseRegistry client: the ONLY place the website gets registry data from.
 *
 * Function names match the contract exactly (docs/CONTRACT_API.md). Today every
 * function reads shared/mock/registry.mock.json, because the contract has no
 * logic yet. To go live, replace a function's body with the real call through
 * getRegistryContract() from ../contract.js. The pages don't need to change.
 *
 * Shapes follow the contract:
 *   - fingerprints are "0x" + 64 lowercase hex characters (bytes32)
 *   - "no address" / "no replacement" are the zero address / zero hash, not null
 *   - times are Unix timestamps in seconds
 *   - status is a number: compare with Number(status), because ethers returns BigInt
 */
import mock from '../../../shared/mock/registry.mock.json'

// ---------------------------------------------------------------------------
// Constants and helpers
// ---------------------------------------------------------------------------

/** Contract enum `Status`. ethers returns these as BigInt: always use Number(status). */
export const Status = { None: 0, Proposed: 1, Approved: 2, Revoked: 3 }
export const statusName = (status) => ['None', 'Proposed', 'Approved', 'Revoked'][Number(status)] ?? 'None'

export const ZERO_HASH = '0x' + '0'.repeat(64)
export const ZERO_ADDRESS = '0x' + '0'.repeat(40)
export const isZeroHash = (h) => !h || /^0x0{64}$/i.test(h)
export const isZeroAddress = (a) => !a || /^0x0{40}$/i.test(a)

export const sameAddress = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase()
export const isAddress = (value) => /^0x[0-9a-fA-F]{40}$/.test(String(value).trim())

/**
 * Turns user input into the one fingerprint format: "0x" + 64 lowercase hex.
 * Accepts uppercase and a missing "0x" (e.g. pasted from `sha256sum`).
 * Returns null if it isn't a SHA-256 fingerprint.
 */
export function normalizeFingerprint(value) {
  const s = String(value ?? '').trim().toLowerCase()
  const withPrefix = s.startsWith('0x') ? s : '0x' + s
  return /^0x[0-9a-f]{64}$/.test(withPrefix) ? withPrefix : null
}
export const isFingerprint = (value) => normalizeFingerprint(value) !== null

/** SHA-256 of a file's bytes, computed in the browser: "0x" + 64 lowercase hex. */
export async function computeFingerprint(source) {
  const buffer = source instanceof Blob ? await source.arrayBuffer() : source
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return '0x' + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Check page mapping (docs/CONTRACT_API.md, section c):
 * Approved (2) → GENUINE, Revoked (3) → REVOKED, None (0) or Proposed (1) → UNKNOWN.
 */
export function verdictFor(status) {
  const s = Number(status)
  if (s === Status.Approved) return 'GENUINE'
  if (s === Status.Revoked) return 'REVOKED'
  return 'UNKNOWN'
}

/**
 * An error shaped like the one ethers v6 throws for a contract revert,
 * so `err.revert?.name` works the same for mock and real calls.
 */
export class RegistryError extends Error {
  constructor(name, args = []) {
    super(name)
    this.name = 'RegistryError'
    this.revert = { name, args }
  }
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ---------------------------------------------------------------------------
// Mock state, loaded from shared/mock/registry.mock.json (never edited on disk)
// ---------------------------------------------------------------------------

// TODO(Sofia): replace mock with contract call. (admin = the deployer; read it from the contract once it exposes it)
const admin = mock.admin
// TODO(Sofia): replace mock with contract call. (projectName / isMaintainer)
let projects = mock.projects.map((p) => ({ ...p, maintainers: [...p.maintainers] }))
// TODO(Sofia): replace mock with contract call. (getRelease / checkFile)
let releases = mock.releases.map((r) => ({ ...r, fileHash: r.fileHash.toLowerCase() }))
// TODO(Noor & Amani): replace mock with contract call. (contract.queryFilter for the 6 events)
let rawEvents = mock.events.map((e) => ({ ...e, args: { ...e.args } }))

const findRelease = (fileHash) => {
  const fp = normalizeFingerprint(fileHash)
  return fp ? releases.find((r) => r.fileHash === fp) : undefined
}
const findProject = (projectId) => projects.find((p) => p.projectId === Number(projectId))

/**
 * Event as the pages display it. Built from the contract's event args
 * (same names as in IReleaseRegistry), plus the block info every log has.
 */
function toViewEvent(raw, index) {
  const a = raw.args
  const release = a.fileHash ? findRelease(a.fileHash) : undefined
  return {
    id: `${raw.blockNumber}-${index}`,
    name: raw.event,
    blockNumber: raw.blockNumber,
    timestamp: raw.timestamp,
    txHash: raw.transactionHash ?? null, // the mock has no transaction hashes
    projectId: Number(a.projectId),
    // Admin actions don't carry `by`; the admin is the only one allowed to do them.
    actor: a.by ?? admin,
    account: a.account ?? null,
    fileHash: a.fileHash ?? null,
    version: a.version ?? release?.version ?? null,
    reason: a.reason ?? null,
    replacementHash: a.replacementHash ?? null,
    projectName: a.name ?? null,
  }
}

/** Adds the times and people the release timeline shows, taken from the events. */
function withHistory(release, events) {
  const of = (name) => events.find((e) => e.name === name && e.fileHash === release.fileHash)
  const approved = of('ReleaseApproved')
  const revoked = of('ReleaseRevoked')
  return {
    ...release,
    approvedAt: approved?.timestamp ?? null,
    revokedAt: revoked?.timestamp ?? null,
    revokedBy: revoked?.actor ?? null,
  }
}

// ---------------------------------------------------------------------------
// Snapshot for the pages (React reads it with useSyncExternalStore)
// ---------------------------------------------------------------------------

let ready = false
let snapshot = build()
const listeners = new Set()

function build() {
  const events = rawEvents.map(toViewEvent)
  return {
    /** False while the first load is running (pages show skeletons). */
    ready,
    admin,
    blockNumber: Math.max(0, ...rawEvents.map((e) => e.blockNumber)),
    projects: projects.map((p) => ({
      id: p.projectId,
      name: p.name,
      maintainers: [...p.maintainers],
      createdAt: events.find((e) => e.name === 'ProjectCreated' && e.projectId === p.projectId)?.timestamp ?? null,
    })),
    releases: releases.map((r) => withHistory(r, events)),
    /** Newest first. */
    events: [...events].reverse(),
  }
}

export function commit() {
  snapshot = build()
  listeners.forEach((listener) => listener())
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot() {
  return snapshot
}

// Simulates the first sync with the chain, so loading states are visible.
setTimeout(() => {
  ready = true
  commit()
}, 600)

// ---------------------------------------------------------------------------
// Demo files for the Check page: their contents give the mock's fingerprints
// (shared/mock: "SHA-256 of the text 'demo v1.2'"), plus one tampered copy.
// ---------------------------------------------------------------------------

export const TAMPERED_DEMO_TEXT = 'demo v1.2 (tampered)'
/** SHA-256 of TAMPERED_DEMO_TEXT. Not in the registry, so it checks as UNKNOWN. */
export const TAMPERED_DEMO_HASH = '0xec8bb6c22de38d40c4362c34b09ef2a9e0e871a24fa59259075e91214f896926'

/** Demo files: one per release status in the mock, plus a tampered copy. */
export function demoFiles() {
  const newest = (status) =>
    releases.filter((r) => Number(r.status) === status).sort((a, b) => b.publishedAt - a.publishedAt)[0]
  const file = (id, label, release, tone) =>
    release && {
      id,
      label: `${label} ${release.version}`,
      tone,
      fileName: `etc-club-app-${release.version}.txt`,
      text: `demo ${release.version}`,
      expected: release.fileHash,
    }
  return [
    file('genuine', 'Genuine', newest(Status.Approved), 'genuine'),
    file('revoked', 'Revoked', newest(Status.Revoked), 'revoked'),
    file('pending', 'Pending', newest(Status.Proposed), 'pending'),
    {
      id: 'tampered',
      label: 'Tampered copy',
      tone: 'unknown',
      fileName: 'etc-club-app-v1.2.txt',
      text: TAMPERED_DEMO_TEXT,
      expected: TAMPERED_DEMO_HASH,
    },
  ].filter(Boolean)
}

// ---------------------------------------------------------------------------
// View functions (free, no MetaMask popup)
// ---------------------------------------------------------------------------

/**
 * `checkFile(bytes32 fileHash)`. Never fails: an unknown fingerprint gives status None.
 * Returns { status, projectId, version, replacementHash }.
 */
export async function checkFile(fileHash) {
  // TODO(Sofia): replace mock with contract call. (await registry.checkFile(fileHash))
  await wait(350)
  const r = findRelease(fileHash)
  if (!r) return { status: Status.None, projectId: 0, version: '', replacementHash: ZERO_HASH }
  return { status: r.status, projectId: r.projectId, version: r.version, replacementHash: r.replacementHash }
}

/** `getRelease(bytes32 fileHash)`. Fails with ReleaseNotFound for an unknown fingerprint. */
export async function getRelease(fileHash) {
  // TODO(Sofia): replace mock with contract call. (await registry.getRelease(fileHash))
  const r = findRelease(fileHash)
  if (!r) throw new RegistryError('ReleaseNotFound', [fileHash])
  return { ...r }
}

/**
 * getRelease() plus the dates the pages show (approvedAt, revokedAt, revokedBy),
 * which come from the contract's events. Returns null for an unknown fingerprint.
 */
export async function getReleaseDetails(fileHash) {
  const fp = normalizeFingerprint(fileHash)
  if (!fp || !findRelease(fp)) return null
  const release = await getRelease(fp)
  // TODO(Noor & Amani): replace mock with contract call. (dates from ReleaseApproved / ReleaseRevoked events)
  return withHistory(release, rawEvents.map(toViewEvent))
}

/** `isMaintainer(uint256 projectId, address account)` */
export async function isMaintainer(projectId, account) {
  // TODO(Sofia): replace mock with contract call. (await registry.isMaintainer(projectId, account))
  return !!findProject(projectId)?.maintainers.some((m) => sameAddress(m, account))
}

/** `projectName(uint256 projectId)`. Fails with ProjectNotFound for an unknown id. */
export async function projectName(projectId) {
  // TODO(Sofia): replace mock with contract call. (await registry.projectName(projectId))
  const p = findProject(projectId)
  if (!p) throw new RegistryError('ProjectNotFound', [projectId])
  return p.name
}
