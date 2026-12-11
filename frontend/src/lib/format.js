import { ethers } from "ethers";
import { getNetworkConfig } from "../contracts/config";

export function shortAddr(addr, chars = 4) {
  if (!addr) return "";
  return `${addr.slice(0, 2 + chars)}...${addr.slice(-chars)}`;
}

export function formatAmount(valueWei, decimals = 18, maxFraction = 4) {
  if (valueWei === undefined || valueWei === null) return "0";
  try {
    const formatted = ethers.formatUnits(valueWei, decimals);
    const num = Number(formatted);
    if (!Number.isFinite(num)) return formatted;
    if (num === 0) return "0";
    if (num < 0.0001) return "<0.0001";
    return num.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxFraction,
    });
  } catch {
    return "0";
  }
}

export function formatTimestamp(ts) {
  if (!ts) return "—";
  const ms = typeof ts === "number" && ts < 1e12 ? ts * 1000 : Number(ts);
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function explorerTxUrl(chainId, hash) {
  const net = getNetworkConfig(chainId);
  if (!net || !net.explorerUrl || !hash) return "";
  return `${net.explorerUrl}/tx/${hash}`;
}

export function explorerAddrUrl(chainId, address) {
  const net = getNetworkConfig(chainId);
  if (!net || !net.explorerUrl || !address) return "";
  return `${net.explorerUrl}/address/${address}`;
}

export function parseWeb3Error(err) {
  if (!err) return "Unknown blockchain error";
  if (err.code === "ACTION_REJECTED" || err.code === 4001) {
    return "Transaction rejected in MetaMask.";
  }
  const msg =
    err.reason ||
    err?.info?.error?.message ||
    err?.data?.message ||
    err.shortMessage ||
    err.message ||
    "Transaction failed";
  return msg.replace(/^execution reverted:\s*/i, "");
}
