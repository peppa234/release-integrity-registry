// Connects the CLI to the deployed ReleaseRegistry contract.
//   getRegistry()        read-only, no wallet needed (rir verify)
//   getRegistryAs(who)   signs transactions as a maintainer (rir publish, approve, revoke)
// plus the helpers every transaction command shares: chooseSigner, callContract, sendTransaction.

import { existsSync, readFileSync } from 'node:fs'
import { Contract, JsonRpcProvider, Wallet } from 'ethers'
import contractErrors from '../../shared/contract-errors.json' with { type: 'json' }
import { short } from './format.js'

/** The local Hardhat node started with `npm run node` in contracts/. */
export const RPC_URL = 'http://127.0.0.1:8545'

/** Written by `npm run deploy:local`: { chainId, address, abi, deployedAt }. */
const DEPLOYMENT_FILE = new URL('../../shared/deployments/localhost.json', import.meta.url)

// Same wording as the website (web/src/data/errorMessages.js), so users see one message per problem.
const NOT_DEPLOYED =
  'The contract is not deployed yet. In the contracts/ folder run "npm run node", then "npm run deploy:local" in a second terminal.'
const NODE_UNREACHABLE = `Can't reach the local blockchain at ${RPC_URL}. In the contracts/ folder run "npm run node".`
const CONTRACT_MISSING =
  'The local blockchain was restarted, so the contract is gone. In the contracts/ folder run "npm run deploy:local" (and "npm run seed:local" for the demo data).'

/**
 * Connects to the local node and checks the contract is there.
 * Returns { provider, address, abi }, or throws an Error with one of the messages above.
 */
async function connect() {
  // Step 1: the deploy script must have written the deployment file.
  if (!existsSync(DEPLOYMENT_FILE)) {
    throw new Error(NOT_DEPLOYED)
  }

  // Step 2: read the contract's address (where it lives) and ABI (its menu of functions).
  const { chainId, address, abi } = JSON.parse(readFileSync(DEPLOYMENT_FILE, 'utf8'))

  // Step 3: the connection to the node.
  // staticNetwork tells ethers which chain to expect, so if the node is off it fails right away
  // instead of retrying "failed to detect network" forever.
  const provider = new JsonRpcProvider(RPC_URL, Number(chainId), { staticNetwork: true })

  // Step 4: is the node answering?
  try {
    await provider.getBlockNumber()
  } catch {
    throw new Error(NODE_UNREACHABLE)
  }

  // Step 5: is the contract really at that address? A restarted node forgets everything,
  // so the old address is an "empty lot" and getCode returns '0x'.
  const code = await provider.getCode(address)
  if (code === '0x') {
    throw new Error(CONTRACT_MISSING)
  }

  return { provider, address, abi }
}

/** The registry, read-only (provider only, no signer): for checkFile, getRelease, projectName… */
export async function getRegistry() {
  const { provider, address, abi } = await connect()
  return new Contract(address, abi, provider)
}

/**
 * The registry, signing transactions as one account. `who` is either
 *   { account: 1 }          Hardhat account #1 of the local node (its keys are unlocked there), or
 *   { privateKey: '0x…' }   any account, e.g. from the RIR_PRIVATE_KEY environment variable.
 * Returns { registry, from } where `from` is the signer's address.
 */
export async function getRegistryAs(who) {
  const { provider, address, abi } = await connect()
  let signer
  if (who.privateKey) {
    try {
      signer = new Wallet(who.privateKey, provider)
    } catch {
      throw new Error('RIR_PRIVATE_KEY is not a valid private key ("0x" + 64 hex characters).')
    }
  } else {
    const accounts = await provider.listAccounts()
    if (!Number.isInteger(who.account) || who.account < 0 || who.account >= accounts.length) {
      throw new Error(`--account must be a Hardhat account number from 0 to ${accounts.length - 1}.`)
    }
    signer = accounts[who.account]
  }
  return { registry: new Contract(address, abi, signer), from: await signer.getAddress() }
}

/**
 * Who signs, from the command's options: --account <n> or RIR_PRIVATE_KEY.
 * If both are set, --account wins and a note says so. `action` completes the error
 * message when neither is set, e.g. "publishes".
 */
export function chooseSigner({ account, privateKey }, action) {
  if (account !== undefined) {
    // Both were given: --account wins, but say so instead of ignoring the key silently.
    if (privateKey) console.log(`Note: using --account ${account}; RIR_PRIVATE_KEY is ignored.`)
    return { account: Number(account) }
  }
  if (privateKey) return { privateKey }
  throw new Error(`Choose who ${action}: --account <n> (a Hardhat account of the local node, e.g. 1) or set RIR_PRIVATE_KEY.`)
}

/** Runs a contract call; a contract error becomes an Error with its message (shared/contract-errors.json). */
export async function callContract(registry, fn) {
  try {
    return await fn()
  } catch (err) {
    const error = contractError(err, registry)
    if (error) throw new Error(`${error.message} (${error.name})`)
    throw err
  }
}

/**
 * Sends a transaction, prints its hash, waits for its block and returns the receipt.
 * If the contract says no, ethers finds out before sending, so nothing is sent.
 */
export async function sendTransaction(registry, fn) {
  const tx = await callContract(registry, fn)
  console.log(`Transaction ${short(tx.hash)} sent, waiting for its block…`)
  return callContract(registry, () => tx.wait())
}

/**
 * The contract error behind a failed call, as { name, message }, or null if it isn't one.
 * ethers puts the decoded error in err.revert; if it only has the raw data, decode it with the ABI.
 * Messages come from shared/contract-errors.json, the same file the website uses.
 */
export function contractError(err, registry) {
  let name = err?.revert?.name
  if (!name && typeof err?.data === 'string' && err.data.startsWith('0x')) {
    try {
      name = registry.interface.parseError(err.data)?.name
    } catch {
      name = undefined
    }
  }
  return name ? { name, message: contractErrors[name] ?? name } : null
}
