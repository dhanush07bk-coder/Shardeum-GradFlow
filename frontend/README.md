# GradFlow Frontend (React + Vite)

Decentralized Web3 Campus Finance & University Token Ecosystem on **Shardeum EVM**.

## Running Locally

```bash
# From repository root:
npm install
npm --prefix frontend install

# 1. Compile and test contracts
npm run compile
npm test

# 2. Deploy GradFlow contracts (Shardeum Testnet or Localhost)
npm run deploy:gradflow
# Or for local Hardhat node:
# npm run node (in terminal 1)
# npm run deploy:gradflow:local (in terminal 2)

# 3. Start backend metadata API (optional, for off-chain profiles & university applications)
npm run backend

# 4. Start frontend dev server
npm run frontend
```

Open `http://localhost:5173` in a browser with MetaMask installed.
