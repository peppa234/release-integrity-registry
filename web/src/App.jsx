import DemoRoleSwitcher from './components/DemoRoleSwitcher'
import Footer from './components/Footer'
import InstallMetaMaskModal from './components/InstallMetaMaskModal'
import Nav from './components/Nav'
import Toasts from './components/Toasts'
import { matchRoute, useLocation, useRouteEffects } from './lib/router'
import Admin from './pages/Admin'
import Check from './pages/Check'
import History from './pages/History'
import Home from './pages/Home'
import Maintainer from './pages/Maintainer'
import NotFound from './pages/NotFound'
import Release from './pages/Release'
import { DEMO_MODE } from './services/wallet'

export default function App() {
  const { pathname, hash } = useLocation()
  const route = matchRoute(pathname)
  useRouteEffects(pathname, hash)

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
        {page}
      </main>
      <Footer />
      {/* Only after opening the site with ?demo=1, so it never shows up by accident in the real demo. */}
      {DEMO_MODE && <DemoRoleSwitcher />}
      <Toasts />
      <InstallMetaMaskModal />
    </>
  )
}
