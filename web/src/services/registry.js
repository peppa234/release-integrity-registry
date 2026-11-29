/**
 * ReleaseRegistry client: the ONLY place the website gets registry data from.
 *
 * Function names match the contract API (docs/CONTRACT_API.md). There is one
 * data source at a time (`source` in the snapshot):
 *   - 'chain' (normal): everything comes from the deployed contract. Reads go
 *     straight to the local node (no MetaMask needed), writes go through MetaMask.
 *     The data refreshes by itself when a new block appears.
 *   - 'mock' (demo mode, ?demo=1 only): everything comes from
 *     shared/mock/registry.mock.json, writes only change it in this tab,
 *     and every page shows the "Demo data" badge.
 *
 * Shapes follow the contract:
 *   - fingerprints are "0x" + 64 lowercase hex characters (bytes32)
 *   - "no address" / "no replacement" are the zero address / zero hash, not null
 *   - times are Unix timestamps in seconds
 *   - status is a number: compare with Number(status), because ethers returns BigInt
 */
import mock from '../../../shared/mock/registry.mock.json'
import { deployment, getReadOnlyRegistry, getRegistryContract } from '../contract.js'
import { DEMO_MODE } from './demoMode.js'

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
 * so `err.revert?.name` works the same for demo and real calls.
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
// State: one source at a time
// ---------------------------------------------------------------------------

/** 'chain' = the deployed contract, 'mock' = shared/mock (demo mode only). */
const source = DEMO_MODE ? 'mock' : 'chain'

let admin = null
let projects = []
let releases = []
/** Events in chain order: { event, blockNumber, timestamp, transactionHash, args } with plain values. */
let rawEvents = []
let latestBlockNumber = 0

if (source === 'mock') {
  admin = mock.admin
  projects = mock.projects.map((p) => ({ ...p, maintainers: [...p.maintainers] }))
  releases = mock.releases.map((r) => ({ ...r, fileHash: r.fileHash.toLowerCase() }))
  rawEvents = mock.events.map((e) => ({ ...e, args: { ...e.args } }))
}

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

/** False while the first load is running (pages show skeletons). */
let ready = source === 'mock'
/**
 * Why the registry can't be read, as a code from walletErrorMessages
 * ('NotDeployed' | 'NodeUnreachable' | 'ContractMissing'), or null when all is well.
 */
let loadError = null
let snapshot = build()
const listeners = new Set()

