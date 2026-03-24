# Veridict - Blockchain Prediction Market

## 🚀 What's Ready

✅ **Smart Contracts (Solidity)**
- `PredictionMarket.sol` - Core prediction logic with ERC-20 token support
- `ShardeumToken.sol` - Demo token (VERI) for betting
- All contracts compiled and ready to deploy

✅ **Frontend (HTML/JavaScript)**
- Beautiful dark-themed UI with gradient backgrounds
- Real-time glow effects on buttons and interactions
- Sidebar navigation with 9 menu sections
- Interactive AI chatbot for user guidance
- Multi-section layout: Markets, Create, Wallet, Portfolio, Analytics, History, Resolution, Profile, Settings

✅ **Backend Scripts**
- Automatic token minting and distribution on deploy
- Contract funding for demo operations
- Full event lifecycle management

## 📋 What You Need to Do

### Step 1: Create `.env` File
```bash
cp .env.example .env
# Edit .env and add:
PRIVATE_KEY=0x...your_private_key_from_metamask...
```

### Step 2: Deploy Contracts
```bash
npm install
npm run compile
npm run deploy:testnet
```

**Output will show 3 contract addresses:**
```
SimpleStorage: 0x...
ShardeumToken (VERI): 0xABC123...
PredictionMarket: 0xDEF456...
```

### Step 3: Update Frontend
Edit `frontend/app.js` lines 11-12:
```javascript
const MARKET_ADDRESS = "0xDEF456...";  // PredictionMarket from step 2
const TOKEN_ADDRESS = "0xABC123...";   // ShardeumToken from step 2
```

### Step 4: Launch Frontend
```bash
cd frontend
npm install
npm run dev
# Open http://localhost:3000 or http://localhost:8000
```

### Step 5: Test in Browser
1. Click "Wallet" → "Connect Wallet"
2. Switch MetaMask to Shardeum Testnet (8119)
3. Get SHM tokens from Discord faucet
4. Create events, place bets, resolve outcomes

## 📚 File Structure

```
Shardeum-kit/
├── contracts/
│   ├── SimpleStorage.sol
│   ├── ShardeumToken.sol          # Demo token
│   └── PredictionMarket.sol       # Core market contract
├── scripts/
│   └── deploy.js                  # Deployment script
├── frontend/
│   ├── index.html                 # Main UI
│   ├── app.js                     # Blockchain integration
│   ├── package.json
│   └── README.md
├── hardhat.config.js              # Hardhat config
├── package.json
├── SETUP.md                        # Detailed setup guide
└── deploy.bat / deploy.sh         # Helper scripts
```

## 🔑 Key Contracts

### PredictionMarket.sol
- `createEvent(string, uint256, string[])` - Create prediction event
- `placeBet(uint256, uint256, uint256)` - Bet on outcome with VERI tokens
- `resolveEvent(uint256, uint256)` - Set winning outcome
- `claimReward(uint256)` - Claim proportional reward from pool

### ShardeumToken.sol
- ERC-20 token named "Veridict Demo Token" (VERI)
- Used for betting and rewards
- Automatically minted and distributed on deployment

## 🌐 Shardeum Network Details

- **Testnet RPC:** https://api-mezame.shardeum.org
- **Chain ID:** 8119
- **Explorer:** https://explorer-mezame.shardeum.org
- **Faucet Discord:** [discord.com/invite/shardeum](https://discord.com/invite/shardeum)

## 🎯 Frontend Features

### Sections
- **Markets** - View all active/resolved prediction events
- **Create Predictions** - Create new events with multiple outcomes
- **Wallet** - Connect MetaMask and manage balance
- **Portfolio** - Set username and risk preferences
- **Analytics** - Visual graphs of market volume
- **History** - Transaction and event history
- **Resolution** - Manage event outcomes (creator only)
- **Profile** - User profile and bio
- **Settings** - Notification preferences

### Interactive Elements
- Glowing buttons with smooth hover effects
- Animated menu transitions
- Real-time event loading
- Live analytics bar charts
- Integrated AI chatbot (keyword-based)

## 🚨 Important Notes

⚠️ **Never commit `.env` file** - It contains your private key!

⚠️ **Update contract addresses** - Frontend won't work without proper addresses

⚠️ **Switch to Testnet** - MetaMask must be on Shardeum (8119)

⚠️ **Get testnet tokens** - Use Discord faucet for SHM gas fees

## 📖 Additional Resources

- [Shardeum Docs](https://docs.shardeum.org)
- [Hardhat Docs](https://hardhat.org/docs)
- [Ethers.js](https://docs.ethers.org)
- [Solidity Docs](https://docs.soliditylang.org)

## ✨ Next Steps (Optional)

- Add Chainlink price feeds for real-world events
- Implement Oracle-based automatic resolution
- Add leaderboards and achievements
- Create NFT badges for top predictors
- Integrate IPFS for event metadata

---

**Good luck with your hackathon! 🎉**

For detailed setup instructions, see [SETUP.md](./SETUP.md)
