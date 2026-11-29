// Helper for talking to the ReleaseRegistry contract through MetaMask.
//
// The contract address + ABI come from
// ../shared/deployments/localhost.json,
// which is written by `npm run deploy:local` in contracts/.
//
// We use import.meta.glob instead of a normal `import` so the app still builds
// when the file does not exist yet (fresh clone, before the first deploy).

import { BrowserProvider, Contract, JsonRpcProvider } from 'ethers'

const files = import.meta.glob('../../shared/deployments/localhost.json', {
  eager: true,
  import: 'default',
})

export const deployment = Object.values(files)[0] ?? null

export const MISSING_DEPLOYMENT_MESSAGE =
  'Contract not deployed yet. In the contracts/ folder run "npm run node" ' +
  '(terminal 1) and then "npm run deploy:local" (terminal 2), then reload this page.'

function wrongNetworkError(chainId) {
  return Object.assign(
    new Error(
      `MetaMask is on chain ${chainId}, but the contract is on chain ${deployment.chainId}. ` +
        'Switch MetaMask to the Hardhat network (RPC http://127.0.0.1:8545, chain ID 31337).',
    ),
    { code: 'WrongNetwork' },
  )
}

/**
 * Returns an ethers BrowserProvider connected to MetaMask.
 */
export function getProvider() {
  if (!window.ethereum) {
    throw new Error(
      'MetaMask is not installed. Install MetaMask and reload the page.',
    )
  }

  return new BrowserProvider(window.ethereum)
}

/**
 * Connects to MetaMask and returns the signer.
 *
 * This explicitly asks MetaMask for permission to access the wallet.
 */
export async function getSigner() {
  const provider = getProvider()

  await provider.send('eth_requestAccounts', [])

  return provider.getSigner()
}

/**
 * Connects MetaMask and returns useful wallet information for the UI.
 *
 * Example result:
 * {
 *   address: "0x1234...ABCD",
 *   chainId: 31337
 * }
 */
export async function connectWallet() {
  const signer = await getSigner()

  const address = await signer.getAddress()
  const network = await signer.provider.getNetwork()

  return {
    address,
    chainId: Number(network.chainId),
  }
}

/**
 * Returns the currently connected MetaMask account without
 * forcing a new connection request.
 *
 * Returns null if MetaMask is not installed or no account is connected.
 */
export async function getConnectedWallet() {
  if (!window.ethereum) {
    return null
  }

  const provider = new BrowserProvider(window.ethereum)

  const accounts = await provider.send('eth_accounts', [])

  if (accounts.length === 0) {
    return null
  }

  const network = await provider.getNetwork()

  return {
    address: accounts[0],
    chainId: Number(network.chainId),
  }
}

/**
 * Returns an ethers Contract connected to MetaMask,
 * ready for reads and writes.
 *
 * Example:
 *
 * const registry = await getRegistryContract()
 * await registry.someFunction(...)
 */
export async function getRegistryContract() {
  if (!deployment) {
    throw new Error(MISSING_DEPLOYMENT_MESSAGE)
  }

  const signer = await getSigner()

  const { chainId } = await signer.provider.getNetwork()

  if (Number(chainId) !== deployment.chainId) {
    throw wrongNetworkError(chainId)
  }

  return new Contract(deployment.address, deployment.abi, signer)
}

export const LOCAL_RPC_URL = 'http://127.0.0.1:8545'

let readOnlyRegistry = null
export function getReadOnlyRegistry() {
  if (!deployment) return null
  if (!readOnlyRegistry) {
    const provider = new JsonRpcProvider(LOCAL_RPC_URL, deployment.chainId, { staticNetwork: true })
    readOnlyRegistry = new Contract(deployment.address, deployment.abi, provider)
  }
  return readOnlyRegistry
}

/**
 * Returns a read-only registry contract without requesting wallet access.
 */
export async function getReadOnlyRegistryContract() {
  if (!deployment) {
    throw new Error(MISSING_DEPLOYMENT_MESSAGE)
  }

  const provider = getProvider()
  const { chainId } = await provider.getNetwork()
  if (Number(chainId) !== deployment.chainId) {
    throw wrongNetworkError(chainId)
  }

  return new Contract(deployment.address, deployment.abi, provider)
}

/**
 * The chain the website expects: the deployed contract's chain,
 * or the local Hardhat chain (31337) when nothing is deployed yet.
 */
export const EXPECTED_CHAIN_ID = deployment ? Number(deployment.chainId) : 31337

/**
 * Checks whether MetaMask is currently connected to the
 * Hardhat network used by this project.
 *
 * "Not deployed yet" is a separate problem (see MISSING_DEPLOYMENT_MESSAGE),
 * so this still answers true on chain 31337 when localhost.json is missing.
 */
export async function isCorrectNetwork() {
  if (!window.ethereum) {
    return false
  }

  const provider = new BrowserProvider(window.ethereum)
  const network = await provider.getNetwork()

  return Number(network.chainId) === EXPECTED_CHAIN_ID
}