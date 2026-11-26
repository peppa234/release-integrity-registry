import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getSnapshot, sameAddress, subscribe } from '../services/registry.js'
import { wallet } from '../services/wallet.js'

export function useRegistry() {
  return useSyncExternalStore(subscribe, getSnapshot)
}

/** Connected wallet + its role ("Visitor" | "Maintainer" | "Admin"). */
export function useWallet() {
  const state = useSyncExternalStore(wallet.subscribe, wallet.getState)
  const reg = useRegistry()
  // TODO(Sofia): replace mock with contract call. (roles come from the mock admin/maintainers;
  // use isMaintainer(projectId, account) and the contract's admin once it exists)
  const isAdmin = sameAddress(state.account, reg.admin)
  const maintainedProjects = state.account
    ? reg.projects.filter((p) => p.maintainers.some((m) => sameAddress(m, state.account)))
    : []
  const isMaintainer = maintainedProjects.length > 0
  const role = isAdmin ? 'Admin' : isMaintainer ? 'Maintainer' : 'Visitor'
  return {
    ...state,
    connected: !!state.account,
    wrongNetwork: !!state.account && !state.correctNetwork,
    isAdmin,
    isMaintainer,
    maintainedProjects,
    role,
  }
}

/** Adds `is-in` to the element once it scrolls into view (fade-up). */
export function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) {
      el.classList.add('is-in')
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/** Re-renders every 30 s so "x min ago" labels stay fresh. Returns Date.now() (ms). */
export function useNow(interval = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(id)
  }, [interval])
  return now
}

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · RIR` : 'RIR · Release Integrity Registry'
  }, [title])
}

export function useMediaQuery(query) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const fn = () => setMatch(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [query])
  return match
}
