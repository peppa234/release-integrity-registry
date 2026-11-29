// Shared helpers for the scripts (smoke, seed, attack) and the tests.
// Each helper lives only here: import it instead of copying it.
//
// No `hardhat` import on purpose: the caller passes its own `ethers` / contract,
// so this file can be imported from anywhere without opening a network connection.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** The contract's Status enum, by number: STATUS[Number(status)]. ethers returns status as a BigInt. */
export const STATUS = ["None", "Proposed", "Approved", "Revoked"] as const;

/** What the Check page and the CLI show for each status (docs/CONTRACT_API.md, section c). */
export const VERDICT = ["UNKNOWN", "UNKNOWN", "GENUINE", "REVOKED"] as const;

/** SHA-256 of a text or file contents, as a bytes32 fingerprint ("0x" + 64 lowercase hex). */
export function fingerprint(data: string | Uint8Array): string {
  return "0x" + createHash("sha256").update(data).digest("hex");
}

/** A fake download link for a version of the demo app, e.g. url("v1.1"). */
export function url(version: string): string {
  return `https://example.com/etc-club-app/${version}.zip`;
}

/** shared/demo-files: the real files of the demo story (v1.1, v1.2, v1.3 and a tampered v1.2). */
export const DEMO_FILES_DIR = path.join(ROOT, "shared/demo-files");

/** The demo files listed in shared/mock/registry.mock.json ("demoFiles"), by name: "v1.1", "v1.2-tampered"… */
export type DemoFile = "v1.1" | "v1.2" | "v1.3" | "v1.2-tampered";
const demoFiles: Record<DemoFile, { file: string; fileHash: string }> = JSON.parse(
  readFileSync(path.join(ROOT, "shared/mock/registry.mock.json"), "utf8"),
).demoFiles;

/** Path of a demo file, e.g. demoFilePath("v1.2-tampered"). */
export function demoFilePath(name: DemoFile): string {
  return path.join(DEMO_FILES_DIR, demoFiles[name].file);
}

/** Fingerprint of a demo file, computed from the file itself (never copied by hand). */
export function demoFingerprint(name: DemoFile): string {
  return fingerprint(readFileSync(demoFilePath(name)));
}

/** The fingerprint the mock data expects for a demo file (the test checks both agree). */
export function expectedDemoFingerprint(name: DemoFile): string {
  return demoFiles[name].fileHash;
}

/** Minimal shape of an ethers contract, enough to decode its custom errors. */
type WithInterface = { interface: { parseError(data: string): { name: string } | null } };

/**
 * Name of the contract error that made a transaction fail, e.g. "NotMaintainer", or undefined.
 * - ethers against a node / MetaMask: the decoded error is in err.revert.name.
 * - Hardhat's in-process network: err.data holds the raw revert data, decoded with the ABI.
 */
export function errorName(err: unknown, contract: WithInterface): string | undefined {
  const e = err as { revert?: { name?: string }; data?: unknown };
  if (e?.revert?.name) return e.revert.name;
  if (typeof e?.data === "string" && e.data.startsWith("0x")) {
    try {
      return contract.interface.parseError(e.data)?.name;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** shared/deployments/: deploy.ts writes one <network>.json file here. */
export const DEPLOYMENTS_DIR = path.join(ROOT, "shared/deployments");

/** shared/deployments/localhost.json, written by `npm run deploy:local`. */
export const DEPLOYMENT_FILE = path.join(DEPLOYMENTS_DIR, "localhost.json");

/**
 * Address of the contract deployed by `npm run deploy:local`, after checking that it is
 * really there. Prints what to do and returns null when it is not.
 */
export async function deployedAddress(provider: { getCode(address: string): Promise<string> }): Promise<string | null> {
  let address: string;
  try {
    address = JSON.parse(await readFile(DEPLOYMENT_FILE, "utf8")).address;
  } catch {
    console.log("Run npm run deploy:local first");
    return null;
  }
  // A restarted node forgets everything, so the saved address may point to nothing.
  if ((await provider.getCode(address)) === "0x") {
    console.log(`No contract at ${address}. The node was restarted, so run npm run deploy:local again.`);
    return null;
  }
  return address;
}
