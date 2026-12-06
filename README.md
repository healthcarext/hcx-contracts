# Health Care X (HCX) smart contracts

Token, vesting and presale claim contracts for the [Health Care X](https://www.healthcarext.com) network on **Base** (an Ethereum layer 2).

All contracts are built on [OpenZeppelin Contracts v5](https://github.com/OpenZeppelin/openzeppelin-contracts), the most widely used and audited smart contract library.

> **Status:** not yet audited. These contracts will be reviewed by an independent security firm before the HCX token launches on Base mainnet (planned for early 2028). Until then they are for testnet use and public review only.

## Contracts

| Contract | What it does |
|---|---|
| `HCXToken.sol` | The HCX token (ERC-20). **10,000,000,000 HCX** are created once at deployment. The contract has **no owner and no mint function**, so no new tokens can ever be created. Holders can burn their own tokens. Supports gasless approvals (ERC-2612 permit). |
| `HCXVesting.sol` | OpenZeppelin `VestingWallet`. Releases tokens to one beneficiary gradually, from a start date to an end date. Nothing can be taken out early, not even by the team. Used for every locked allocation. |
| `HCXPresaleClaim.sol` | Presale buyers claim their HCX here: **25% at launch, then 25% every 30 days**. Buyer allocations can only be loaded **before** launch and are locked afterwards. The owner can only withdraw tokens that are not owed to buyers. |

## Allocation

The deploy script sends every token to its pool automatically. It matches the [HCX tokenomics](https://www.healthcarext.com/tokenomics) and is set in `config/pools.js`.

| Pool | Share | HCX | At launch | Lock | Released over |
|---|---|---|---|---|---|
| Ecosystem and patient rewards | 25% | 2,500,000,000 | 0% | none | 60 months |
| Token presale | 20% | 2,000,000,000 | 25% | none | 3 months (claim contract) |
| Liquidity and exchanges | 15% | 1,500,000,000 | 50% | none | 12 months |
| Team and founders | 12% | 1,200,000,000 | 0% | 12 months | 36 months |
| Development and treasury | 10% | 1,000,000,000 | 5% | none | 48 months |
| Healthcare partnerships | 8% | 800,000,000 | 0% | 6 months | 36 months |
| Private round | 5% | 500,000,000 | 0% | 6 months | 12 months |
| Marketing, community and bonuses | 5% | 500,000,000 | 20% | none | 24 months |

A month is 30 days. Vesting releases continuously (every second), so the beneficiary can claim whatever has unlocked at any time.

## Run the tests

Requires [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npx hardhat test
```

## Deploy to Base Sepolia (free testnet)

1. **Create a fresh wallet just for deploying** in MetaMask, and copy its private key (MetaMask: account menu → Account details → Show private key). Never use a wallet that holds real funds.
2. **Get free test ETH on Base Sepolia** from a faucet, for example the Coinbase Developer Platform faucet or the Alchemy Base Sepolia faucet. About 0.05 test ETH is enough.
3. **Get a free Etherscan API key** at [etherscan.io/myapikey](https://etherscan.io/myapikey). One key works for Base. It publishes your source code on BaseScan so anyone can read it.
4. **Set up the project:**
   ```bash
   npm install
   cp .env.example .env            # then paste PRIVATE_KEY and ETHERSCAN_API_KEY into .env
   cp config/wallets.example.json config/wallets.json
   ```
   On Windows (PowerShell) use `copy` instead of `cp`.
   On testnet you can leave the wallet addresses in `config/wallets.json` empty: everything goes to your deployer wallet.
5. **Deploy:**
   ```bash
   npx hardhat run scripts/deploy.js --network baseSepolia
   ```
   The addresses are saved to `deployments/baseSepolia.json`.
6. **Publish the source code on BaseScan** (replace the address with yours from step 5):
   ```bash
   npx hardhat verify --network baseSepolia <TOKEN_ADDRESS> <DEPLOYER_ADDRESS>
   ```
7. **Add HCX to MetaMask:** switch to Base Sepolia, choose *Import tokens* and paste the token address.

## Load presale buyers

1. In the Health Care X admin panel, go to **Purchases → Export buyers (CSV)**. This lists every confirmed buyer's Base wallet and total HCX, including bonuses.
2. Run:
   ```bash
   CSV=buyers.csv npx hardhat run scripts/load-presale.js --network baseSepolia
   ```
   On Windows (PowerShell): `$env:CSV="buyers.csv"; npx hardhat run scripts/load-presale.js --network baseSepolia`
   Buyers who appear more than once are combined. This must be done **before** the launch time.

## Mainnet checklist (before launch)

- [ ] Independent security audit completed and published
- [ ] Every pool wallet in `config/wallets.json` is a **multi-signature wallet** (for example [Safe](https://safe.global)), never a single private key
- [ ] Launch time set in `config/wallets.json`
- [ ] Presale buyers loaded and checked against the admin panel totals
- [ ] All contract addresses published on healthcarext.com/transparency
- [ ] Source code verified on BaseScan

## Security

Found a problem? Please email the team (see [healthcarext.com/contact](https://www.healthcarext.com/contact)) rather than opening a public issue.

## License

MIT
