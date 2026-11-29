// Access-control tests (issue #15): who is allowed to call what.
// Rule 3 and the "caller is allowed?" step of the error order in docs/CONTRACT_API.md.

import { expect } from "chai";
import { ethers, networkHelpers, deployRegistryFixture, V11, V12, url } from "./helpers.js";

const ZERO = ethers.ZeroHash; // "no replacement"

describe("Access control", function () {
  // ---------- Only the admin can manage projects and maintainers ----------
  describe("admin-only functions", function () {
    it("a non-admin cannot create a project", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.connect(stranger).createProject("Evil Project")).to.be.revertedWithCustomError(
        registry,
        "NotAdmin",
      );
    });

    it("a non-admin cannot add a maintainer", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.connect(stranger).addMaintainer(1, stranger.address)).to.be.revertedWithCustomError(
        registry,
        "NotAdmin",
      );
    });

    it("a non-admin cannot remove a maintainer", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);

      // Even a maintainer is not an admin.
      await expect(
        registry.connect(maintainerA).removeMaintainer(1, maintainerB.address),
      ).to.be.revertedWithCustomError(registry, "NotAdmin");
    });
  });

  // ---------- A stranger cannot touch releases ----------
  describe("a stranger (not a maintainer)", function () {
    it("cannot publish a release", async function () {
      const { registry, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.connect(stranger).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1")))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, stranger.address);
    });

    it("cannot approve a release", async function () {
      const { registry, maintainerA, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);
      await registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"));

      await expect(registry.connect(stranger).approveRelease(V11))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, stranger.address);
    });

    it("cannot revoke a release", async function () {
      const { registry, maintainerA, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);
      await registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"));

      await expect(registry.connect(stranger).revokeRelease(V11, "I do not like it", ZERO))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, stranger.address);
    });
  });

  // ---------- The admin is not automatically a maintainer ----------
  it("the admin is not a maintainer automatically, so publishing fails", async function () {
    const { registry, admin } = await networkHelpers.loadFixture(deployRegistryFixture);

    await expect(registry.connect(admin).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1")))
      .to.be.revertedWithCustomError(registry, "NotMaintainer")
      .withArgs(1n, admin.address);
  });

  // ---------- Rule 3: a maintainer only acts on their own project ----------
  describe("rule 3: a maintainer of project 2 cannot act on project 1", function () {
    it("C cannot publish a release to project 1", async function () {
      const { registry, maintainerC } = await networkHelpers.loadFixture(deployRegistryFixture);

      await expect(registry.connect(maintainerC).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1")))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, maintainerC.address);
    });

    it("C cannot approve a release of project 1", async function () {
      const { registry, maintainerA, maintainerC } = await networkHelpers.loadFixture(deployRegistryFixture);
      await registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"));

      await expect(registry.connect(maintainerC).approveRelease(V11))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, maintainerC.address);
    });

    it("C cannot revoke a release of project 1", async function () {
      const { registry, maintainerA, maintainerC } = await networkHelpers.loadFixture(deployRegistryFixture);
      await registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"));

      await expect(registry.connect(maintainerC).revokeRelease(V11, "wrong project", ZERO))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, maintainerC.address);
    });
  });

  // ---------- Two-person approval ----------
  it("a maintainer cannot approve their own release", async function () {
    const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
    await registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"));

    await expect(registry.connect(maintainerA).approveRelease(V11)).to.be.revertedWithCustomError(
      registry,
      "CannotApproveOwnRelease",
    );
  });

  // ---------- Removing a maintainer ----------
  describe("removing a maintainer", function () {
    it("a removed maintainer can no longer approve", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"));

      await registry.removeMaintainer(1, maintainerB.address); // admin removes B

      await expect(registry.connect(maintainerB).approveRelease(V11))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, maintainerB.address);
    });

    it("a removed maintainer can no longer publish", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);

      await registry.removeMaintainer(1, maintainerA.address); // admin removes A

      await expect(registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1")))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, maintainerA.address);
    });

    it("a removed maintainer can no longer revoke", async function () {
      const { registry, maintainerA } = await networkHelpers.loadFixture(deployRegistryFixture);
      await registry.connect(maintainerA).publishRelease(1, "v1.1", V11, "3f9a2c1", url("v1.1"));

      await registry.removeMaintainer(1, maintainerA.address); // A published it, but is no longer a maintainer

      await expect(registry.connect(maintainerA).revokeRelease(V11, "too late", ZERO))
        .to.be.revertedWithCustomError(registry, "NotMaintainer")
        .withArgs(1n, maintainerA.address);
    });

    it("a release approved before the removal stays Approved", async function () {
      const { registry, maintainerA, maintainerB } = await networkHelpers.loadFixture(deployRegistryFixture);
      await registry.connect(maintainerA).publishRelease(1, "v1.2", V12, "8e41b7d", url("v1.2"));
      await registry.connect(maintainerB).approveRelease(V12);

      await registry.removeMaintainer(1, maintainerB.address);

      const release = await registry.getRelease(V12);
      expect(release.status).to.equal(2n); // 2 = Approved
      expect(release.approvedBy).to.equal(maintainerB.address); // history is kept
    });
  });

  // ---------- Reading is open to everyone ----------
  it("a stranger can use the read-only functions", async function () {
    const { registry, maintainerA, maintainerB, stranger } = await networkHelpers.loadFixture(deployRegistryFixture);
    await registry.connect(maintainerA).publishRelease(1, "v1.2", V12, "8e41b7d", url("v1.2"));
    await registry.connect(maintainerB).approveRelease(V12);

    const asStranger = registry.connect(stranger);

    const check = await asStranger.checkFile(V12);
    expect(check.status).to.equal(2n);
    expect(check.version).to.equal("v1.2");

    const release = await asStranger.getRelease(V12);
    expect(release.version).to.equal("v1.2");

    expect(await asStranger.isMaintainer(1, maintainerA.address)).to.equal(true);
    expect(await asStranger.isMaintainer(1, stranger.address)).to.equal(false);
    expect(await asStranger.projectName(1)).to.equal("ETC Club App");
  });
});
