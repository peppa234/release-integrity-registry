#!/usr/bin/env node
// rir: Release Integrity Registry command-line tool.
//
//   node index.js hash <file>
//   node index.js verify <file>
//   node index.js publish <file> --version <v> [--project <id>] [--commit <sha>] [--url <link>] [--account <n>]
//
// After `npm link` in this folder you can type `rir ...` instead of `node index.js ...`.

import { createHash } from 'node:crypto'
import { createReadStream, existsSync, readFileSync } from 'node:fs'
import { Contract, JsonRpcProvider, Wallet } from 'ethers'

const DEFAULT_RPC_URL = 'http://127.0.0.1:8545'
const DEPLOYMENT_FILE = new URL('../shared/deployments/localhost.json', import.meta.url)
const ZERO_HASH = '0x' + '0'.repeat(64)

const USAGE = `Release Integrity Registry CLI

Usage:
  rir hash <file>                     Print the SHA-256 fingerprint of a file
  rir verify <file>                   Check a file against the registry (Genuine / Revoked / Unknown)
  rir publish <file> --version <v>    Publish a release fingerprint (maintainers only)
      [--project <id>]                Project id (default 1)
      [--commit <sha>] [--url <link>] Git commit and download link
      [--account <n>]                 Sign with local Hardhat account #n
                                      (or set RIR_PRIVATE_KEY)
  rir help                            Show this message

verify exit codes: 0 Genuine, 2 Revoked, 3 Unknown, 1 error.
Environment: RIR_RPC_URL (default ${DEFAULT_RPC_URL}), RIR_PRIVATE_KEY.
`

// Computes the SHA-256 of a file and returns it as a 0x-prefixed hex string
// (the same format a Solidity bytes32 uses). Streams the file, so big files are fine.
export function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    createReadStream(filePath)
      .on('error', reject)
      .on('data', (chunk) => hash.update(chunk))
      .on('end', () => resolve('0x' + hash.digest('hex')))
  })
}

function requireFile(filePath) {
  if (!filePath) {
    console.error('Error: missing <file>.\n')
    console.log(USAGE)
    process.exit(1)
  }
  if (!existsSync(filePath)) {
    console.error(`Error: file not found: ${filePath}`)
    process.exit(1)
  }
}

function loadRegistry(runner) {
  if (!existsSync(DEPLOYMENT_FILE)) {
    throw new Error('Contract not deployed yet. In contracts/ run "npm run node", then "npm run deploy:local".')
  }
  const { address, abi } = JSON.parse(readFileSync(DEPLOYMENT_FILE, 'utf8'))
  return new Contract(address, abi, runner)
}

async function connect() {
  const provider = new JsonRpcProvider(process.env.RIR_RPC_URL ?? DEFAULT_RPC_URL, undefined, { staticNetwork: true })
  try {
    await provider.getBlockNumber()
  } catch {
    throw new Error(`Cannot reach the blockchain at ${process.env.RIR_RPC_URL ?? DEFAULT_RPC_URL}. Is "npm run node" running in contracts/?`)
  }
  const registry = loadRegistry(provider)
  if ((await provider.getCode(await registry.getAddress())) === '0x') {
    throw new Error('No contract at the saved address. The node was restarted, so run "npm run deploy:local" again.')
  }
  return { provider, registry }
}

