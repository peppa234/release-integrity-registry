// Demo attack scenarios: every attack is tried against the deployed registry and rejected.
//
// Usage (after npm run deploy:local and npm run seed:local):
//   npm run attack:local

import { network } from "hardhat";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { ethers } = await network.create();

const fingerprint = (text: string) => "0x" + createHash("sha256").update(text).digest("hex");
const V12 = fingerprint("demo v1.2");
const V13 = fingerprint("demo v1.3");
const TAMPERED = fingerprint("demo v1.2 (tampered)");
const STATUS = ["None", "Proposed", "Approved", "Revoked"];
const VERDICT = ["UNKNOWN", "UNKNOWN", "GENUINE", "REVOKED"];

const red = (s: string) => `\x1b[31m${s}\x1b[0m`;
const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;

let failures = 0;

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const file = path.resolve(here, "../../shared/deployments/localhost.json");
  let address: string;
  try {
    address = JSON.parse(await readFile(file, "utf8")).address;
  } catch {
    console.log("Run npm run deploy:local first");
    process.exitCode = 1;
    return;
  }
  if ((await ethers.provider.getCode(address)) === "0x") {
    console.log(`No contract at ${address}. The node was restarted, so run npm run deploy:local again.`);
    process.exitCode = 1;
    return;
  }

  const registry = await ethers.getContractAt("ReleaseRegistry", address);
  if ((await registry.projectCount()) === 0n) {
    console.log("Run npm run seed:local first");
    process.exitCode = 1;
    return;
  }

  const [, maintainerA, , , , stranger] = await ethers.getSigners();
  const asStranger = registry.connect(stranger);
  const asA = registry.connect(maintainerA);

  async function attack(title: string, who: string, tx: () => Promise<unknown>, expected: string) {
    console.log(`\n${bold(title)}`);
    console.log(dim(`  from ${who}`));
    try {
      await tx();
      failures += 1;
      console.log(red("  ✗ ACCEPTED: the contract let this through"));
    } catch (err: any) {
      const name = err.revert?.name ?? (err.data ? registry.interface.parseError(err.data)?.name : undefined);
      const ok = name === expected;
      if (!ok) failures += 1;
      console.log(`  ${ok ? green("✓ REJECTED by the contract") : red("✗ unexpected error")}: ${name ?? err.shortMessage ?? err.message}`);
    }
  }

  const blockBefore = await ethers.provider.getBlockNumber();

  console.log(bold("Attacker:  ") + `${stranger.address}  (Hardhat account #5, not a maintainer)`);
  console.log(bold("Registry:  ") + address);

  console.log(`\n${bold("1. The hacker replaces v1.2 on the download site with a tampered copy")}`);
  const { status: tamperedStatus } = await registry.checkFile(TAMPERED);
  console.log(dim(`  genuine v1.2   ${V12}`));
  console.log(dim(`  tampered copy  ${TAMPERED}`));
  const unknown = Number(tamperedStatus) === 0;
  if (!unknown) failures += 1;
  console.log(`  ${unknown ? green("✓ CAUGHT") : red("✗ NOT CAUGHT")}: checkFile says ${VERDICT[Number(tamperedStatus)]}, nobody published this fingerprint`);

  await attack(
    "2. The hacker publishes the tampered fingerprint as v1.2",
    "the attacker",
    () => asStranger.publishRelease(1, "v1.2", TAMPERED, "deadbee", "https://evil.example/etc-club-app-v1.2.zip"),
    "NotMaintainer",
  );

  await attack(
    "3. The hacker makes himself a maintainer",
    "the attacker",
    () => asStranger.addMaintainer(1, stranger.address),
    "NotAdmin",
  );

  await attack(
    "4. The hacker revokes the genuine v1.2 so users stop trusting it",
    "the attacker",
    () => asStranger.revokeRelease(V12, "fake security alert", ethers.ZeroHash),
    "NotMaintainer",
  );

  await attack(
    "5. The hacker approves the pending v1.3",
    "the attacker",
    () => asStranger.approveRelease(V13),
    "NotMaintainer",
  );

  await attack(
    "6. Maintainer A's account is hacked: it approves its own pending v1.3",
    "maintainer A",
    () => asA.approveRelease(V13),
    "CannotApproveOwnRelease",
  );

  console.log(`\n${bold("Afterwards, the registry is unchanged")}`);
  for (const [label, hash] of [["v1.2", V12], ["v1.3", V13], ["tampered", TAMPERED]]) {
    const { status } = await registry.checkFile(hash);
    console.log(`  ${label.padEnd(9)} ${STATUS[Number(status)].padEnd(9)} → ${VERDICT[Number(status)]}`);
  }
  const blockAfter = await ethers.provider.getBlockNumber();
  const untouched = blockAfter === blockBefore;
  if (!untouched) failures += 1;
  console.log(`  ${untouched ? green("✓") : red("✗")} no new block was written (still block #${blockAfter})`);

  console.log(
    failures === 0
      ? green(bold("\nAll attacks failed. The registry held."))
      : red(bold(`\n${failures} check(s) did not go as expected.`)),
  );
  if (failures > 0) process.exitCode = 1;
}

await main();
