# GradFlow — Powering the Future of Campus Finance

GradFlow is a decentralized Web3 wallet, university token launchpad, and campus rewards ecosystem built on **Shardeum EVM** using the `Shardeum-kit` Hardhat and MetaMask foundation.

## Architecture

- **Smart Contracts (`contracts/`)**
  - `GradFlowToken.sol`: Native ERC-20 (`GFT`, initial supply `1,000,000 GFT`) with OpenZeppelin `AccessControl` (`MINTER_ROLE`) and `ERC20Burnable`.
  - `UniversityTokenFactory.sol`: Platform registry & factory enforcing Platform Administrator (`DEFAULT_ADMIN_ROLE`) approval for universities and University Administrators.
  - `UniversityToken.sol`: Dedicated ERC-20 contract deployed per university with launchpad pool (`buyTokens`), direct admin distribution (`distribute`, `batchDistribute`), holder tracking, and proceeds withdrawal.
  - `RewardDistribution.sol`: On-chain GFT distribution (`distributeReward`) and escrowed reward campaigns (`createRewardCampaign`, `setEligibleStudents`, `claimCampaignReward`, `awardCampaignReward`, `closeCampaign`).
  - `WrappedBTCAsset.sol`: `sWBTC` (8 decimals), clearly labeled as an ERC-20 wrapped representation on Shardeum EVM—not native Bitcoin.
  - Starter-kit contracts (`SimpleStorage.sol`, `ShardeumToken.sol`, `PredictionMarket.sol`) remain preserved.
- **Off-Chain Metadata API (`backend/`)**
  - Node.js + Express (`backend/server.js`) storing only off-chain profiles, university admin applications, extended token metadata, and off-chain activity logs (`backend/data/db.json`) with EIP-191 wallet signature verification.
- **Frontend (`frontend/`)**
  - React + Vite + Ethers v6 application featuring MetaMask connectivity, Shardeum Testnet (`8119`) / Mainnet (`8118`) / Localhost (`31337`) support, 15+ screens across Student, University Admin, and Platform Admin workflows, QR codes, and on-chain SVG portfolio/activity charts.

## Quick Start

### 1. Install Dependencies
```bash
npm install
npm --prefix frontend install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Add your MetaMask private key to PRIVATE_KEY in .env (never commit .env)
```

### 3. Compile & Test Contracts + Backend API
```bash
npm run compile
npm test
```

### 4. Deploy GradFlow Contracts
To deploy to **Shardeum Testnet (Mezame, Chain ID 8119)**:
```bash
npm run deploy:gradflow
```
Or to deploy to a **local Hardhat node**:
```bash
# Terminal 1
npm run node
# Terminal 2
npm run deploy:gradflow:local
```
`scripts/deploy-gradflow.js` automatically exports deployed addresses and ABIs to `frontend/src/contracts/deployments.json` and `frontend/src/contracts/abis/`.

### 5. Run Metadata API & Frontend
```bash
# Terminal A — Off-chain Metadata API (http://localhost:4000)
npm run backend

# Terminal B — React + Vite Frontend (http://localhost:5173)
npm run frontend
```
