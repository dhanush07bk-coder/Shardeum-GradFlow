const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = hre.network.name;

  console.log("=".repeat(50));
  console.log(`Network:  ${network}`);
  console.log(`Deployer: ${deployer.address}`);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Balance:  ${hre.ethers.formatUnits(balance, 18)} SHM`);
  console.log("=".repeat(50));

  // ── Deploy SimpleStorage ─────────────────────────────────────────────────
  console.log("\n[1/4] Deploying SimpleStorage...");
  const SimpleStorage = await hre.ethers.getContractFactory("SimpleStorage");
  const simpleStorage = await SimpleStorage.deploy(42);
  await simpleStorage.waitForDeployment();
  const ssAddress = await simpleStorage.getAddress();
  console.log(`  SimpleStorage deployed to: ${ssAddress}`);

  // ── Deploy ShardeumToken ─────────────────────────────────────────────────
  console.log("\n[2/4] Deploying ShardeumToken...");
  const ShardeumToken = await hre.ethers.getContractFactory("ShardeumToken");
  const token = await ShardeumToken.deploy("Veridict Demo Token", "VERI", 1_000_000);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`  ShardeumToken deployed to: ${tokenAddress}`);

  // ── Deploy PredictionMarket ───────────────────────────────────────────────
  console.log("\n[3/4] Deploying PredictionMarket...");
  const PredictionMarket = await hre.ethers.getContractFactory("PredictionMarket");
  const market = await PredictionMarket.deploy(tokenAddress);
  await market.waitForDeployment();
  const marketAddress = await market.getAddress();
  console.log(`  PredictionMarket deployed to: ${marketAddress}`);

  // ── Setup: fund deployer and contract with demo tokens
  console.log("\n[4/4] Funding demo allocations...");
  const sendAmount = hre.ethers.parseUnits("10000", 18);
  await (await token.transfer(marketAddress, sendAmount)).wait();
  await (await token.transfer(deployer.address, hre.ethers.parseUnits("5000", 18))).wait();
  console.log(`  Sent ${hre.ethers.formatUnits(sendAmount, 18)} VERI to market contract`);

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
