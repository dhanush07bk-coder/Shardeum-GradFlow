import React, { useState } from "react";
import { ethers } from "ethers";
import { QRCodeSVG } from "qrcode.react";
import {
  Copy,
  Check,
  Send,
  QrCode,
  Plus,
  Trash2,
  ExternalLink,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Bitcoin,
  ShieldAlert,
  Sparkles,
  Download,
} from "lucide-react";
import { useWeb3 } from "../context/Web3Context";
import { MINIMAL_ERC20_ABI } from "../contracts/config";
import {
  explorerAddrUrl,
  explorerTxUrl,
  formatAmount,
  formatTimestamp,
  parseWeb3Error,
  shortAddr,
} from "../lib/format";

export function WalletPage({ onNavigate }) {
  const {
    isDemoMode,
    connected,
    account,
    chainId,
    networkConfig,
    shmBalance,
    allSupportedTokens,
    mergedTransactions,
    importCustomToken,
    removeCustomToken,
    generateNewDemoWallet,
    disconnectWallet,
  } = useWeb3();

  const [copied, setCopied] = useState(false);
  const [importAddr, setImportAddr] = useState("");
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState({ type: "", text: "" });

  if (!connected) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 36 }}>
        <h2>Wallet Not Connected</h2>
        <p style={{ color: "var(--text-secondary)", margin: "10px auto 18px", maxWidth: 460 }}>
          Enter Demo Mode or connect MetaMask to view balances, import tokens, and run transactions.
        </p>
        <button className="btn btn-primary" onClick={() => onNavigate("connect")}>
          Open Demo Login / Wallet
        </button>
      </div>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleImport = async (e) => {
    e.preventDefault();
    setImporting(true);
    setImportStatus({ type: "", text: "" });
    try {
      const info = await importCustomToken(importAddr.trim());
      setImportAddr("");
      setImportStatus({
        type: "green",
        text: `Imported ${info.name} (${info.symbol}) at ${shortAddr(info.address, 5)}${isDemoMode ? " (DEMO DATA)" : ""}.`,
      });
    } catch (err) {
      setImportStatus({ type: "rose", text: parseWeb3Error(err) });
    } finally {
      setImporting(false);
    }
  };

  const addrExplorer = !isDemoMode ? explorerAddrUrl(chainId, account) : "";

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My GradFlow Wallet</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Generated Demo Wallet with simulated balances (DEMO DATA)"
              : "Non-custodial MetaMask wallet on Shardeum EVM"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate("send")}>
            <Send size={15} /> Send
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("receive")}>
            <QrCode size={15} /> Receive
          </button>
          {isDemoMode && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => generateNewDemoWallet()}
            >
              <Sparkles size={15} /> New Demo Address
            </button>
          )}
          <button
            className="btn btn-danger btn-sm"
            onClick={() => {
              disconnectWallet();
              onNavigate("connect");
            }}
          >
            <LogOut size={15} /> Disconnect
          </button>
        </div>
      </div>

      {/* Account Summary Card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
          <div>
            <div className="stat-label">
              {isDemoMode ? "Demo Wallet Address (Simulated)" : "Connected Wallet Address"}
            </div>
            <div className="mono" style={{ fontSize: "1.05rem", marginTop: 6, wordBreak: "break-all" }}>
              {account}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
              <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copied" : "Copy Address"}
              </button>
              {addrExplorer && (
                <a className="btn btn-ghost btn-sm" href={addrExplorer} target="_blank" rel="noreferrer">
                  View on Explorer <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <div className="stat-label">
              Native Balance ({networkConfig?.symbol || "SHM"}){" "}
              {isDemoMode && <span className="badge badge-amber">DEMO DATA</span>}
            </div>
            <div className="stat-value">{formatAmount(shmBalance, 18, 4)} SHM</div>
            <div className="stat-sub">
              {isDemoMode ? "Simulated Shardeum Testnet" : networkConfig?.name || `Chain ID ${chainId}`}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Supported & Imported Tokens */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3>Supported & Imported Tokens</h3>
            {isDemoMode && <span className="badge badge-amber">DEMO DATA</span>}
          </div>
          {allSupportedTokens.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
              No ERC-20 tokens configured on this network yet. Import one by contract address.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {allSupportedTokens.map((t) => (
                <div
                  key={t.address}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: 12,
                    borderRadius: 12,
                    background: "rgba(8, 13, 30, 0.72)",
                    border: "1px solid var(--border-subtle)",
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {t.name} <span className="mono" style={{ color: "var(--text-muted)" }}>({t.symbol})</span>
                    </div>
                    <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {shortAddr(t.address, 6)} • {t.category}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="mono" style={{ fontWeight: 600 }}>
                      {formatAmount(t.balance, t.decimals, 4)} {t.symbol}
                    </div>
                    {t.isCustom && (
                      <button
                        className="btn btn-ghost btn-sm"
                        title="Remove imported token"
                        onClick={() => removeCustomToken(t.address)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Import Custom Token */}
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>Import Token by Contract Address</h3>
          <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", marginBottom: 16 }}>
            {isDemoMode
              ? "In Demo Mode, paste any valid 0x... EVM address to simulate importing a custom ERC-20 token."
              : "Add any ERC-20 contract deployed on your connected Shardeum network."}
          </p>

          <form onSubmit={handleImport}>
            <div className="form-group">
              <label className="form-label">ERC-20 Contract Address</label>
              <input
                className="input mono"
                placeholder="0x..."
                value={importAddr}
                onChange={(e) => setImportAddr(e.target.value)}
                required
              />
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn btn-primary" type="submit" disabled={importing}>
                <Plus size={16} />
                {importing ? "Verifying..." : "Import ERC-20 Token"}
              </button>
              {isDemoMode && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setImportAddr("0x1234567890AbcdEF1234567890aBcdef12345678")}
                >
                  Fill Sample Address
                </button>
              )}
            </div>
          </form>

          {importStatus.text && (
            <div className={`alert alert-${importStatus.type}`} style={{ marginTop: 14 }}>
              {importStatus.text}
            </div>
          )}
        </div>
      </div>

      {/* Wallet Recent Transactions */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3>Recent Wallet Transactions</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate("transactions")}>
            View All
          </button>
        </div>
        {mergedTransactions.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
            No transactions recorded yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Asset</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Source</th>
                  <th>Hash</th>
                </tr>
              </thead>
              <tbody>
                {mergedTransactions.slice(0, 6).map((tx) => {
                  const isDemoTx = tx.source === "demo";
                  const link = !isDemoTx ? explorerTxUrl(chainId, tx.hash) : "";
                  return (
                    <tr key={tx.id || tx.hash}>
                      <td>{tx.type}</td>
                      <td className="mono">{tx.tokenSymbol || "SHM"}</td>
                      <td className="mono">
                        {tx.amount !== undefined
                          ? formatAmount(tx.amount, tx.decimals || 18, 4)
                          : "—"}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            tx.status === "confirmed"
                              ? "badge-green"
                              : tx.status === "failed"
                              ? "badge-rose"
                              : "badge-amber"
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${isDemoTx ? "badge-amber" : "badge-blue"}`}>
                          {isDemoTx ? "DEMO DATA" : "On-Chain"}
                        </span>
                      </td>
                      <td className="mono">
                        {link ? (
                          <a href={link} target="_blank" rel="noreferrer">
                            {shortAddr(tx.hash, 6)} <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span>{shortAddr(tx.hash, 6)}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AssetsPage({ onNavigate, onSelectToken }) {
  const {
    isDemoMode,
    connected,
    chainId,
    shmBalance,
    allSupportedTokens,
    swbtcBalance,
    swbtcTotalSupply,
    swbtcDisclosure,
    addresses,
    mergedTransactions,
  } = useWeb3();

  const btcTxs = mergedTransactions.filter((t) => t.tokenSymbol === "sWBTC");

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Assets & Bitcoin-Linked Representations</h1>
          <p className="page-subtitle">
            Manage Shardeum SHM, GFT, University Tokens, and wrapped Bitcoin-linked ERC-20 assets
          </p>
        </div>
        {connected && (
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate("send")}>
            <Send size={15} /> Transfer Asset
          </button>
        )}
      </div>

      {/* Bitcoin-Linked Asset Section */}
      <div className="card" style={{ marginBottom: 22, borderColor: "rgba(245, 158, 11, 0.3)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "var(--amber-soft)",
                display: "grid",
                placeItems: "center",
                color: "#fbbf24",
                flexShrink: 0,
              }}
            >
              <Bitcoin size={22} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h3>Shardeum Wrapped BTC (sWBTC)</h3>
                <span className="badge badge-amber">ERC-20 Wrapped Representation</span>
                {isDemoMode && <span className="badge badge-amber">DEMO DATA</span>}
              </div>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", marginTop: 6, maxWidth: 680 }}>
                {swbtcDisclosure}
              </p>
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <div className="stat-label">Your sWBTC Balance</div>
            <div className="stat-value">{connected ? formatAmount(swbtcBalance, 8, 6) : "0"} sWBTC</div>
            <div className="stat-sub">
              Supply: {formatAmount(swbtcTotalSupply, 8, 2)} sWBTC (8 decimals)
            </div>
          </div>
        </div>

        <div className="alert alert-amber" style={{ marginTop: 16 }}>
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Architectural Disclosure:</strong> sWBTC is an 8-decimal ERC-20 smart contract on
            the Shardeum EVM network (
            <span className="mono">{addresses.WrappedBTCAsset || "Not deployed"}</span>) and is{" "}
            <strong>not native Bitcoin (BTC)</strong>. Direct Bitcoin L1 deposits, withdrawals, and
            BTC bridging are not fabricated or claimed here.
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <h4 style={{ marginBottom: 10 }}>sWBTC Transfer History</h4>
          {btcTxs.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
              No sWBTC transfers observed yet.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Counterparty</th>
                    <th>Timestamp</th>
                    <th>Source</th>
                    <th>Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {btcTxs.map((tx) => (
                    <tr key={tx.id || tx.hash}>
                      <td>{tx.type}</td>
                      <td className="mono">{formatAmount(tx.amount, 8, 6)} sWBTC</td>
                      <td className="mono">{shortAddr(tx.to || tx.from, 5)}</td>
                      <td>{formatTimestamp(tx.timestamp)}</td>
                      <td>
                        <span className={`badge ${tx.source === "demo" ? "badge-amber" : "badge-blue"}`}>
                          {tx.source === "demo" ? "DEMO DATA" : "On-Chain"}
                        </span>
                      </td>
                      <td className="mono">
                        {tx.source !== "demo" && explorerTxUrl(chainId, tx.hash) ? (
                          <a href={explorerTxUrl(chainId, tx.hash)} target="_blank" rel="noreferrer">
                            {shortAddr(tx.hash, 5)}
                          </a>
                        ) : (
                          shortAddr(tx.hash, 5)
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* All Assets Table */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3>All Supported Campus Assets</h3>
          {isDemoMode && <span className="badge badge-amber">DEMO DATA</span>}
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Category</th>
                <th>Contract</th>
                <th>Balance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>Shardeum</strong> <span className="mono">(SHM)</span>
                </td>
                <td><span className="badge badge-blue">Native L1 Gas</span></td>
                <td className="mono">Native Currency</td>
                <td className="mono">{connected ? formatAmount(shmBalance, 18, 4) : "0"} SHM</td>
                <td>
                  <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("send")}>
                    Send
                  </button>
                </td>
              </tr>
              {allSupportedTokens.map((token) => (
                <tr key={token.address}>
                  <td>
                    <strong>{token.name}</strong> <span className="mono">({token.symbol})</span>
                  </td>
                  <td><span className="badge">{token.category}</span></td>
                  <td className="mono">
                    {!isDemoMode && explorerAddrUrl(chainId, token.address) ? (
                      <a href={explorerAddrUrl(chainId, token.address)} target="_blank" rel="noreferrer">
                        {shortAddr(token.address, 6)}
                      </a>
                    ) : (
                      <span>
                        {shortAddr(token.address, 6)} {isDemoMode ? "(Demo)" : ""}
                      </span>
                    )}
                  </td>
                  <td className="mono">
                    {connected ? formatAmount(token.balance, token.decimals, 4) : "0"} {token.symbol}
                  </td>
                  <td style={{ display: "flex", gap: 8 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("send")}>
                      Send
                    </button>
                    {token.universityId && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => onSelectToken(token.address)}
                      >
                        Details
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SendPage({ onNavigate }) {
  const {
    isDemoMode,
    connected,
    provider,
    signer,
    account,
    chainId,
    shmBalance,
    allSupportedTokens,
    sendAsset,
  } = useWeb3();

  const [selectedAsset, setSelectedAsset] = useState("NATIVE_SHM");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [gasEstimate, setGasEstimate] = useState("");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [status, setStatus] = useState({ state: "idle", message: "", hash: "" });

  if (!connected) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 36 }}>
        <h2>Connect Wallet to Send Assets</h2>
        <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => onNavigate("connect")}>
          Open Demo Login / Wallet
        </button>
      </div>
    );
  }

  const activeToken =
    selectedAsset === "NATIVE_SHM"
      ? { symbol: "SHM", decimals: 18, balance: shmBalance, name: "Shardeum Native" }
      : allSupportedTokens.find((t) => t.address === selectedAsset) || {
          symbol: "TOKEN",
          decimals: 18,
          balance: 0n,
        };

  const validateInputs = () => {
    if (!ethers.isAddress(recipient.trim())) {
      return "Enter a valid Shardeum EVM recipient address (0x...).";
    }
    if (!amount || Number(amount) <= 0) {
      return "Enter a transfer amount greater than zero.";
    }
    try {
      const parsed = ethers.parseUnits(amount, activeToken.decimals);
      if (parsed > BigInt(activeToken.balance || 0)) {
        return `Insufficient ${activeToken.symbol} balance.`;
      }
    } catch {
      return "Invalid decimal amount for this token.";
    }
    return "";
  };

  const handleEstimateGas = async () => {
    const errMsg = validateInputs();
    if (errMsg) {
      setStatus({ state: "error", message: errMsg, hash: "" });
      return;
    }
    if (isDemoMode) {
      const gasUnits = selectedAsset === "NATIVE_SHM" ? "21000" : "54280";
      setGasEstimate(`${gasUnits} gas units (~0.00042 SHM simulated fee • DEMO DATA)`);
      setStatus({ state: "idle", message: "", hash: "" });
      return;
    }
    try {
      const parsed = ethers.parseUnits(amount, activeToken.decimals);
      let estGas;
      if (selectedAsset === "NATIVE_SHM") {
        estGas = await provider.estimateGas({
          from: account,
          to: recipient.trim(),
          value: parsed,
        });
      } else {
        const contract = new ethers.Contract(selectedAsset, MINIMAL_ERC20_ABI, signer);
        estGas = await contract.transfer.estimateGas(recipient.trim(), parsed);
      }
      const feeData = await provider.getFeeData();
      const feeWei = estGas * (feeData.gasPrice || 0n);
      setGasEstimate(`${estGas.toString()} gas units (~${formatAmount(feeWei, 18, 6)} SHM estimated fee)`);
      setStatus({ state: "idle", message: "", hash: "" });
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const errMsg = validateInputs();
    if (errMsg) {
      setStatus({ state: "error", message: errMsg, hash: "" });
      return;
    }

    try {
      const res = await sendAsset(
        {
          selectedAsset,
          recipient: recipient.trim(),
          amountStr: amount,
          tokenMeta: activeToken,
          simulateFailure,
        },
        (prog) => setStatus(prog)
      );
      setStatus({
        state: res.confirmed ? "success" : "error",
        message: res.confirmed
          ? `${isDemoMode ? "[DEMO DATA] Simulated transfer of" : "Sent"} ${amount} ${
              activeToken.symbol
            } to ${shortAddr(recipient.trim(), 6)}.`
          : "Transaction reverted on-chain.",
        hash: res.hash,
      });
      if (res.confirmed) setAmount("");
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Send Tokens</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Simulate token transfers in Demo Mode (DEMO DATA — no live chain transaction)"
              : "Transfer SHM, GFT, University Tokens, or sWBTC on Shardeum"}
          </p>
        </div>
        {isDemoMode && <span className="badge badge-amber">Simulated Transfers</span>}
      </div>

      <div className="card">
        <form onSubmit={handleSend}>
          <div className="form-group">
            <label className="form-label">Select Asset</label>
            <select
              className="select"
              value={selectedAsset}
              onChange={(e) => {
                setSelectedAsset(e.target.value);
                setGasEstimate("");
              }}
            >
              <option value="NATIVE_SHM">
                SHM — Native Shardeum ({formatAmount(shmBalance, 18, 4)} available)
              </option>
              {allSupportedTokens.map((t) => (
                <option key={t.address} value={t.address}>
                  {t.symbol} — {t.name} ({formatAmount(t.balance, t.decimals, 4)} available)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label className="form-label">Recipient Wallet Address</label>
              {isDemoMode && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: "2px 6px", fontSize: "0.75rem" }}
                  onClick={() => setRecipient("0x44B000000000000000000000000000000000991A")}
                >
                  Fill Sample Student
                </button>
              )}
            </div>
            <input
              className="input mono"
              placeholder="0x..."
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label className="form-label">Amount ({activeToken.symbol})</label>
              <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                Balance: {formatAmount(activeToken.balance, activeToken.decimals, 6)} {activeToken.symbol}
              </span>
            </div>
            <input
              className="input mono"
              type="number"
              step="any"
              min="0"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          {isDemoMode && (
            <div className="form-group">
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                />
                Simulate transaction failure (test error & failed history state)
              </label>
            </div>
          )}

          {gasEstimate && (
            <div className="alert alert-info" style={{ marginBottom: 14 }}>
              Estimated Fee: <span className="mono">{gasEstimate}</span>
            </div>
          )}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-secondary" onClick={handleEstimateGas}>
              Estimate Gas
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={status.state === "pending"}
            >
              {status.state === "pending" ? <Loader2 size={16} /> : <Send size={16} />}
              {status.state === "pending"
                ? "Processing..."
                : isDemoMode
                ? `Simulate Send ${activeToken.symbol}`
                : `Send ${activeToken.symbol}`}
            </button>
          </div>
        </form>

        {status.state !== "idle" && (
          <div
            className={`alert ${
              status.state === "success"
                ? "alert-green"
                : status.state === "error"
                ? "alert-rose"
                : "alert-info"
            }`}
            style={{ marginTop: 16 }}
          >
            {status.state === "success" ? (
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
            ) : status.state === "error" ? (
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
            ) : (
              <Loader2 size={18} style={{ flexShrink: 0 }} />
            )}
            <div style={{ wordBreak: "break-all" }}>
              <div>{status.message}</div>
              {status.hash && (
                <div className="mono" style={{ fontSize: "0.8rem", marginTop: 4 }}>
                  {isDemoMode ? "Simulated Hash (DEMO DATA):" : "Hash:"} {status.hash}{" "}
                  {!isDemoMode && explorerTxUrl(chainId, status.hash) && (
                    <a href={explorerTxUrl(chainId, status.hash)} target="_blank" rel="noreferrer">
                      View on Explorer <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ReceivePage({ onNavigate }) {
  const {
    isDemoMode,
    connected,
    account,
    allSupportedTokens,
    networkConfig,
    simulateDemoReceive,
  } = useWeb3();

  const [copied, setCopied] = useState(false);
  const [simAsset, setSimAsset] = useState("GFT");
  const [simAmount, setSimAmount] = useState("250");
  const [simStatus, setSimStatus] = useState({ state: "", message: "" });

  if (!connected) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 36 }}>
        <h2>Connect Wallet to Receive Assets</h2>
        <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => onNavigate("connect")}>
          Open Demo Login / Wallet
        </button>
      </div>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleSimulateReceive = async (e) => {
    e.preventDefault();
    try {
      await simulateDemoReceive({ symbol: simAsset, amountStr: simAmount }, (prog) =>
        setSimStatus({ state: prog.state, message: prog.message })
      );
      setSimStatus({
        state: "success",
        message: `[DEMO DATA] Received +${simAmount} ${simAsset} into your Demo Wallet.`,
      });
    } catch (err) {
      setSimStatus({ state: "error", message: parseWeb3Error(err) });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Receive Tokens</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Copy your generated Demo Wallet address, scan QR code, or simulate incoming transfers"
              : "Share your Shardeum wallet address or QR code to receive assets"}
          </p>
        </div>
        {isDemoMode && <span className="badge badge-amber">DEMO WALLET</span>}
      </div>

      <div className="grid-2">
        <div className="card" style={{ textAlign: "center", padding: 28 }}>
          <div
            style={{
              display: "inline-block",
              padding: 16,
              background: "#ffffff",
              borderRadius: 16,
              marginBottom: 18,
            }}
          >
            <QRCodeSVG value={account} size={196} />
          </div>
          <div className="stat-label">
            {isDemoMode ? "Demo Wallet Address (DEMO DATA)" : networkConfig?.name || "Shardeum EVM Wallet"}
          </div>
          <div className="mono" style={{ marginTop: 8, wordBreak: "break-all", fontSize: "0.9rem" }}>
            {account}
          </div>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={handleCopy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Address Copied" : "Copy Wallet Address"}
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {isDemoMode && (
            <div className="card">
              <h3 style={{ marginBottom: 8 }}>Simulate Incoming Transfer (Demo Faucet)</h3>
              <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginBottom: 14 }}>
                Test receiving assets into your demo wallet and recording a simulated receive
                transaction.
              </p>
              <form onSubmit={handleSimulateReceive} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <select
                  className="select"
                  style={{ width: 130 }}
                  value={simAsset}
                  onChange={(e) => {
                    const sym = e.target.value;
                    setSimAsset(sym);
                    setSimAmount(sym === "sWBTC" ? "0.025" : sym === "SHM" ? "25" : "250");
                  }}
                >
                  <option value="GFT">GFT</option>
                  <option value="SHM">SHM</option>
                  <option value="sWBTC">sWBTC</option>
                </select>
                <input
                  className="input mono"
                  style={{ width: 130 }}
                  type="number"
                  step="any"
                  min="0.0001"
                  value={simAmount}
                  onChange={(e) => setSimAmount(e.target.value)}
                  required
                />
                <button
                  className="btn btn-primary btn-sm"
                  type="submit"
                  disabled={simStatus.state === "pending"}
                >
                  <Download size={15} />
                  {simStatus.state === "pending" ? "Simulating..." : "Simulate Receive"}
                </button>
              </form>
              {simStatus.message && (
                <div
                  className={`alert ${
                    simStatus.state === "success"
                      ? "alert-green"
                      : simStatus.state === "error"
                      ? "alert-rose"
                      : "alert-info"
                  }`}
                  style={{ marginTop: 12 }}
                >
                  {simStatus.message}
                </div>
              )}
            </div>
          )}

          <div className="card">
            <h3 style={{ marginBottom: 14 }}>Supported Assets on This Address</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: "rgba(8, 13, 30, 0.72)",
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>Shardeum Native (SHM)</span>
                <span className="badge badge-blue">Native L1</span>
              </div>
              {allSupportedTokens.map((t) => (
                <div
                  key={t.address}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: "rgba(8, 13, 30, 0.72)",
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {t.name} ({t.symbol})
                    </div>
                    <div className="mono" style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                      {t.address}
                    </div>
                  </div>
                  <span className="badge">{t.category}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
