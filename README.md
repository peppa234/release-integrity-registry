# Release Integrity Registry

A DApp for the ENSIA "Introduction to Blockchain" course (due **6 December 2026**).
Software maintainers publish the SHA-256 fingerprint of each release to a smart contract.
Anyone can then check a downloaded file against the registry and get one of three results:
**Genuine** (the fingerprint was published), **Revoked** (it was published but later withdrawn),
or **Unknown** (it was never published, so the file may have been tampered with). Everything
runs on a local Hardhat blockchain: no tokens, no real money.

Project report: [docs/Group25_Release_Integrity_Registry_Report.pdf](docs/Group25_Release_Integrity_Registry_Report.pdf) (design, contract, website, terminal tool, tests, security analysis, team contributions).

Contract API: [docs/CONTRACT_API.md](docs/CONTRACT_API.md) (function list, rules, events, errors) and mock data in [shared/mock/registry.mock.json](shared/mock/registry.mock.json).

## Folders and owners

| Folder                       | What it is                                       | Owner          |
| ---------------------------- | ------------------------------------------------ | -------------- |
| `contracts/`                 | Hardhat 3 project: the `ReleaseRegistry` contract and deploy script | Aicha |
| `contracts/test/`            | Contract tests                                   | Noor and Amani |
| `cli/`                       | `rir` terminal tool (hash / verify / publish / approve / revoke) | Aicha |
| `web/`                       | React + Vite website                             | Sofia          |
| `web/` History page          | Release history built from contract events      | Noor and Amani |
| `shared/deployments/`        | Contract address + ABI written by the deploy script, read by `web/` and `cli/` | (generated) |

Each folder is its own npm project, so you run `npm install` in each one.

## Setup (once)

1. Install **Node.js 22** from https://nodejs.org (if you use nvm, run `nvm use` in the repo; it reads `.nvmrc`).
   Check with `node -v`.
2. Install **Git** and the **MetaMask** browser extension.
3. Clone the repo and install dependencies:

   ```bash
   git clone https://github.com/peppa234/release-integrity-registry.git
   cd release-integrity-registry
   cd contracts && npm install && cd ..
   cd web && npm install && cd ..
   cd cli && npm install && cd ..
   ```

## How to run

You need **three terminals**, all opened in the repo folder.

| Terminal | Commands                                 | What it does                                                    |
| -------- | ---------------------------------------- | --------------------------------------------------------------- |
| 1        | `cd contracts` then `npm run node`       | Starts the local blockchain. Leave it running.                  |
| 2        | `cd contracts` then `npm run deploy:local` then `npm run seed:local` | Deploys the contract (writes `shared/deployments/localhost.json`), then fills it with the demo data |
| 3        | `cd web` then `npm run dev`              | Starts the website at http://localhost:5173                     |

The local blockchain is wiped every time you stop terminal 1. After restarting it, run
`npm run deploy:local` and `npm run seed:local` again.

Other useful commands:

```bash
cd contracts && npm run compile        # compile the contract
cd contracts && npm test               # run the tests
cd contracts && npm run attack:local   # replay the demo attacks against the seeded registry
cd cli && node index.js help           # the terminal tool (see cli/README.md)
```

## Connect MetaMask to the local blockchain

1. In MetaMask: **Settings > Networks > Add network > Add a network manually**, and enter:
   - Network name: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency symbol: `ETH`
2. Import a test account: when you run `npm run node`, the terminal prints 20 accounts, each with a
   `Private Key`. Copy one of those keys, then in MetaMask click the account menu,
   **Add account or hardware wallet > Import account**, and paste it. The account will have
   10000 test ETH.

> [!WARNING]
> **The test accounts printed by `npx hardhat node` are the same for everyone in the world. Their private keys are public. NEVER send real funds to them, and never use them on a real network.**

### Troubleshooting

- **MetaMask nonce error after restarting the node** ("nonce too high" or transactions stuck):
  MetaMask remembers the old chain. Go to **Settings > Advanced > Clear activity tab data**.
- **Website says "The contract is not deployed yet"**: run terminal 1 and terminal 2 from the table above, then reload the page.
- **Website says "Can't reach the local blockchain"**: terminal 1 (`npm run node`) is not running. Start it; the page reconnects by itself.
- **Website says "The local blockchain was restarted"**: the node was stopped, which wipes the contract. Run `npm run deploy:local` (and `npm run seed:local`) again; the page reconnects by itself.
- **Demo mode without a blockchain**: open the site with `?demo=1` (for example http://localhost:5173/?demo=1). Every page then uses the fake data in `shared/mock` and shows a "Demo data" badge; nothing is sent to the blockchain. `?demo=0` turns it off.

## Git workflow

1. **Never push directly to `main`.**
2. Before starting a task, update `main` and create a branch named `<name>/<task>`:

   ```bash
   git checkout main
   git pull
   git checkout -b sofia/check-page
   ```

3. Commit your work and push the branch:

   ```bash
   git add .
   git commit -m "Add drag-and-drop to check page"
   git push -u origin sofia/check-page
   ```

4. On GitHub, open a **pull request** into `main`. Fill in the template and link the issue (e.g. `Closes #5`).
5. Get **one review from someone working on a different part** of the project, then merge.
