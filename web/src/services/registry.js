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
import { getReadOnlyRegistry } from '../contract.js'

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
let rawEvents = mock.events.map((e) => ({ ...e, args: { ...e.args } }))
let eventsSource = 'mock'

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
    eventsSource,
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

const POLL_MS = 4000

let lastBlock = -1
const blockTimes = new Map()

async function blockTime(provider, blockNumber) {
  if (!blockTimes.has(blockNumber)) {
    const block = await provider.getBlock(blockNumber)
    blockTimes.set(blockNumber, block.timestamp)
  }
  return blockTimes.get(blockNumber)
}

async function toRawEvent(log, provider) {
  const args = {}
  log.fragment.inputs.forEach((input, i) => {
    const value = log.args[i]
    args[input.name] = typeof value === 'bigint' ? Number(value) : value
  })
  return {
    event: log.eventName,
    blockNumber: log.blockNumber,
    timestamp: await blockTime(provider, log.blockNumber),
    transactionHash: log.transactionHash,
    args,
  }
}

async function readNewEvents(registry) {
  const provider = registry.runner
  const latest = await provider.getBlockNumber()

  let reset = false
  if (latest < lastBlock) {
    lastBlock = -1
    rawEvents = []
    blockTimes.clear()
    reset = true
  }
  if (latest === lastBlock) return reset

  const logs = await registry.queryFilter('*', lastBlock + 1, latest)
  const fresh = await Promise.all(logs.filter((log) => log.eventName).map((log) => toRawEvent(log, provider)))
  lastBlock = latest
  if (fresh.length === 0) return reset
  rawEvents = [...rawEvents, ...fresh]
  return true
}

async function loadEvents() {
  const registry = getReadOnlyRegistry()
  if (!registry) {
    console.warn('[registry] No deployment found (shared/deployments/localhost.json): History shows demo data.')
    return
  }
  try {
    rawEvents = []
    await readNewEvents(registry)
    eventsSource = 'chain'
  } catch (err) {
    rawEvents = mock.events.map((e) => ({ ...e, args: { ...e.args } }))
    console.warn('[registry] Could not read events from the local node, History shows demo data:', err.message)
    return
  }

  setInterval(async () => {
    try {
      if (await readNewEvents(registry)) commit()
    } catch {
    }
  }, POLL_MS)
}

const eventsLoaded = loadEvents().finally(() => {
  ready = true
  commit()
})

// ---------------------------------------------------------------------------
// Demo files for the Check page: the real files in shared/demo-files, listed in
// shared/mock ("demoFiles") with their fingerprints. `npm run seed:local` registers
// v1.1 (Revoked), v1.2 (Approved) and v1.3 (Proposed); the tampered copy is never registered.
// ---------------------------------------------------------------------------