function parseFlags(args) {
  const flags = {}
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('--')) throw new Error(`Unexpected argument: ${args[i]}`)
    const value = args[i + 1]
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${args[i]}`)
    flags[args[i].slice(2)] = value
    i++
  }
  return flags
}

const ERROR_MESSAGES = {
  NotMaintainer: 'This account is not a maintainer of that project.',
  ProjectNotFound: 'No project with that id.',
  DuplicateFingerprint: 'This file is already registered.',
  InvalidFingerprint: 'Invalid fingerprint.',
}

const color = (code) => (s) => (process.stdout.isTTY ? `\x1b[${code}m${s}\x1b[0m` : s)
const green = color(32)
const red = color(31)
const yellow = color(33)
const dim = color(2)

async function verify(filePath) {
  const fileHash = await sha256File(filePath)
  const { registry } = await connect()
  const { status, projectId, version, replacementHash } = await registry.checkFile(fileHash)

  console.log(`File:         ${filePath}`)
  console.log(`Fingerprint:  ${fileHash}`)

  switch (Number(status)) {
    case 2: {
      const release = await registry.getRelease(fileHash)
      console.log(`Result:       ${green('GENUINE ✓')}`)
      console.log(dim(`Project:      ${await registry.projectName(projectId)} ${version}`))
      console.log(dim(`Approved by:  ${release.approvedBy}`))
      if (release.gitCommit) console.log(dim(`Git commit:   ${release.gitCommit}`))
      return 0
    }
    case 3: {
      const release = await registry.getRelease(fileHash)
      console.log(`Result:       ${red('REVOKED ✗')}  do not use this file`)
      console.log(`Project:      ${await registry.projectName(projectId)} ${version}`)
      console.log(`Reason:       ${release.revokeReason || '(none given)'}`)
      if (replacementHash !== ZERO_HASH) {
        const replacement = await registry.getRelease(replacementHash)
        console.log(`Use instead:  ${replacement.version}${replacement.downloadUrl ? `  ${replacement.downloadUrl}` : ''}`)
      }
      return 2
    }
    case 1:
      console.log(`Result:       ${yellow('UNKNOWN ?')}  ${version} was published but not approved by a second maintainer yet`)
      return 3
    default:
      console.log(`Result:       ${yellow('UNKNOWN ?')}  no maintainer ever published this file, it may have been tampered with`)
      return 3
  }
}

async function publish(filePath, flags) {
  if (!flags.version) throw new Error('Missing --version, e.g. --version v1.4')
  const projectId = Number(flags.project ?? 1)
  const fileHash = await sha256File(filePath)
  const { provider, registry } = await connect()

  let signer
  if (flags.account !== undefined) signer = await provider.getSigner(Number(flags.account))
  else if (process.env.RIR_PRIVATE_KEY) signer = new Wallet(process.env.RIR_PRIVATE_KEY, provider)
  else throw new Error('Choose who signs: --account <n> (local Hardhat account) or set RIR_PRIVATE_KEY.')

  console.log(`Publishing ${flags.version} of project ${projectId} from ${await signer.getAddress()}`)
  console.log(dim(`Fingerprint: ${fileHash}`))
  try {
    const tx = await registry.connect(signer).publishRelease(projectId, flags.version, fileHash, flags.commit ?? '', flags.url ?? '')
    const receipt = await tx.wait()
    console.log(green(`✓ Published in block #${receipt.blockNumber}.`) + ' Status: Proposed, a second maintainer must approve it.')
  } catch (err) {
    const name = err.revert?.name ?? (err.data ? registry.interface.parseError(err.data)?.name : undefined)
    if (!name) throw err
    throw new Error(`Rejected by the contract: ${name}. ${ERROR_MESSAGES[name] ?? ''}`.trim())
  }
}

async function main() {
  const [command, filePath, ...rest] = process.argv.slice(2)

  switch (command) {
    case 'hash': {
      requireFile(filePath)
      console.log(await sha256File(filePath))
      break
    }
    case 'verify': {
      requireFile(filePath)
      process.exitCode = await verify(filePath)
      break
    }
    case 'publish': {
      requireFile(filePath)
      await publish(filePath, parseFlags(rest))
      break
    }
    case undefined:
    case 'help':
    case '--help':
    case '-h':
      console.log(USAGE)
      break
    default:
      console.error(`Unknown command: ${command}\n`)
      console.log(USAGE)
      process.exit(1)
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`)
  process.exit(1)
})
