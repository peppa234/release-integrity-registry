// Fills the deployed ReleaseRegistry with the demo story, so the website has data to show.
//
// Usage (with `npm run node` running and `npm run deploy:local` already done):
//   npm run seed:local
//
// Safe to run twice: if a project already exists it prints "Already seeded" and stops.

import { network } from "hardhat";
import { STATUS, deployedAddress, fingerprint, url } from "./lib.js";

// Connects to the network given with --network (localhost for seed:local).
const { ethers } = await network.create();

// Same texts as shared/mock, so the website's mock and the chain show the same fingerprints.
const V11 = fingerprint("demo v1.1");
const V12 = fingerprint("demo v1.2");
const V13 = fingerprint("demo v1.3");

async function main() {
  // 1-2. The address written by deploy.ts, checked against the running node.
  const address = await deployedAddress(ethers.provider);
  if (!address) {
    process.exitCode = 1;
    return;
  }

  const registry = await ethers.getContractAt("ReleaseRegistry", address);

  // 3. Do not seed twice.
  if ((await registry.projectCount()) > 0n) {
    console.log("Already seeded");
    return;
  }

  // Hardhat accounts #0 (admin), #1 (maintainer A), #2 (maintainer B).
  const [, maintainerA, maintainerB] = await ethers.getSigners();
  const asA = registry.connect(maintainerA);
  const asB = registry.connect(maintainerB);

  // 4. Play the story. Each step waits until its transaction is mined.
  console.log(`Seeding ReleaseRegistry at ${address}\n`);

  await (await registry.createProject("ETC Club App")).wait();
  console.log('1. Admin created project 1 "ETC Club App"');

  await (await registry.addMaintainer(1, maintainerA.address)).wait();
  await (await registry.addMaintainer(1, maintainerB.address)).wait();
  console.log(`2. Admin added maintainers A (${maintainerA.address}) and B (${maintainerB.address})`);

  await (await asA.publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"))).wait();
  await (await asA.publishRelease(1, "v1.2", V12, "8e41b7d", url("v1.2"))).wait();
  await (await asA.publishRelease(1, "v1.3", V13, "c07d5e9", url("v1.3"))).wait();
  console.log("3. A published v1.1, v1.2 and v1.3 (all Proposed)");

  await (await asB.approveRelease(V11)).wait();
  await (await asB.approveRelease(V12)).wait();
  console.log("4. B approved v1.1 and v1.2");

  await (await asA.revokeRelease(V11, "Security bug", V12)).wait();
  console.log('5. A revoked v1.1 ("Security bug", replacement v1.2)');

  console.log("6. v1.3 stays Proposed");

  // 5. Summary read back from the chain.
  console.log("\nSummary:");
  for (const [version, hash] of [["v1.1", V11], ["v1.2", V12], ["v1.3", V13]]) {
    const { status } = await registry.checkFile(hash);
    console.log(`  ${version}  ${STATUS[Number(status)].padEnd(8)}  ${hash}`);
  }
}

await main();
