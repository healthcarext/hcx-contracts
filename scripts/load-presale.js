// Loads presale buyers into the claim contract, before launch.
// Input: a CSV exported from the admin panel (Purchases > Export buyers), columns: wallet,hcx
// Run:  CSV=buyers.csv npx hardhat run scripts/load-presale.js --network baseSepolia
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const net = hre.network.name;
  const dep = JSON.parse(fs.readFileSync(path.join(__dirname, `../deployments/${net}.json`), "utf8"));
  const csv = process.env.CSV || "buyers.csv";
  const rows = fs.readFileSync(csv, "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(",").map((s) => s.trim())).filter((r) => r[0]);
  const totals = new Map();
  for (const [w, hcx] of rows) {
    if (!hre.ethers.isAddress(w)) throw new Error(`Not a valid address: ${w}`);
    const a = hre.ethers.getAddress(w);
    totals.set(a, (totals.get(a) || 0n) + hre.ethers.parseEther(hcx));
  }
  const claim = await hre.ethers.getContractAt("HCXPresaleClaim", dep.pools.presale.claimContract);
  const entries = [...totals.entries()];
  let sum = 0n;
  for (let i = 0; i < entries.length; i += 150) {
    const batch = entries.slice(i, i + 150);
    await (await claim.setAllocations(batch.map((e) => e[0]), batch.map((e) => e[1]))).wait();
    batch.forEach((e) => (sum += e[1]));
    console.log(`Loaded buyers ${i + 1} to ${i + batch.length}`);
  }
  console.log(`Done: ${entries.length} buyers, ${hre.ethers.formatEther(sum)} HCX allocated.`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
