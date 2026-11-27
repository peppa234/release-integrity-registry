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
| `src/contract.js` | Loads `../shared/deployments/localhost.json` and talks to MetaMask (`getRegistryContract()`). |
| `src/services/registry.js` | **The only place pages get registry data from.** Functions are named like the contract. |
| `src/services/wallet.js` | Connected account and network, built on `contract.js`. |
| `src/data/errorMessages.js` | User messages for contract errors (same as `docs/CONTRACT_API.md`). |

## Mock data (until the contract works)

`services/registry.js` reads `../shared/mock/registry.mock.json`. Every place that still uses the mock
has a `TODO(<owner>): replace mock with contract call` comment. To go live, replace the body of
that function with the real call through `getRegistryContract()`; the pages don't need to change.
Pages that show mock data have a "Demo data · contract not connected" badge: remove it when the page
is connected.

Writes (publish, approve, revoke, projects, maintainers) follow the rules in `docs/CONTRACT_API.md`
but only change the mock in the open browser tab, with no MetaMask popup. A reload resets them.

## Demo mode

Open the site with `?demo=1` (e.g. http://localhost:5173/?demo=1) to get the **Demo role** switcher
(bottom left): visitor, maintainer A/B or admin, plus "no MetaMask", "wrong network" and "reject the next
transaction". It lasts until the tab is closed; `?demo=0` or "Exit demo mode" turns it off. Without
`?demo=1` the site always uses the real MetaMask.

## Rules for fingerprints and statuses

- A fingerprint is always `"0x"` + 64 lowercase hex characters. Use `normalizeFingerprint()` for user input.
- ethers returns contract numbers as BigInt: compare with `Number(status) === Status.Approved`.
- Check page: Approved = GENUINE, Revoked = REVOKED, None or Proposed = UNKNOWN (`verdictFor()`).
