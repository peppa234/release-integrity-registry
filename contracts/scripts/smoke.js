// Smoke test: plays the demo story against a fresh ReleaseRegistry and prints ✓ or ✗ per step.
//
//   npx hardhat run scripts/smoke.js
//
// Runs on Hardhat's in-process network (no `npm run node` needed). This is a quick
// check for Aicha; the real test suite lives in test/ (Noor and Amani).

import { network } from "hardhat";
import { createHash } from "node:crypto";

const { ethers } = await network.create();
const [admin, maintainerA, maintainerB, , , stranger] = await ethers.getSigners(); // accounts #0, #1, #2, #5

/** SHA-256 of a text, as a bytes32 fingerprint ("0x" + 64 hex), same as shared/mock. */
const fingerprint = (text) => "0x" + createHash("sha256").update(text).digest("hex");
const V11 = fingerprint("demo v1.1");
const V12 = fingerprint("demo v1.2");
const V13 = fingerprint("demo v1.3"); // published but never approved
const ZERO = ethers.ZeroHash;
const STATUS = ["None", "Proposed", "Approved", "Revoked"];

let failures = 0;
function check(label, ok, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "✓" : "✗"} ${label}${detail ? `  (${detail})` : ""}`);
}

/** Sends a transaction and waits for it to be mined. */
async function send(txPromise) {
  return (await txPromise).wait();
}

/**
 * Runs a transaction that must fail, and returns the contract error name.
 * - ethers against a node / MetaMask: the decoded error is in err.revert.name.
 * - Hardhat 3 in-process network: it throws a SolidityError whose err.data holds the raw
 *   revert data, so we decode it with the contract's ABI (same result, no message matching).
 */
async function errorName(txPromise) {
  try {
    await send(txPromise);
    return "(no error)";
  } catch (err) {
    const name = err.revert?.name ?? (err.data ? registry.interface.parseError(err.data)?.name : undefined);
    return name ?? `(unexpected: ${err.shortMessage ?? err.message})`;
  }
}

const registry = await ethers.deployContract("ReleaseRegistry");
await registry.waitForDeployment();
const asA = registry.connect(maintainerA);
const asB = registry.connect(maintainerB);
const url = (v) => `https://example.com/etc-club-app/${v}.zip`;

console.log(`ReleaseRegistry deployed at ${await registry.getAddress()} (admin ${admin.address})\n`);

// 1. Admin creates "ETC Club App" (id 1) and adds maintainers A and B.
console.log("1. Project and maintainers");
await send(registry.createProject("ETC Club App"));
check('createProject("ETC Club App") gives id 1', Number(await registry.projectCount()) === 1);
check("projectName(1) is ETC Club App", (await registry.projectName(1)) === "ETC Club App");
await send(registry.addMaintainer(1, maintainerA.address));
await send(registry.addMaintainer(1, maintainerB.address));
check(
  "A (#1) and B (#2) are maintainers",
  (await registry.isMaintainer(1, maintainerA.address)) && (await registry.isMaintainer(1, maintainerB.address)),
);

// 2. A publishes v1.1 and v1.2 with real SHA-256 fingerprints.
console.log("\n2. Publish");
await send(asA.publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1")));
await send(asA.publishRelease(1, "v1.2", V12, "8e41b7d", url("v1.2")));
const v12 = await registry.getRelease(V12);
check(
  "v1.1 and v1.2 are Proposed by A",
  STATUS[Number((await registry.checkFile(V11)).status)] === "Proposed" &&
    STATUS[Number(v12.status)] === "Proposed" &&
    v12.proposedBy === maintainerA.address,
);

// 3. Two-person approval.
console.log("\n3. Two-person approval");
const own = await errorName(asA.approveRelease(V12));
check("A approves own v1.2 → CannotApproveOwnRelease", own === "CannotApproveOwnRelease", own);
await send(asB.approveRelease(V11));
await send(asB.approveRelease(V12));
check("B approves v1.1 and v1.2", (await registry.getRelease(V12)).approvedBy === maintainerB.address);

// 4. Status checks and a stranger.
console.log("\n4. Check and access control");
check("checkFile(v1.2) → Approved", STATUS[Number((await registry.checkFile(V12)).status)] === "Approved");
const strangerPublish = await errorName(
  registry.connect(stranger).publishRelease(1, "v6.6.6", fingerprint("evil build"), "deadbee", url("evil")),
);
check("stranger (#5) publishes → NotMaintainer", strangerPublish === "NotMaintainer", strangerPublish);

// 5. Revocation advisory.
console.log("\n5. Revocation advisory");
await send(asA.revokeRelease(V11, "Security bug", V12));
const v11 = await registry.checkFile(V11);
check(
  "checkFile(v1.1) → Revoked, replacement = v1.2",
  STATUS[Number(v11.status)] === "Revoked" && v11.replacementHash === V12,
  `${STATUS[Number(v11.status)]}, replacement ${v11.replacementHash === V12 ? "v1.2" : v11.replacementHash}`,
);
check('revokeReason is "Security bug"', (await registry.getRelease(V11)).revokeReason === "Security bug");

// 6. Revocation is final; checkFile never reverts.
console.log("\n6. Final revocation and unknown files");
const again = await errorName(asA.revokeRelease(V11, "again", ZERO));
check("revoke v1.1 again → AlreadyRevoked", again === "AlreadyRevoked", again);
const randomHash = ethers.hexlify(ethers.randomBytes(32));
let unknown;
try {
  unknown = await registry.checkFile(randomHash);
} catch {
  unknown = null;
}
check("checkFile(random hash) → None, no revert", unknown !== null && Number(unknown.status) === 0);

// 7. Duplicates and unsafe replacements.
console.log("\n7. Duplicates and replacements");
const duplicate = await errorName(asA.publishRelease(1, "v1.2-copy", V12, "8e41b7d", url("copy")));
check("publish v1.2 again → DuplicateFingerprint", duplicate === "DuplicateFingerprint", duplicate);
await send(asA.publishRelease(1, "v1.3", V13, "c07d5e9", url("v1.3"))); // Proposed, not approved
const unapproved = await errorName(asB.revokeRelease(V12, "test", V13));
check("revoke with an unapproved replacement → ReplacementNotApproved", unapproved === "ReplacementNotApproved", unapproved);
const zeroHash = await errorName(asA.publishRelease(1, "v0", ZERO, "0000000", url("v0")));
check("publish with the zero hash → InvalidFingerprint", zeroHash === "InvalidFingerprint", zeroHash);

console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}`);
process.exitCode = failures === 0 ? 0 : 1;
