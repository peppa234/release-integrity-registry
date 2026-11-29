// The demo files (shared/demo-files) must match the fingerprints in the mock data
// (shared/mock/registry.mock.json), which the website uses. If someone edits a demo
// file, even by adding a newline, these tests fail before the demo does.

import { expect } from "chai";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type DemoFile, demoFingerprint, expectedDemoFingerprint } from "../scripts/lib.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const mock = JSON.parse(readFileSync(path.resolve(here, "../../shared/mock/registry.mock.json"), "utf8"));

describe("Demo files", function () {
  const names: DemoFile[] = ["v1.1", "v1.2", "v1.3", "v1.2-tampered"];

  for (const name of names) {
    it(`the SHA-256 of the ${name} demo file is the fingerprint in the mock data`, function () {
      expect(demoFingerprint(name)).to.equal(expectedDemoFingerprint(name));
    });
  }

  it("v1.1, v1.2 and v1.3 are the mock's Revoked, Approved and Proposed releases", function () {
    const statusOf = (name: DemoFile) =>
      mock.releases.find((r: { fileHash: string }) => r.fileHash === demoFingerprint(name))?.status;

    expect(statusOf("v1.1")).to.equal(3); // Revoked
    expect(statusOf("v1.2")).to.equal(2); // Approved
    expect(statusOf("v1.3")).to.equal(1); // Proposed
  });

  it("the tampered copy is not a registered release", function () {
    const tampered = demoFingerprint("v1.2-tampered");

    expect(mock.releases.some((r: { fileHash: string }) => r.fileHash === tampered)).to.equal(false);
  });
});
