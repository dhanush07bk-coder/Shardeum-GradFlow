# Shardeum Prediction Market Frontend

A decentralized prediction market platform built on Shardeum blockchain.

## Features

- **Create Prediction Events**: Users can create prediction events with multiple outcomes
- **Place Bets**: Participate in active prediction events by betting on outcomes
- **Resolve Events**: Event creators can resolve events with the correct outcome
- **Claim Rewards**: Winners can claim their rewards automatically
- **Wallet Integration**: Connect with MetaMask or other Web3 wallets

## Setup

1. **Install Dependencies** (optional): `npm install` for development server
2. **Deploy Smart Contract**: Deploy the prediction market contract to Shardeum testnet
3. **Update Contract Details**: In `app.js`, update `CONTRACT_ADDRESS` and `CONTRACT_ABI` with your deployed contract details
4. **Run Development Server** (optional): `npm run dev` or `npm start`
5. **Open in Browser**: Open `index.html` in a Web3-enabled browser (Chrome with MetaMask recommended)

## Usage

1. **Connect Wallet**: Click "Connect Wallet" to connect your Web3 wallet
2. **Create Event**:
   - Enter the prediction question
   - Set resolution time
   - Add possible outcomes
   - Click "Create Event"
3. **Place Bets**:
   - Select an active event
   - Choose your predicted outcome
   - Enter bet amount in ETH
   - Click "Place Bet"
4. **Resolve Events** (Creators only):
   - After resolution time, select the winning outcome
   - Click "Resolve Event"
5. **Claim Rewards**:
   - For resolved events you bet on, click "Claim Reward"

## Smart Contract Interface

The frontend expects the following contract functions:

```solidity
function createEvent(string question, uint256 resolutionTime, string[] outcomes) external payable
function placeBet(uint256 eventId, uint256 outcomeIndex) external payable
function resolveEvent(uint256 eventId, uint256 winningOutcome) external
function claimReward(uint256 eventId) external
function getEvent(uint256 eventId) external view returns (tuple(...))
function getEventCount() external view returns (uint256)
function getUserBets(uint256 eventId, address user) external view returns (uint256[], uint256[])
```

## Network Configuration

Currently configured for Shardeum testnet. Update `SHARDEUM_RPC` in `app.js` if needed.

## Security Notes

- Always verify contract addresses before interacting
- Test on testnet first
- Keep your private keys secure
- Review transaction details in your wallet before confirming