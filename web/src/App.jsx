import { lazy, Suspense } from 'react'
import DemoRoleSwitcher from './components/DemoRoleSwitcher'
import Footer from './components/Footer'
import InstallMetaMaskModal from './components/InstallMetaMaskModal'
import Nav from './components/Nav'
import Toasts from './components/Toasts'
import AccessCard from './components/ui/AccessCard'
import { messageFor } from './data/errorMessages'
import { useRegistry } from './lib/hooks'
import { matchRoute, useLocation, useRouteEffects } from './lib/router'
import Home from './pages/Home'
import { DEMO_MODE } from './services/wallet'

// Home loads with the site; every other page is downloaded the first time it's opened.
const Admin = lazy(() => import('./pages/Admin'))
const Check = lazy(() => import('./pages/Check'))
const History = lazy(() => import('./pages/History'))
const Maintainer = lazy(() => import('./pages/Maintainer'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Release = lazy(() => import('./pages/Release'))

function PageLoading() {
  return (
    <div className="shell pt-14 pb-8 sm:pt-20" aria-busy="true" aria-label="Loading page">
      <div className="skeleton h-4 w-40" />
      <div className="skeleton mt-6 h-14 w-2/3 max-w-xl" />
      <div className="skeleton mt-12 h-72 w-full rounded-card" />
    </div>
  )
}

export default function App() {
  const { pathname, hash } = useLocation()
  const route = matchRoute(pathname)
  useRouteEffects(pathname, hash)
  const { loadError } = useRegistry()
  const usesRegistrySnapshot = ['home', 'history', 'release', 'maintainer', 'admin'].includes(
    route.name,
  )

  let page
  switch (route.name) {
    case 'home':
      page = <Home />
      break
    case 'check':
      page = <Check />
      break
    case 'history':
      page = <History />
      break
    case 'release':
      page = <Release key={route.hash} hash={route.hash} />
      break
    case 'maintainer':
      page = <Maintainer />
      break
    case 'admin':
      page = <Admin />
      break
    default:
      page = <NotFound />
  }

  return (
    <>
      <a
        href="#main"
        className="fixed top-3 left-3 z-[100] -translate-y-[200%] rounded-md bg-lime px-4 py-2 font-semibold text-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main" tabIndex={-1} className="min-h-[60vh] outline-none">
        <Suspense fallback={<PageLoading />}>
          {loadError && usesRegistrySnapshot ? (
            <AccessCard eyebrow="[!] // Registry unavailable" title="Could not load the registry">
              {messageFor({ code: loadError })}
            </AccessCard>
          ) : (
            page
          )}
        </Suspense>
      </main>
      <Footer />
      {/* Only after opening the site with ?demo=1, so it never shows up by accident in the real demo. */}
      {DEMO_MODE && <DemoRoleSwitcher />}
      <Toasts />
      <InstallMetaMaskModal />
    </>
  )
}
