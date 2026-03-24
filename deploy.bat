@echo off
REM Quick deployment helper for Veridict Prediction Market (Windows)

echo.
echo === Veridict Prediction Market - Deploy Helper ===
echo.
echo This script will help you deploy the smart contracts to Shardeum Testnet.
echo.

REM Check if .env exists
if not exist .env (
    echo.
    echo [ERROR] .env file not found!
    echo.
    echo Steps:
    echo 1. Copy .env.example to .env
    echo 2. Add your MetaMask private key to PRIVATE_KEY=
    echo 3. Run this script again
    echo.
    pause
    exit /b 1
)

echo [OK] .env file found
echo.

REM Check if contracts compiled
if not exist artifacts (
    echo Compiling contracts...
    call npm run compile
    if errorlevel 1 (
        echo [ERROR] Compilation failed
        pause
        exit /b 1
    )
)

echo [OK] Contracts ready
echo.
echo Deploying to Shardeum Testnet...
echo.

call npm run deploy:testnet

if errorlevel 1 (
    echo.
    echo [ERROR] Deployment failed. Check error messages above.
    pause
    exit /b 1
) else (
    echo.
    echo [SUCCESS] Deployment successful!
    echo.
    echo Next steps:
    echo 1. Copy contract addresses from above (PredictionMarket and ShardeumToken)
    echo 2. Open frontend/app.js
    echo 3. Update lines 11-12 with your contract addresses
    echo 4. Save and run: cd frontend && npm run dev
    echo.
    pause
)
