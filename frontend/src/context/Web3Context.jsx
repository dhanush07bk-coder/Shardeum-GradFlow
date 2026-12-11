import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ethers } from "ethers";
import {
  ABIS,
  DEFAULT_CHAIN_ID,
  DEFAULT_ENV_MODE,
  ENV_INFO,
  ENV_MODES,
  MINIMAL_ERC20_ABI,
  NETWORKS,
  getContractAddresses,
  getNetworkConfig,
  saveContractOverrides,
} from "../contracts/config";
import {
  DEMO_CONTRACT_ADDRESSES,
  DEMO_PERSONAS,
  createInitialDemoState,
  generateDemoHexHash,
  generateDemoWalletAddress,
} from "../data/demoState";
import { parseWeb3Error } from "../lib/format";

const Web3Context = createContext(null);

const ENV_STORAGE_KEY = "gradflow_env_mode_v1";
const DEMO_STATE_KEY = "gradflow_demo_state_v1";
const CUSTOM_TOKENS_KEY = "gradflow_custom_tokens_v1";
const SESSION_TX_KEY = "gradflow_session_txs_v1";

function loadJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function Web3Provider({ children }) {
  const [envMode, setEnvModeState] = useState(() => {
    const saved = localStorage.getItem(ENV_STORAGE_KEY);
    return saved && ENV_MODES[saved] ? saved : DEFAULT_ENV_MODE;
  });

  const [demoConnected, setDemoConnected] = useState(true);
  const [demoState, setDemoState] = useState(() => {
    const saved = loadJsonStorage(DEMO_STATE_KEY, null);
    return saved && saved.universities ? saved : createInitialDemoState();
  });

  // Live Web3 state (used in TESTNET / MAINNET modes)
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [liveAccount, setLiveAccount] = useState("");
  const [liveChainId, setLiveChainId] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");

  const [liveShmBalance, setLiveShmBalance] = useState(0n);
  const [liveGftBalance, setLiveGftBalance] = useState(0n);
  const [liveGftTotalSupply, setLiveGftTotalSupply] = useState(0n);
  const [liveSwbtcBalance, setLiveSwbtcBalance] = useState(0n);
  const [liveSwbtcTotalSupply, setLiveSwbtcTotalSupply] = useState(0n);
  const [liveSwbtcDisclosure, setLiveSwbtcDisclosure] = useState(
    "Shardeum ERC-20 wrapped representation of BTC. Not native Bitcoin."
  );

  const [liveUniversities, setLiveUniversities] = useState([]);
  const [liveUniversityTokens, setLiveUniversityTokens] = useState([]);
  const [liveRewardCampaigns, setLiveRewardCampaigns] = useState([]);
  const [liveRewardHistory, setLiveRewardHistory] = useState([]);
  const [liveCustomTokens, setLiveCustomTokens] = useState([]);
  const [onChainTxs, setOnChainTxs] = useState([]);
  const [sessionTxs, setSessionTxs] = useState(() => loadJsonStorage(SESSION_TX_KEY, []));

  const [liveIsPlatformAdmin, setLiveIsPlatformAdmin] = useState(false);
  const [liveIsUniversityAdmin, setLiveIsUniversityAdmin] = useState(false);
  const [liveAdminUniversityIds, setLiveAdminUniversityIds] = useState([]);
  const [livePlatformSettings, setLivePlatformSettings] = useState({
    feeBps: 0,
    launchpadPaused: false,
  });

  const isDemoMode = envMode === ENV_MODES.DEMO;

  const persistDemoState = useCallback((updater) => {
    setDemoState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const setEnvMode = useCallback((nextMode) => {
    if (!ENV_MODES[nextMode]) return;
    localStorage.setItem(ENV_STORAGE_KEY, nextMode);
    setEnvModeState(nextMode);
    setError("");
  }, []);

  // Derived Demo Wallet identity
  const activePersonaObj =
    DEMO_PERSONAS[demoState.activePersona] || DEMO_PERSONAS.student;
  const demoAccount = demoState.customWalletAddress || activePersonaObj.address;
  const demoAccountKey = demoAccount.toLowerCase();
  const demoWallet = demoState.wallets[demoAccountKey] || {
    shm: ethers.parseUnits("50", 18).toString(),
    gft: ethers.parseUnits("1000", 18).toString(),
    swbtc: ethers.parseUnits("0.05", 8).toString(),
  };

  const account = isDemoMode ? (demoConnected ? demoAccount : "") : liveAccount;
  const chainId = isDemoMode
    ? 8119
    : liveChainId || ENV_INFO[envMode]?.targetChainId || DEFAULT_CHAIN_ID;
  const connected = isDemoMode ? demoConnected : Boolean(liveAccount);
  const addresses = isDemoMode ? DEMO_CONTRACT_ADDRESSES : getContractAddresses(chainId);
  const networkConfig = getNetworkConfig(chainId);
  const hasDeployedContracts = isDemoMode
    ? true
    : Boolean(
        addresses.GradFlowToken &&
          addresses.UniversityTokenFactory &&
          addresses.RewardDistribution
      );

  const recordSessionTx = useCallback((txRecord) => {
    setSessionTxs((prev) => {
      const filtered = prev.filter((item) => item.hash !== txRecord.hash);
      const next = [txRecord, ...filtered].slice(0, 100);
      localStorage.setItem(SESSION_TX_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const enterDemoMode = useCallback(
    (personaId) => {
      setEnvMode(ENV_MODES.DEMO);
      setDemoConnected(true);
      if (personaId && DEMO_PERSONAS[personaId]) {
        persistDemoState((prev) => ({
          ...prev,
          activePersona: personaId,
          customWalletAddress: "",
        }));
      }
    },
    [setEnvMode, persistDemoState]
  );

  const switchDemoPersona = useCallback(
    (personaId) => {
      if (!DEMO_PERSONAS[personaId]) return;
      setDemoConnected(true);
      persistDemoState((prev) => ({
        ...prev,
        activePersona: personaId,
        customWalletAddress: "",
      }));
    },
    [persistDemoState]
  );

  const generateNewDemoWallet = useCallback(() => {
    const newAddr = generateDemoWalletAddress();
    const key = newAddr.toLowerCase();
    setDemoConnected(true);
    persistDemoState((prev) => ({
      ...prev,
      activePersona: "student",
      customWalletAddress: newAddr,
      wallets: {
        ...prev.wallets,
        [key]: {
          shm: ethers.parseUnits("100", 18).toString(),
          gft: ethers.parseUnits("2500", 18).toString(),
          swbtc: ethers.parseUnits("0.05", 8).toString(),
        },
      },
    }));
    return newAddr;
  }, [persistDemoState]);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState();
    localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(fresh));
    setDemoState(fresh);
    setDemoConnected(true);
  }, []);

  // ── Live Blockchain Data Loader (TESTNET / MAINNET) ──────────────────────
  const refreshChainData = useCallback(
    async (activeProvider = provider, activeAccount = liveAccount, activeChainId = liveChainId) => {
      if (isDemoMode) {
        setLoadingData(true);
        await waitMs(220);
        setLoadingData(false);
        return;
      }
      if (!activeProvider || !activeAccount || !activeChainId) return;

      setLoadingData(true);
      setError("");

      try {
        const cfgAddresses = getContractAddresses(activeChainId);

        const nativeBal = await activeProvider.getBalance(activeAccount);
        setLiveShmBalance(nativeBal);

        const storedCustom = loadJsonStorage(CUSTOM_TOKENS_KEY, {})[String(activeChainId)] || [];
        const loadedCustom = [];
        for (const addr of storedCustom) {
          try {
            const c = new ethers.Contract(addr, MINIMAL_ERC20_ABI, activeProvider);
            const [name, symbol, decimals, balance, totalSupply] = await Promise.all([
              c.name(),
              c.symbol(),
              c.decimals(),
              c.balanceOf(activeAccount),
              c.totalSupply(),
            ]);
            loadedCustom.push({
              address: addr,
              name,
              symbol,
              decimals: Number(decimals),
              balance,
              totalSupply,
              isCustom: true,
            });
          } catch {
            // Skip invalid/unresponsive contract
          }
        }
        setLiveCustomTokens(loadedCustom);

        let gftContract = null;
        if (cfgAddresses.GradFlowToken && ethers.isAddress(cfgAddresses.GradFlowToken)) {
          gftContract = new ethers.Contract(
            cfgAddresses.GradFlowToken,
            ABIS.GradFlowToken,
            activeProvider
          );
          try {
            const [bal, supply] = await Promise.all([
              gftContract.balanceOf(activeAccount),
              gftContract.totalSupply(),
            ]);
            setLiveGftBalance(bal);
            setLiveGftTotalSupply(supply);
          } catch {
            setLiveGftBalance(0n);
          }
        } else {
          setLiveGftBalance(0n);
          setLiveGftTotalSupply(0n);
        }

        let swbtcContract = null;
        if (cfgAddresses.WrappedBTCAsset && ethers.isAddress(cfgAddresses.WrappedBTCAsset)) {
          swbtcContract = new ethers.Contract(
            cfgAddresses.WrappedBTCAsset,
            ABIS.WrappedBTCAsset,
            activeProvider
          );
          try {
            const [bal, supply, disclosure] = await Promise.all([
              swbtcContract.balanceOf(activeAccount),
              swbtcContract.totalSupply(),
              swbtcContract.ASSET_DISCLOSURE(),
            ]);
            setLiveSwbtcBalance(bal);
            setLiveSwbtcTotalSupply(supply);
            setLiveSwbtcDisclosure(disclosure);
          } catch {
            setLiveSwbtcBalance(0n);
          }
        } else {
          setLiveSwbtcBalance(0n);
          setLiveSwbtcTotalSupply(0n);
        }

        let loadedTokens = [];
        if (
          cfgAddresses.UniversityTokenFactory &&
          ethers.isAddress(cfgAddresses.UniversityTokenFactory)
        ) {
          const factory = new ethers.Contract(
            cfgAddresses.UniversityTokenFactory,
            ABIS.UniversityTokenFactory,
            activeProvider
          );

          try {
            const [
              rawUnis,
              rawTokens,
              defaultAdminRole,
              uniAdminStatus,
              adminIds,
              feeBps,
              paused,
            ] = await Promise.all([
              factory.getAllUniversities(),
              factory.getAllTokens(),
              factory.DEFAULT_ADMIN_ROLE(),
              factory.isUniversityAdmin(activeAccount),
              factory.getAdminUniversityIds(activeAccount),
              factory.platformFeeBps(),
              factory.launchpadPaused(),
            ]);

            const isPlatAdmin = await factory.hasRole(defaultAdminRole, activeAccount);
            setLiveIsPlatformAdmin(isPlatAdmin);
            setLiveIsUniversityAdmin(uniAdminStatus);
            setLiveAdminUniversityIds(adminIds.map((id) => Number(id)));
            setLivePlatformSettings({ feeBps: Number(feeBps), launchpadPaused: paused });

            setLiveUniversities(
              rawUnis.map((u) => ({
                id: Number(u.id),
                name: u.name,
                code: u.code,
                country: u.country,
                primaryAdmin: u.primaryAdmin,
                active: u.active,
                createdAt: Number(u.createdAt),
              }))
            );

            loadedTokens = await Promise.all(
              rawTokens.map(async (item) => {
                const token = new ethers.Contract(
                  item.tokenAddress,
                  ABIS.UniversityToken,
                  activeProvider
                );
                const [summary, userBal, purchased, holders] = await Promise.all([
                  token.getTokenSummary(),
                  token.balanceOf(activeAccount),
                  token.purchasedByWallet(activeAccount),
                  token.getHolders(),
                ]);
                return {
                  address: item.tokenAddress,
                  universityId: Number(summary._universityId),
                  universityName: summary._universityName,
                  name: summary._name,
                  symbol: summary._symbol,
                  decimals: 18,
                  totalSupply: summary._totalSupply,
                  launchAllocation: summary._launchAllocation,
                  launchRemaining: summary._launchRemaining,
                  tokensSold: summary._tokensSold,
                  priceInGFTWei: summary._priceInGFTWei,
                  maxPerWallet: summary._maxPerWallet,
                  launchActive: summary._launchActive,
                  universityAdmin: summary._universityAdmin,
                  description: summary._description,
                  logoURI: summary._logoURI,
                  balance: userBal,
                  purchasedByUser: purchased,
                  holders,
                  launchedAt: Number(item.launchedAt),
                };
              })
            );
            setLiveUniversityTokens(loadedTokens);
          } catch {
            setLiveUniversities([]);
            setLiveUniversityTokens([]);
            setLiveIsPlatformAdmin(false);
            setLiveIsUniversityAdmin(false);
          }
        } else {
          setLiveUniversities([]);
          setLiveUniversityTokens([]);
          setLiveIsPlatformAdmin(false);
          setLiveIsUniversityAdmin(false);
        }

        if (
          cfgAddresses.RewardDistribution &&
          ethers.isAddress(cfgAddresses.RewardDistribution)
        ) {
          const rewardsContract = new ethers.Contract(
            cfgAddresses.RewardDistribution,
            ABIS.RewardDistribution,
            activeProvider
          );
          try {
            const [rawCampaigns, rawRewards] = await Promise.all([
              rewardsContract.getAllCampaigns(),
              rewardsContract.getAllRewards(),
            ]);

            const hydratedCampaigns = await Promise.all(
              rawCampaigns.map(async (c) => {
                const [eligible, claimed] = await Promise.all([
                  rewardsContract.eligibleForCampaign(c.id, activeAccount),
                  rewardsContract.claimedCampaign(c.id, activeAccount),
                ]);
                return {
                  id: Number(c.id),
                  universityId: Number(c.universityId),
                  creator: c.creator,
                  title: c.title,
                  category: c.category,
                  description: c.description,
                  rewardPerStudent: c.rewardPerStudent,
                  maxClaims: Number(c.maxClaims),
                  claimedCount: Number(c.claimedCount),
                  active: c.active,
                  createdAt: Number(c.createdAt),
                  eligibleForUser: eligible,
                  claimedByUser: claimed,
                };
              })
            );
            setLiveRewardCampaigns(hydratedCampaigns);
            setLiveRewardHistory(
              rawRewards
                .map((r) => ({
                  id: Number(r.id),
                  universityId: Number(r.universityId),
                  campaignId: Number(r.campaignId),
                  distributor: r.distributor,
                  recipient: r.recipient,
                  amount: r.amount,
                  category: r.category,
                  reason: r.reason,
                  timestamp: Number(r.timestamp),
                  source: "on-chain",
                }))
                .reverse()
            );
          } catch {
            setLiveRewardCampaigns([]);
            setLiveRewardHistory([]);
          }
        } else {
          setLiveRewardCampaigns([]);
          setLiveRewardHistory([]);
        }

        try {
          const latestBlock = await activeProvider.getBlockNumber();
          const fromBlock = Math.max(0, latestBlock - 5000);
          const collected = [];

          const collectTransferEvents = async (contract, symbol, decimals = 18) => {
            if (!contract) return;
            const [sent, received] = await Promise.all([
              contract.queryFilter(
                contract.filters.Transfer(activeAccount, null),
                fromBlock,
                latestBlock
              ),
              contract.queryFilter(
                contract.filters.Transfer(null, activeAccount),
                fromBlock,
                latestBlock
              ),
            ]);
            for (const ev of [...sent, ...received]) {
              const blk = await ev.getBlock().catch(() => null);
              const from = ev.args[0];
              const to = ev.args[1];
              const val = ev.args[2];
              collected.push({
                id: `${ev.transactionHash}_${ev.index}`,
                hash: ev.transactionHash,
                type:
                  from.toLowerCase() === activeAccount.toLowerCase()
                    ? "Token Send"
                    : "Token Receive",
                tokenSymbol: symbol,
                decimals,
                amount: val,
                from,
                to,
                blockNumber: ev.blockNumber,
                timestamp: blk ? blk.timestamp : Math.floor(Date.now() / 1000),
                status: "confirmed",
                source: "on-chain",
              });
            }
          };

          await collectTransferEvents(gftContract, "GFT", 18);
          await collectTransferEvents(swbtcContract, "sWBTC", 8);
          for (const ut of loadedTokens) {
            const c = new ethers.Contract(ut.address, ABIS.UniversityToken, activeProvider);
            await collectTransferEvents(c, ut.symbol, 18);
          }

          const dedup = new Map();
          for (const tx of collected) dedup.set(tx.id, tx);
          setOnChainTxs(Array.from(dedup.values()).sort((a, b) => b.blockNumber - a.blockNumber));
        } catch {
          // ignore RPC getLogs restriction
        }
      } catch (err) {
        setError(parseWeb3Error(err));
      } finally {
        setLoadingData(false);
      }
    },
    [isDemoMode, provider, liveAccount, liveChainId]
  );

  const connectWallet = useCallback(async () => {
    if (isDemoMode) {
      setDemoConnected(true);
      return true;
    }
    if (!window.ethereum) {
      setError("MetaMask is not detected. Please install MetaMask or switch to Demo Mode.");
      return false;
    }
    setConnecting(true);
    setError("");
    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      await browserProvider.send("eth_requestAccounts", []);
      const nextSigner = await browserProvider.getSigner();
      const nextAccount = await nextSigner.getAddress();
      const network = await browserProvider.getNetwork();
      const nextChainId = Number(network.chainId);

      setProvider(browserProvider);
      setSigner(nextSigner);
      setLiveAccount(nextAccount);
      setLiveChainId(nextChainId);

      await refreshChainData(browserProvider, nextAccount, nextChainId);
      return true;
    } catch (err) {
      setError(parseWeb3Error(err));
      return false;
    } finally {
      setConnecting(false);
    }
  }, [isDemoMode, refreshChainData]);

  const disconnectWallet = useCallback(() => {
    if (isDemoMode) {
      setDemoConnected(false);
      return;
    }
    setProvider(null);
    setSigner(null);
    setLiveAccount("");
    setLiveChainId(null);
    setLiveShmBalance(0n);
    setLiveGftBalance(0n);
    setLiveSwbtcBalance(0n);
    setLiveUniversityTokens([]);
    setLiveUniversities([]);
    setLiveRewardCampaigns([]);
    setLiveRewardHistory([]);
    setLiveIsPlatformAdmin(false);
    setLiveIsUniversityAdmin(false);
    setLiveAdminUniversityIds([]);
  }, [isDemoMode]);

  const switchNetwork = useCallback(
    async (targetChainId = 8119) => {
      if (isDemoMode) return true;
      if (!window.ethereum) {
        setError("MetaMask is required to switch networks.");
        return false;
      }
      const target = NETWORKS[Number(targetChainId)];
      if (!target) return false;
      setError("");
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: target.chainIdHex }],
        });
        return true;
      } catch (switchErr) {
        if (switchErr.code === 4902) {
          try {
            await window.ethereum.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: target.chainIdHex,
                  chainName: target.name,
                  nativeCurrency: {
                    name: target.symbol,
                    symbol: target.symbol,
                    decimals: target.decimals,
                  },
                  rpcUrls: [target.rpcUrl],
                  blockExplorerUrls: target.explorerUrl ? [target.explorerUrl] : [],
                },
              ],
            });
            return true;
          } catch (addErr) {
            setError(parseWeb3Error(addErr));
            return false;
          }
        }
        setError(parseWeb3Error(switchErr));
        return false;
      }
    },
    [isDemoMode]
  );

  // ── Unified Actions (Demo Simulated OR Live Shardeum) ────────────────────

  const importCustomToken = useCallback(
    async (tokenAddress) => {
      if (!ethers.isAddress(tokenAddress)) {
        throw new Error("Invalid ERC-20 contract address");
      }
      const checksummed = ethers.getAddress(tokenAddress);

      if (isDemoMode) {
        await waitMs(450);
        const existing = demoState.customTokens.find(
          (t) => t.address.toLowerCase() === checksummed.toLowerCase()
        );
        if (existing) return existing;

        const shortCode = checksummed.slice(2, 6).toUpperCase();
        const newTok = {
          address: checksummed,
          name: `Campus Demo Token ${shortCode}`,
          symbol: `D${shortCode.slice(0, 3)}`,
          decimals: 18,
          balance: ethers.parseUnits("250", 18).toString(),
          totalSupply: ethers.parseUnits("100000", 18).toString(),
          isCustom: true,
        };
        persistDemoState((prev) => ({
          ...prev,
          customTokens: [...prev.customTokens, newTok],
        }));
        return newTok;
      }

      if (!provider || !liveAccount || !liveChainId) {
        throw new Error("Connect MetaMask wallet first");
      }
      const contract = new ethers.Contract(checksummed, MINIMAL_ERC20_ABI, provider);
      const [name, symbol, decimals] = await Promise.all([
        contract.name(),
        contract.symbol(),
        contract.decimals(),
      ]);

      const stored = loadJsonStorage(CUSTOM_TOKENS_KEY, {});
      const list = stored[String(liveChainId)] || [];
      if (!list.some((a) => a.toLowerCase() === checksummed.toLowerCase())) {
        list.push(checksummed);
        stored[String(liveChainId)] = list;
        localStorage.setItem(CUSTOM_TOKENS_KEY, JSON.stringify(stored));
      }
      await refreshChainData();
      return { address: checksummed, name, symbol, decimals: Number(decimals) };
    },
    [isDemoMode, demoState.customTokens, persistDemoState, provider, liveAccount, liveChainId, refreshChainData]
  );

  const removeCustomToken = useCallback(
    async (tokenAddress) => {
      if (isDemoMode) {
        persistDemoState((prev) => ({
          ...prev,
          customTokens: prev.customTokens.filter(
            (t) => t.address.toLowerCase() !== tokenAddress.toLowerCase()
          ),
        }));
        return;
      }
      if (!liveChainId) return;
      const stored = loadJsonStorage(CUSTOM_TOKENS_KEY, {});
      const list = stored[String(liveChainId)] || [];
      stored[String(liveChainId)] = list.filter(
        (a) => a.toLowerCase() !== tokenAddress.toLowerCase()
      );
      localStorage.setItem(CUSTOM_TOKENS_KEY, JSON.stringify(stored));
      await refreshChainData();
    },
    [isDemoMode, persistDemoState, liveChainId, refreshChainData]
  );

  const sendAsset = useCallback(
    async ({ selectedAsset, recipient, amountStr, tokenMeta, simulateFailure = false }, onProgress) => {
      if (!ethers.isAddress(recipient)) throw new Error("Invalid recipient address.");
      const parsed = ethers.parseUnits(amountStr, tokenMeta.decimals);
      if (parsed <= 0n) throw new Error("Amount must be greater than zero.");
      if (parsed > BigInt(tokenMeta.balance || 0)) {
        throw new Error(`Insufficient ${tokenMeta.symbol} balance.`);
      }

      if (isDemoMode) {
        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message: `Simulating ${tokenMeta.symbol} transfer in Demo Mode (DEMO DATA)...`,
          hash: simHash,
        });
        await waitMs(950);

        if (simulateFailure) {
          const failTx = {
            id: `${simHash}_fail`,
            hash: simHash,
            type: "Token Send",
            tokenSymbol: tokenMeta.symbol,
            decimals: tokenMeta.decimals,
            amount: parsed.toString(),
            from: demoAccount,
            to: recipient,
            timestamp: Math.floor(Date.now() / 1000),
            status: "failed",
            source: "demo",
          };
          persistDemoState((prev) => ({
            ...prev,
            transactions: [failTx, ...prev.transactions],
          }));
          throw new Error("Simulated transaction failure (Demo Mode revert test).");
        }

        const senderKey = demoAccount.toLowerCase();
        const recipKey = recipient.toLowerCase();

        persistDemoState((prev) => {
          const next = { ...prev };
          const sWallet = {
            shm: "0",
            gft: "0",
            swbtc: "0",
            ...(next.wallets[senderKey] || {}),
          };
          const rWallet = {
            shm: "0",
            gft: "0",
            swbtc: "0",
            ...(next.wallets[recipKey] || {}),
          };

          if (selectedAsset === "NATIVE_SHM") {
            sWallet.shm = (BigInt(sWallet.shm) - parsed).toString();
            rWallet.shm = (BigInt(rWallet.shm) + parsed).toString();
          } else if (selectedAsset === DEMO_CONTRACT_ADDRESSES.GradFlowToken) {
            sWallet.gft = (BigInt(sWallet.gft) - parsed).toString();
            rWallet.gft = (BigInt(rWallet.gft) + parsed).toString();
          } else if (selectedAsset === DEMO_CONTRACT_ADDRESSES.WrappedBTCAsset) {
            sWallet.swbtc = (BigInt(sWallet.swbtc) - parsed).toString();
            rWallet.swbtc = (BigInt(rWallet.swbtc) + parsed).toString();
          } else {
            next.universityTokens = next.universityTokens.map((ut) => {
              if (ut.address.toLowerCase() !== selectedAsset.toLowerCase()) return ut;
              const bals = { ...(ut.balances || {}) };
              bals[senderKey] = (BigInt(bals[senderKey] || "0") - parsed).toString();
              bals[recipKey] = (BigInt(bals[recipKey] || "0") + parsed).toString();
              return { ...ut, balances: bals };
            });
            next.customTokens = next.customTokens.map((ct) => {
              if (ct.address.toLowerCase() !== selectedAsset.toLowerCase()) return ct;
              return { ...ct, balance: (BigInt(ct.balance || "0") - parsed).toString() };
            });
          }

          next.wallets = {
            ...next.wallets,
            [senderKey]: sWallet,
            [recipKey]: rWallet,
          };

          next.transactions = [
            {
              id: `${simHash}_send`,
              hash: simHash,
              type: "Token Send",
              tokenSymbol: tokenMeta.symbol,
              decimals: tokenMeta.decimals,
              amount: parsed.toString(),
              from: demoAccount,
              to: recipient,
              blockNumber: 146000 + prev.transactions.length,
              timestamp: Math.floor(Date.now() / 1000),
              status: "confirmed",
              source: "demo",
            },
            ...prev.transactions,
          ];
          return next;
        });

        return { hash: simHash, confirmed: true };
      }

      if (!signer) throw new Error("Connect MetaMask first.");
      onProgress?.({ state: "pending", message: "Waiting for MetaMask signature...", hash: "" });
      let tx;
      if (selectedAsset === "NATIVE_SHM") {
        tx = await signer.sendTransaction({ to: recipient, value: parsed });
      } else {
        const contract = new ethers.Contract(selectedAsset, MINIMAL_ERC20_ABI, signer);
        tx = await contract.transfer(recipient, parsed);
      }
      onProgress?.({
        state: "pending",
        message: "Transaction submitted to Shardeum. Waiting for confirmation...",
        hash: tx.hash,
      });
      recordSessionTx({
        id: `${tx.hash}_send`,
        hash: tx.hash,
        type: "Token Send",
        tokenSymbol: tokenMeta.symbol,
        decimals: tokenMeta.decimals,
        amount: parsed.toString(),
        from: liveAccount,
        to: recipient,
        timestamp: Math.floor(Date.now() / 1000),
        status: "pending",
        source: "on-chain",
      });

      const receipt = await tx.wait();
      const ok = receipt && receipt.status === 1;
      recordSessionTx({
        id: `${tx.hash}_send`,
        hash: tx.hash,
        type: "Token Send",
        tokenSymbol: tokenMeta.symbol,
        decimals: tokenMeta.decimals,
        amount: parsed.toString(),
        from: liveAccount,
        to: recipient,
        blockNumber: receipt?.blockNumber,
        timestamp: Math.floor(Date.now() / 1000),
        status: ok ? "confirmed" : "failed",
        source: "on-chain",
      });
      if (ok) await refreshChainData();
      return { hash: tx.hash, confirmed: ok };
    },
    [isDemoMode, demoAccount, persistDemoState, signer, liveAccount, recordSessionTx, refreshChainData]
  );

  const simulateDemoReceive = useCallback(
    async ({ symbol, amountStr }, onProgress) => {
      if (!isDemoMode) throw new Error("Simulated receive is only available in Demo Mode.");
      const decimals = symbol === "sWBTC" ? 8 : 18;
      const parsed = ethers.parseUnits(amountStr, decimals);
      const simHash = generateDemoHexHash();

      onProgress?.({
        state: "pending",
        message: `Simulating incoming ${amountStr} ${symbol} transfer (DEMO DATA)...`,
        hash: simHash,
      });
      await waitMs(800);

      const recipKey = demoAccount.toLowerCase();
      const faucetSender = "0xF4CE70000000000000000000000000000000DE00";

      persistDemoState((prev) => {
        const next = { ...prev };
        const w = { shm: "0", gft: "0", swbtc: "0", ...(next.wallets[recipKey] || {}) };
        if (symbol === "SHM") w.shm = (BigInt(w.shm) + parsed).toString();
        else if (symbol === "GFT") w.gft = (BigInt(w.gft) + parsed).toString();
        else if (symbol === "sWBTC") w.swbtc = (BigInt(w.swbtc) + parsed).toString();
        next.wallets = { ...next.wallets, [recipKey]: w };
        next.transactions = [
          {
            id: `${simHash}_recv`,
            hash: simHash,
            type: "Token Receive",
            tokenSymbol: symbol,
            decimals,
            amount: parsed.toString(),
            from: faucetSender,
            to: demoAccount,
            blockNumber: 146000 + prev.transactions.length,
            timestamp: Math.floor(Date.now() / 1000),
            status: "confirmed",
            source: "demo",
          },
          ...prev.transactions,
        ];
        return next;
      });
      return { hash: simHash };
    },
    [isDemoMode, demoAccount, persistDemoState]
  );

  const acquireLaunchpadToken = useCallback(
    async ({ token, rawQty }, onProgress) => {
      const tokenWei = ethers.parseUnits(String(rawQty), 18);
      const priceWei = BigInt(token.priceInGFTWei || 0);
      const gftCost = (tokenWei * priceWei) / 10n ** 18n;

      if (isDemoMode) {
        if (!token.launchActive) throw new Error("Launch is closed.");
        if (demoState.platformSettings.launchpadPaused) {
          throw new Error("Launchpad is paused by Platform Admin.");
        }
        if (BigInt(token.launchRemaining || 0) < tokenWei) {
          throw new Error("Requested amount exceeds remaining launchpad supply.");
        }
        const userKey = demoAccount.toLowerCase();
        const prevPurchased = BigInt(token.purchasedByWallet?.[userKey] || "0");
        if (BigInt(token.maxPerWallet || 0) > 0n && prevPurchased + tokenWei > BigInt(token.maxPerWallet)) {
          throw new Error("Exceeds max per-wallet allocation limit.");
        }
        if (gftCost > BigInt(demoWallet.gft || "0")) {
          throw new Error("Insufficient Demo GFT balance.");
        }

        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message:
            gftCost > 0n
              ? `Simulating GFT approval & acquiring ${rawQty} ${token.symbol} (DEMO DATA)...`
              : `Simulating free claim of ${rawQty} ${token.symbol} (DEMO DATA)...`,
          hash: simHash,
        });
        await waitMs(950);

        persistDemoState((prev) => {
          const w = { ...(prev.wallets[userKey] || { shm: "0", gft: "0", swbtc: "0" }) };
          w.gft = (BigInt(w.gft) - gftCost).toString();

          const nextTokens = prev.universityTokens.map((ut) => {
            if (ut.address.toLowerCase() !== token.address.toLowerCase()) return ut;
            const bals = { ...(ut.balances || {}) };
            bals[userKey] = (BigInt(bals[userKey] || "0") + tokenWei).toString();
            const purch = { ...(ut.purchasedByWallet || {}) };
            purch[userKey] = (BigInt(purch[userKey] || "0") + tokenWei).toString();
            return {
              ...ut,
              launchRemaining: (BigInt(ut.launchRemaining) - tokenWei).toString(),
              tokensSold: (BigInt(ut.tokensSold) + tokenWei).toString(),
              balances: bals,
              purchasedByWallet: purch,
            };
          });

          return {
            ...prev,
            wallets: { ...prev.wallets, [userKey]: w },
            universityTokens: nextTokens,
            transactions: [
              {
                id: `${simHash}_launch`,
                hash: simHash,
                type: "Launchpad Acquire",
                tokenSymbol: token.symbol,
                decimals: 18,
                amount: tokenWei.toString(),
                from: token.address,
                to: demoAccount,
                blockNumber: 146000 + prev.transactions.length,
                timestamp: Math.floor(Date.now() / 1000),
                status: "confirmed",
                source: "demo",
              },
              ...prev.transactions,
            ],
          };
        });
        return { hash: simHash, confirmed: true };
      }

      if (!signer) throw new Error("Connect MetaMask first.");
      if (gftCost > 0n) {
        if (liveGftBalance < gftCost) {
          throw new Error("Insufficient GFT balance.");
        }
        const gftContract = new ethers.Contract(addresses.GradFlowToken, ABIS.GradFlowToken, signer);
        const currentAllowance = await gftContract.allowance(liveAccount, token.address);
        if (currentAllowance < gftCost) {
          onProgress?.({ state: "pending", message: "Approving GFT in MetaMask...", hash: "" });
          const appTx = await gftContract.approve(token.address, gftCost);
          await appTx.wait();
        }
      }

      onProgress?.({
        state: "pending",
        message: `Confirming acquisition of ${rawQty} ${token.symbol} in MetaMask...`,
        hash: "",
      });
      const uniContract = new ethers.Contract(token.address, ABIS.UniversityToken, signer);
      const buyTx = await uniContract.buyTokens(tokenWei);
      onProgress?.({
        state: "pending",
        message: "Launchpad transaction submitted. Waiting for confirmation...",
        hash: buyTx.hash,
      });

      const receipt = await buyTx.wait();
      const ok = receipt && receipt.status === 1;
      recordSessionTx({
        id: `${buyTx.hash}_launch`,
        hash: buyTx.hash,
        type: "Launchpad Acquire",
        tokenSymbol: token.symbol,
        decimals: 18,
        amount: tokenWei.toString(),
        from: token.address,
        to: liveAccount,
        blockNumber: receipt?.blockNumber,
        timestamp: Math.floor(Date.now() / 1000),
        status: ok ? "confirmed" : "failed",
        source: "on-chain",
      });
      if (ok) await refreshChainData();
      return { hash: buyTx.hash, confirmed: ok };
    },
    [
      isDemoMode,
      demoState.platformSettings.launchpadPaused,
      demoAccount,
      demoWallet.gft,
      persistDemoState,
      signer,
      liveGftBalance,
      addresses.GradFlowToken,
      liveAccount,
      recordSessionTx,
      refreshChainData,
    ]
  );

  const createUniversityToken = useCallback(
    async (
      {
        universityId,
        name,
        symbol,
        initialSupplyWhole,
        launchAllocationWhole,
        priceInGft,
        maxPerWalletWhole,
        description,
        logoURI,
      },
      onProgress
    ) => {
      const priceWei = ethers.parseUnits(priceInGft || "0", 18);

      if (isDemoMode) {
        if (demoState.platformSettings.launchpadPaused) {
          throw new Error("Launchpad is currently paused by Platform Admin.");
        }
        const uni = demoState.universities.find((u) => u.id === Number(universityId));
        if (!uni || !uni.active) throw new Error("University is invalid or inactive.");
        const simHash = generateDemoHexHash();
        const demoTokenAddr = generateDemoWalletAddress();

        onProgress?.({
          state: "pending",
          message: `Simulating deployment of ${name} (${symbol}) ERC-20 contract (DEMO DATA)...`,
          hash: simHash,
        });
        await waitMs(1000);

        const totalWei = ethers.parseUnits(String(initialSupplyWhole), 18);
        const launchWei = ethers.parseUnits(String(launchAllocationWhole), 18);
        const treasuryWei = totalWei - launchWei;

        persistDemoState((prev) => ({
          ...prev,
          universityTokens: [
            {
              address: demoTokenAddr,
              universityId: uni.id,
              universityName: uni.name,
              name: name.trim(),
              symbol: symbol.trim().toUpperCase(),
              decimals: 18,
              totalSupply: totalWei.toString(),
              launchAllocation: launchWei.toString(),
              launchRemaining: launchWei.toString(),
              tokensSold: "0",
              priceInGFTWei: priceWei.toString(),
              maxPerWallet: ethers.parseUnits(String(maxPerWalletWhole || 0), 18).toString(),
              launchActive: launchAllocationWhole > 0,
              universityAdmin: demoAccount,
              description: description.trim(),
              logoURI: logoURI.trim(),
              launchedAt: Math.floor(Date.now() / 1000),
              balances: {
                [demoAccount.toLowerCase()]: treasuryWei.toString(),
              },
              purchasedByWallet: {},
            },
            ...prev.universityTokens,
          ],
          transactions: [
            {
              id: `${simHash}_create_token`,
              hash: simHash,
              type: "University Token Deployed",
              tokenSymbol: symbol.trim().toUpperCase(),
              decimals: 18,
              amount: totalWei.toString(),
              from: demoAccount,
              to: demoTokenAddr,
              blockNumber: 146000 + prev.transactions.length,
              timestamp: Math.floor(Date.now() / 1000),
              status: "confirmed",
              source: "demo",
            },
            ...prev.transactions,
          ],
        }));
        return { hash: simHash, tokenAddress: demoTokenAddr };
      }

      if (!signer) throw new Error("Connect MetaMask first.");
      const factory = new ethers.Contract(
        addresses.UniversityTokenFactory,
        ABIS.UniversityTokenFactory,
        signer
      );
      onProgress?.({
        state: "pending",
        message: "Deploying new UniversityToken ERC-20 contract via MetaMask...",
        hash: "",
      });
      const tx = await factory.createUniversityToken(
        BigInt(universityId),
        name.trim(),
        symbol.trim().toUpperCase(),
        BigInt(Math.floor(initialSupplyWhole)),
        BigInt(Math.floor(launchAllocationWhole)),
        priceWei,
        BigInt(Math.floor(Number(maxPerWalletWhole || 0))),
        description.trim(),
        logoURI.trim()
      );
      onProgress?.({
        state: "pending",
        message: "Deployment submitted. Waiting for block confirmation...",
        hash: tx.hash,
      });
      const receipt = await tx.wait();
      const iface = new ethers.Interface(ABIS.UniversityTokenFactory);
      let deployedAddr = "";
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog(log);
          if (parsed?.name === "UniversityTokenLaunched") deployedAddr = parsed.args.tokenAddress;
        } catch {
          // ignore
        }
      }
      recordSessionTx({
        id: `${tx.hash}_create_uni_token`,
        hash: tx.hash,
        type: "University Token Deployed",
        tokenSymbol: symbol.trim().toUpperCase(),
        timestamp: Math.floor(Date.now() / 1000),
        status: "confirmed",
        source: "on-chain",
      });
      await refreshChainData();
      return { hash: tx.hash, tokenAddress: deployedAddr };
    },
    [
      isDemoMode,
      demoState.platformSettings.launchpadPaused,
      demoState.universities,
      demoAccount,
      persistDemoState,
      signer,
      addresses.UniversityTokenFactory,
      recordSessionTx,
      refreshChainData,
    ]
  );

  const distributeUniversityToken = useCallback(
    async ({ tokenAddress, recipient, amountStr, reason }, onProgress) => {
      if (!ethers.isAddress(recipient)) throw new Error("Invalid recipient address.");
      const amountWei = ethers.parseUnits(amountStr, 18);

      if (isDemoMode) {
        const tok = demoState.universityTokens.find(
          (t) => t.address.toLowerCase() === tokenAddress.toLowerCase()
        );
        if (!tok) throw new Error("Token not found.");
        const adminKey = demoAccount.toLowerCase();
        const recipKey = recipient.toLowerCase();
        if (BigInt(tok.balances?.[adminKey] || "0") < amountWei) {
          throw new Error(`Insufficient ${tok.symbol} treasury balance in admin wallet.`);
        }
        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message: `Simulating distribution of ${amountStr} ${tok.symbol} (DEMO DATA)...`,
          hash: simHash,
        });
        await waitMs(850);

        persistDemoState((prev) => ({
          ...prev,
          universityTokens: prev.universityTokens.map((ut) => {
            if (ut.address.toLowerCase() !== tokenAddress.toLowerCase()) return ut;
            const bals = { ...(ut.balances || {}) };
            bals[adminKey] = (BigInt(bals[adminKey] || "0") - amountWei).toString();
            bals[recipKey] = (BigInt(bals[recipKey] || "0") + amountWei).toString();
            return { ...ut, balances: bals };
          }),
          transactions: [
            {
              id: `${simHash}_uni_dist`,
              hash: simHash,
              type: "University Token Distribute",
              tokenSymbol: tok.symbol,
              decimals: 18,
              amount: amountWei.toString(),
              from: demoAccount,
              to: recipient,
              blockNumber: 146000 + prev.transactions.length,
              timestamp: Math.floor(Date.now() / 1000),
              status: "confirmed",
              source: "demo",
            },
            ...prev.transactions,
          ],
        }));
        return { hash: simHash };
      }

      const contract = new ethers.Contract(tokenAddress, ABIS.UniversityToken, signer);
      onProgress?.({ state: "pending", message: "Confirm distribution in MetaMask...", hash: "" });
      const tx = await contract.distribute(recipient, amountWei, reason);
      onProgress?.({ state: "pending", message: "Distributing tokens...", hash: tx.hash });
      await tx.wait();
      await refreshChainData();
      return { hash: tx.hash };
    },
    [isDemoMode, demoState.universityTokens, demoAccount, persistDemoState, signer, refreshChainData]
  );

  const distributeDirectReward = useCallback(
    async ({ universityId, student, amountStr, category, reason }, onProgress) => {
      if (!ethers.isAddress(student)) throw new Error("Invalid student address.");
      const amountWei = ethers.parseUnits(amountStr, 18);

      if (isDemoMode) {
        const senderKey = demoAccount.toLowerCase();
        const recipKey = student.toLowerCase();
        if (BigInt(demoWallet.gft || "0") < amountWei) {
          throw new Error("Insufficient Demo GFT balance for reward distribution.");
        }
        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message: `Simulating ${amountStr} GFT reward payout (DEMO DATA)...`,
          hash: simHash,
        });
        await waitMs(850);

        persistDemoState((prev) => {
          const sW = { ...(prev.wallets[senderKey] || { shm: "0", gft: "0", swbtc: "0" }) };
          const rW = { ...(prev.wallets[recipKey] || { shm: "0", gft: "0", swbtc: "0" }) };
          sW.gft = (BigInt(sW.gft) - amountWei).toString();
          rW.gft = (BigInt(rW.gft) + amountWei).toString();

          return {
            ...prev,
            wallets: { ...prev.wallets, [senderKey]: sW, [recipKey]: rW },
            rewardHistory: [
              {
                id: prev.rewardHistory.length + 1,
                universityId: Number(universityId),
                campaignId: 0,
                distributor: demoAccount,
                recipient: student,
                amount: amountWei.toString(),
                category,
                reason,
                timestamp: Math.floor(Date.now() / 1000),
                source: "demo",
              },
              ...prev.rewardHistory,
            ],
            transactions: [
              {
                id: `${simHash}_reward_dist`,
                hash: simHash,
                type: "Reward Distributed",
                tokenSymbol: "GFT",
                decimals: 18,
                amount: amountWei.toString(),
                from: demoAccount,
                to: student,
                blockNumber: 146000 + prev.transactions.length,
                timestamp: Math.floor(Date.now() / 1000),
                status: "confirmed",
                source: "demo",
              },
              ...prev.transactions,
            ],
          };
        });
        return { hash: simHash };
      }

      const gft = new ethers.Contract(addresses.GradFlowToken, ABIS.GradFlowToken, signer);
      const allowance = await gft.allowance(liveAccount, addresses.RewardDistribution);
      if (allowance < amountWei) {
        onProgress?.({ state: "pending", message: "Approving GFT...", hash: "" });
        const appTx = await gft.approve(addresses.RewardDistribution, amountWei);
        await appTx.wait();
      }
      const rewards = new ethers.Contract(
        addresses.RewardDistribution,
        ABIS.RewardDistribution,
        signer
      );
      onProgress?.({ state: "pending", message: "Confirm reward in MetaMask...", hash: "" });
      const tx = await rewards.distributeReward(
        BigInt(universityId),
        student,
        amountWei,
        category,
        reason
      );
      await tx.wait();
      await refreshChainData();
      return { hash: tx.hash };
    },
    [
      isDemoMode,
      demoAccount,
      demoWallet.gft,
      persistDemoState,
      addresses.GradFlowToken,
      addresses.RewardDistribution,
      signer,
      liveAccount,
      refreshChainData,
    ]
  );

  const createRewardCampaign = useCallback(
    async ({ universityId, title, category, description, perStudentStr, maxClaims }, onProgress) => {
      const perStudentWei = ethers.parseUnits(perStudentStr, 18);
      const maxClaimsNum = BigInt(maxClaims);
      const totalEscrow = perStudentWei * maxClaimsNum;

      if (isDemoMode) {
        const senderKey = demoAccount.toLowerCase();
        if (BigInt(demoWallet.gft || "0") < totalEscrow) {
          throw new Error("Insufficient Demo GFT balance to fund campaign escrow.");
        }
        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message: "Simulating escrowed GFT reward campaign creation (DEMO DATA)...",
          hash: simHash,
        });
        await waitMs(850);

        persistDemoState((prev) => {
          const sW = { ...(prev.wallets[senderKey] || { shm: "0", gft: "0", swbtc: "0" }) };
          sW.gft = (BigInt(sW.gft) - totalEscrow).toString();
          const newId = prev.rewardCampaigns.length + 1;
          return {
            ...prev,
            wallets: { ...prev.wallets, [senderKey]: sW },
            rewardCampaigns: [
              ...prev.rewardCampaigns,
              {
                id: newId,
                universityId: Number(universityId),
                creator: demoAccount,
                title,
                category,
                description,
                rewardPerStudent: perStudentWei.toString(),
                maxClaims: Number(maxClaims),
                claimedCount: 0,
                active: true,
                createdAt: Math.floor(Date.now() / 1000),
                eligibleWallets: [DEMO_PERSONAS.student.address.toLowerCase()],
                claimedWallets: [],
              },
            ],
          };
        });
        return { hash: simHash };
      }

      const gft = new ethers.Contract(addresses.GradFlowToken, ABIS.GradFlowToken, signer);
      const allowance = await gft.allowance(liveAccount, addresses.RewardDistribution);
      if (allowance < totalEscrow) {
        onProgress?.({ state: "pending", message: "Approving GFT escrow...", hash: "" });
        const appTx = await gft.approve(addresses.RewardDistribution, totalEscrow);
        await appTx.wait();
      }
      const rewards = new ethers.Contract(
        addresses.RewardDistribution,
        ABIS.RewardDistribution,
        signer
      );
      onProgress?.({ state: "pending", message: "Creating reward campaign...", hash: "" });
      const tx = await rewards.createRewardCampaign(
        BigInt(universityId),
        title,
        category,
        description,
        perStudentWei,
        maxClaimsNum
      );
      await tx.wait();
      await refreshChainData();
      return { hash: tx.hash };
    },
    [
      isDemoMode,
      demoAccount,
      demoWallet.gft,
      persistDemoState,
      addresses.GradFlowToken,
      addresses.RewardDistribution,
      signer,
      liveAccount,
      refreshChainData,
    ]
  );

  const approveEligibleStudents = useCallback(
    async ({ campaignId, students }, onProgress) => {
      if (isDemoMode) {
        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message: "Simulating student eligibility whitelist (DEMO DATA)...",
          hash: simHash,
        });
        await waitMs(600);
        persistDemoState((prev) => ({
          ...prev,
          rewardCampaigns: prev.rewardCampaigns.map((c) => {
            if (c.id !== Number(campaignId)) return c;
            const merged = new Set([
              ...(c.eligibleWallets || []),
              ...students.map((s) => s.toLowerCase()),
            ]);
            return { ...c, eligibleWallets: Array.from(merged) };
          }),
        }));
        return { hash: simHash };
      }

      const rewards = new ethers.Contract(
        addresses.RewardDistribution,
        ABIS.RewardDistribution,
        signer
      );
      onProgress?.({ state: "pending", message: "Approving student eligibility...", hash: "" });
      const tx = await rewards.setEligibleStudents(BigInt(campaignId), students, true);
      await tx.wait();
      await refreshChainData();
      return { hash: tx.hash };
    },
    [isDemoMode, persistDemoState, addresses.RewardDistribution, signer, refreshChainData]
  );

  const claimRewardCampaign = useCallback(
    async (campaign, onProgress) => {
      if (isDemoMode) {
        const userKey = demoAccount.toLowerCase();
        if (!campaign.active) throw new Error("Campaign is closed.");
        if (!campaign.eligibleForUser) throw new Error("Wallet not whitelisted for this campaign.");
        if (campaign.claimedByUser) throw new Error("Reward already claimed.");

        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message: `Simulating claim of ${ethers.formatUnits(campaign.rewardPerStudent, 18)} GFT (DEMO DATA)...`,
          hash: simHash,
        });
        await waitMs(850);

        persistDemoState((prev) => {
          const w = { ...(prev.wallets[userKey] || { shm: "0", gft: "0", swbtc: "0" }) };
          w.gft = (BigInt(w.gft) + BigInt(campaign.rewardPerStudent)).toString();
          return {
            ...prev,
            wallets: { ...prev.wallets, [userKey]: w },
            rewardCampaigns: prev.rewardCampaigns.map((c) =>
              c.id === campaign.id
                ? {
                    ...c,
                    claimedCount: c.claimedCount + 1,
                    claimedWallets: [...(c.claimedWallets || []), userKey],
                  }
                : c
            ),
            rewardHistory: [
              {
                id: prev.rewardHistory.length + 1,
                universityId: campaign.universityId,
                campaignId: campaign.id,
                distributor: campaign.creator,
                recipient: demoAccount,
                amount: campaign.rewardPerStudent.toString(),
                category: campaign.category,
                reason: campaign.title,
                timestamp: Math.floor(Date.now() / 1000),
                source: "demo",
              },
              ...prev.rewardHistory,
            ],
            transactions: [
              {
                id: `${simHash}_reward_claim`,
                hash: simHash,
                type: "Reward Claim",
                tokenSymbol: "GFT",
                decimals: 18,
                amount: campaign.rewardPerStudent.toString(),
                from: DEMO_CONTRACT_ADDRESSES.RewardDistribution,
                to: demoAccount,
                blockNumber: 146000 + prev.transactions.length,
                timestamp: Math.floor(Date.now() / 1000),
                status: "confirmed",
                source: "demo",
              },
              ...prev.transactions,
            ],
          };
        });
        return { hash: simHash };
      }

      const rewards = new ethers.Contract(
        addresses.RewardDistribution,
        ABIS.RewardDistribution,
        signer
      );
      onProgress?.({ state: "pending", message: "Confirm reward claim in MetaMask...", hash: "" });
      const tx = await rewards.claimCampaignReward(campaign.id);
      await tx.wait();
      await refreshChainData();
      return { hash: tx.hash };
    },
    [isDemoMode, demoAccount, persistDemoState, addresses.RewardDistribution, signer, refreshChainData]
  );

  const registerUniversity = useCallback(
    async ({ name, code, country, adminWallet }, onProgress) => {
      if (!ethers.isAddress(adminWallet)) throw new Error("Invalid administrator address.");
      if (isDemoMode) {
        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message: `Simulating university registration for ${name} (DEMO DATA)...`,
          hash: simHash,
        });
        await waitMs(750);
        persistDemoState((prev) => ({
          ...prev,
          universities: [
            ...prev.universities,
            {
              id: prev.universities.length + 1,
              name: name.trim(),
              code: code.trim().toUpperCase(),
              country: country?.trim() || "Global",
              primaryAdmin: ethers.getAddress(adminWallet),
              active: true,
              createdAt: Math.floor(Date.now() / 1000),
            },
          ],
        }));
        return { hash: simHash };
      }

      const factory = new ethers.Contract(
        addresses.UniversityTokenFactory,
        ABIS.UniversityTokenFactory,
        signer
      );
      onProgress?.({ state: "pending", message: "Registering university on-chain...", hash: "" });
      const tx = await factory.registerUniversity(name, code, country || "Global", adminWallet);
      await tx.wait();
      await refreshChainData();
      return { hash: tx.hash };
    },
    [isDemoMode, persistDemoState, addresses.UniversityTokenFactory, signer, refreshChainData]
  );

  const toggleUniversityActive = useCallback(
    async (uni) => {
      if (isDemoMode) {
        persistDemoState((prev) => ({
          ...prev,
          universities: prev.universities.map((u) =>
            u.id === uni.id ? { ...u, active: !u.active } : u
          ),
        }));
        return;
      }
      const factory = new ethers.Contract(
        addresses.UniversityTokenFactory,
        ABIS.UniversityTokenFactory,
        signer
      );
      const tx = await factory.setUniversityActive(uni.id, !uni.active);
      await tx.wait();
      await refreshChainData();
    },
    [isDemoMode, persistDemoState, addresses.UniversityTokenFactory, signer, refreshChainData]
  );

  const updatePlatformSettings = useCallback(
    async ({ feeBps, launchpadPaused }, onProgress) => {
      if (isDemoMode) {
        const simHash = generateDemoHexHash();
        onProgress?.({
          state: "pending",
          message: "Updating Demo Platform settings...",
          hash: simHash,
        });
        await waitMs(500);
        persistDemoState((prev) => ({
          ...prev,
          platformSettings: { feeBps: Number(feeBps), launchpadPaused: Boolean(launchpadPaused) },
        }));
        return { hash: simHash };
      }
      const factory = new ethers.Contract(
        addresses.UniversityTokenFactory,
        ABIS.UniversityTokenFactory,
        signer
      );
      onProgress?.({ state: "pending", message: "Updating platform settings on-chain...", hash: "" });
      const tx = await factory.setPlatformSettings(BigInt(feeBps || 0), launchpadPaused);
      await tx.wait();
      await refreshChainData();
      return { hash: tx.hash };
    },
    [isDemoMode, persistDemoState, addresses.UniversityTokenFactory, signer, refreshChainData]
  );

  const signMessage = useCallback(
    async (message) => {
      if (isDemoMode) {
        return `0xDEMO_SIG_${generateDemoHexHash().slice(2, 34)}`;
      }
      if (!signer) throw new Error("Connect wallet to sign action");
      return signer.signMessage(message);
    },
    [isDemoMode, signer]
  );

  const updateContractAddresses = useCallback(
    async (nextAddresses) => {
      saveContractOverrides(chainId, nextAddresses);
      await refreshChainData();
    },
    [chainId, refreshChainData]
  );

  // Listen to MetaMask events only in live modes
  useEffect(() => {
    if (isDemoMode || !window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      if (!accounts || accounts.length === 0) {
        disconnectWallet();
      } else if (provider) {
        const nextSigner = await provider.getSigner();
        const nextAcc = await nextSigner.getAddress();
        setSigner(nextSigner);
        setLiveAccount(nextAcc);
        refreshChainData(provider, nextAcc, liveChainId);
      }
    };

    const handleChainChanged = async () => {
      if (liveAccount) {
        const nextProvider = new ethers.BrowserProvider(window.ethereum);
        const nextSigner = await nextProvider.getSigner();
        const net = await nextProvider.getNetwork();
        const nextCid = Number(net.chainId);
        setProvider(nextProvider);
        setSigner(nextSigner);
        setLiveChainId(nextCid);
        refreshChainData(nextProvider, liveAccount, nextCid);
      }
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);
    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [isDemoMode, provider, liveAccount, liveChainId, disconnectWallet, refreshChainData]);

  // Hydrate unified view state from Demo or Live
  const shmBalance = isDemoMode ? BigInt(demoWallet.shm || "0") : liveShmBalance;
  const gftBalance = isDemoMode ? BigInt(demoWallet.gft || "0") : liveGftBalance;
  const gftTotalSupply = isDemoMode ? ethers.parseUnits("1000000", 18) : liveGftTotalSupply;
  const swbtcBalance = isDemoMode ? BigInt(demoWallet.swbtc || "0") : liveSwbtcBalance;
  const swbtcTotalSupply = isDemoMode ? ethers.parseUnits("21", 8) : liveSwbtcTotalSupply;
  const swbtcDisclosure = isDemoMode
    ? "DEMO DATA — Simulated 8-decimal ERC-20 wrapped representation of BTC on Shardeum EVM. Not native Bitcoin."
    : liveSwbtcDisclosure;

  const universities = isDemoMode ? demoState.universities : liveUniversities;

  const universityTokens = isDemoMode
    ? demoState.universityTokens.map((t) => ({
        ...t,
        totalSupply: BigInt(t.totalSupply),
        launchAllocation: BigInt(t.launchAllocation),
        launchRemaining: BigInt(t.launchRemaining),
        tokensSold: BigInt(t.tokensSold),
        priceInGFTWei: BigInt(t.priceInGFTWei),
        maxPerWallet: BigInt(t.maxPerWallet),
        balance: BigInt(t.balances?.[demoAccountKey] || "0"),
        purchasedByUser: BigInt(t.purchasedByWallet?.[demoAccountKey] || "0"),
        holders: Object.entries(t.balances || {})
          .filter(([, bal]) => BigInt(bal) > 0n)
          .map(([addr]) => addr),
      }))
    : liveUniversityTokens;

  const customTokens = isDemoMode
    ? demoState.customTokens.map((t) => ({ ...t, balance: BigInt(t.balance || "0") }))
    : liveCustomTokens;

  const rewardCampaigns = isDemoMode
    ? demoState.rewardCampaigns.map((c) => ({
        ...c,
        rewardPerStudent: BigInt(c.rewardPerStudent),
        eligibleForUser: (c.eligibleWallets || []).includes(demoAccountKey),
        claimedByUser: (c.claimedWallets || []).includes(demoAccountKey),
      }))
    : liveRewardCampaigns;

  const rewardHistory = isDemoMode
    ? demoState.rewardHistory.map((r) => ({ ...r, amount: BigInt(r.amount) }))
    : liveRewardHistory;

  const isPlatformAdmin = isDemoMode
    ? demoAccountKey === DEMO_PERSONAS.platformAdmin.address.toLowerCase()
    : liveIsPlatformAdmin;

  const adminUniversityIds = isDemoMode
    ? demoState.universities
        .filter((u) => u.active && u.primaryAdmin.toLowerCase() === demoAccountKey)
        .map((u) => u.id)
    : liveAdminUniversityIds;

  const isUniversityAdmin = isDemoMode ? adminUniversityIds.length > 0 : liveIsUniversityAdmin;
  const platformSettings = isDemoMode ? demoState.platformSettings : livePlatformSettings;

  const allSupportedTokens = [
    ...(addresses.GradFlowToken
      ? [
          {
            address: addresses.GradFlowToken,
            name: "GradFlow Token",
            symbol: "GFT",
            decimals: 18,
            balance: gftBalance,
            totalSupply: gftTotalSupply,
            category: "Native Utility",
          },
        ]
      : []),
    ...(addresses.WrappedBTCAsset
      ? [
          {
            address: addresses.WrappedBTCAsset,
            name: "Shardeum Wrapped BTC (ERC-20)",
            symbol: "sWBTC",
            decimals: 8,
            balance: swbtcBalance,
            totalSupply: swbtcTotalSupply,
            category: "Bitcoin-Linked (Wrapped)",
          },
        ]
      : []),
    ...universityTokens.map((t) => ({
      ...t,
      category: "University Token",
    })),
    ...customTokens.map((t) => ({
      ...t,
      category: "Imported ERC-20",
    })),
  ];

  const mergedTransactions = isDemoMode
    ? demoState.transactions.map((t) => ({
        ...t,
        amount: t.amount !== undefined ? BigInt(t.amount) : undefined,
      }))
    : (() => {
        const map = new Map();
        for (const tx of onChainTxs) map.set(tx.hash.toLowerCase(), tx);
        for (const stx of sessionTxs) {
          if (!stx.hash) continue;
          const key = stx.hash.toLowerCase();
          if (!map.has(key)) map.set(key, stx);
          else {
            const existing = map.get(key);
            map.set(key, {
              ...existing,
              type: stx.type || existing.type,
              status: stx.status || existing.status,
            });
          }
        }
        return Array.from(map.values()).sort(
          (a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0)
        );
      })();

  const value = {
    envMode,
    setEnvMode,
    isDemoMode,
    demoState,
    persistDemoState,
    activePersona: demoState.activePersona,
    enterDemoMode,
    switchDemoPersona,
    generateNewDemoWallet,
    resetDemoData,
    provider,
    signer,
    account,
    chainId,
    connected,
    connecting,
    loadingData,
    error,
    setError,
    networkConfig,
    addresses,
    hasDeployedContracts,
    shmBalance,
    gftBalance,
    gftTotalSupply,
    swbtcBalance,
    swbtcTotalSupply,
    swbtcDisclosure,
    universities,
    universityTokens,
    customTokens,
    allSupportedTokens,
    rewardCampaigns,
    rewardHistory,
    mergedTransactions,
    isPlatformAdmin,
    isUniversityAdmin,
    adminUniversityIds,
    platformSettings,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    refreshChainData,
    importCustomToken,
    removeCustomToken,
    sendAsset,
    simulateDemoReceive,
    acquireLaunchpadToken,
    createUniversityToken,
    distributeUniversityToken,
    distributeDirectReward,
    createRewardCampaign,
    approveEligibleStudents,
    claimRewardCampaign,
    registerUniversity,
    toggleUniversityActive,
    updatePlatformSettings,
    signMessage,
    recordSessionTx,
    updateContractAddresses,
  };

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
}

export function useWeb3() {
  const ctx = useContext(Web3Context);
  if (!ctx) throw new Error("useWeb3 must be used within Web3Provider");
  return ctx;
}
