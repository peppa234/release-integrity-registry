/**
 * Demo mode: only after opening the site with ?demo=1 (?demo=0 turns it off).
 * It lasts until the browser tab is closed.
 *
 * In demo mode the whole site uses shared/mock/registry.mock.json and a simulated
 * wallet (services/wallet.js), and every page shows the "Demo data" badge.
 * Otherwise everything comes from the deployed contract.
 */

const DEMO_KEY = 'rir.demo'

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
