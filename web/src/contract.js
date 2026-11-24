// Helper for talking to the ReleaseRegistry contract through MetaMask.
//
// The contract address + ABI come from ../shared/deployments/localhost.json,
// which is written by `npm run deploy:local` in contracts/.
//
// We use import.meta.glob instead of a normal `import` so the app still builds
// when the file does not exist yet (fresh clone, before the first deploy).
import { BrowserProvider, Contract } from 'ethers'

const files = import.meta.glob('../../shared/deployments/localhost.json', {
  eager: true,
  import: 'default',
})

export const deployment = Object.values(files)[0] ?? null

export const MISSING_DEPLOYMENT_MESSAGE =
  'Contract not deployed yet. In the contracts/ folder run "npm run node" ' +
  '(terminal 1) and then "npm run deploy:local" (terminal 2), then reload this page.'

// Connects to MetaMask (asks the user for permission) and returns a signer.
export async function getSigner() {
  if (!window.ethereum) {
    throw new Error('MetaMask is not installed. Install it from https://metamask.io and reload.')
  }
  const provider = new BrowserProvider(window.ethereum)
  return provider.getSigner()
}

// Returns an ethers Contract connected to MetaMask, ready for reads and writes.
//   const registry = await getRegistryContract()
//   await registry.someFunction(...)
export async function getRegistryContract() {
  if (!deployment) {
    throw new Error(MISSING_DEPLOYMENT_MESSAGE)
  }
  const signer = await getSigner()
  const { chainId } = await signer.provider.getNetwork()
  if (Number(chainId) !== deployment.chainId) {
    throw new Error(
      `MetaMask is on chain ${chainId}, but the contract is on chain ${deployment.chainId}. ` +
        'Switch MetaMask to the Hardhat network (RPC http://127.0.0.1:8545, chain ID 31337).',
    )
  }
  return new Contract(deployment.address, deployment.abi, signer)
}
