// Deploys ReleaseRegistry and saves its address + ABI for web/ and cli/.
//
// Usage (with `npm run node` running in another terminal):
//   npm run deploy:local
//
// Output: ../shared/deployments/localhost.json

import { network } from "hardhat";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEPLOYMENTS_DIR } from "./lib.js";

// Connects to the network given with --network (localhost for deploy:local).
const { ethers, networkName } = await network.create();

// If ReleaseRegistry gets constructor arguments later, add them in the [] below.
const registry = await ethers.deployContract("ReleaseRegistry", []);
await registry.waitForDeployment();

const address = await registry.getAddress();
const { chainId } = await ethers.provider.getNetwork();

const deployment = {
  chainId: Number(chainId),
  address,
  abi: JSON.parse(registry.interface.formatJson()),
  deployedAt: new Date().toISOString(),
};

const outFile = path.join(DEPLOYMENTS_DIR, `${networkName}.json`);

await mkdir(DEPLOYMENTS_DIR, { recursive: true });
await writeFile(outFile, JSON.stringify(deployment, null, 2) + "\n");

console.log(`ReleaseRegistry deployed to ${address} on chain ${deployment.chainId}`);
console.log(`Saved deployment info to ${outFile}`);
