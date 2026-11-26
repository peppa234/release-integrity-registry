import Footer from './components/Footer'
import InstallMetaMaskModal from './components/InstallMetaMaskModal'
import Nav from './components/Nav'
import Toasts from './components/Toasts'
import { matchRoute, useLocation, useRouteEffects } from './lib/router'
import Check from './pages/Check'
import History from './pages/History'
import Admin from './pages/Admin'
import Home from './pages/Home'
import Maintainer from './pages/Maintainer'
import Release from './pages/Release'

// Temporary placeholder while the redesign is being ported page by page.
function NotPortedYet({ name }) {
  return (
    <section className="shell py-24">
      <p className="eyebrow">[..] // Redesign in progress</p>
      <h1 className="display display-md mt-5">{name}</h1>
      <p className="lede mt-4">This page is being moved to the new design.</p>
    </section>
  )
}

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
      page = <NotPortedYet name="Page not found" />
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
      <Toasts />
      <InstallMetaMaskModal />
    </>
  )
}
