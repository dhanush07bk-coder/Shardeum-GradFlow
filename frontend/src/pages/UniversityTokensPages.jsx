import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import {
  GraduationCap,
  Rocket,
  Search,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  PlusCircle,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react";
import { useWeb3 } from "../context/Web3Context";
import { ABIS } from "../contracts/config";
import {
  explorerAddrUrl,
  explorerTxUrl,
  formatAmount,
  formatTimestamp,
  parseWeb3Error,
  shortAddr,
} from "../lib/format";
import { fetchTokenMetadataMap, saveTokenMetadata } from "../lib/api";

function TokenAvatar({ token }) {
  if (token.logoURI && (token.logoURI.startsWith("http") || token.logoURI.startsWith("data:"))) {
    return (
      <img
        src={token.logoURI}
        alt={token.symbol}
        style={{ width: 42, height: 42, borderRadius: 12, objectFit: "cover" }}
      />
    );
  }
  return (
    <div
      style={{
        width: 42,
        height: 42,
        borderRadius: 12,
        background: "linear-gradient(135deg, rgba(124, 58, 237, 0.35), rgba(37, 99, 235, 0.35))",
        border: "1px solid var(--border-accent)",
        display: "grid",
        placeItems: "center",
        fontWeight: 700,
        fontFamily: "Space Grotesk, sans-serif",
        fontSize: "0.86rem",
        color: "#e2e8f0",
        flexShrink: 0,
      }}
    >
      {(token.symbol || "UT").slice(0, 4)}
    </div>
  );
}

export function UniversityMarketplacePage({ onSelectToken, onNavigate }) {
  const { isDemoMode, universityTokens, universities, isUniversityAdmin } = useWeb3();
  const [query, setQuery] = useState("");
  const [uniFilter, setUniFilter] = useState("ALL");

  const filtered = universityTokens.filter((t) => {
    const matchesQuery =
      !query ||
      t.name.toLowerCase().includes(query.toLowerCase()) ||
      t.symbol.toLowerCase().includes(query.toLowerCase()) ||
      t.universityName.toLowerCase().includes(query.toLowerCase());
    const matchesUni = uniFilter === "ALL" || String(t.universityId) === uniFilter;
    return matchesQuery && matchesUni;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">University Token Marketplace</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Explore simulated university tokens issued by campus organizations (DEMO DATA)"
              : "Official ERC-20 campus tokens deployed by approved university administrators on Shardeum"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {isDemoMode && <span className="badge badge-amber">DEMO DATA</span>}
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("launchpad")}>
            <Rocket size={15} /> Go to Launchpad
          </button>
          {isUniversityAdmin && (
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate("create-token")}>
              <PlusCircle size={15} /> Launch University Token
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 220, position: "relative" }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
              }}
            />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Search by token name, symbol, or university..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ width: 240 }}
            value={uniFilter}
            onChange={(e) => setUniFilter(e.target.value)}
          >
            <option value="ALL">All Universities ({universities.length})</option>
            {universities.map((u) => (
              <option key={u.id} value={String(u.id)}>
                {u.name} ({u.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 36 }}>
          <GraduationCap size={32} style={{ color: "var(--text-muted)", marginBottom: 8 }} />
          <h3>No University Tokens Found</h3>
          <p style={{ color: "var(--text-secondary)", marginTop: 6 }}>
            No tokens match your current filter.
          </p>
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((token) => (
            <div
              key={token.address}
              className="card card-interactive"
              style={{ cursor: "pointer", display: "flex", flexDirection: "column", gap: 14 }}
              onClick={() => onSelectToken(token.address)}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <TokenAvatar token={token} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "1.02rem" }}>{token.name}</div>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      {token.universityName}
                    </div>
                  </div>
                </div>
                <span className={`badge ${token.launchActive ? "badge-green" : ""}`}>
                  {token.launchActive ? "Launch Live" : "Inactive"}
                </span>
              </div>

              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: 0, lineHeight: 1.5 }}>
                {token.description || "Official university campus token."}
              </p>

              <div
                style={{
                  marginTop: "auto",
                  paddingTop: 12,
                  borderTop: "1px solid var(--border-subtle)",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                  fontSize: "0.82rem",
                }}
              >
                <div>
                  <div style={{ color: "var(--text-muted)" }}>Total Supply</div>
                  <div className="mono" style={{ fontWeight: 600 }}>
                    {formatAmount(token.totalSupply, 18, 0)} {token.symbol}
                  </div>
                </div>
                <div>
                  <div style={{ color: "var(--text-muted)" }}>Your Balance</div>
                  <div className="mono" style={{ fontWeight: 600 }}>
                    {formatAmount(token.balance, 18, 2)} {token.symbol}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function LaunchpadPage({ onSelectToken, onNavigate }) {
  const {
    isDemoMode,
    connected,
    chainId,
    gftBalance,
    universityTokens,
    platformSettings,
    acquireLaunchpadToken,
  } = useWeb3();

  const [amounts, setAmounts] = useState({});
  const [txStatus, setTxStatus] = useState({ token: "", state: "", message: "", hash: "" });

  const handleAcquire = async (token) => {
    if (!connected) {
      onNavigate("connect");
      return;
    }
    const rawQty = amounts[token.address] || "10";
    if (!rawQty || Number(rawQty) <= 0) {
      setTxStatus({
        token: token.address,
        state: "error",
        message: "Enter a token amount greater than zero.",
        hash: "",
      });
      return;
    }

    try {
      const res = await acquireLaunchpadToken({ token, rawQty }, (prog) =>
        setTxStatus({ token: token.address, ...prog })
      );
      setTxStatus({
        token: token.address,
        state: res.confirmed ? "success" : "error",
        message: res.confirmed
          ? `${isDemoMode ? "[DEMO DATA] Simulated acquisition of" : "Successfully acquired"} ${rawQty} ${
              token.symbol
            }!`
          : "Launchpad transaction failed.",
        hash: res.hash,
      });
    } catch (err) {
      setTxStatus({
        token: token.address,
        state: "error",
        message: parseWeb3Error(err),
        hash: "",
      });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">University Token Launchpad</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Participate in simulated university token launches with Demo GFT (DEMO DATA)"
              : "Participate in verified university token launches using GFT or campus claim allocations"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {isDemoMode && <span className="badge badge-amber">DEMO DATA</span>}
          <span className="badge badge-purple mono">
            Your GFT: {connected ? formatAmount(gftBalance, 18, 2) : "0"} GFT
          </span>
          {platformSettings.launchpadPaused && (
            <span className="badge badge-rose">Factory Paused by Admin</span>
          )}
        </div>
      </div>

      {universityTokens.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 36 }}>
          <Rocket size={32} style={{ color: "var(--text-muted)", marginBottom: 8 }} />
          <h3>No Active Token Launches</h3>
          <p style={{ color: "var(--text-secondary)", marginTop: 6 }}>
            Approved universities can deploy their own ERC-20 launchpad pools from the University
            Admin portal.
          </p>
        </div>
      ) : (
        <div className="grid-2">
          {universityTokens.map((token) => {
            const alloc = Number(ethers.formatUnits(token.launchAllocation || 0n, 18));
            const sold = Number(ethers.formatUnits(token.tokensSold || 0n, 18));
            const pct = alloc > 0 ? Math.min(100, Math.round((sold / alloc) * 100)) : 0;
            const isFree = BigInt(token.priceInGFTWei || 0) === 0n;
            const qty = amounts[token.address] ?? "10";
            const estCostWei =
              qty && Number(qty) > 0
                ? (ethers.parseUnits(String(qty), 18) * BigInt(token.priceInGFTWei || 0)) /
                  10n ** 18n
                : 0n;

            return (
              <div key={token.address} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div
                    style={{ display: "flex", gap: 12, alignItems: "center", cursor: "pointer" }}
                    onClick={() => onSelectToken(token.address)}
                  >
                    <TokenAvatar token={token} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                        {token.name} ({token.symbol})
                      </div>
                      <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                        Issued by {token.universityName}
                      </div>
                    </div>
                  </div>
                  <span className={`badge ${token.launchActive ? "badge-green" : "badge-amber"}`}>
                    {token.launchActive ? "Live" : "Ended"}
                  </span>
                </div>

                <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem", marginTop: 12 }}>
                  {token.description || "Campus ecosystem token."}
                </p>

                <div style={{ marginTop: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: 6 }}>
                    <span style={{ color: "var(--text-secondary)" }}>Launch Progress</span>
                    <span className="mono">
                      {formatAmount(token.tokensSold, 18, 0)} /{" "}
                      {formatAmount(token.launchAllocation, 18, 0)} {token.symbol} ({pct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: 10,
                    marginTop: 16,
                    padding: 12,
                    borderRadius: 10,
                    background: "rgba(8, 13, 30, 0.72)",
                    border: "1px solid var(--border-subtle)",
                    fontSize: "0.8rem",
                  }}
                >
                  <div>
                    <div style={{ color: "var(--text-muted)" }}>Price</div>
                    <div className="mono" style={{ fontWeight: 600 }}>
                      {isFree ? "Free Claim" : `${formatAmount(token.priceInGFTWei, 18, 4)} GFT`}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "var(--text-muted)" }}>Remaining</div>
                    <div className="mono" style={{ fontWeight: 600 }}>
                      {formatAmount(token.launchRemaining, 18, 0)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "var(--text-muted)" }}>Your Holding</div>
                    <div className="mono" style={{ fontWeight: 600 }}>
                      {formatAmount(token.balance, 18, 2)} {token.symbol}
                    </div>
                  </div>
                </div>

                {token.launchActive && BigInt(token.launchRemaining || 0) > 0n && (
                  <div style={{ display: "flex", gap: 10, marginTop: 16, alignItems: "center" }}>
                    <input
                      className="input mono"
                      style={{ maxWidth: 140 }}
                      type="number"
                      min="1"
                      step="any"
                      value={qty}
                      onChange={(e) =>
                        setAmounts((prev) => ({ ...prev, [token.address]: e.target.value }))
                      }
                      aria-label={`Amount of ${token.symbol}`}
                    />
                    <button
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      disabled={txStatus.token === token.address && txStatus.state === "pending"}
                      onClick={() => handleAcquire(token)}
                    >
                      {txStatus.token === token.address && txStatus.state === "pending" ? (
                        <Loader2 size={15} />
                      ) : (
                        <Rocket size={15} />
                      )}
                      {isFree
                        ? `Claim ${token.symbol}`
                        : `Acquire (${formatAmount(estCostWei, 18, 3)} GFT)`}
                    </button>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: "0.78rem" }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => onSelectToken(token.address)}
                  >
                    View Token Details & Holders
                  </button>
                  {!isDemoMode && explorerAddrUrl(chainId, token.address) ? (
                    <a
                      href={explorerAddrUrl(chainId, token.address)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Contract <ExternalLink size={11} />
                    </a>
                  ) : (
                    <span className="mono" style={{ color: "var(--text-muted)" }}>
                      {shortAddr(token.address, 5)} {isDemoMode ? "(Demo Contract)" : ""}
                    </span>
                  )}
                </div>

                {txStatus.token === token.address && txStatus.state && (
                  <div
                    className={`alert ${
                      txStatus.state === "success"
                        ? "alert-green"
                        : txStatus.state === "error"
                        ? "alert-rose"
                        : "alert-info"
                    }`}
                    style={{ marginTop: 12 }}
                  >
                    <div style={{ wordBreak: "break-all" }}>
                      {txStatus.message}
                      {txStatus.hash && (
                        <div className="mono" style={{ fontSize: "0.76rem", marginTop: 4 }}>
                          {isDemoMode ? "Simulated Hash:" : "Tx:"} {shortAddr(txStatus.hash, 6)}
                          {!isDemoMode && explorerTxUrl(chainId, txStatus.hash) && (
                            <>
                              {" "}
                              <a href={explorerTxUrl(chainId, txStatus.hash)} target="_blank" rel="noreferrer">
                                Explorer <ExternalLink size={11} />
                              </a>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TokenDetailsPage({ tokenAddress, onBack, onNavigate }) {
  const { isDemoMode, provider, chainId, universityTokens, mergedTransactions } = useWeb3();
  const token = universityTokens.find(
    (t) => t.address.toLowerCase() === (tokenAddress || "").toLowerCase()
  );

  const [holderBalances, setHolderBalances] = useState([]);
  const [distEvents, setDistEvents] = useState([]);
  const [offChainMeta, setOffChainMeta] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadDetails() {
      if (!token) return;

      if (isDemoMode) {
        const demoHolders = Object.entries(token.balances || {})
          .filter(([, bal]) => BigInt(bal) > 0n)
          .map(([address, bal]) => ({ address, balance: BigInt(bal) }));
        setHolderBalances(demoHolders);

        const related = mergedTransactions
          .filter((tx) => tx.tokenSymbol === token.symbol)
          .map((tx) => ({
            id: tx.id || tx.hash,
            type: tx.type,
            recipient: tx.to,
            amount: tx.amount || 0n,
            note: "DEMO DATA (Simulated)",
            timestamp: tx.timestamp,
            hash: tx.hash,
          }));
        setDistEvents(related);
        return;
      }

      try {
        const metaMap = await fetchTokenMetadataMap();
        if (!cancelled) setOffChainMeta(metaMap[token.address.toLowerCase()] || null);
      } catch {
        // backend optional
      }

      if (!provider) return;
      try {
        const contract = new ethers.Contract(token.address, ABIS.UniversityToken, provider);
        const balances = await Promise.all(
          (token.holders || []).slice(0, 25).map(async (addr) => ({
            address: addr,
            balance: await contract.balanceOf(addr),
          }))
        );
        if (!cancelled) setHolderBalances(balances.filter((h) => h.balance > 0n));

        const latest = await provider.getBlockNumber();
        const fromBlock = Math.max(0, latest - 5000);
        const [acqs, dists] = await Promise.all([
          contract.queryFilter(contract.filters.TokensAcquired(), fromBlock, latest),
          contract.queryFilter(contract.filters.TokensDistributed(), fromBlock, latest),
        ]);
        const events = [
          ...acqs.map((e) => ({
            id: `${e.transactionHash}_${e.index}`,
            type: "Launchpad Purchase",
            recipient: e.args[0],
            amount: e.args[1],
            note: `${formatAmount(e.args[2], 18, 3)} GFT paid`,
            timestamp: Number(e.args[3]),
            hash: e.transactionHash,
          })),
          ...dists.map((e) => ({
            id: `${e.transactionHash}_${e.index}`,
            type: "Admin Distribution",
            recipient: e.args[1],
            amount: e.args[2],
            note: e.args[3],
            timestamp: Number(e.args[4]),
            hash: e.transactionHash,
          })),
        ].sort((a, b) => b.timestamp - a.timestamp);

        if (!cancelled) setDistEvents(events);
      } catch {
        // ignore log limits
      }
    }
    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, token, provider, mergedTransactions]);

  if (!token) {
    return (
      <div className="card" style={{ padding: 30 }}>
        <button className="btn btn-secondary btn-sm" onClick={onBack}>
          <ArrowLeft size={15} /> Back to Marketplace
        </button>
        <h3 style={{ marginTop: 16 }}>Token not found on current network</h3>
      </div>
    );
  }

  return (
    <div>
      <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: 14 }}>
        <ArrowLeft size={15} /> Back to University Tokens
      </button>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <TokenAvatar token={token} />
            <div>
              <h1 style={{ fontSize: "1.6rem" }}>
                {token.name} <span className="mono">({token.symbol})</span>
              </h1>
              <div style={{ color: "var(--text-secondary)", marginTop: 4 }}>
                Issued by <strong>{token.universityName}</strong> • Admin{" "}
                <span className="mono">{shortAddr(token.universityAdmin, 5)}</span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {isDemoMode && <span className="badge badge-amber">DEMO DATA</span>}
            <span className={`badge ${token.launchActive ? "badge-green" : "badge-amber"}`}>
              {token.launchActive ? "Launchpad Active" : "Launchpad Closed"}
            </span>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate("launchpad")}>
              Participate in Launch
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("send")}>
              Send {token.symbol}
            </button>
          </div>
        </div>

        <p style={{ color: "var(--text-secondary)", marginTop: 16, lineHeight: 1.6 }}>
          {offChainMeta?.extendedDescription || token.description}
        </p>

        <div className="grid-4" style={{ marginTop: 18 }}>
          <div>
            <div className="stat-label">Total Supply</div>
            <div className="mono" style={{ fontWeight: 700, marginTop: 4 }}>
              {formatAmount(token.totalSupply, 18, 0)} {token.symbol}
            </div>
          </div>
          <div>
            <div className="stat-label">Launch Price</div>
            <div className="mono" style={{ fontWeight: 700, marginTop: 4 }}>
              {BigInt(token.priceInGFTWei || 0) === 0n
                ? "Free Claim"
                : `${formatAmount(token.priceInGFTWei, 18, 4)} GFT`}
            </div>
          </div>
          <div>
            <div className="stat-label">Your Balance</div>
            <div className="mono" style={{ fontWeight: 700, marginTop: 4 }}>
              {formatAmount(token.balance, 18, 4)} {token.symbol}
            </div>
          </div>
          <div>
            <div className="stat-label">Contract Address</div>
            <div className="mono" style={{ fontSize: "0.82rem", marginTop: 4 }}>
              {!isDemoMode && explorerAddrUrl(chainId, token.address) ? (
                <a href={explorerAddrUrl(chainId, token.address)} target="_blank" rel="noreferrer">
                  {shortAddr(token.address, 6)} <ExternalLink size={11} />
                </a>
              ) : (
                <span>
                  {shortAddr(token.address, 6)} {isDemoMode ? "(Demo)" : ""}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>
            <Users size={17} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Token Holders ({holderBalances.length})
          </h3>
          {holderBalances.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.86rem" }}>
              No holder balances indexed yet.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Wallet</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {holderBalances.map((h) => (
                    <tr key={h.address}>
                      <td className="mono">{shortAddr(h.address, 6)}</td>
                      <td className="mono">
                        {formatAmount(h.balance, 18, 4)} {token.symbol}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Launch & Distribution Records</h3>
          {distEvents.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.86rem" }}>
              No launch purchases or admin distributions recorded yet.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Recipient</th>
                    <th>Amount</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {distEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td>{ev.type}</td>
                      <td className="mono">{shortAddr(ev.recipient, 5)}</td>
                      <td className="mono">
                        {formatAmount(ev.amount, 18, 2)} {token.symbol}
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>
                        {ev.note || formatTimestamp(ev.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CreateTokenPage({ onNavigate }) {
  const {
    isDemoMode,
    connected,
    account,
    chainId,
    universities,
    isUniversityAdmin,
    adminUniversityIds,
    createUniversityToken,
    switchDemoPersona,
    signMessage,
  } = useWeb3();

  const managedUnis = universities.filter((u) => adminUniversityIds.includes(u.id) && u.active);

  const [universityId, setUniversityId] = useState("");
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [initialSupply, setInitialSupply] = useState("100000");
  const [launchAllocation, setLaunchAllocation] = useState("40000");
  const [priceInGft, setPriceInGft] = useState("1");
  const [maxPerWallet, setMaxPerWallet] = useState("1000");
  const [description, setDescription] = useState("");
  const [logoURI, setLogoURI] = useState("");
  const [status, setStatus] = useState({ state: "idle", message: "", hash: "" });

  useEffect(() => {
    if (!universityId && managedUnis.length > 0) {
      setUniversityId(String(managedUnis[0].id));
    }
  }, [managedUnis, universityId]);

  if (!connected) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 36 }}>
        <h2>Connect Wallet</h2>
        <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => onNavigate("connect")}>
          Open Demo Login / Wallet
        </button>
      </div>
    );
  }

  if (!isUniversityAdmin || managedUnis.length === 0) {
    return (
      <div className="card">
        <div className="alert alert-amber">
          <ShieldAlert size={20} style={{ flexShrink: 0 }} />
          <div>
            <strong>University Administrator Authorization Required.</strong>
            <div style={{ marginTop: 6 }}>
              Only approved University Administrators can deploy official university tokens.
            </div>
            {isDemoMode && (
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: 12 }}
                onClick={() => switchDemoPersona("universityAdmin")}
              >
                Switch to Demo University Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const handleDeploy = async (e) => {
    e.preventDefault();
    const totalWhole = Number(initialSupply);
    const launchWhole = Number(launchAllocation);
    if (totalWhole <= 0 || launchWhole < 0 || launchWhole > totalWhole) {
      setStatus({
        state: "error",
        message: "Launch allocation must be between 0 and total supply.",
        hash: "",
      });
      return;
    }

    try {
      const res = await createUniversityToken(
        {
          universityId,
          name,
          symbol,
          initialSupplyWhole: totalWhole,
          launchAllocationWhole: launchWhole,
          priceInGft,
          maxPerWalletWhole: Number(maxPerWallet || 0),
          description,
          logoURI,
        },
        (prog) => setStatus(prog)
      );

      if (!isDemoMode && res.tokenAddress) {
        try {
          const msg = `GradFlow Token Metadata ${res.tokenAddress}`;
          const signature = await signMessage(msg);
          await saveTokenMetadata(res.tokenAddress, {
            extendedDescription: description.trim(),
            logoUrl: logoURI.trim(),
            signerAddress: account,
            message: msg,
            signature,
          });
        } catch {
          // optional backend
        }
      }

      setStatus({
        state: "success",
        message: `${isDemoMode ? "[DEMO DATA] Simulated deployment of" : "Deployed"} ${name} (${symbol.toUpperCase()}) at ${
          res.tokenAddress || "new contract"
        }!`,
        hash: res.hash,
      });
      setName("");
      setSymbol("");
      setDescription("");
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  return (
    <div style={{ maxWidth: 740 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Create University Token</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Simulate deploying a university ERC-20 token & launchpad pool (DEMO DATA)"
              : "Deploy a dedicated ERC-20 smart contract and launchpad pool for your university"}
          </p>
        </div>
        {isDemoMode && <span className="badge badge-amber">Demo Simulator</span>}
      </div>

      <div className="card">
        <form onSubmit={handleDeploy}>
          <div className="form-group">
            <label className="form-label">Issuing University</label>
            <select
              className="select"
              value={universityId}
              onChange={(e) => setUniversityId(e.target.value)}
              required
            >
              {managedUnis.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  {u.name} ({u.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Token Name</label>
              <input
                className="input"
                placeholder="e.g. Stanford Campus Credit"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Token Symbol</label>
              <input
                className="input mono"
                placeholder="e.g. STANC"
                maxLength={12}
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                required
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Total Supply (whole tokens)</label>
              <input
                className="input mono"
                type="number"
                min="1"
                value={initialSupply}
                onChange={(e) => setInitialSupply(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Launchpad Pool Allocation (whole tokens)</label>
              <input
                className="input mono"
                type="number"
                min="0"
                value={launchAllocation}
                onChange={(e) => setLaunchAllocation(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Launch Price (GFT per token, 0 = free claim)</label>
              <input
                className="input mono"
                type="number"
                min="0"
                step="any"
                value={priceInGft}
                onChange={(e) => setPriceInGft(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Per Wallet (0 = unlimited)</label>
              <input
                className="input mono"
                type="number"
                min="0"
                value={maxPerWallet}
                onChange={(e) => setMaxPerWallet(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Token Logo URL (optional)</label>
            <input
              className="input"
              placeholder="https://..."
              value={logoURI}
              onChange={(e) => setLogoURI(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description & Campus Utility</label>
            <textarea
              className="textarea"
              placeholder="Describe how students use this token across campus services, clubs, and events..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <button
            className="btn btn-primary"
            type="submit"
            disabled={status.state === "pending"}
          >
            {status.state === "pending" ? <Loader2 size={16} /> : <PlusCircle size={16} />}
            {status.state === "pending"
              ? "Deploying Token..."
              : isDemoMode
              ? "Simulate University Token Launch"
              : "Deploy University Token Contract"}
          </button>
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
            {status.state === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <div style={{ wordBreak: "break-all" }}>
              {status.message}
              {status.hash && !isDemoMode && explorerTxUrl(chainId, status.hash) && (
                <div>
                  <a href={explorerTxUrl(chainId, status.hash)} target="_blank" rel="noreferrer">
                    View Deployment Tx <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
