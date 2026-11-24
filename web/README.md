# web/

React + Vite website (JavaScript). Owner: Sofia.

| Command         | What it does                                   |
| --------------- | ---------------------------------------------- |
| `npm run dev`   | Start the dev server (http://localhost:5173)   |
| `npm run build` | Build the production site into `dist/`         |

`src/contract.js` reads the contract address + ABI from `../shared/deployments/localhost.json`
(created by `npm run deploy:local` in `contracts/`) and exports `getRegistryContract()`,
which returns an ethers v6 `Contract` connected to MetaMask.
