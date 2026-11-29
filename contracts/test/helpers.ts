// Shared helpers for every test file in test/.
//
// IMPORTANT: the network connection is created HERE, once, and exported.
// A fixture snapshot only works on the same connection that deployed the contract,
// so test files import `ethers` and `networkHelpers` from this file
// instead of calling network.create() themselves.

import { network } from "hardhat";
import { createHash } from "node:crypto";

export const { ethers, networkHelpers } = await network.create();

/** SHA-256 of a text, as a bytes32 fingerprint ("0x" + 64 hex). Same format as shared/mock. */
export function fingerprint(text: string): string {
  return "0x" + createHash("sha256").update(text).digest("hex");
}

// The three demo releases (same texts as the mock data and smoke.js).
export const V11 = fingerprint("demo v1.1");
export const V12 = fingerprint("demo v1.2");
export const V13 = fingerprint("demo v1.3");

/** A fake download link for a version, e.g. url("v1.1"). */
export function url(v: string): string {
  return `https://example.com/etc-club-app/${v}.zip`;
}

/**
 * Deploys a fresh ReleaseRegistry and sets up the usual test world:
 *  - project 1 "ETC Club App" with maintainers A and B
 *  - project 2 "Other App" with maintainer C
 * Use it with: await networkHelpers.loadFixture(deployRegistryFixture)
 * (loadFixture needs a NAMED function, so this is not an arrow function).
 */
export async function deployRegistryFixture() {
  // Hardhat accounts #0, #1, #2, #3 and #5 (#4 is skipped on purpose).
  const [admin, maintainerA, maintainerB, maintainerC, , stranger] = await ethers.getSigners();

  const registry = await ethers.deployContract("ReleaseRegistry"); // deployer = admin

  await registry.createProject("ETC Club App"); // id 1
  await registry.addMaintainer(1, maintainerA.address);
  await registry.addMaintainer(1, maintainerB.address);

  await registry.createProject("Other App"); // id 2
  await registry.addMaintainer(2, maintainerC.address);

  return { registry, admin, maintainerA, maintainerB, maintainerC, stranger };
}
