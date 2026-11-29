/**
 * ReleaseRegistry client: the ONLY place the website gets registry data from.
 *
 * Function names match the contract API (docs/CONTRACT_API.md). Reads and
 * transactions use the deployed contract; the mock remains only for demo mode.
 *
 * Shapes follow the contract:
 *   - fingerprints are "0x" + 64 lowercase hex characters (bytes32)
 *   - "no address" / "no replacement" are the zero address / zero hash, not null
 *   - times are Unix timestamps in seconds
 *   - status is a number: compare with Number(status), because ethers returns BigInt
 */
import { getReadOnlyRegistryContract, getRegistryContract } from '../contract.js'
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

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ---------------------------------------------------------------------------
// The mock is retained only for the explicit demo wallet mode.
// ---------------------------------------------------------------------------

let admin = mock.admin
let projects = mock.projects.map((p) => ({ ...p, maintainers: [...p.maintainers] }))
let releases = mock.releases.map((r) => ({ ...r, fileHash: r.fileHash.toLowerCase() }))
let rawEvents = mock.events.map((e) => ({ ...e, args: { ...e.args } }))

const findRelease = (fileHash) => {
  const fp = normalizeFingerprint(fileHash)
  return fp ? releases.find((r) => r.fileHash === fp) : undefined
}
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
    txHash: raw.transactionHash ?? null,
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
let loadError = null
let latestBlockNumber = 0
let snapshot = build()
const listeners = new Set()

