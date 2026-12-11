import deployments from "./deployments.json";
import GradFlowTokenABI from "./abis/GradFlowToken.json";
import UniversityTokenFactoryABI from "./abis/UniversityTokenFactory.json";
import UniversityTokenABI from "./abis/UniversityToken.json";
import RewardDistributionABI from "./abis/RewardDistribution.json";
import WrappedBTCAssetABI from "./abis/WrappedBTCAsset.json";

export const ENV_MODES = {
  DEMO: "DEMO",
  TESTNET: "TESTNET",
  MAINNET: "MAINNET",
};

export const ENV_INFO = {
  DEMO: {
    id: "DEMO",
    label: "Demo Mode",
    description: "Simulated balances, university launches, and campus transactions (DEMO DATA).",
    badgeText: "DEMO DATA",
    requiresWallet: false,
  },
  TESTNET: {
    id: "TESTNET",
    label: "Shardeum Testnet",
    description: "Live MetaMask + Shardeum Mezame Testnet (Chain ID 8119) integration.",
    badgeText: "TESTNET",
    requiresWallet: true,
    targetChainId: 8119,
  },
  MAINNET: {
    id: "MAINNET",
    label: "Shardeum Mainnet",
    description: "Production Shardeum Mainnet (Chain ID 8118) integration (Future).",
    badgeText: "MAINNET",
    requiresWallet: true,
    targetChainId: 8118,
  },
};

export const DEFAULT_ENV_MODE = ENV_MODES[import.meta.env.VITE_APP_ENV] || ENV_MODES.DEMO;

export const NETWORKS = {
  8119: {
    chainId: 8119,
    chainIdHex: "0x1fb7",
    name: "Shardeum EVM Testnet (Mezame)",
    shortName: "Shardeum Testnet",
    rpcUrl: "https://api-mezame.shardeum.org",
    explorerUrl: "https://explorer-mezame.shardeum.org",
    symbol: "SHM",
    decimals: 18,
    isTestnet: true,
  },
  8118: {
    chainId: 8118,
    chainIdHex: "0x1fb6",
    name: "Shardeum Mainnet",
    shortName: "Shardeum Mainnet",
    rpcUrl: "https://api.shardeum.org",
    explorerUrl: "https://explorer.shardeum.org",
    symbol: "SHM",
    decimals: 18,
    isTestnet: false,
  },
  31337: {
    chainId: 31337,
    chainIdHex: "0x7a69",
    name: "Hardhat Local Node",
    shortName: "Localhost 8545",
    rpcUrl: "http://127.0.0.1:8545",
    explorerUrl: "",
    symbol: "SHM",
    decimals: 18,
    isTestnet: true,
  },
};

export const DEFAULT_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 8119);

export const ABIS = {
  GradFlowToken: GradFlowTokenABI.abi,
  UniversityTokenFactory: UniversityTokenFactoryABI.abi,
  UniversityToken: UniversityTokenABI.abi,
  RewardDistribution: RewardDistributionABI.abi,
  WrappedBTCAsset: WrappedBTCAssetABI.abi,
};

export const MINIMAL_ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
];

const OVERRIDE_STORAGE_KEY = "gradflow_contract_overrides_v1";

export function getNetworkConfig(chainId) {
  return NETWORKS[Number(chainId)] || null;
}

export function getContractOverrides(chainId) {
  try {
    const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed[String(chainId)] || {};
  } catch {
    return {};
  }
}

export function saveContractOverrides(chainId, contracts) {
  try {
    const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed[String(chainId)] = contracts;
    localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage quota errors
  }
}

export function getContractAddresses(chainId) {
  const fromFile = deployments[String(chainId)]?.contracts || {};
  const overrides = getContractOverrides(chainId);
  return {
    GradFlowToken: overrides.GradFlowToken || fromFile.GradFlowToken || "",
    UniversityTokenFactory:
      overrides.UniversityTokenFactory || fromFile.UniversityTokenFactory || "",
    RewardDistribution: overrides.RewardDistribution || fromFile.RewardDistribution || "",
    WrappedBTCAsset: overrides.WrappedBTCAsset || fromFile.WrappedBTCAsset || "",
  };
}
