// Connects the CLI to the deployed ReleaseRegistry contract (read-only, no wallet needed).
// `rir verify` uses it now; `rir publish` (#6) will reuse it later.

import { existsSync, readFileSync } from 'node:fs'
import { Contract, JsonRpcProvider } from 'ethers'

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
 * Returns an ethers Contract for the deployed registry, connected to the local node.
 * Throws an Error with one of the messages above when something is missing.
 */
export async function getRegistry() {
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

  // Step 6: provider only, no signer, because we only READ.
  return new Contract(address, abi, provider)
}