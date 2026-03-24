#!/bin/bash
# Quick deployment helper for Veridict Prediction Market

echo "=== Veridict Prediction Market - Deploy Helper ==="
echo ""
echo "This script will help you deploy the smart contracts to Shardeum Testnet."
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found!"
    echo ""
    echo "Steps:"
    echo "1. Copy .env.example to .env"
    echo "2. Add your MetaMask private key to PRIVATE_KEY="
    echo "3. Run this script again"
    echo ""
    exit 1
fi

echo "✓ .env file found"
echo ""

# Check if contracts compiled
if [ ! -d artifacts ]; then
    echo "Compiling contracts..."
    npm run compile
    if [ $? -ne 0 ]; then
        echo "❌ Compilation failed"
        exit 1
    fi
fi

echo "✓ Contracts ready"
echo ""
echo "Deploying to Shardeum Testnet..."
echo ""

npm run deploy:testnet

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Deployment successful!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Copy contract addresses from above (PredictionMarket and ShardeumToken)"
    echo "2. Open frontend/app.js"
    echo "3. Update lines 11-12 with your contract addresses"
    echo "4. Save and run: cd frontend && npm run dev"
    echo ""
else
    echo "❌ Deployment failed. Check error messages above."
    exit 1
fi
