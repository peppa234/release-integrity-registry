/**
 * Wallet state for the whole website.
 *
 * Normal mode: the real MetaMask, through Sofia's helpers in ../contract.js
 * (connectWallet, getConnectedWallet, isCorrectNetwork) and her
 * accountsChanged / chainChanged listeners.
 *
 * Demo mode (only after opening the site with ?demo=1; ?demo=0 turns it off):
 * a simulated wallet, so the Demo role switcher can show every page state
 * (visitor / maintainer / admin, no MetaMask, wrong network, rejected tx)
 * without MetaMask. It lasts until the browser tab is closed.
 */
import { connectWallet, EXPECTED_CHAIN_ID, getConnectedWallet, isCorrectNetwork } from '../contract.js'
import { connectWalletBridge, getSnapshot, wait } from './registry.js'

// ---------------------------------------------------------------------------
// Demo mode switch
// ---------------------------------------------------------------------------

const DEMO_KEY = 'rir.demo'
const DEMO_WALLET_KEY = 'rir.demoWallet'
const DISCONNECTED_KEY = 'rir.disconnected'

function readDemoFlag() {
  try {
    const param = new URLSearchParams(window.location.search).get('demo')
    if (param === '1') sessionStorage.setItem(DEMO_KEY, '1')
    if (param === '0') sessionStorage.removeItem(DEMO_KEY)
    return sessionStorage.getItem(DEMO_KEY) === '1'
  } catch {
    return false
  }
}

export const DEMO_MODE = readDemoFlag()

/** Demo personas: the mock's admin and maintainers, plus Hardhat account #4 as a visitor. */
export function demoPersonas() {
  const { admin, projects } = getSnapshot()
  const [a, b] = projects[0]?.maintainers ?? []
  return [
    { id: 'visitor', label: 'Visitor', address: '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65', hint: 'A student with no role' },
    { id: 'maintainerA', label: 'Maintainer A', address: a, hint: 'Publishes releases' },
    { id: 'maintainerB', label: 'Maintainer B', address: b, hint: 'Approves releases' },
    { id: 'admin', label: 'Admin', address: admin, hint: 'Manages projects' },
  ]
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let state = {
  /** MetaMask (window.ethereum) is available. */
  installed: typeof window !== 'undefined' && !!window.ethereum,
  account: null,
  chainId: null,
  /** Sofia's isCorrectNetwork(): chain 31337 (or the deployed chain). */
  correctNetwork: true,
  connecting: false,
  demo: DEMO_MODE,
  // demo-only fields
  persona: 'visitor',
  rejectNext: false,
}

const listeners = new Set()

function set(patch) {
  state = { ...state, ...patch }
  if (state.demo) {
    const { installed, account, persona, chainId } = state
    try {
      sessionStorage.setItem(DEMO_WALLET_KEY, JSON.stringify({ installed, account, persona, chainId }))
    } catch {
      /* storage blocked: demo state just isn't remembered */
    }
  }
  listeners.forEach((listener) => listener())
}

// ---------------------------------------------------------------------------
// Real MetaMask (Sofia's logic)
// ---------------------------------------------------------------------------

async function refreshFromMetaMask() {
  try {
    if (localStorage.getItem(DISCONNECTED_KEY) === '1') {
      set({ account: null })
      return
    }
    const wallet = await getConnectedWallet()
    if (!wallet) {
      set({ account: null, chainId: null, correctNetwork: true })
      return
    }
    set({ account: wallet.address, chainId: wallet.chainId, correctNetwork: await isCorrectNetwork() })
  } catch (error) {
    console.error('Wallet initialization failed:', error)
    set({ account: null })
  }
}

function startRealWallet() {
  refreshFromMetaMask()
  if (!window.ethereum?.on) return
  window.ethereum.on('accountsChanged', refreshFromMetaMask)
  window.ethereum.on('chainChanged', refreshFromMetaMask)
}

// ---------------------------------------------------------------------------
// Simulated wallet (demo mode only)
// ---------------------------------------------------------------------------

function startDemoWallet() {
  let saved = null
  try {
    saved = JSON.parse(sessionStorage.getItem(DEMO_WALLET_KEY) ?? 'null')
  } catch {
    /* ignore */
  }
  state = { ...state, installed: true, chainId: EXPECTED_CHAIN_ID, ...saved }
  state.correctNetwork = state.chainId === EXPECTED_CHAIN_ID
}

if (DEMO_MODE) startDemoWallet()
else if (typeof window !== 'undefined') startRealWallet()

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export const wallet = {
  getState: () => state,

  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  /** Ask MetaMask for an account. Throws { code: 'NotInstalled' } without MetaMask. */
  async requestAccounts() {
    if (!state.installed) throw { code: 'NotInstalled' }
    set({ connecting: true })
    try {
      if (state.demo) {
        await wait(500)
        const persona = demoPersonas().find((p) => p.id === state.persona) ?? demoPersonas()[0]
        set({ account: persona.address })
        return persona.address
      }
      localStorage.removeItem(DISCONNECTED_KEY)
      const { address, chainId } = await connectWallet()
      set({ account: address, chainId, correctNetwork: await isCorrectNetwork() })
      return address
    } finally {
      set({ connecting: false })
    }
  },

  /**
   * MetaMask can't be disconnected by a website, so the site just forgets the
   * account until "Connect" is clicked again.
   */
  disconnect() {
    if (!state.demo) localStorage.setItem(DISCONNECTED_KEY, '1')
    set({ account: null })
  },

  /** Ask MetaMask to switch to the local Hardhat chain (adds it if MetaMask doesn't know it). */
  async switchNetwork() {
    if (state.demo) {
      await wait(400)
      set({ chainId: EXPECTED_CHAIN_ID, correctNetwork: true })
      return
    }
    const chainId = '0x' + EXPECTED_CHAIN_ID.toString(16)
    try {
      await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] })
    } catch (error) {
      if (error?.code !== 4902) throw error
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId,
            chainName: 'Hardhat Local',
            rpcUrls: ['http://127.0.0.1:8545'],
            nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          },
        ],
      })
    }
    // chainChanged fires and refreshFromMetaMask() updates the state.
  },

  /**
   * Stand-in for "send the transaction and wait for the block" while the
   * registry writes are mock-only (services/registry.js WRITES_ARE_DEMO):
   * checks the same things MetaMask would, but opens no MetaMask popup.
   * In demo mode the role switcher can make the next one be rejected.
   */
  async sendTransaction() {
    if (!state.account) throw { code: 'NotConnected' }
    if (!state.correctNetwork) throw { code: 'WrongNetwork' }
    await wait(700)
    if (state.demo && state.rejectNext) {
      set({ rejectNext: false })
      throw { code: 'ACTION_REJECTED' }
    }
    await wait(500)
  },

  // Demo controls (used only by the Demo role switcher)
  usePersona(id) {
    const persona = demoPersonas().find((p) => p.id === id)
    if (!persona) return
    set({ persona: id, account: state.installed ? persona.address : state.account })
  },
  setInstalled(installed) {
    set({ installed, account: installed ? state.account : null })
  },
  setWrongNetwork(wrong) {
    const chainId = wrong ? 1 : EXPECTED_CHAIN_ID
    set({ chainId, correctNetwork: !wrong })
  },
  setRejectNext(rejectNext) {
    set({ rejectNext })
  },
}

// Lets services/registry.js use the wallet without importing this file.
connectWalletBridge({ getState: () => state, sendTransaction: () => wallet.sendTransaction() })