const demoFileTexts = import.meta.glob('../../../shared/demo-files/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const demoFileText = (name) => demoFileTexts[`../../../shared/demo-files/${mock.demoFiles[name].file}`]

/** Fingerprint of the tampered demo file. Not in the registry, so it checks as UNKNOWN. */
export const TAMPERED_DEMO_HASH = mock.demoFiles['v1.2-tampered'].fileHash

/** The demo files the Check page offers, one per result. */
export function demoFiles() {
  const file = (id, label, name, tone, fileName = mock.demoFiles[name].file) => ({
    id,
    label,
    tone,
    fileName,
    text: demoFileText(name),
    expected: mock.demoFiles[name].fileHash,
  })
  return [
    file('genuine', 'Genuine v1.2', 'v1.2', 'genuine'),
    file('revoked', 'Revoked v1.1', 'v1.1', 'revoked'),
    file('pending', 'Pending v1.3', 'v1.3', 'pending'),
    // The attacker gives the tampered file the genuine name, so only the fingerprint tells them apart.
    file('tampered', 'Tampered copy', 'v1.2-tampered', 'unknown', mock.demoFiles['v1.2'].file),
  ]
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
  await eventsLoaded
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

// ---------------------------------------------------------------------------
// Transactions (need a wallet). For now they only change the mock data in this
// browser tab: nothing is sent to MetaMask or the blockchain, and a page reload
// resets everything. The rules and error names follow docs/CONTRACT_API.md.
// ---------------------------------------------------------------------------

/** True while writes only change the mock data (the UI says so in its dialogs). */
export const WRITES_ARE_DEMO = true

// Set by services/wallet.js (avoids a circular import).
let walletBridge = null
export function connectWalletBridge(bridge) {
  walletBridge = bridge
}

function requireMaintainer(projectId, who) {
  const p = findProject(projectId)
  if (!p) throw new RegistryError('ProjectNotFound', [projectId])
  if (!p.maintainers.some((m) => sameAddress(m, who))) throw new RegistryError('NotMaintainer', [projectId, who])
}
function requireAdmin(who) {
  if (!sameAddress(who, admin)) throw new RegistryError('NotAdmin')
}

/** Waits for the (simulated) transaction, then records the event it emits. */
async function transact(from, eventName, args, apply) {
  await walletBridge.sendTransaction()
  const timestamp = Math.floor(Date.now() / 1000)
  const blockNumber = Math.max(0, ...rawEvents.map((e) => e.blockNumber)) + 1
  apply(timestamp)
  rawEvents = [...rawEvents, { event: eventName, blockNumber, timestamp, args }]
  commit()
  return { blockNumber, from }
}

function sender() {
  const account = walletBridge?.getState().account
  if (!account) throw { code: 'NotConnected' }
  return account
}

/** `publishRelease(projectId, version, fileHash, gitCommit, downloadUrl)`: creates a Proposed release. */
export async function publishRelease(projectId, version, fileHash, gitCommit, downloadUrl) {
  // TODO(Sofia): replace mock with contract call. (await (await registry.publishRelease(...)).wait())
  const from = sender()
  const fp = normalizeFingerprint(fileHash)
  if (!fp) throw { code: 'InvalidInput' }
  requireMaintainer(projectId, from)
  if (findRelease(fp)) throw new RegistryError('DuplicateFingerprint', [fp])
  return transact(from, 'ReleaseProposed', { projectId: Number(projectId), fileHash: fp, version, by: from }, (timestamp) => {
    releases = [
      ...releases,
      {
        projectId: Number(projectId),
        version,
        fileHash: fp,
        gitCommit,
        downloadUrl,
        proposedBy: from,
        approvedBy: ZERO_ADDRESS,
        status: Status.Proposed,
        publishedAt: timestamp,
        revokeReason: '',
        replacementHash: ZERO_HASH,
      },
    ]
  })
}

/** `approveRelease(bytes32 fileHash)`: a second maintainer of the same project approves a Proposed release. */
export async function approveRelease(fileHash) {
  // TODO(Sofia): replace mock with contract call. (await (await registry.approveRelease(fileHash)).wait())
  const from = sender()
  const r = findRelease(fileHash)
  if (!r) throw new RegistryError('ReleaseNotFound', [fileHash])
  requireMaintainer(r.projectId, from)
  if (sameAddress(r.proposedBy, from)) throw new RegistryError('CannotApproveOwnRelease')
  if (Number(r.status) !== Status.Proposed) throw new RegistryError('NotProposed', [r.fileHash])
  return transact(from, 'ReleaseApproved', { projectId: r.projectId, fileHash: r.fileHash, by: from }, () => {
    releases = releases.map((x) => (x.fileHash === r.fileHash ? { ...x, status: Status.Approved, approvedBy: from } : x))
  })
}

/** `revokeRelease(fileHash, reason, replacementHash)`: final. Pass ZERO_HASH for "no replacement". */
export async function revokeRelease(fileHash, reason, replacementHash = ZERO_HASH) {
  // TODO(Sofia): replace mock with contract call. (await (await registry.revokeRelease(...)).wait())
  const from = sender()
  const r = findRelease(fileHash)
  if (!r) throw new RegistryError('ReleaseNotFound', [fileHash])
  requireMaintainer(r.projectId, from)
  if (Number(r.status) === Status.Revoked) throw new RegistryError('AlreadyRevoked', [r.fileHash])
  const replacement = isZeroHash(replacementHash) ? ZERO_HASH : normalizeFingerprint(replacementHash)
  if (replacement !== ZERO_HASH) {
    const rep = findRelease(replacement)
    if (!rep || Number(rep.status) !== Status.Approved || rep.projectId !== r.projectId) {
      throw new RegistryError('ReplacementNotApproved', [replacementHash])
    }
  }
  const args = { projectId: r.projectId, fileHash: r.fileHash, reason, replacementHash: replacement, by: from }
  return transact(from, 'ReleaseRevoked', args, () => {
    releases = releases.map((x) =>
      x.fileHash === r.fileHash ? { ...x, status: Status.Revoked, revokeReason: reason, replacementHash: replacement } : x,
    )
  })
}

/** `createProject(string name)`: admin only. Returns the new projectId (ids start at 1). */
export async function createProject(name) {
  // TODO(Sofia): replace mock with contract call. (read projectId from the ProjectCreated event)
  const from = sender()
  requireAdmin(from)
  const projectId = Math.max(0, ...projects.map((p) => p.projectId)) + 1
  const result = await transact(from, 'ProjectCreated', { projectId, name }, () => {
    projects = [...projects, { projectId, name, maintainers: [] }]
  })
  return { ...result, projectId }
}

/** `addMaintainer(projectId, account)`: admin only. Already a maintainer: does nothing (no event, no error). */
export async function addMaintainer(projectId, account) {
  // TODO(Sofia): replace mock with contract call.
  const from = sender()
  requireAdmin(from)
  const p = findProject(projectId)
  if (!p) throw new RegistryError('ProjectNotFound', [projectId])
  if (p.maintainers.some((m) => sameAddress(m, account))) {
    await walletBridge.sendTransaction()
    return { changed: false }
  }
  await transact(from, 'MaintainerAdded', { projectId: p.projectId, account }, () => {
    projects = projects.map((x) => (x.projectId === p.projectId ? { ...x, maintainers: [...x.maintainers, account] } : x))
  })
  return { changed: true }
}

/** `removeMaintainer(projectId, account)`: admin only. Not a maintainer: does nothing (no event, no error). */
export async function removeMaintainer(projectId, account) {
  // TODO(Sofia): replace mock with contract call.
  const from = sender()
  requireAdmin(from)
  const p = findProject(projectId)
  if (!p) throw new RegistryError('ProjectNotFound', [projectId])
  if (!p.maintainers.some((m) => sameAddress(m, account))) {
    await walletBridge.sendTransaction()
    return { changed: false }
  }
  await transact(from, 'MaintainerRemoved', { projectId: p.projectId, account }, () => {
    projects = projects.map((x) =>
      x.projectId === p.projectId ? { ...x, maintainers: x.maintainers.filter((m) => !sameAddress(m, account)) } : x,
    )
  })
  return { changed: true }
}
