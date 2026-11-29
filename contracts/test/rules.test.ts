// Rule tests (issue #16): one group per rule of docs/CONTRACT_API.md (rules 1-11),
// plus the "Error order" section. The rule number is in every test name.

import { expect } from "chai";
import { ethers, networkHelpers, deployRegistryFixture, fingerprint, V11, V12, V13, url } from "./helpers.js";

const ZERO = ethers.ZeroHash; // 0x000...000 = "no replacement" / invalid fingerprint

// Type of the registry returned by the fixture (it can be connected to any signer).
type Registry = Awaited<ReturnType<typeof deployRegistryFixture>>["registry"];

/** Publishes a release to project 1 with the given (already connected) registry. */
function publish(r: Registry, version: string, hash: string, projectId = 1) {
  return r.publishRelease(projectId, version, hash, "3f9a2c1", url(version));
}

describe("Release rules", function () {
  // ---------- Rule 1 ----------
  describe("rule 1: the admin is the deployer", function () {
    it("rule 1: admin() is the account that deployed the contract", async function () {
      const { registry, admin } = await networkHelpers.loadFixture(deployRegistryFixture);

      expect(await registry.admin()).to.equal(admin.address);
    });
  });

  // ---------- Rule 2 ----------
  describe("rule 2: project ids start at 1", function () {
    it("rule 2: the first project gets id 1", async function () {
      const registry = await ethers.deployContract("ReleaseRegistry"); // brand new, no projects
      // staticCall = "what would this return?" without sending a transaction.
      expect(await registry.createProject.staticCall("First")).to.equal(1n);
    });

    it("rule 2: the second project gets id 2 and projectCount matches", async function () {
      const { registry } = await networkHelpers.loadFixture(deployRegistryFixture);

      // The fixture created "ETC Club App" (1) and "Other App" (2).
      expect(await registry.projectName(1)).to.equal("ETC Club App");
      expect(await registry.projectName(2)).to.equal("Other App");
      expect(await registry.projectCount()).to.equal(2n);
    });

    it("rule 2: id 0 means no project", async function () {
      const { registry } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.projectName(0)).to.be.revertedWithCustomError(registry, "ProjectNotFound").withArgs(0n);
    });

    it("rule 2: createProject emits ProjectCreated with the new id and name", async function () {
      const { registry } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.createProject("Third App")).to.emit(registry, "ProjectCreated").withArgs(3n, "Third App");
    });
  });

  // ---------- Rule 4 ----------
  describe("rule 4: publishRelease creates a Proposed release", function () {
    it("rule 4: a published release is Proposed and all its fields are correct", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
      await registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"));

      const release = await registry.getRelease(V11);
      expect(release.projectId).to.equal(1n);
      expect(release.version).to.equal("v1.1");
      expect(release.fileHash).to.equal(V11);
      expect(release.gitCommit).to.equal("3f9a2c1");
      expect(release.downloadUrl).to.equal(url("v1.1"));
      expect(release.proposedBy).to.equal(maintainerA.address);
      expect(release.approvedBy).to.equal(ethers.ZeroAddress); // nobody approved yet
      expect(release.status).to.equal(1n); // 1 = Proposed
      expect(release.publishedAt).to.be.greaterThan(0n);
      expect(release.revokeReason).to.equal("");
      expect(release.replacementHash).to.equal(ZERO);
    });

    it("rule 4: the same fingerprint cannot be published twice", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);

      await expect(publish(registry.connect(maintainerA), "v1.1-again", V11))
        .to.be.revertedWithCustomError(registry, "DuplicateFingerprint")
        .withArgs(V11);
    });

    it("rule 4: a maintainer of another project cannot reuse a registered fingerprint either", async function () {
      const { registry, maintainerA, maintainerC } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);

      // C is a real maintainer of project 2, but the fingerprint is taken globally.
      await expect(publish(registry.connect(maintainerC), "v1.1", V11, 2))
        .to.be.revertedWithCustomError(registry, "DuplicateFingerprint")
        .withArgs(V11);
    });

    it("rule 4: publishRelease emits ReleaseProposed", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(publish(registry.connect(maintainerA), "v1.1", V11))
        .to.emit(registry, "ReleaseProposed")
        .withArgs(1n, V11, "v1.1", maintainerA.address);
    });
  });

  // ---------- Rule 5 ----------
  describe("rule 5: approveRelease", function () {
    it("rule 5: approving sets the status to Approved and records approvedBy", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);

      await registry.connect(maintainerB).approveRelease(V11);

      const release = await registry.getRelease(V11);
      expect(release.status).to.equal(2n); // 2 = Approved
      expect(release.approvedBy).to.equal(maintainerB.address);
    });

    it("rule 5: approveRelease emits ReleaseApproved", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);

      await expect(registry.connect(maintainerB).approveRelease(V11))
        .to.emit(registry, "ReleaseApproved")
        .withArgs(1n, V11, maintainerB.address);
    });

    it("rule 5: approving an already Approved release gives NotProposed", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      await registry.connect(maintainerB).approveRelease(V11);

      await expect(registry.connect(maintainerB).approveRelease(V11))
        .to.be.revertedWithCustomError(registry, "NotProposed")
        .withArgs(V11);
    });

    it("rule 5: approving a Revoked release gives NotProposed", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      await registry.connect(maintainerA).revokeRelease(V11, "Security bug", ZERO);

      await expect(registry.connect(maintainerB).approveRelease(V11))
        .to.be.revertedWithCustomError(registry, "NotProposed")
        .withArgs(V11);
    });

    it("rule 5: approving an unknown fingerprint gives ReleaseNotFound", async function () {
      const { registry, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.connect(maintainerB).approveRelease(V13))
        .to.be.revertedWithCustomError(registry, "ReleaseNotFound")
        .withArgs(V13);
    });
  });

  // ---------- Rule 6 ----------
  describe("rule 6: revokeRelease", function () {
    it("rule 6: a Proposed release can be revoked", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);

      await registry.connect(maintainerA).revokeRelease(V11, "Wrong file", ZERO);

      const release = await registry.getRelease(V11);
      expect(release.status).to.equal(3n); // 3 = Revoked
      expect(release.revokeReason).to.equal("Wrong file");
    });

    it("rule 6: an Approved release can be revoked", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      await registry.connect(maintainerB).approveRelease(V11);

      await registry.connect(maintainerA).revokeRelease(V11, "Security bug", ZERO);

      expect((await registry.getRelease(V11)).status).to.equal(3n);
    });

    it("rule 6: cannot revoke twice", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      await registry.connect(maintainerA).revokeRelease(V11, "Security bug", ZERO);

      await expect(registry.connect(maintainerA).revokeRelease(V11, "again", ZERO))
        .to.be.revertedWithCustomError(registry, "AlreadyRevoked")
        .withArgs(V11);
    });

    it("rule 6: a zero replacement is accepted and means none", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);

      await registry.connect(maintainerA).revokeRelease(V11, "Security bug", ZERO);

      expect((await registry.getRelease(V11)).replacementHash).to.equal(ZERO);
    });

    it("rule 6: a valid replacement (Approved, same project) is stored", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      await publish(registry.connect(maintainerA), "v1.2", V12);
      await registry.connect(maintainerB).approveRelease(V12);

      await registry.connect(maintainerA).revokeRelease(V11, "Security bug", V12);

      const check = await registry.checkFile(V11);
      expect(check.status).to.equal(3n);
      expect(check.replacementHash).to.equal(V12);
    });

    it("rule 6: a Proposed replacement gives ReplacementNotApproved", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      await publish(registry.connect(maintainerA), "v1.3", V13); // still Proposed

      await expect(registry.connect(maintainerA).revokeRelease(V11, "Security bug", V13))
        .to.be.revertedWithCustomError(registry, "ReplacementNotApproved")
        .withArgs(V13);
    });

    it("rule 6: an Approved replacement from another project gives ReplacementNotApproved", async function () {
      const { registry, admin, maintainerA, maintainerC, stranger } =
        await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);

      // Project 2 needs two maintainers to get an Approved release: C proposes, the stranger approves.
      const otherHash = fingerprint("other app v1.0");
      await registry.connect(admin).addMaintainer(2, stranger.address);
      await publish(registry.connect(maintainerC), "v1.0", otherHash, 2);
      await registry.connect(stranger).approveRelease(otherHash);

      await expect(registry.connect(maintainerA).revokeRelease(V11, "Security bug", otherHash))
        .to.be.revertedWithCustomError(registry, "ReplacementNotApproved")
        .withArgs(otherHash);
    });

    it("rule 6: a release cannot be its own replacement, even when it is Approved", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      // Approved, so the only thing wrong is that the replacement is the release itself.
      await registry.connect(maintainerB).approveRelease(V11);

      await expect(registry.connect(maintainerA).revokeRelease(V11, "Security bug", V11))
        .to.be.revertedWithCustomError(registry, "ReplacementNotApproved")
        .withArgs(V11);
    });

    it("rule 6: an unknown replacement gives ReplacementNotApproved", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);

      await expect(registry.connect(maintainerA).revokeRelease(V11, "Security bug", V13))
        .to.be.revertedWithCustomError(registry, "ReplacementNotApproved")
        .withArgs(V13);
    });

    it("rule 6: revokeRelease emits ReleaseRevoked with the reason and replacement", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      await publish(registry.connect(maintainerA), "v1.2", V12);
      await registry.connect(maintainerB).approveRelease(V12);

      await expect(registry.connect(maintainerA).revokeRelease(V11, "Security bug", V12))
        .to.emit(registry, "ReleaseRevoked")
        .withArgs(1n, V11, "Security bug", V12, maintainerA.address);
    });
  });

  // ---------- Rule 7 ----------
  describe("rule 7: checkFile never fails", function () {
    it("rule 7: checkFile of an unknown fingerprint returns None without reverting", async function () {
      const { registry } = await networkHelpers.loadFixture(deployRegistryFixture);

      const result = await registry.checkFile(V13);

      expect(result.status).to.equal(0n); // 0 = None
      expect(result.projectId).to.equal(0n);
      expect(result.version).to.equal("");
      expect(result.replacementHash).to.equal(ZERO);
    });
  });

  // ---------- Rule 8 ----------
  describe("rule 8: getRelease fails on unknown fingerprints", function () {
    it("rule 8: getRelease of an unknown fingerprint gives ReleaseNotFound", async function () {
      const { registry } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.getRelease(V13)).to.be.revertedWithCustomError(registry, "ReleaseNotFound").withArgs(V13);
    });
  });

  // ---------- Rule 9 ----------
  describe("rule 9: projectName fails on unknown ids", function () {
    it("rule 9: projectName(99) gives ProjectNotFound", async function () {
      const { registry } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.projectName(99)).to.be.revertedWithCustomError(registry, "ProjectNotFound").withArgs(99n);
    });
  });

  // ---------- Rule 10 ----------
  describe("rule 10: adding or removing maintainers twice does nothing", function () {
    it("rule 10: adding an existing maintainer emits no event and does not revert", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.addMaintainer(1, maintainerA.address)).not.to.emit(registry, "MaintainerAdded");

      expect(await registry.isMaintainer(1, maintainerA.address)).to.equal(true);
    });

    it("rule 10: removing a non-maintainer emits no event and does not revert", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.removeMaintainer(1, stranger.address)).not.to.emit(registry, "MaintainerRemoved");

      expect(await registry.isMaintainer(1, stranger.address)).to.equal(false);
    });

    it("rule 10: adding a new maintainer emits MaintainerAdded", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.addMaintainer(1, stranger.address))
        .to.emit(registry, "MaintainerAdded")
        .withArgs(1n, stranger.address);

      expect(await registry.isMaintainer(1, stranger.address)).to.equal(true);
    });

    it("rule 10: removing a real maintainer emits MaintainerRemoved", async function () {
      const { registry, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.removeMaintainer(1, maintainerB.address))
        .to.emit(registry, "MaintainerRemoved")
        .withArgs(1n, maintainerB.address);

      expect(await registry.isMaintainer(1, maintainerB.address)).to.equal(false);
    });

    it("rule 10: addMaintainer on an unknown project gives ProjectNotFound", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.addMaintainer(99, stranger.address))
        .to.be.revertedWithCustomError(registry, "ProjectNotFound")
        .withArgs(99n);
    });

    it("rule 10: removeMaintainer on an unknown project gives ProjectNotFound", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.removeMaintainer(99, stranger.address))
        .to.be.revertedWithCustomError(registry, "ProjectNotFound")
        .withArgs(99n);
    });
  });

  // ---------- Rule 11 ----------
  describe("rule 11: the zero fingerprint is invalid", function () {
    it("rule 11: publishing the zero fingerprint gives InvalidFingerprint", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(publish(registry.connect(maintainerA), "v0", ZERO)).to.be.revertedWithCustomError(
        registry,
        "InvalidFingerprint",
      );
    });
  });

  // ---------- Error order ----------
  // When several things are wrong at once: 0 input, 1 exists, 2 caller allowed, 3 state.
  describe("error order: the first problem in the list is reported", function () {
    it("error order: the proposer approving their own Approved release gets CannotApproveOwnRelease, not NotProposed", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await publish(registry.connect(maintainerA), "v1.1", V11);
      await registry.connect(maintainerB).approveRelease(V11); // now Approved (state is wrong for approving)

      // "Caller allowed?" (step 2) comes before "state right?" (step 3).
      await expect(registry.connect(maintainerA).approveRelease(V11)).to.be.revertedWithCustomError(
        registry,
        "CannotApproveOwnRelease",
      );
    });

    it("error order: publishing the zero fingerprint to an unknown project gets InvalidFingerprint", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);

      // Input check (step 0) comes before "does the project exist?" (step 1).
      await expect(publish(registry.connect(maintainerA), "v0", ZERO, 99)).to.be.revertedWithCustomError(
        registry,
        "InvalidFingerprint",
      );
    });

    it("error order: a stranger publishing to an unknown project gets ProjectNotFound", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      // "Exists?" (step 1) comes before "caller allowed?" (step 2).
      await expect(publish(registry.connect(stranger), "v1.1", V11, 99))
        .to.be.revertedWithCustomError(registry, "ProjectNotFound")
        .withArgs(99n);
    });

    it("error order: a non-admin adding a maintainer to an unknown project gets ProjectNotFound", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      // "Exists?" (step 1) comes before "caller allowed?" (step 2), so not NotAdmin.
      await expect(registry.connect(stranger).addMaintainer(99, stranger.address))
        .to.be.revertedWithCustomError(registry, "ProjectNotFound")
        .withArgs(99n);
    });

    it("error order: a non-admin removing a maintainer from an unknown project gets ProjectNotFound", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.connect(stranger).removeMaintainer(99, stranger.address))
        .to.be.revertedWithCustomError(registry, "ProjectNotFound")
        .withArgs(99n);
    });

    it("error order: a stranger approving an unknown fingerprint gets ReleaseNotFound", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.connect(stranger).approveRelease(V13))
        .to.be.revertedWithCustomError(registry, "ReleaseNotFound")
        .withArgs(V13);
    });
  });
});
