# web/

React + Vite website (JavaScript) with Tailwind CSS v4. Owner: Sofia (History page: Noor and Amani).

| Command         | What it does                                 |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Start the dev server (http://localhost:5173) |
| `npm run build` | Build the production site into `dist/`       |
| `npm run lint`  | Check the code with oxlint                   |

## Where things are

| Path | What it is |
| --- | --- |
| `src/index.css` | Design tokens (colours, fonts, radii) and shared styles. Change colours here, not in components. |
| `src/main.jsx` | Entry point. Loads the self-hosted fonts (Michroma, Saira, JetBrains Mono). |
| `src/App.jsx` | Routes: `/`, `/check`, `/history`, `/release/<fingerprint>`, `/maintainer`, `/admin`, 404. |
| `src/pages/` | One file per page. |
| `src/components/` | Page sections (`check/`, `history/`, `maintainer/`, `admin/`, `release/`) and small UI pieces (`ui/`). |
| `src/contract.js` | Loads `../shared/deployments/localhost.json`; a read-only connection to the local node (`getReadOnlyRegistry()`) and MetaMask for transactions (`getRegistryContract()`). |
| `src/services/registry.js` | **The only place pages get registry data from.** Functions are named like the contract. |
| `src/services/wallet.js` | Connected account and network, built on `contract.js`. |
| `src/data/errorMessages.js` | User messages. Contract errors come from `../shared/contract-errors.json`, shared with the CLI. |

## Where the data comes from

Normally everything comes from the deployed contract. Reads go straight to the local node, so no
MetaMask is needed to check a file or read the history. Transactions (publish, approve, revoke,
projects, maintainers) go through MetaMask. The data reloads by itself when a new block appears, and a
restarted node is noticed too.

If the registry can't be read, the page says why and what to run: contract not deployed, local
blockchain not running, or blockchain restarted.

## Demo mode

Open the site with `?demo=1` (e.g. http://localhost:5173/?demo=1) to use the fake data in
`../shared/mock/registry.mock.json` without a blockchain. Every page then shows a "Demo data" badge, and
writes follow the rules in `docs/CONTRACT_API.md` but only change the demo data in the open tab.
The **Demo role** switcher (bottom left) sets the visitor, maintainer A/B or admin, plus "no MetaMask",
"wrong network" and "reject the next transaction". It lasts until the tab is closed; `?demo=0` or
"Exit demo mode" turns it off.

## Rules for fingerprints and statuses

- A fingerprint is always `"0x"` + 64 lowercase hex characters. Use `normalizeFingerprint()` for user input.
- ethers returns contract numbers as BigInt: compare with `Number(status) === Status.Approved`.
- Check page: Approved = GENUINE, Revoked = REVOKED, None or Proposed = UNKNOWN (`verdictFor()`).
