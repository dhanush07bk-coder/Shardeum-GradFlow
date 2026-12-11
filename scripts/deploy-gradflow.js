const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const networkName = hre.network.name;
  const network = await hre.ethers.provider.getNetwork();
  const chainId = Number(network.chainId);

  console.log("=".repeat(60));
  console.log("GradFlow Deployment");
  console.log(`Network:  ${networkName} (chainId: ${chainId})`);
  console.log(`Deployer: ${deployer.address}`);
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Balance:  ${hre.ethers.formatEther(balance)} SHM`);
  console.log("=".repeat(60));

  // 1. Deploy GradFlowToken (GFT) - 1,000,000 GFT initial supply
  console.log("\n[1/4] Deploying GradFlowToken (GFT)...");
  const GradFlowToken = await hre.ethers.getContractFactory("GradFlowToken");
  const gft = await GradFlowToken.deploy(deployer.address);
  await gft.waitForDeployment();
  const gftAddress = await gft.getAddress();
  console.log(`  GradFlowToken (GFT): ${gftAddress}`);

  // 2. Deploy UniversityTokenFactory
  console.log("\n[2/4] Deploying UniversityTokenFactory...");
  const UniversityTokenFactory = await hre.ethers.getContractFactory("UniversityTokenFactory");
  const factory = await UniversityTokenFactory.deploy(gftAddress, deployer.address);
  await factory.waitForDeployment();
  const factoryAddress = await factory.getAddress();
  console.log(`  UniversityTokenFactory: ${factoryAddress}`);

  // 3. Deploy RewardDistribution
  console.log("\n[3/4] Deploying RewardDistribution...");
  const RewardDistribution = await hre.ethers.getContractFactory("RewardDistribution");
  const rewards = await RewardDistribution.deploy(gftAddress, factoryAddress, deployer.address);
  await rewards.waitForDeployment();
  const rewardsAddress = await rewards.getAddress();
  console.log(`  RewardDistribution: ${rewardsAddress}`);

  // 4. Deploy WrappedBTCAsset (sWBTC)
  console.log("\n[4/4] Deploying WrappedBTCAsset (sWBTC)...");
  const WrappedBTCAsset = await hre.ethers.getContractFactory("WrappedBTCAsset");
  const swbtc = await WrappedBTCAsset.deploy(deployer.address);
  await swbtc.waitForDeployment();
  const swbtcAddress = await swbtc.getAddress();
  console.log(`  WrappedBTCAsset (sWBTC): ${swbtcAddress}`);

  const shouldSeed = process.env.SEED_DEMO !== "false";
  const seededTokens = [];

  if (shouldSeed) {
    console.log("\n[Seed] Registering starter university and sample campus ecosystem...");
    const txUni1 = await factory.registerUniversity(
      "Shardeum Institute of Technology",
      "SIT",
      "Global",
      deployer.address
    );
    await txUni1.wait();

    const txToken1 = await factory.createUniversityToken(
      1,
      "Shardeum Tech Coin",
      "SITC",
      500000,
      200000,
      hre.ethers.parseEther("1"), // 1 GFT per SITC
      5000,
      "Official campus economy token for Shardeum Institute of Technology hackathons, dining, and research grants.",
      ""
    );
    await txToken1.wait();

    const launched = await factory.getAllTokens();
    if (launched.length > 0) {
      seededTokens.push({
        address: launched[0].tokenAddress,
        name: launched[0].name,
        symbol: launched[0].symbol,
        universityId: Number(launched[0].universityId),
      });
      console.log(`  Seeded UniversityToken (SITC): ${launched[0].tokenAddress}`);
    }

    // Create 1 escrowed campus reward campaign (10 claims * 50 GFT = 500 GFT)
    const campaignFund = hre.ethers.parseEther("500");
    const txApprove = await gft.approve(rewardsAddress, campaignFund);
    await txApprove.wait();

    const txCamp = await rewards.createRewardCampaign(
      1,
      "Shardeum Campus Builder Grant",
      "Hackathon",
      "Verified GFT incentive pool for student Web3 builders on Shardeum.",
      hre.ethers.parseEther("50"),
      10
    );
    await txCamp.wait();
    console.log("  Seeded initial escrowed GFT reward campaign.");
  }

  // Export deployment config & ABIs for frontend and backend
  const contractsOutDir = path.join(__dirname, "..", "frontend", "src", "contracts");
  const abisOutDir = path.join(contractsOutDir, "abis");
  fs.mkdirSync(abisOutDir, { recursive: true });

  const artifactNames = [
    "GradFlowToken",
    "UniversityTokenFactory",
    "UniversityToken",
    "RewardDistribution",
    "WrappedBTCAsset",
  ];

  for (const name of artifactNames) {
    const artifact = await hre.artifacts.readArtifact(name);
    fs.writeFileSync(
      path.join(abisOutDir, `${name}.json`),
      JSON.stringify({ abi: artifact.abi }, null, 2)
    );
  }

  const deploymentsPath = path.join(contractsOutDir, "deployments.json");
  let allDeployments = {};
  if (fs.existsSync(deploymentsPath)) {
    try {
      allDeployments = JSON.parse(fs.readFileSync(deploymentsPath, "utf8"));
    } catch (_) {
      allDeployments = {};
    }
  }

  allDeployments[String(chainId)] = {
    network: networkName,
    chainId,
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
    contracts: {
      GradFlowToken: gftAddress,
      UniversityTokenFactory: factoryAddress,
      RewardDistribution: rewardsAddress,
      WrappedBTCAsset: swbtcAddress,
    },
    seededTokens,
  };

  fs.writeFileSync(deploymentsPath, JSON.stringify(allDeployments, null, 2));
  console.log(`\nExported ABIs and addresses to ${deploymentsPath}`);

  const explorerBase =
    chainId === 8118
      ? "https://explorer.shardeum.org"
      : chainId === 8119
      ? "https://explorer-mezame.shardeum.org"
      : "";

  console.log("\n" + "=".repeat(60));
  console.log("GradFlow Deployment Complete!");
  if (explorerBase) {
    console.log(`  GFT Token:      ${explorerBase}/address/${gftAddress}`);
    console.log(`  Factory:        ${explorerBase}/address/${factoryAddress}`);
    console.log(`  Rewards:        ${explorerBase}/address/${rewardsAddress}`);
    console.log(`  sWBTC Asset:    ${explorerBase}/address/${swbtcAddress}`);
  } else {
    console.log(`  GFT Token:      ${gftAddress}`);
    console.log(`  Factory:        ${factoryAddress}`);
    console.log(`  Rewards:        ${rewardsAddress}`);
    console.log(`  sWBTC Asset:    ${swbtcAddress}`);
  }
  console.log("=".repeat(60));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
