const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

const E = (n) => ethers.parseEther(String(n));
const DAY = 24 * 60 * 60;

describe("HCXToken", () => {
  it("mints exactly 10 billion HCX once, to the distributor", async () => {
    const [a] = await ethers.getSigners();
    const t = await ethers.deployContract("HCXToken", [a.address]);
    expect(await t.name()).to.equal("Health Care X");
    expect(await t.symbol()).to.equal("HCX");
    expect(await t.totalSupply()).to.equal(E(10_000_000_000));
    expect(await t.balanceOf(a.address)).to.equal(E(10_000_000_000));
  });
  it("has no mint function and no owner", async () => {
    const [a] = await ethers.getSigners();
    const t = await ethers.deployContract("HCXToken", [a.address]);
    expect(t.interface.getFunction("mint", true)).to.equal(null);
    expect(t.interface.getFunction("owner", true)).to.equal(null);
  });
  it("lets holders burn their own tokens", async () => {
    const [a] = await ethers.getSigners();
    const t = await ethers.deployContract("HCXToken", [a.address]);
    await t.burn(E(1000));
    expect(await t.totalSupply()).to.equal(E(10_000_000_000 - 1000));
  });
});

describe("HCXVesting", () => {
  it("releases nothing during the lock, then releases gradually", async () => {
    const [a, team] = await ethers.getSigners();
    const t = await ethers.deployContract("HCXToken", [a.address]);
    const now = await time.latest();
    const start = now + 360 * DAY, dur = 1080 * DAY;
    const v = await ethers.deployContract("HCXVesting", ["Team", team.address, start, dur]);
    await t.transfer(await v.getAddress(), E(1200));
    const rel = () => v["release(address)"](t.getAddress());
    await time.increaseTo(start - 10);
    expect(await v["releasable(address)"](t.getAddress())).to.equal(0n);
    await time.increaseTo(start + dur / 2);
    await rel();
    const half = await t.balanceOf(team.address);
    expect(half).to.be.closeTo(E(600), E(1));
    await time.increaseTo(start + dur + 1);
    await rel();
    expect(await t.balanceOf(team.address)).to.equal(E(1200));
  });
});

describe("HCXPresaleClaim", () => {
  async function setup() {
    const [owner, b1, b2, other] = await ethers.getSigners();
    const t = await ethers.deployContract("HCXToken", [owner.address]);
    const launch = (await time.latest()) + 10 * DAY;
    const c = await ethers.deployContract("HCXPresaleClaim", [await t.getAddress(), launch, owner.address]);
    await t.transfer(await c.getAddress(), E(1_000_000));
    await c.setAllocations([b1.address, b2.address], [E(230_000), E(100_000)]);
    return { t, c, owner, b1, b2, other, launch };
  }
  it("releases 25% at launch and 25% every 30 days", async () => {
    const { t, c, b1, launch } = await setup();
    await expect(c.connect(b1).claim()).to.be.revertedWith("Claim: nothing to claim");
    await time.increaseTo(launch);
    await c.connect(b1).claim();
    expect(await t.balanceOf(b1.address)).to.equal(E(57_500));
    await time.increaseTo(launch + 30 * DAY);
    await c.connect(b1).claim();
    expect(await t.balanceOf(b1.address)).to.equal(E(115_000));
    await time.increaseTo(launch + 200 * DAY);
    await c.connect(b1).claim();
    expect(await t.balanceOf(b1.address)).to.equal(E(230_000));
    await expect(c.connect(b1).claim()).to.be.revertedWith("Claim: nothing to claim");
  });
  it("locks allocations after launch", async () => {
    const { c, b1, launch } = await setup();
    await time.increaseTo(launch);
    await expect(c.setAllocations([b1.address], [E(1)])).to.be.revertedWith("Claim: launched, allocations locked");
  });
  it("only the owner can set allocations", async () => {
    const { c, b1, other } = await setup();
    await expect(c.connect(other).setAllocations([b1.address], [E(1)])).to.be.revertedWithCustomError(c, "OwnableUnauthorizedAccount");
  });
  it("owner cannot withdraw tokens owed to buyers, only the excess", async () => {
    const { t, c, owner } = await setup();
    await expect(c.withdrawExcess(owner.address, E(700_000))).to.be.revertedWith("Claim: would touch buyer tokens");
    await c.withdrawExcess(owner.address, E(670_000));
    expect(await t.balanceOf(await c.getAddress())).to.equal(E(330_000));
  });
  it("correcting an allocation before launch updates the total", async () => {
    const { c, b1 } = await setup();
    await c.setAllocations([b1.address], [E(200_000)]);
    expect(await c.totalAllocated()).to.equal(E(300_000));
  });
});

describe("Deploy script", () => {
  it("distributes the full supply exactly as the tokenomics", async () => {
    process.env.LAUNCH_TIME = new Date((await time.latest()) * 1000 + 7 * DAY * 1000).toISOString();
    const log = console.log; console.log = () => {};
    try { await require("../scripts/deploy.js")(); } finally { console.log = log; }
    const dep = JSON.parse(require("fs").readFileSync(__dirname + "/../deployments/hardhat.json", "utf8"));
    const t = await ethers.getContractAt("HCXToken", dep.token);
    const pools = require("../config/pools.js");
    let total = 0n;
    for (const p of pools) total += E(dep.pools[p.key].amount);
    expect(total).to.equal(E(10_000_000_000));
    expect(await t.balanceOf(dep.pools.presale.claimContract)).to.equal(E(2_000_000_000));
    expect(await t.balanceOf(dep.pools.team.vestingContract)).to.equal(E(1_200_000_000));
    expect(await t.balanceOf(dep.pools.liquidity.vestingContract)).to.equal(E(750_000_000));
    expect(dep.pools.ecosystem.vestingContract).to.match(/^0x/);
  });
});
