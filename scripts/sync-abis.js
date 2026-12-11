const fs = require("fs");
const path = require("path");

const artifactsDir = path.join(__dirname, "..", "artifacts", "contracts");
const outDir = path.join(__dirname, "..", "frontend", "src", "contracts");
const abisDir = path.join(outDir, "abis");

fs.mkdirSync(abisDir, { recursive: true });

const contracts = [
  "GradFlowToken",
  "UniversityTokenFactory",
  "UniversityToken",
  "RewardDistribution",
  "WrappedBTCAsset",
];

for (const name of contracts) {
  const artifactPath = path.join(artifactsDir, `${name}.sol`, `${name}.json`);
  if (!fs.existsSync(artifactPath)) {
    console.warn(`Missing artifact: ${artifactPath}`);
    continue;
  }
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  fs.writeFileSync(
    path.join(abisDir, `${name}.json`),
    JSON.stringify({ abi: artifact.abi }, null, 2)
  );
  console.log(`Synced ABI: ${name}`);
}

const deploymentsPath = path.join(outDir, "deployments.json");
if (!fs.existsSync(deploymentsPath)) {
  fs.writeFileSync(deploymentsPath, JSON.stringify({}, null, 2));
  console.log("Initialized empty deployments.json");
}
