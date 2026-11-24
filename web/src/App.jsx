import { useState } from 'react'
import { deployment, getSigner, MISSING_DEPLOYMENT_MESSAGE } from './contract.js'
import './App.css'

// Minimal starting page. The Check / Maintainer / Admin pages are built by Sofia.
function App() {
  const [address, setAddress] = useState(null)
  const [error, setError] = useState(null)

  async function connect() {
    setError(null)
    try {
      const signer = await getSigner()
      setAddress(await signer.getAddress())
    } catch (err) {
      setError(err.shortMessage ?? err.message)
    }
  }

  return (
    <main>
      <h1>Release Integrity Registry</h1>

      {deployment ? (
        <p className="muted">Contract: {deployment.address} (chain {deployment.chainId})</p>
      ) : (
        <p className="warning">{MISSING_DEPLOYMENT_MESSAGE}</p>
      )}

      {address ? (
        <p>
          Connected as <code>{address}</code>
        </p>
      ) : (
        <button onClick={connect}>Connect MetaMask</button>
      )}

      {error && <p className="warning">{error}</p>}
    </main>
  )
}

export default App
