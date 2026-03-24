const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = hre.network.name;

  console.log("=".repeat(50));
  console.log(`Network:  ${network}`);
  console.log(`Deployer: ${deployer.address}`);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Balance:  ${hre.ethers.utils.formatUnits(balance, 18)} SHM`);
  console.log("=".repeat(50));

  // ── Deploy SimpleStorage ─────────────────────────────────────────────────
  console.log("\n[1/2] Deploying SimpleStorage...");
  const SimpleStorage = await hre.ethers.getContractFactory("SimpleStorage");
  const simpleStorage = await SimpleStorage.deploy(42);
  await simpleStorage.deployed();
  const ssAddress = simpleStorage.address;
  console.log(`  SimpleStorage deployed to: ${ssAddress}`);

  // ── Deploy ShardeumToken ─────────────────────────────────────────────────
  console.log("\n[2/4] Deploying ShardeumToken...");
  const ShardeumToken = await hre.ethers.getContractFactory("ShardeumToken");
  const token = await ShardeumToken.deploy("Veridict Demo Token", "VERI", 1_000_000);
  await token.deployed();
  const tokenAddress = token.address;
  console.log(`  ShardeumToken deployed to: ${tokenAddress}`);

  // ── Deploy PredictionMarket ───────────────────────────────────────────────
  console.log("\n[3/4] Deploying PredictionMarket...");
  const PredictionMarket = await hre.ethers.getContractFactory("PredictionMarket");
  const market = await PredictionMarket.deploy(tokenAddress);
  await market.deployed();
  const marketAddress = market.address;
  console.log(`  PredictionMarket deployed to: ${marketAddress}`);

  // ── Setup: fund deployer and contract with demo tokens
  console.log("\n[4/4] Funding demo allocations...");
  const sendAmount = hre.ethers.utils.parseUnits("10000", 18);
  await token.transfer(marketAddress, sendAmount);
  await token.transfer(deployer.address, hre.ethers.utils.parseUnits("5000", 18));
  console.log(`  Sent ${hre.ethers.utils.formatUnits(sendAmount, 18)} VERI to market contract`);

  // ── Summary ──────────────────────────────────────────────────────────────
  const explorerBase =
    network === "shardeum_mainnet"
      ? "https://explorer.shardeum.org"
      : "https://explorer-mezame.shardeum.org";

  console.log("\n" + "=".repeat(50));
  console.log("Deployment complete!");
  console.log(`  SimpleStorage: ${explorerBase}/address/${ssAddress}`);
  console.log(`  ShardeumToken (VERI): ${explorerBase}/address/${tokenAddress}`);
  console.log(`  PredictionMarket: ${explorerBase}/address/${marketAddress}`);
  console.log("=".repeat(50));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