function build() {
  const events = rawEvents.map(toViewEvent)
  return {
    ready,
    source,
    loadError,
    admin,
    blockNumber: Math.max(latestBlockNumber, ...rawEvents.map((e) => e.blockNumber)),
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

// ---------------------------------------------------------------------------
// Loading from the contract (normal mode)
// ---------------------------------------------------------------------------

/** How often the website looks for a new block. */
const POLL_MS = 4000

/** Hash of the newest block already loaded. A different hash means new blocks or a restarted node. */
let loadedBlockHash = null
let loading = null

/** A log as a plain object: named args, BigInt numbers turned into Numbers. */
function toRawEvent(log, timestamp) {
  const args = {}
  log.fragment.inputs.forEach((input, i) => {
    const value = log.args[i]
    args[input.name] = typeof value === 'bigint' ? Number(value) : value
  })
  return { event: log.eventName, blockNumber: log.blockNumber, timestamp, transactionHash: log.transactionHash, args }
}

function toRelease(record) {
  return {
    projectId: Number(record.projectId),
    version: record.version,
    fileHash: String(record.fileHash).toLowerCase(),
    gitCommit: record.gitCommit,
    downloadUrl: record.downloadUrl,
    proposedBy: record.proposedBy,
    approvedBy: record.approvedBy,
    status: Number(record.status),
    publishedAt: Number(record.publishedAt),
    revokeReason: record.revokeReason,
    replacementHash: String(record.replacementHash).toLowerCase(),
  }
}

/** Reads everything the pages show: admin, projects, maintainers, releases and all events. */
async function loadFromChain() {
  const registry = getReadOnlyRegistry()
  const provider = registry.runner
  const latest = await provider.getBlock('latest')
  // A restarted node forgets everything: the saved address then points to nothing.
  if ((await provider.getCode(deployment.address)) === '0x') throw { code: 'ContractMissing' }

  const [chainAdmin, projectCount, logs] = await Promise.all([
    registry.admin(),
    registry.projectCount(),
    registry.queryFilter('*', 0, latest.number),
  ])
  const ownLogs = logs.filter((log) => log.eventName)
  const blockNumbers = [...new Set(ownLogs.map((log) => log.blockNumber))]
  const blocks = await Promise.all(blockNumbers.map((n) => provider.getBlock(n)))
  const timestamps = new Map(blocks.map((block, i) => [blockNumbers[i], Number(block.timestamp)]))
  const events = ownLogs.map((log) => toRawEvent(log, timestamps.get(log.blockNumber)))

  // Maintainers: replay MaintainerAdded / MaintainerRemoved in order.
  const maintainersByProject = new Map()
  for (const { event, args } of events) {
    if (event !== 'MaintainerAdded' && event !== 'MaintainerRemoved') continue
    const others = (maintainersByProject.get(args.projectId) ?? []).filter((m) => !sameAddress(m, args.account))
    maintainersByProject.set(args.projectId, event === 'MaintainerAdded' ? [...others, args.account] : others)
  }

  const loadedProjects = await Promise.all(
    Array.from({ length: Number(projectCount) }, async (_, i) => ({
      projectId: i + 1,
      name: await registry.projectName(i + 1),
      maintainers: maintainersByProject.get(i + 1) ?? [],
    })),
  )
  const releaseHashes = events.filter((e) => e.event === 'ReleaseProposed').map((e) => e.args.fileHash.toLowerCase())
  const loadedReleases = await Promise.all(releaseHashes.map(async (fp) => toRelease(await registry.getRelease(fp))))

  admin = chainAdmin
  projects = loadedProjects
  releases = loadedReleases
  rawEvents = events
  latestBlockNumber = latest.number
  loadedBlockHash = latest.hash
}

/** Records why the registry can't be read. Returns true if that is a new problem. */
function setLoadError(error) {
  const code = ['NotDeployed', 'ContractMissing'].includes(error?.code) ? error.code : 'NodeUnreachable'
  loadedBlockHash = null
  if (loadError === code) return false
  console.warn(`[registry] ${code}:`, error?.message ?? error) // once per problem, not every few seconds
  loadError = code
  return true
}

/** Reloads everything from the contract (one load at a time). Never throws: problems go to loadError. */
function refresh() {
  loading ??= loadFromChain()
    .then(() => {
      loadError = null
    })
    .catch(setLoadError)
    .finally(() => {
      loading = null
      ready = true
      commit()
    })
  return loading
}

/** Reloads only if the chain changed since the last load (a new block, or a restarted node). */
async function refreshIfChanged() {
  try {
    const latest = await getReadOnlyRegistry().runner.getBlock('latest')
    if (latest.hash !== loadedBlockHash || loadError) await refresh()
  } catch (error) {
    if (setLoadError(error)) commit()
  }
}

if (source === 'chain') {
  if (deployment) {
    refresh()
    setInterval(refreshIfChanged, POLL_MS)
  } else {
    setLoadError({ code: 'NotDeployed' })
    ready = true
    snapshot = build()
  }
}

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
// Errors from the contract
// ---------------------------------------------------------------------------

/**
 * Makes sure a contract revert has `revert.name` (ethers puts the raw revert data in
 * different fields depending on MetaMask or the node). With `readOnly`, any other
 * failure without a code of its own means the local node couldn't be reached.
 */
function withContractRevert(error, registry, { readOnly = false } = {}) {
  if (error?.revert?.name) return error
  const details = [error?.data, error?.info?.error?.data, error?.error?.data, error?.info?.data]
  for (const detail of details) {
    const data = typeof detail === 'string' ? detail : (detail?.data ?? detail?.result)
    if (typeof data !== 'string' || !data.startsWith('0x') || !registry) continue
    try {
      const parsed = registry.interface.parseError(data)
      if (parsed) {
        return Object.assign(new Error(error?.message ?? parsed.name), error, {
          revert: { name: parsed.name, args: parsed.args },
        })
      }
    } catch {
      // Not one of our errors: try the next field.
    }
  }
  if (readOnly && !['NotDeployed', 'ContractMissing'].includes(error?.code)) return { code: 'NodeUnreachable' }
  return error
}

/** Runs a read on the contract, turning failures into errors the pages can explain. */
async function read(call) {
  let registry = null
  try {
    registry = getReadOnlyRegistry()
    return await call(registry)
  } catch (error) {
    throw withContractRevert(error, registry, { readOnly: true })
  }
}

// ---------------------------------------------------------------------------
// View functions (free, no MetaMask popup)
// ---------------------------------------------------------------------------

/**
 * `checkFile(bytes32 fileHash)`. Never fails: an unknown fingerprint gives status None.
 * Returns { status, projectId, version, replacementHash }.
 */
export async function checkFile(fileHash) {
  const fp = normalizeFingerprint(fileHash)
  if (!fp) throw { code: 'InvalidInput' }
  if (source === 'mock') {
    await wait(350)
    const r = findRelease(fp)
    if (!r) return { status: Status.None, projectId: 0, version: '', replacementHash: ZERO_HASH }
    return { status: r.status, projectId: r.projectId, version: r.version, replacementHash: r.replacementHash }
  }
  const result = await read((registry) => registry.checkFile(fp))
  return {
    status: Number(result.status),
    projectId: Number(result.projectId),
    version: result.version,
    replacementHash: String(result.replacementHash).toLowerCase(),
  }
}

/** `getRelease(bytes32 fileHash)`. Fails with ReleaseNotFound for an unknown fingerprint. */
export async function getRelease(fileHash) {
  const fp = normalizeFingerprint(fileHash)
  if (!fp) throw { code: 'InvalidInput' }
  if (source === 'mock') {
    const r = findRelease(fp)
    if (!r) throw new RegistryError('ReleaseNotFound', [fp])
    return { ...r }
  }
  return toRelease(await read((registry) => registry.getRelease(fp)))
}

/**
 * getRelease() plus the dates the pages show (approvedAt, revokedAt, revokedBy),
 * which come from the contract's events. Returns null for an unknown fingerprint.
 */
export async function getReleaseDetails(fileHash) {
  const fp = normalizeFingerprint(fileHash)
  if (!fp) return null
  const check = await checkFile(fp)
  if (check.status === Status.None) return null
  // The events may be a few seconds old: catch up first if the chain moved.
  if (source === 'chain') await refreshIfChanged()
  return withHistory(await getRelease(fp), rawEvents.map(toViewEvent))
}

/** `isMaintainer(uint256 projectId, address account)` */
export async function isMaintainer(projectId, account) {
  if (source === 'mock') return !!findProject(projectId)?.maintainers.some((m) => sameAddress(m, account))
  return read((registry) => registry.isMaintainer(projectId, account))
}

/** `projectName(uint256 projectId)`. Fails with ProjectNotFound for an unknown id. */
export async function projectName(projectId) {
  if (source === 'mock') {
    const p = findProject(projectId)
    if (!p) throw new RegistryError('ProjectNotFound', [projectId])
    return p.name
  }
  return read((registry) => registry.projectName(projectId))
}

// ---------------------------------------------------------------------------
// Transactions (need a wallet)
// ---------------------------------------------------------------------------

/** True in demo mode: writes only change the demo data in this tab (the dialogs say so). */
export const WRITES_ARE_DEMO = source === 'mock'

// Set by services/wallet.js (avoids a circular import).
let walletBridge = null
export function connectWalletBridge(bridge) {
  walletBridge = bridge
}

function sender() {
  const state = walletBridge?.getState()
  if (!state?.account) throw { code: 'NotConnected' }
  if (!state.correctNetwork) throw { code: 'WrongNetwork' }
  return state.account
}

/** Normal mode: sends the transaction through MetaMask, waits for its block, then reloads the data. */
async function sendToChain(method, args) {
  const account = sender()
  const registry = await getRegistryContract()
  const from = await registry.runner.getAddress()
  if (!sameAddress(account, from)) throw { code: 'NotConnected' }

  let receipt
  try {
    receipt = await (await registry[method](...args)).wait()
  } catch (error) {
    throw withContractRevert(error, registry)
  }
  const events = receipt.logs
    .filter((log) => sameAddress(log.address, registry.target))
    .map((log) => registry.interface.parseLog(log))
    .filter(Boolean)
  await refresh()
  return { blockNumber: Number(receipt.blockNumber), from, events }
}

// Demo mode: the same checks as the contract, in the same order (docs/CONTRACT_API.md, "Error order").

function requireMaintainer(projectId, who) {
  const p = findProject(projectId)
  if (!p) throw new RegistryError('ProjectNotFound', [projectId])
  if (!p.maintainers.some((m) => sameAddress(m, who))) throw new RegistryError('NotMaintainer', [projectId, who])
}

/** Demo mode: waits for the simulated transaction, then records the event it emits (if any). */
async function sendToDemo(eventName, args, apply) {
  const from = sender()
  await walletBridge.sendTransaction()
  const timestamp = Math.floor(Date.now() / 1000)
  const blockNumber = Math.max(0, ...rawEvents.map((e) => e.blockNumber)) + 1
  apply(timestamp)
  if (eventName) rawEvents = [...rawEvents, { event: eventName, blockNumber, timestamp, args }]
  commit()
  return { blockNumber, from }
}

/** `publishRelease(projectId, version, fileHash, gitCommit, downloadUrl)`: creates a Proposed release. */
export async function publishRelease(projectId, version, fileHash, gitCommit, downloadUrl) {
  const fp = normalizeFingerprint(fileHash)
  if (!fp) throw { code: 'InvalidInput' }
  if (source === 'chain') return sendToChain('publishRelease', [projectId, version, fp, gitCommit, downloadUrl])

  const from = sender()
  if (fp === ZERO_HASH) throw new RegistryError('InvalidFingerprint')
  requireMaintainer(projectId, from)
  if (findRelease(fp)) throw new RegistryError('DuplicateFingerprint', [fp])
  const args = { projectId: Number(projectId), fileHash: fp, version, by: from }
  return sendToDemo('ReleaseProposed', args, (timestamp) => {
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
  const fp = normalizeFingerprint(fileHash)
  if (!fp) throw { code: 'InvalidInput' }
  if (source === 'chain') return sendToChain('approveRelease', [fp])

  const from = sender()
  const r = findRelease(fp)
  if (!r) throw new RegistryError('ReleaseNotFound', [fp])
  requireMaintainer(r.projectId, from)
  if (sameAddress(r.proposedBy, from)) throw new RegistryError('CannotApproveOwnRelease')
  if (Number(r.status) !== Status.Proposed) throw new RegistryError('NotProposed', [fp])
  return sendToDemo('ReleaseApproved', { projectId: r.projectId, fileHash: fp, by: from }, () => {
    releases = releases.map((x) => (x.fileHash === fp ? { ...x, status: Status.Approved, approvedBy: from } : x))
  })
}

/** `revokeRelease(fileHash, reason, replacementHash)`: final. Pass ZERO_HASH for "no replacement". */
export async function revokeRelease(fileHash, reason, replacementHash = ZERO_HASH) {
  const fp = normalizeFingerprint(fileHash)
  const replacement = isZeroHash(replacementHash) ? ZERO_HASH : normalizeFingerprint(replacementHash)
  if (!fp || !replacement) throw { code: 'InvalidInput' }
  if (source === 'chain') return sendToChain('revokeRelease', [fp, reason, replacement])

  const from = sender()
  const r = findRelease(fp)
  if (!r) throw new RegistryError('ReleaseNotFound', [fp])
  requireMaintainer(r.projectId, from)
  if (Number(r.status) === Status.Revoked) throw new RegistryError('AlreadyRevoked', [fp])
  if (replacement !== ZERO_HASH) {
    const rep = findRelease(replacement)
    if (replacement === fp || !rep || Number(rep.status) !== Status.Approved || rep.projectId !== r.projectId) {
      throw new RegistryError('ReplacementNotApproved', [replacement])
    }
  }
  const args = { projectId: r.projectId, fileHash: fp, reason, replacementHash: replacement, by: from }
  return sendToDemo('ReleaseRevoked', args, () => {
    releases = releases.map((x) =>
      x.fileHash === fp ? { ...x, status: Status.Revoked, revokeReason: reason, replacementHash: replacement } : x,
    )
  })
}

/** `createProject(string name)`: admin only. Returns the new projectId (ids start at 1). */
export async function createProject(name) {
  if (source === 'chain') {
    const result = await sendToChain('createProject', [name])
    const event = result.events.find((e) => e.name === 'ProjectCreated')
    if (!event) throw new Error('The project creation transaction completed without a ProjectCreated event.')
    return { ...result, projectId: Number(event.args.projectId) }
  }

  if (!sameAddress(sender(), admin)) throw new RegistryError('NotAdmin')
  const projectId = Math.max(0, ...projects.map((p) => p.projectId)) + 1
  const result = await sendToDemo('ProjectCreated', { projectId, name }, () => {
    projects = [...projects, { projectId, name, maintainers: [] }]
  })
  return { ...result, projectId }
}

/** `addMaintainer(projectId, account)`: admin only. Already a maintainer: does nothing (no event, no error). */
export async function addMaintainer(projectId, account) {
  if (source === 'chain') {
    const result = await sendToChain('addMaintainer', [projectId, account])
    return { ...result, changed: result.events.some((e) => e.name === 'MaintainerAdded') }
  }

  const from = sender()
  const p = findProject(projectId)
  if (!p) throw new RegistryError('ProjectNotFound', [projectId])
  if (!sameAddress(from, admin)) throw new RegistryError('NotAdmin')
  if (p.maintainers.some((m) => sameAddress(m, account))) {
    return { ...(await sendToDemo(null, null, () => {})), changed: false }
  }
  const result = await sendToDemo('MaintainerAdded', { projectId: p.projectId, account }, () => {
    projects = projects.map((x) => (x.projectId === p.projectId ? { ...x, maintainers: [...x.maintainers, account] } : x))
  })
  return { ...result, changed: true }
}

/** `removeMaintainer(projectId, account)`: admin only. Not a maintainer: does nothing (no event, no error). */
export async function removeMaintainer(projectId, account) {
  if (source === 'chain') {
    const result = await sendToChain('removeMaintainer', [projectId, account])
    return { ...result, changed: result.events.some((e) => e.name === 'MaintainerRemoved') }
  }

  const from = sender()
  const p = findProject(projectId)
  if (!p) throw new RegistryError('ProjectNotFound', [projectId])
  if (!sameAddress(from, admin)) throw new RegistryError('NotAdmin')
  if (!p.maintainers.some((m) => sameAddress(m, account))) {
    return { ...(await sendToDemo(null, null, () => {})), changed: false }
  }
  const result = await sendToDemo('MaintainerRemoved', { projectId: p.projectId, account }, () => {
    projects = projects.map((x) =>
      x.projectId === p.projectId ? { ...x, maintainers: x.maintainers.filter((m) => !sameAddress(m, account)) } : x,
    )
  })
  return { ...result, changed: true }
}
