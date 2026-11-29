/**
 * The one place for the website's user-facing error messages.
 *
 * Contract errors live in shared/contract-errors.json, so the website and the CLI
 * show exactly the same message. They match the errors table in docs/CONTRACT_API.md
 * (section f): if you change a message there, change it in the JSON too.
 */
import contractErrors from '../../../shared/contract-errors.json'

export const contractErrorMessages = contractErrors

/** Wallet / website problems that are not contract errors. */
export const walletErrorMessages = {
  UserRejected: 'You cancelled the transaction. Nothing was changed.',
  UserRejectedConnect: 'You cancelled the MetaMask request.',
  NotInstalled: 'MetaMask is not installed. Install MetaMask and reload the page.',
  NotConnected: 'Connect your wallet first.',
  WrongNetwork: 'Switch MetaMask to the local Hardhat network (chain ID 31337) first.',
  InvalidInput: 'Some details are missing or invalid. Please check the form.',
  Unknown: 'Something went wrong. Nothing was changed.',
  // The website can't read the registry (services/registry.js sets these as loadError).
  NotDeployed:
    'The contract is not deployed yet. In the contracts/ folder run "npm run node", then "npm run deploy:local" in a second terminal, then reload this page.',
  NodeUnreachable:
    'Can\'t reach the local blockchain at http://127.0.0.1:8545. In the contracts/ folder run "npm run node". This page reconnects by itself.',
  ContractMissing:
    'The local blockchain was restarted, so the contract is gone. In the contracts/ folder run "npm run deploy:local" (and "npm run seed:local" for the demo data). This page reconnects by itself.',
}

/** Shown under a fingerprint input that isn't "0x" + 64 hex characters. */
export const FINGERPRINT_ERROR = 'A fingerprint is "0x" followed by 64 hex characters (0-9, a-f).'

/** True when the user clicked "Reject" in MetaMask (ethers v6 or raw EIP-1193 error). */
function isUserRejection(error) {
  return (
    error?.code === 'ACTION_REJECTED' ||
    error?.code === 4001 ||
    error?.info?.error?.code === 4001 ||
    error?.error?.code === 4001
  )
}

/**
 * Message to show for any error thrown by the wallet or the registry.
 * Contract reverts are read with `err.revert?.name` (ethers v6).
 * `context` is 'tx' (default) or 'connect'.
 */
export function messageFor(error, context = 'tx') {
  if (isUserRejection(error)) {
    return context === 'connect' ? walletErrorMessages.UserRejectedConnect : walletErrorMessages.UserRejected
  }
  const revertName = error?.revert?.name
  if (revertName && contractErrorMessages[revertName]) return contractErrorMessages[revertName]
  const code = error?.code
  if (typeof code === 'string' && walletErrorMessages[code]) return walletErrorMessages[code]
  return walletErrorMessages.Unknown
}
