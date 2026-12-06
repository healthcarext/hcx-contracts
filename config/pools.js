// HCX allocation, matching healthcarext.com/tokenomics.
// share and atLaunch are in basis points (10000 = 100%). Months are 30 days.
module.exports = [
  { key: "ecosystem",    name: "Ecosystem and patient rewards",    share: 2500, atLaunch: 0,    lockMonths: 0,  releaseMonths: 60 },
  { key: "presale",      name: "Token presale",                    share: 2000, presale: true },
  { key: "liquidity",    name: "Liquidity and exchanges",          share: 1500, atLaunch: 5000, lockMonths: 0,  releaseMonths: 12 },
  { key: "team",         name: "Team and founders",                share: 1200, atLaunch: 0,    lockMonths: 12, releaseMonths: 36 },
  { key: "treasury",     name: "Development and treasury",         share: 1000, atLaunch: 500,  lockMonths: 0,  releaseMonths: 48 },
  { key: "partnerships", name: "Healthcare partnerships",          share: 800,  atLaunch: 0,    lockMonths: 6,  releaseMonths: 36 },
  { key: "private",      name: "Private round",                    share: 500,  atLaunch: 0,    lockMonths: 6,  releaseMonths: 12 },
  { key: "marketing",    name: "Marketing, community and bonuses", share: 500,  atLaunch: 2000, lockMonths: 0,  releaseMonths: 24 },
];
