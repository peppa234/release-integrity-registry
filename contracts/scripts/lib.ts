// Shared helpers for the scripts (smoke, seed, attack) and the tests.
// Each helper lives only here: import it instead of copying it.
//
// No `hardhat` import on purpose: the caller passes its own `ethers` / contract,
// so this file can be imported from anywhere without opening a network connection.

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
export const DEPLOYMENTS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../shared/deployments");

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
