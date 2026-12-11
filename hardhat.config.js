require("dotenv").config();
require("@nomicfoundation/hardhat-toolbox");

const RAW_KEY = process.env.PRIVATE_KEY || "";
const PRIVATE_KEY = /^[0-9a-fA-F]{64}$/.test(RAW_KEY.replace(/^0x/, ""))
  ? (RAW_KEY.startsWith("0x") ? RAW_KEY : `0x${RAW_KEY}`)
  : "0x0000000000000000000000000000000000000000000000000000000000000001";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },
    // Shardeum Testnet (Mezame)
    shardeum_testnet: {
      url: process.env.SHARDEUM_TESTNET_RPC || "https://api-mezame.shardeum.org",
      chainId: 8119,
      accounts: [PRIVATE_KEY],
    },
    // Shardeum Mainnet
    shardeum_mainnet: {
      url: process.env.SHARDEUM_MAINNET_RPC || "https://api.shardeum.org",
      chainId: 8118,
      accounts: [PRIVATE_KEY],
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