function build() {
  const events = rawEvents.map(toViewEvent)
  return {
    /** False while the first load is running (pages show skeletons). */
    ready,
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

async function loadFromContract() {
  const registry = await getReadOnlyRegistryContract()
  const provider = registry.runner
  const [chainAdmin, projectCount, blockNumber] = await Promise.all([
    registry.admin(),
    registry.projectCount(),
    provider.getBlockNumber(),
  ])
  const eventNames = [
    'ProjectCreated',
    'MaintainerAdded',
    'MaintainerRemoved',
    'ReleaseProposed',
    'ReleaseApproved',
    'ReleaseRevoked',
  ]
  const logs = (await Promise.all(
    eventNames.map((name) => registry.queryFilter(registry.filters[name](), 0, 'latest')),
  ))
    .flat()
    .sort((a, b) => a.blockNumber - b.blockNumber || a.index - b.index)
  const blockNumbers = [...new Set(logs.map((log) => log.blockNumber))]
  const blocks = await Promise.all(blockNumbers.map((number) => provider.getBlock(number)))
  const timestamps = new Map(
    blocks.map((block, index) => {
      if (!block) throw new Error(`Could not load block ${blockNumbers[index]}.`)
      return [blockNumbers[index], Number(block.timestamp)]
    }),
  )
  const events = logs.map((log) => ({
    event: log.fragment.name,
    blockNumber: log.blockNumber,
    timestamp: timestamps.get(log.blockNumber),
    transactionHash: log.transactionHash,
    args: log.args,
  }))

  const maintainersByProject = new Map()
  for (const event of events) {
    if (event.event !== 'MaintainerAdded' && event.event !== 'MaintainerRemoved') continue
    const projectId = Number(event.args.projectId)
    const account = event.args.account
    const maintainers = maintainersByProject.get(projectId) ?? []
    if (event.event === 'MaintainerAdded' && !maintainers.some((m) => sameAddress(m, account))) {
      maintainers.push(account)
    } else if (event.event === 'MaintainerRemoved') {
      maintainersByProject.set(projectId, maintainers.filter((m) => !sameAddress(m, account)))
      continue
    }
    maintainersByProject.set(projectId, maintainers)
  }

  const loadedProjects = await Promise.all(
    Array.from({ length: Number(projectCount) }, async (_, index) => {
      const projectId = index + 1
      return {
        projectId,
        name: await registry.projectName(projectId),
        maintainers: maintainersByProject.get(projectId) ?? [],
      }
    }),
  )
  const releaseHashes = [
    ...new Set(
      events
        .filter((event) => event.event === 'ReleaseProposed')
        .map((event) => String(event.args.fileHash).toLowerCase()),
    ),
  ]
  const loadedReleases = await Promise.all(
    releaseHashes.map(async (fileHash) => toRelease(await registry.getRelease(fileHash))),
  )

  admin = chainAdmin
  projects = loadedProjects
  releases = loadedReleases
  rawEvents = events
  latestBlockNumber = blockNumber
  loadError = null
  ready = true
  commit()
}

let walletBridge = null
let registryLoadPromise = null

function refreshRegistry() {
  registryLoadPromise = loadFromContract()
  return registryLoadPromise
}

export function connectWalletBridge(bridge) {
  walletBridge = bridge
  if (bridge.getState().demo) {
    latestBlockNumber = Math.max(0, ...rawEvents.map((event) => event.blockNumber))
    ready = true
    commit()
    return
  }

  admin = null
  projects = []
  releases = []
  rawEvents = []
  latestBlockNumber = 0
  ready = false
  loadError = null
  commit()
  refreshRegistry().catch((error) => {
    loadError = error?.message ?? String(error)
    ready = true
    commit()
    console.error('Registry initialization failed:', error)
  })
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
// View functions
// ---------------------------------------------------------------------------

/**
 * `checkFile(bytes32 fileHash)`. Never fails: an unknown fingerprint gives status None.
 * Returns { status, projectId, version, replacementHash }.
 */
export async function checkFile(fileHash) {
  const fp = normalizeFingerprint(fileHash)
  if (!fp) throw { code: 'InvalidInput' }
  const registry = await getReadOnlyRegistryContract()
  const result = await registry.checkFile(fp)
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
  const registry = await getReadOnlyRegistryContract()
  try {
    return toRelease(await registry.getRelease(fp))
  } catch (error) {
    throw withContractRevert(error, registry)
  }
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
  const release = await getRelease(fp)
  const registry = await getReadOnlyRegistryContract()
  const [approved, revoked] = await Promise.all([
    registry.queryFilter(registry.filters.ReleaseApproved(null, fp)),
    registry.queryFilter(registry.filters.ReleaseRevoked(null, fp)),
  ])
  const approvedLog = approved[0]
  const revokedLog = revoked[0]
  const [approvedBlock, revokedBlock] = await Promise.all([
    approvedLog ? registry.runner.getBlock(approvedLog.blockNumber) : null,
    revokedLog ? registry.runner.getBlock(revokedLog.blockNumber) : null,
  ])
  return {
    ...release,
    approvedAt: approvedBlock ? Number(approvedBlock.timestamp) : null,
    revokedAt: revokedBlock ? Number(revokedBlock.timestamp) : null,
    revokedBy: revokedLog?.args.by ?? null,
  }
}

/** `isMaintainer(uint256 projectId, address account)` */
export async function isMaintainer(projectId, account) {
  const registry = await getReadOnlyRegistryContract()
  return registry.isMaintainer(projectId, account)
}

/** `projectName(uint256 projectId)`. Fails with ProjectNotFound for an unknown id. */
export async function projectName(projectId) {
  const registry = await getReadOnlyRegistryContract()
  try {
    return await registry.projectName(projectId)
  } catch (error) {
    throw withContractRevert(error, registry)
  }
}

// ---------------------------------------------------------------------------
// Transactions (need a wallet)
// ---------------------------------------------------------------------------

export const WRITES_ARE_DEMO = false

function sender() {
  const state = walletBridge?.getState()
  const account = state?.account
  if (!account) throw { code: 'NotConnected' }
  if (!state.correctNetwork) throw { code: 'WrongNetwork' }
  return account
}

function withContractRevert(error, registry) {
  if (error?.revert?.name) return error
  const details = [error?.data, error?.info?.error?.data, error?.error?.data, error?.info?.data]
  for (const detail of details) {
    const data = typeof detail === 'string' ? detail : detail?.data ?? detail?.result
    if (typeof data !== 'string' || !data.startsWith('0x')) continue
    try {
      const parsed = registry.interface.parseError(data)
      if (parsed) {
        return Object.assign(new Error(error?.message ?? parsed.name), error, {
          revert: { name: parsed.name, args: parsed.args },
        })
      }
    } catch {
      // Try the next provider-specific error-data field.
    }
  }
  return error
}

function eventsFromReceipt(receipt, registry) {
  return receipt.logs
    .filter((log) => sameAddress(log.address, registry.target))
    .map((log) => registry.interface.parseLog(log))
    .filter(Boolean)
}

async function transact(method, args) {
  const account = sender()
  const registry = await getRegistryContract()
  const from = await registry.runner.getAddress()
  if (!sameAddress(account, from)) throw { code: 'NotConnected' }

  let receipt
  try {
    const transaction = await registry[method](...args)
    receipt = await transaction.wait()
  } catch (error) {
    throw withContractRevert(error, registry)
  }

  const events = eventsFromReceipt(receipt, registry)
  try {
    await refreshRegistry()
  } catch (error) {
    loadError = error?.message ?? String(error)
    commit()
    console.error('Registry refresh after transaction failed:', error)
  }
  return { blockNumber: Number(receipt.blockNumber), from, events }
}

/** `publishRelease(projectId, version, fileHash, gitCommit, downloadUrl)`: creates a Proposed release. */
export async function publishRelease(projectId, version, fileHash, gitCommit, downloadUrl) {
  const fp = normalizeFingerprint(fileHash)
  if (!fp) throw { code: 'InvalidInput' }
  return transact('publishRelease', [projectId, version, fp, gitCommit, downloadUrl])
}

/** `approveRelease(bytes32 fileHash)`: a second maintainer of the same project approves a Proposed release. */
export async function approveRelease(fileHash) {
  const fp = normalizeFingerprint(fileHash)
  if (!fp) throw { code: 'InvalidInput' }
  return transact('approveRelease', [fp])
}

/** `revokeRelease(fileHash, reason, replacementHash)`: final. Pass ZERO_HASH for "no replacement". */
export async function revokeRelease(fileHash, reason, replacementHash = ZERO_HASH) {
  const fp = normalizeFingerprint(fileHash)
  const replacement = isZeroHash(replacementHash) ? ZERO_HASH : normalizeFingerprint(replacementHash)
  if (!fp || !replacement) throw { code: 'InvalidInput' }
  return transact('revokeRelease', [fp, reason, replacement])
}

/** `createProject(string name)`: admin only. Returns the new projectId (ids start at 1). */
export async function createProject(name) {
  const result = await transact('createProject', [name])
  const event = result.events.find((item) => item.name === 'ProjectCreated')
  if (!event) throw new Error('The project creation transaction completed without a ProjectCreated event.')
  return { ...result, projectId: Number(event.args.projectId) }
}

/** `addMaintainer(projectId, account)`: admin only. Already a maintainer: does nothing (no event, no error). */
export async function addMaintainer(projectId, account) {
  const result = await transact('addMaintainer', [projectId, account])
  return { ...result, changed: result.events.some((event) => event.name === 'MaintainerAdded') }
}

/** `removeMaintainer(projectId, account)`: admin only. Not a maintainer: does nothing (no event, no error). */
export async function removeMaintainer(projectId, account) {
  const result = await transact('removeMaintainer', [projectId, account])
  return { ...result, changed: result.events.some((event) => event.name === 'MaintainerRemoved') }
}
