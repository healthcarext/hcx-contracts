// Deploys HCX: the token, the presale claim contract and one vesting wallet per pool,
// then sends every pool its tokens. Run:  npx hardhat run scripts/deploy.js --network baseSepolia
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const pools = require("../config/pools.js");

const MONTH = 30n * 24n * 60n * 60n;

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const net = hre.network.name;
  const cfgFile = path.join(__dirname, "../config/wallets.json");
  const cfg = fs.existsSync(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, "utf8")) : {};
  const launch = BigInt(Math.floor(new Date(process.env.LAUNCH_TIME || cfg.launchTime || Date.now() + 3600e3).getTime() / 1000));
  const wallet = (k) => (cfg[k] && cfg[k].trim()) || deployer.address;
  if (net === "base") for (const p of pools) if (!p.presale && !(cfg[p.key] || "").trim()) throw new Error(`Mainnet: set the "${p.key}" wallet in config/wallets.json`);

  console.log(`Network: ${net}\nDeployer: ${deployer.address}\nLaunch time: ${new Date(Number(launch) * 1000).toISOString()}\n`);

  const token = await (await hre.ethers.getContractFactory("HCXToken")).deploy(deployer.address);
  await token.waitForDeployment();
  const supply = await token.TOTAL_SUPPLY();
  const out = { network: net, chainId: Number((await hre.ethers.provider.getNetwork()).chainId), launchTime: Number(launch), token: await token.getAddress(), pools: {} };
  console.log(`HCXToken: ${out.token}`);

  let sent = 0n;
  for (const p of pools) {
    const amount = (supply * BigInt(p.share)) / 10000n;
    if (p.presale) {
      const claim = await (await hre.ethers.getContractFactory("HCXPresaleClaim")).deploy(out.token, launch, wallet("presaleOwner"));
      await claim.waitForDeployment();
      const addr = await claim.getAddress();
      await (await token.transfer(addr, amount)).wait();
      out.pools[p.key] = { name: p.name, amount: hre.ethers.formatEther(amount), claimContract: addr };
      console.log(`${p.name}: ${hre.ethers.formatEther(amount)} HCX -> presale claim ${addr}`);
    } else {
      const now = (amount * BigInt(p.atLaunch)) / 10000n;
      const later = amount - now;
      const entry = { name: p.name, amount: hre.ethers.formatEther(amount), beneficiary: wallet(p.key), atLaunch: hre.ethers.formatEther(now) };
      if (now > 0n) await (await token.transfer(wallet(p.key), now)).wait();
      if (later > 0n) {
        const start = launch + BigInt(p.lockMonths) * MONTH;
        const v = await (await hre.ethers.getContractFactory("HCXVesting")).deploy(p.name, wallet(p.key), start, BigInt(p.releaseMonths) * MONTH);
        await v.waitForDeployment();
        entry.vestingContract = await v.getAddress();
        entry.vested = hre.ethers.formatEther(later);
        entry.releaseStarts = new Date(Number(start) * 1000).toISOString();
        entry.releaseMonths = p.releaseMonths;
        await (await token.transfer(entry.vestingContract, later)).wait();
      }
      out.pools[p.key] = entry;
      console.log(`${p.name}: ${entry.amount} HCX (${entry.atLaunch} now${entry.vestingContract ? `, ${entry.vested} vesting in ${entry.vestingContract}` : ""})`);
    }
    sent += amount;
  }
  if (sent !== supply) throw new Error("Allocation does not add up to the total supply");
  const left = await token.balanceOf(deployer.address);
  console.log(`\nAll ${hre.ethers.formatEther(supply)} HCX distributed. Left with deployer (its own pools): ${hre.ethers.formatEther(left)}`);

  fs.mkdirSync(path.join(__dirname, "../deployments"), { recursive: true });
  const file = path.join(__dirname, `../deployments/${net}.json`);
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(`Saved addresses to ${path.relative(process.cwd(), file)}`);
}

module.exports = main;
if (require.main === module) main().catch((e) => { console.error(e); process.exitCode = 1; });
