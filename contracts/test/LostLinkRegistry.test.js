const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("LostLinkRegistry", function () {
  async function deployFixture() {
    const [owner, alice, bob, finder] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("LostLinkRegistry");
    const registry = await Factory.deploy();
    await registry.waitForDeployment();
    return { registry, owner, alice, bob, finder };
  }

  const makeHash = (value) => ethers.keccak256(ethers.toUtf8Bytes(value));

  it("sets contract deployer as contractOwner", async function () {
    const { registry, owner } = await deployFixture();
    expect(await registry.contractOwner()).to.equal(owner.address);
    expect(await registry.totalItems()).to.equal(0);
  });

  it("registers an item and emits ItemRegistered", async function () {
    const { registry, alice } = await deployFixture();
    const itemHash = makeHash("macbook-pro-14-serial-hash-1");
    const refHash = makeHash("LL-2026-0001");
    const expectedId = await registry.computeItemId(alice.address, itemHash, refHash);

    await expect(registry.connect(alice).registerItem(itemHash, refHash, 0))
      .to.emit(registry, "ItemRegistered")
      .withArgs(
        expectedId,
        itemHash,
        alice.address,
        0,
        (ts) => ts > 0n
      );

    expect(await registry.totalItems()).to.equal(1);
    expect(await registry.isHashRegistered(itemHash)).to.equal(true);
    expect(await registry.verifyOwnership(expectedId, alice.address)).to.equal(true);

    const record = await registry.getItem(expectedId);
    expect(record.owner).to.equal(alice.address);
    expect(record.itemHash).to.equal(itemHash);
    expect(record.status).to.equal(0);
    expect(record.exists).to.equal(true);

    const [exists, hashMatches, recordOwner, status] = await registry.verifyItem(
      expectedId,
      itemHash
    );
    expect(exists).to.equal(true);
    expect(hashMatches).to.equal(true);
    expect(recordOwner).to.equal(alice.address);
    expect(status).to.equal(0);
  });

  it("prevents duplicate item hash registration", async function () {
    const { registry, alice, bob } = await deployFixture();
    const itemHash = makeHash("unique-item-hash");
    const refA = makeHash("LL-A");
    const refB = makeHash("LL-B");

    await registry.connect(alice).registerItem(itemHash, refA, 0);

    await expect(
      registry.connect(bob).registerItem(itemHash, refB, 0)
    ).to.be.revertedWithCustomError(registry, "HashAlreadyRegistered");
  });

  it("rejects zero hash and invalid initial status", async function () {
    const { registry, alice } = await deployFixture();
    const refHash = makeHash("LL-ZERO");

    await expect(
      registry.connect(alice).registerItem(ethers.ZeroHash, refHash, 0)
    ).to.be.revertedWithCustomError(registry, "InvalidItemHash");

    await expect(
      registry.connect(alice).registerItem(makeHash("valid"), refHash, 4)
    ).to.be.revertedWithCustomError(registry, "InvalidStatusTransition");
  });

  it("allows only item owner to update recovery status", async function () {
    const { registry, alice, bob, finder } = await deployFixture();
    const itemHash = makeHash("camera-sony-a7");
    const refHash = makeHash("LL-CAM-1");
    const itemId = await registry.computeItemId(alice.address, itemHash, refHash);

    await registry.connect(alice).registerItem(itemHash, refHash, 1); // Lost

    await expect(
      registry.connect(bob).updateRecoveryStatus(itemId, 3, finder.address)
    ).to.be.revertedWithCustomError(registry, "NotItemOwner");

    await expect(
      registry.connect(alice).updateRecoveryStatus(itemId, 3, finder.address) // RecoveryPending
    )
      .to.emit(registry, "ItemStatusUpdated")
      .withArgs(itemId, 1, 3, alice.address, finder.address, (ts) => ts > 0n);

    await registry.connect(alice).updateRecoveryStatus(itemId, 4, finder.address); // Recovered
    const record = await registry.getItem(itemId);
    expect(record.status).to.equal(4);
    expect(record.finder).to.equal(finder.address);

    // Cannot move directly back to RecoveryPending from Recovered
    await expect(
      registry.connect(alice).updateRecoveryStatus(itemId, 3, finder.address)
    ).to.be.revertedWithCustomError(registry, "ItemAlreadyRecovered");

    // Can re-report as Lost if lost again
    await registry.connect(alice).updateRecoveryStatus(itemId, 1, ethers.ZeroAddress);
    const updated = await registry.getItem(itemId);
    expect(updated.status).to.equal(1);
    expect(updated.finder).to.equal(ethers.ZeroAddress);
  });

  it("supports item ownership transfer and rejects unauthorized transfer", async function () {
    const { registry, alice, bob } = await deployFixture();
    const itemHash = makeHash("wallet-ledger-hash");
    const refHash = makeHash("LL-W-1");
    const itemId = await registry.computeItemId(alice.address, itemHash, refHash);

    await registry.connect(alice).registerItem(itemHash, refHash, 0);

    await expect(
      registry.connect(bob).transferItemOwnership(itemId, bob.address)
    ).to.be.revertedWithCustomError(registry, "NotItemOwner");

    await expect(
      registry.connect(alice).transferItemOwnership(itemId, bob.address)
    )
      .to.emit(registry, "ItemOwnershipTransferred")
      .withArgs(itemId, alice.address, bob.address, (ts) => ts > 0n);

    expect(await registry.verifyOwnership(itemId, bob.address)).to.equal(true);
    expect(await registry.verifyOwnership(itemId, alice.address)).to.equal(false);
  });

  it("returns false for non-existent item verification and honors pause", async function () {
    const { registry, owner, alice } = await deployFixture();
    const fakeId = makeHash("non-existent");
    const [exists, hashMatches] = await registry.verifyItem(fakeId, makeHash("x"));
    expect(exists).to.equal(false);
    expect(hashMatches).to.equal(false);

    await expect(
      registry.connect(alice).setPaused(true)
    ).to.be.revertedWithCustomError(registry, "NotContractOwner");

    await registry.connect(owner).setPaused(true);
    await expect(
      registry.connect(alice).registerItem(makeHash("paused-item"), makeHash("ref"), 0)
    ).to.be.revertedWithCustomError(registry, "ContractPaused");
  });

  it("tracks items per owner", async function () {
    const { registry, alice } = await deployFixture();
    const id1 = await registry.computeItemId(alice.address, makeHash("i1"), makeHash("r1"));
    const id2 = await registry.computeItemId(alice.address, makeHash("i2"), makeHash("r2"));

    await registry.connect(alice).registerItem(makeHash("i1"), makeHash("r1"), 0);
    await registry.connect(alice).registerItem(makeHash("i2"), makeHash("r2"), 1);

    const list = await registry.getItemsByOwner(alice.address);
    expect(list).to.deep.equal([id1, id2]);
  });
});
