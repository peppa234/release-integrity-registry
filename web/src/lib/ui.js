import { useSyncExternalStore } from 'react'
import { messageFor } from '../data/errorMessages.js'
import { wallet } from '../services/wallet.js'
import { toast } from './toast.js'

let installModalOpen = false
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

export const ui = {
  openInstallModal() {
    installModalOpen = true
    emit()
  },
  closeInstallModal() {
    installModalOpen = false
    emit()
  },
}

export function useInstallModal() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => installModalOpen,
  )
}

/** Connect MetaMask, or explain how to install it. */
export async function connectWallet() {
  try {
    await wallet.requestAccounts()
  } catch (error) {
    if (error?.code === 'NotInstalled') {
      ui.openInstallModal()
      return
    }
    console.error('Wallet connection failed:', error)
    toast.show({ kind: 'error', title: 'Wallet not connected', message: messageFor(error, 'connect') })
  }
}
