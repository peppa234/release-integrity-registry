# contracts/

Hardhat 3 project (Mocha + Ethers.js) for the `ReleaseRegistry` smart contract.

| Command                | What it does                                                       |
| ---------------------- | ------------------------------------------------------------------ |
| `npm run compile`      | Compile the Solidity contracts                                     |
| `npm test`             | Run the tests in `test/`                                           |
| `npm run node`         | Start a local blockchain at http://127.0.0.1:8545 (chain ID 31337) |
| `npm run deploy:local` | Deploy to the running local node and write `../shared/deployments/localhost.json` |
| `npm run seed:local`   | Fill the deployed contract with the demo story (v1.1 Revoked, v1.2 Approved, v1.3 Proposed) |
| `npm run attack:local` | Replay the demo attacks against the seeded contract; every one must be rejected |

Owners: `contracts/` = Aicha, `test/` = Noor and Amani. See the root README for full setup.
