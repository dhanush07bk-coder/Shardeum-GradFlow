import React from "react";
import {
  Send,
  QrCode,
  Rocket,
  ArrowLeftRight,
  Coins,
  Wallet,
  ExternalLink,
  GraduationCap,
} from "lucide-react";
import { useWeb3 } from "../context/Web3Context";
import { AllocationDonutChart, ActivityBarChart } from "../components/Charts";
import {
  explorerTxUrl,
  formatAmount,
  formatTimestamp,
  shortAddr,
} from "../lib/format";

export default function DashboardPage({ onNavigate, onSelectToken }) {
  const {
    isDemoMode,
    connected,
    account,
    chainId,
    networkConfig,
    shmBalance,
    gftBalance,
    swbtcBalance,
    universityTokens,
    allSupportedTokens,
    mergedTransactions,
    rewardHistory,
  } = useWeb3();

  if (!connected) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 40 }}>
        <Wallet size={34} style={{ color: "#a78bfa", marginBottom: 10 }} />
        <h2>Enter Demo or Connect Wallet to View Dashboard</h2>
        <p style={{ color: "var(--text-secondary)", maxWidth: 480, margin: "10px auto 20px" }}>
          Explore GradFlow with simulated campus balances in Demo Mode, or connect MetaMask for
          Shardeum Testnet.
        </p>
        <button className="btn btn-primary" onClick={() => onNavigate("connect")}>
          Open Demo Login / Wallet
        </button>
      </div>
    );
  }

  const positiveHoldingsCount =
    (shmBalance > 0n ? 1 : 0) +
    allSupportedTokens.filter((t) => BigInt(t.balance || 0) > 0n).length;

  const uniTokensHeld = universityTokens.filter((t) => BigInt(t.balance || 0) > 0n);

  const allocationItems = [
    {
      label: "SHM (Native)",
      value: Number(formatAmount(shmBalance, 18, 4).replace(/,/g, "")) || 0,
      display: `${formatAmount(shmBalance, 18, 4)} SHM`,
    },
    {
      label: "GFT (GradFlow)",
      value: Number(formatAmount(gftBalance, 18, 2).replace(/,/g, "")) || 0,
      display: `${formatAmount(gftBalance, 18, 2)} GFT`,
    },
    ...uniTokensHeld.map((t) => ({
      label: t.symbol,
      value: Number(formatAmount(t.balance, 18, 2).replace(/,/g, "")) || 0,
      display: `${formatAmount(t.balance, 18, 2)} ${t.symbol}`,
    })),
    ...(swbtcBalance > 0n
      ? [
          {
            label: "sWBTC (Wrapped)",
            value: Number(formatAmount(swbtcBalance, 8, 6).replace(/,/g, "")) || 0,
            display: `${formatAmount(swbtcBalance, 8, 6)} sWBTC`,
          },
        ]
      : []),
  ];

  const txTypes = ["Token Send", "Token Receive", "Launchpad", "Reward"];
  const activityBuckets = txTypes.map((label) => ({
    label,
    count: mergedTransactions.filter((t) =>
      (t.type || "").toLowerCase().includes(label.split(" ")[0].toLowerCase())
    ).length,
  }));

  const userRewardsCount = rewardHistory.filter(
    (r) => r.recipient.toLowerCase() === account.toLowerCase()
  ).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Campus Portfolio Overview</h1>
          <p className="page-subtitle">
            {isDemoMode ? "Simulated Demo Wallet" : "Live on-chain state"} for{" "}
            <span className="mono">{shortAddr(account, 6)}</span> •{" "}
            {isDemoMode ? "Demo Environment" : networkConfig ? networkConfig.name : `Chain ${chainId}`}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {isDemoMode ? (
            <span className="badge badge-amber">DEMO DATA (Simulated)</span>
          ) : (
            <span className="badge badge-green">Wallet Connected</span>
          )}
          <span className="badge badge-blue">
            {isDemoMode ? "Shardeum Simulator" : networkConfig ? networkConfig.shortName : `Chain ${chainId}`}
          </span>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="stat-label">
            SHM Balance {isDemoMode && <span className="badge badge-amber">DEMO</span>}
          </div>
          <div className="stat-value">{formatAmount(shmBalance, 18, 4)} SHM</div>
          <div className="stat-sub">Available for network gas & transfers</div>
        </div>
        <div className="card">
          <div className="stat-label">
            GFT Balance {isDemoMode && <span className="badge badge-amber">DEMO</span>}
          </div>
          <div className="stat-value">{formatAmount(gftBalance, 18, 2)} GFT</div>
          <div className="stat-sub">GradFlow utility & rewards token</div>
        </div>
        <div className="card">
          <div className="stat-label">Token Holdings</div>
          <div className="stat-value">{positiveHoldingsCount} Assets</div>
          <div className="stat-sub">{uniTokensHeld.length} university tokens held</div>
        </div>
        <div className="card">
          <div className="stat-label">Campus Rewards</div>
          <div className="stat-value">{userRewardsCount} Received</div>
          <div className="stat-sub">
            {mergedTransactions.length} {isDemoMode ? "simulated" : "verified on-chain"} txs
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3>Quick Actions</h3>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            {isDemoMode ? "Interactive Demo Simulation" : "Direct MetaMask transactions"}
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
          <button className="btn btn-primary" onClick={() => onNavigate("send")}>
            <Send size={16} />
            1. Send
          </button>
          <button className="btn btn-secondary" onClick={() => onNavigate("receive")}>
            <QrCode size={16} />
            2. Receive
          </button>
          <button className="btn btn-secondary" onClick={() => onNavigate("launchpad")}>
            <Coins size={16} />
            3. Acquire Tokens
          </button>
          <button className="btn btn-secondary" onClick={() => onNavigate("university-tokens")}>
            <Rocket size={16} />
            4. Explore Launchpad
          </button>
          <button className="btn btn-secondary" onClick={() => onNavigate("transactions")}>
            <ArrowLeftRight size={16} />
            5. View Transactions
          </button>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3>Portfolio Allocation (Token Units)</h3>
            <span className={`badge ${isDemoMode ? "badge-amber" : ""}`}>
              {isDemoMode ? "DEMO DATA" : "Live Balances"}
            </span>
          </div>
          <AllocationDonutChart items={allocationItems} />
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3>Transaction Activity Breakdown</h3>
            <span className={`badge ${isDemoMode ? "badge-amber" : "badge-blue"}`}>
              {isDemoMode ? "Simulated Logs" : "On-Chain Logs"}
            </span>
          </div>
          <ActivityBarChart buckets={activityBuckets} />
        </div>
      </div>

      {/* Asset Cards + Recent Transactions */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3>University Token Holdings</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate("university-tokens")}>
              Browse All
            </button>
          </div>

          {universityTokens.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.88rem", padding: "12px 0" }}>
              No university tokens deployed on this network yet.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {universityTokens.slice(0, 5).map((token) => (
                <div
                  key={token.address}
                  className="card-interactive"
                  onClick={() => onSelectToken(token.address)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: 12,
                    borderRadius: 12,
                    background: "rgba(8, 13, 30, 0.72)",
                    border: "1px solid var(--border-subtle)",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: "var(--purple-soft)",
                        display: "grid",
                        placeItems: "center",
                        color: "#ddd6fe",
                      }}
                    >
                      <GraduationCap size={17} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {token.name}{" "}
                        <span className="mono" style={{ color: "var(--text-muted)" }}>
                          ({token.symbol})
                        </span>
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                        {token.universityName}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="mono" style={{ fontWeight: 600 }}>
                      {formatAmount(token.balance, 18, 2)} {token.symbol}
                    </div>
                    <span className={`badge ${token.launchActive ? "badge-green" : ""}`}>
                      {token.launchActive ? "Launch Live" : "Closed"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3>Recent Transactions</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate("transactions")}>
              Full History
            </button>
          </div>

          {mergedTransactions.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.88rem", padding: "12px 0" }}>
              No transactions found yet.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {mergedTransactions.slice(0, 5).map((tx) => {
                const isDemoTx = tx.source === "demo";
                const url = !isDemoTx ? explorerTxUrl(chainId, tx.hash) : "";
                return (
                  <div
                    key={tx.id || tx.hash}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: 12,
                      borderRadius: 12,
                      background: "rgba(8, 13, 30, 0.72)",
                      border: "1px solid var(--border-subtle)",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{tx.type}</span>
                        {isDemoTx && <span className="badge badge-amber">DEMO</span>}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                        {formatTimestamp(tx.timestamp)}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="mono" style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                        {tx.amount !== undefined
                          ? `${formatAmount(tx.amount, tx.decimals || 18, 4)} ${tx.tokenSymbol || ""}`
                          : tx.tokenSymbol || "Contract Call"}
                      </div>
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer" style={{ fontSize: "0.76rem" }}>
                          {shortAddr(tx.hash, 5)} <ExternalLink size={11} />
                        </a>
                      ) : (
                        <span className="mono" style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                          {shortAddr(tx.hash, 5)} {isDemoTx ? "(Simulated)" : ""}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
