# Shardeum Prediction Market - Complete Setup Guide

This guide will help you deploy the **Veridict** prediction market blockchain and connect it to the frontend.

## Prerequisites

- MetaMask installed ([metamask.io](https://metamask.io))
- Shardeum Testnet added to MetaMask
- Testnet SHM tokens from faucet
- Node.js 18+ installed

## Step 1: Add Shardeum Testnet to MetaMask

1. Open MetaMask → Network dropdown → **"Add a custom network"**
2. Fill in:
   - **Network Name:** Shardeum EVM Testnet
   - **RPC URL:** `https://api-mezame.shardeum.org`
   - **Chain ID:** `8119`
   - **Currency Symbol:** `SHM`
   - **Block Explorer URL:** `https://explorer-mezame.shardeum.org`

## Step 2: Get Testnet SHM

1. Join Shardeum Discord: [discord.com/invite/shardeum](https://discord.com/invite/shardeum)
2. Verify in #verification 
3. Go to #evm-faucet channel
4. Send: `/faucet YOUR_METAMASK_ADDRESS`

## Step 3: Set Up Private Key

1. Open MetaMask → Account Details → **"Show Private Key"**
2. Create `.env` file in project root:

```env
PRIVATE_KEY=your_private_key_here
```

⚠️ **NEVER share or commit this file!** It's in `.gitignore`

## Step 4: Deploy Contracts

```bash
cd "c:\Users\ullas\Documents\hackathon final\Shardeum-kit"
npm install
npm run compile
npm run deploy:testnet
```

**You'll see output like:**
```
Deployment complete!
  SimpleStorage: https://explorer-mezame.shardeum.org/address/0x...
  ShardeumToken (VERI): https://explorer-mezame.shardeum.org/address/0xABC123...
  PredictionMarket: https://explorer-mezame.shardeum.org/address/0xDEF456...
```

## Step 5: Update Frontend with Contract Addresses

1. Open `frontend/app.js`
2. Find lines 10-11:
```javascript
const MARKET_ADDRESS = "0xYourPredictionMarketAddress";
const TOKEN_ADDRESS = "0xYourTokenAddressHere";
```

3. Replace with your deployed addresses:
```javascript
const MARKET_ADDRESS = "0xDEF456...";  // from PredictionMarket line
const TOKEN_ADDRESS = "0xABC123...";   // from ShardeumToken line
```

## Step 6: Test the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open: `http://localhost:3000` or `http://localhost:8000`

## Step 7: Use the App

1. **Connect Wallet** → Click "Wallet" menu → "Connect Wallet"
2. **Create Event** → "Create Predictions" → Fill in question/outcomes/time
3. **Place Bets** → "Markets" → Select event → Bet with VERI tokens
4. **Resolve Event** → Creator can resolve after resolution time
5. **Claim Reward** → Winners collect payouts
6. **View Analytics** → "Analytics" shows market volume graphs

## Troubleshooting

### "Wallet not connected"
- Switch MetaMask to Shardeum Testnet (8119)
- Make sure you have some SHM for gas

### "Contract not found"
- Verify addresses in `frontend/app.js` match deploy output
- Check addresses on explorer: `https://explorer-mezame.shardeum.org`

### "Insufficient balance"
- Get more SHM from faucet: `#evm-faucet` Discord channel

### "Transaction failed"
- Check gas price on Shardeum network
- Ensure you have VERI token allowance set for betting

## Next Steps (Optional)

- Add real price feeds (Chainlink)
- Implement automated market resolution
- Add leaderboards
- Create social features

**Good luck with your hackathon! 🚀**
