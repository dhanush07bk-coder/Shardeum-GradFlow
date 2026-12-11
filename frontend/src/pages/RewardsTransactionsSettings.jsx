import React, { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  Search,
  SlidersHorizontal,
  X,
  Building2,
  Save,
} from "lucide-react";
import { useWeb3 } from "../context/Web3Context";
import { DEFAULT_CHAIN_ID, ENV_MODES } from "../contracts/config";
import {
  explorerTxUrl,
  formatAmount,
  formatTimestamp,
  parseWeb3Error,
  shortAddr,
} from "../lib/format";
import {
  checkApiHealth,
  fetchOffChainActivity,
  fetchProfile,
  saveProfile,
  submitApplication,
} from "../lib/api";

export function RewardsPage({ onNavigate }) {
  const {
    isDemoMode,
    connected,
    account,
    chainId,
    gftBalance,
    universities,
    rewardCampaigns,
    rewardHistory,
    isUniversityAdmin,
    claimRewardCampaign,
  } = useWeb3();

  const [claimingId, setClaimingId] = useState(null);
  const [status, setStatus] = useState({ state: "", message: "", hash: "" });

  const uniMap = Object.fromEntries(universities.map((u) => [u.id, u.name]));
  const myRewards = connected
    ? rewardHistory.filter((r) => r.recipient.toLowerCase() === account.toLowerCase())
    : [];

  const totalEarnedWei = myRewards.reduce((acc, r) => acc + BigInt(r.amount || 0), 0n);

  const handleClaim = async (campaign) => {
    if (!connected) {
      onNavigate("connect");
      return;
    }
    try {
      setClaimingId(campaign.id);
      const res = await claimRewardCampaign(campaign, (prog) => setStatus(prog));
      setStatus({
        state: "success",
        message: `${isDemoMode ? "[DEMO DATA] Simulated claim of" : "Claimed"} ${formatAmount(
          campaign.rewardPerStudent,
          18,
          2
        )} GFT from ${campaign.title}!`,
        hash: res.hash,
      });
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Campus Rewards & Incentives</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Claim simulated GFT academic & hackathon rewards (DEMO DATA)"
              : "On-chain GFT rewards for academic achievements, hackathons, and university contributions"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {isDemoMode && <span className="badge badge-amber">DEMO DATA</span>}
          {isUniversityAdmin && (
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate("university-admin")}>
              Distribute / Create Rewards
            </button>
          )}
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="stat-label">Current GFT Balance</div>
          <div className="stat-value">{connected ? formatAmount(gftBalance, 18, 2) : "0"} GFT</div>
          <div className="stat-sub">
            {isDemoMode ? "Simulated Demo Balance" : "Updated directly from GradFlowToken"}
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Total GFT Earned</div>
          <div className="stat-value">{formatAmount(totalEarnedWei, 18, 2)} GFT</div>
          <div className="stat-sub">Across {myRewards.length} reward payouts</div>
        </div>
        <div className="card">
          <div className="stat-label">Active Reward Pools</div>
          <div className="stat-value">{rewardCampaigns.filter((c) => c.active).length}</div>
          <div className="stat-sub">{rewardHistory.length} total campus rewards issued</div>
        </div>
      </div>

      {status.state && (
        <div
          className={`alert ${
            status.state === "success"
              ? "alert-green"
              : status.state === "error"
              ? "alert-rose"
              : "alert-info"
          }`}
          style={{ marginBottom: 18 }}
        >
          {status.state === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <div>
            {status.message}
            {status.hash && !isDemoMode && explorerTxUrl(chainId, status.hash) && (
              <div>
                <a href={explorerTxUrl(chainId, status.hash)} target="_blank" rel="noreferrer">
                  Explorer <ExternalLink size={12} />
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Available Campaigns */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 14 }}>Available University Reward Campaigns</h3>
        {rewardCampaigns.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
            No reward campaigns deployed yet.
          </div>
        ) : (
          <div className="grid-2">
            {rewardCampaigns.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: "rgba(8, 13, 30, 0.72)",
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{c.title}</div>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      {uniMap[c.universityId] || `University #${c.universityId}`} • {c.category}
                    </div>
                  </div>
                  <span className={`badge ${c.active ? "badge-green" : ""}`}>
                    {c.active ? "Active" : "Closed"}
                  </span>
                </div>

                <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", margin: 0 }}>
                  {c.description}
                </p>

                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {formatAmount(c.rewardPerStudent, 18, 2)} GFT / student
                  </span>
                  <span className="mono" style={{ color: "var(--text-muted)" }}>
                    {c.claimedCount} / {c.maxClaims} claimed
                  </span>
                </div>

                {connected && (
                  <div style={{ marginTop: 4 }}>
                    {c.claimedByUser ? (
                      <span className="badge badge-green">Already Claimed</span>
                    ) : c.eligibleForUser && c.active ? (
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={claimingId === c.id}
                        onClick={() => handleClaim(c)}
                      >
                        {claimingId === c.id ? <Loader2 size={14} /> : <Award size={14} />}
                        {isDemoMode ? "Claim Demo" : "Claim"} {formatAmount(c.rewardPerStudent, 18, 2)} GFT
                      </button>
                    ) : (
                      <span className="badge">
                        {c.active ? "Awarded / Whitelisted by University Admin" : "Campaign Closed"}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completed Reward Transactions */}
      <div className="card">
        <h3 style={{ marginBottom: 14 }}>
          {isDemoMode ? "Simulated Reward History (DEMO DATA)" : "Verified On-Chain Reward History"}
        </h3>
        {rewardHistory.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
            No GFT reward payouts recorded yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>University</th>
                  <th>Category</th>
                  <th>Reason</th>
                  <th>Recipient</th>
                  <th>Amount</th>
                  <th>Source</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {rewardHistory.map((r) => (
                  <tr key={r.id}>
                    <td>{uniMap[r.universityId] || `University #${r.universityId}`}</td>
                    <td><span className="badge badge-purple">{r.category}</span></td>
                    <td>{r.reason}</td>
                    <td className="mono">
                      {shortAddr(r.recipient, 5)}
                      {account && r.recipient.toLowerCase() === account.toLowerCase() && (
                        <span className="badge badge-green" style={{ marginLeft: 6 }}>You</span>
                      )}
                    </td>
                    <td className="mono">{formatAmount(r.amount, 18, 2)} GFT</td>
                    <td>
                      <span className={`badge ${r.source === "demo" ? "badge-amber" : "badge-blue"}`}>
                        {r.source === "demo" ? "DEMO DATA" : "On-Chain"}
                      </span>
                    </td>
                    <td>{formatTimestamp(r.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function TransactionsPage() {
  const { isDemoMode, chainId, mergedTransactions } = useWeb3();

  const [tab, setTab] = useState("primary");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState("desc");
  const [selectedTx, setSelectedTx] = useState(null);
  const [offChainLogs, setOffChainLogs] = useState([]);

  useEffect(() => {
    fetchOffChainActivity()
      .then(setOffChainLogs)
      .catch(() => setOffChainLogs([]));
  }, []);

  const types = Array.from(new Set(mergedTransactions.map((t) => t.type).filter(Boolean)));

  const filtered = mergedTransactions
    .filter((tx) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        (tx.hash || "").toLowerCase().includes(q) ||
        (tx.tokenSymbol || "").toLowerCase().includes(q) ||
        (tx.from || "").toLowerCase().includes(q) ||
        (tx.to || "").toLowerCase().includes(q) ||
        (tx.type || "").toLowerCase().includes(q);
      const matchType = typeFilter === "ALL" || tx.type === typeFilter;
      const matchStatus = statusFilter === "ALL" || tx.status === statusFilter;
      return matchSearch && matchType && matchStatus;
    })
    .sort((a, b) =>
      sortOrder === "desc"
        ? Number(b.timestamp || 0) - Number(a.timestamp || 0)
        : Number(a.timestamp || 0) - Number(b.timestamp || 0)
    );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transaction History</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Simulated transaction ledger (DEMO DATA — not recorded on Shardeum)"
              : "Verified blockchain transactions queried from Shardeum, separated from off-chain activity"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className={`btn btn-sm ${tab === "primary" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setTab("primary")}
          >
            {isDemoMode ? "Simulated Ledger" : "On-Chain Transactions"} ({mergedTransactions.length})
          </button>
          <button
            className={`btn btn-sm ${tab === "offchain" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setTab("offchain")}
          >
            Off-Chain App Activity ({offChainLogs.length})
          </button>
        </div>
      </div>

      {tab === "primary" ? (
        <>
          <div className="card" style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
                <Search
                  size={15}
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
                  style={{ paddingLeft: 34 }}
                  placeholder="Search tx hash, token, sender, or receiver..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="select"
                style={{ width: 170 }}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="ALL">All Types</option>
                {types.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                className="select"
                style={{ width: 150 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>

              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))}
              >
                <SlidersHorizontal size={14} />
                {sortOrder === "desc" ? "Newest First" : "Oldest First"}
              </button>
            </div>
          </div>

          <div className="card">
            {filtered.length === 0 ? (
              <div style={{ color: "var(--text-muted)", padding: 20, textAlign: "center" }}>
                No transactions match your filter.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Token</th>
                      <th>Amount</th>
                      <th>Sender</th>
                      <th>Receiver</th>
                      <th>Time</th>
                      <th>Status</th>
                      <th>Origin</th>
                      <th>Hash</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((tx) => {
                      const isDemoTx = tx.source === "demo";
                      const url = !isDemoTx ? explorerTxUrl(chainId, tx.hash) : "";
                      return (
                        <tr
                          key={tx.id || tx.hash}
                          style={{ cursor: "pointer" }}
                          onClick={() => setSelectedTx(tx)}
                        >
                          <td>{tx.type}</td>
                          <td className="mono">{tx.tokenSymbol || "SHM"}</td>
                          <td className="mono">
                            {tx.amount !== undefined
                              ? formatAmount(tx.amount, tx.decimals || 18, 4)
                              : "—"}
                          </td>
                          <td className="mono">{tx.from ? shortAddr(tx.from, 4) : "—"}</td>
                          <td className="mono">{tx.to ? shortAddr(tx.to, 4) : "—"}</td>
                          <td>{formatTimestamp(tx.timestamp)}</td>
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
                          <td className="mono" onClick={(e) => e.stopPropagation()}>
                            {url ? (
                              <a href={url} target="_blank" rel="noreferrer">
                                {shortAddr(tx.hash, 5)} <ExternalLink size={11} />
                              </a>
                            ) : (
                              <span>{shortAddr(tx.hash, 5)}</span>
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
        </>
      ) : (
        <div className="card">
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            These records are off-chain application events stored by the metadata API and are
            distinct from blockchain transactions.
          </div>
          {offChainLogs.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
              No off-chain activity logs recorded (or metadata API offline).
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Event</th>
                    <th>Actor</th>
                    <th>Summary</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {offChainLogs.map((log) => (
                    <tr key={log.id}>
                      <td><span className="badge">Off-Chain</span></td>
                      <td>{log.type}</td>
                      <td className="mono">{shortAddr(log.actor, 5)}</td>
                      <td>{log.summary}</td>
                      <td>{formatTimestamp(log.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedTx && (
        <div className="modal-backdrop" onClick={() => setSelectedTx(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3>Transaction Details</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedTx(null)}>
                <X size={16} />
              </button>
            </div>
            {selectedTx.source === "demo" && (
              <div className="alert alert-amber" style={{ marginBottom: 14 }}>
                Simulated Demo Transaction (DEMO DATA) — not submitted to a live blockchain.
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: "0.88rem" }}>
              <div><strong>Type:</strong> {selectedTx.type}</div>
              <div><strong>Token:</strong> {selectedTx.tokenSymbol || "SHM"}</div>
              <div>
                <strong>Amount:</strong>{" "}
                <span className="mono">
                  {selectedTx.amount !== undefined
                    ? `${formatAmount(selectedTx.amount, selectedTx.decimals || 18, 6)} ${selectedTx.tokenSymbol || ""}`
                    : "Contract interaction"}
                </span>
              </div>
              <div><strong>Status:</strong> {selectedTx.status}</div>
              <div><strong>Sender:</strong> <span className="mono">{selectedTx.from || "—"}</span></div>
              <div><strong>Receiver:</strong> <span className="mono">{selectedTx.to || "—"}</span></div>
              <div><strong>Block:</strong> <span className="mono">{selectedTx.blockNumber || "Pending/Session"}</span></div>
              <div><strong>Time:</strong> {formatTimestamp(selectedTx.timestamp)}</div>
              <div style={{ wordBreak: "break-all" }}>
                <strong>Tx Hash:</strong> <span className="mono">{selectedTx.hash}</span>
              </div>
              {selectedTx.source !== "demo" && explorerTxUrl(chainId, selectedTx.hash) && (
                <a
                  className="btn btn-primary btn-sm"
                  href={explorerTxUrl(chainId, selectedTx.hash)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Shardeum Explorer <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const {
    envMode,
    setEnvMode,
    isDemoMode,
    demoState,
    persistDemoState,
    resetDemoData,
    connected,
    account,
    chainId,
    addresses,
    signMessage,
    updateContractAddresses,
  } = useWeb3();

  const [apiOnline, setApiOnline] = useState(false);
  const [profile, setProfile] = useState({
    displayName: "",
    university: "",
    studentId: "",
    bio: "",
    notifications: { tokenLaunches: true, rewardAlerts: true, incomingTransfers: true },
  });
  const [profileStatus, setProfileStatus] = useState({ type: "", text: "" });

  const [uniApp, setUniApp] = useState({
    universityName: "",
    code: "",
    country: "",
    contactEmail: "",
    justification: "",
  });
  const [appStatus, setAppStatus] = useState({ type: "", text: "" });

  const [contractForm, setContractForm] = useState(addresses);
  const [contractSaved, setContractSaved] = useState(false);

  useEffect(() => {
    setContractForm(addresses);
  }, [addresses]);

  useEffect(() => {
    if (isDemoMode && account) {
      const existing = demoState.profiles[account.toLowerCase()];
      if (existing) setProfile(existing);
      return;
    }
    checkApiHealth().then((res) => setApiOnline(Boolean(res)));
    if (account) {
      fetchProfile(account)
        .then((p) => {
          if (p) setProfile(p);
        })
        .catch(() => {});
    }
  }, [isDemoMode, account, demoState.profiles]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!connected) return;
    if (isDemoMode) {
      persistDemoState((prev) => ({
        ...prev,
        profiles: {
          ...prev.profiles,
          [account.toLowerCase()]: {
            ...profile,
            walletAddress: account,
            updatedAt: new Date().toISOString(),
          },
        },
      }));
      setProfileStatus({ type: "green", text: "[DEMO DATA] Profile & preferences saved locally." });
      return;
    }
    try {
      const msg = `GradFlow Profile Update for ${account} at ${Date.now()}`;
      const signature = await signMessage(msg);
      await saveProfile(account, { ...profile, message: msg, signature });
      setProfileStatus({ type: "green", text: "Profile & notification preferences saved." });
    } catch (err) {
      setProfileStatus({ type: "rose", text: parseWeb3Error(err) });
    }
  };

  const handleSubmitUniApp = async (e) => {
    e.preventDefault();
    if (!connected) return;
    if (isDemoMode) {
      persistDemoState((prev) => ({
        ...prev,
        applications: [
          {
            id: `demo_app_${Date.now()}`,
            universityName: uniApp.universityName.trim(),
            code: uniApp.code.trim().toUpperCase(),
            country: uniApp.country.trim() || "Global",
            applicantWallet: account,
            contactEmail: uniApp.contactEmail.trim(),
            justification: uniApp.justification.trim(),
            status: "pending",
            createdAt: new Date().toISOString(),
          },
          ...prev.applications,
        ],
      }));
      setAppStatus({
        type: "green",
        text: "[DEMO DATA] Application queued! Switch to Demo Platform Admin to approve it.",
      });
      setUniApp({ universityName: "", code: "", country: "", contactEmail: "", justification: "" });
      return;
    }

    try {
      const msg = `GradFlow University Admin Application: ${uniApp.universityName} (${uniApp.code}) by ${account}`;
      const signature = await signMessage(msg);
      await submitApplication({
        ...uniApp,
        applicantWallet: account,
        message: msg,
        signature,
      });
      setAppStatus({
        type: "green",
        text: "Application submitted! A Platform Administrator can review and register your university on-chain.",
      });
      setUniApp({ universityName: "", code: "", country: "", contactEmail: "", justification: "" });
    } catch (err) {
      setAppStatus({ type: "rose", text: parseWeb3Error(err) });
    }
  };

  const handleSaveContracts = async (e) => {
    e.preventDefault();
    await updateContractAddresses(contractForm);
    setContractSaved(true);
    setTimeout(() => setContractSaved(false), 2000);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings & Environment</h1>
          <p className="page-subtitle">
            Switch between Demo, Testnet, and Mainnet modes, manage profile, and submit admin onboarding
          </p>
        </div>
        <span className={`badge ${isDemoMode ? "badge-amber" : apiOnline ? "badge-green" : "badge-amber"}`}>
          {isDemoMode ? "Mode: DEMO (Simulated)" : `Metadata API: ${apiOnline ? "Connected" : "Offline"}`}
        </span>
      </div>

      {/* Environment Selector Card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h3>Environment Architecture Mode</h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 4 }}>
              DEMO uses simulated data without MetaMask; TESTNET/MAINNET connect to live Shardeum EVM contracts.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[ENV_MODES.DEMO, ENV_MODES.TESTNET, ENV_MODES.MAINNET].map((mode) => (
              <button
                key={mode}
                className={`btn btn-sm ${envMode === mode ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setEnvMode(mode)}
              >
                {mode}
              </button>
            ))}
            {isDemoMode && (
              <button className="btn btn-danger btn-sm" onClick={resetDemoData}>
                Reset Demo Data
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Student Profile */}
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Student Profile & Preferences</h3>
          <form onSubmit={handleSaveProfile}>
            <div className="form-group">
              <label className="form-label">Display Name</label>
              <input
                className="input"
                value={profile.displayName}
                onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                placeholder="Maya Lin"
              />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">University</label>
                <input
                  className="input"
                  value={profile.university}
                  onChange={(e) => setProfile({ ...profile, university: e.target.value })}
                  placeholder="Shardeum Institute"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Student ID (Optional)</label>
                <input
                  className="input mono"
                  value={profile.studentId}
                  onChange={(e) => setProfile({ ...profile, studentId: e.target.value })}
                  placeholder="GF-2026-041"
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea
                className="textarea"
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                placeholder="CS undergrad, campus blockchain club lead..."
              />
            </div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 14, fontSize: "0.85rem" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input
                  type="checkbox"
                  checked={profile.notifications?.tokenLaunches ?? true}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      notifications: { ...profile.notifications, tokenLaunches: e.target.checked },
                    })
                  }
                />
                Token Launches
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input
                  type="checkbox"
                  checked={profile.notifications?.rewardAlerts ?? true}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      notifications: { ...profile.notifications, rewardAlerts: e.target.checked },
                    })
                  }
                />
                Reward Alerts
              </label>
            </div>
            <button
              className="btn btn-primary btn-sm"
              type="submit"
              disabled={!connected || (!isDemoMode && !apiOnline)}
            >
              <Save size={15} /> {isDemoMode ? "Save Demo Profile" : "Sign & Save Profile"}
            </button>
          </form>
          {profileStatus.text && (
            <div className={`alert alert-${profileStatus.type}`} style={{ marginTop: 12 }}>
              {profileStatus.text}
            </div>
          )}
        </div>

        {/* Apply as University Admin */}
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>
            <Building2 size={17} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Apply as University Administrator
          </h3>
          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: 12 }}>
            Submit a verification request for Platform Admin review.
          </p>
          <form onSubmit={handleSubmitUniApp}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">University Name</label>
                <input
                  className="input"
                  value={uniApp.universityName}
                  onChange={(e) => setUniApp({ ...uniApp, universityName: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Short Code</label>
                <input
                  className="input mono"
                  value={uniApp.code}
                  onChange={(e) => setUniApp({ ...uniApp, code: e.target.value.toUpperCase() })}
                  placeholder="MIT"
                  required
                />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Country</label>
                <input
                  className="input"
                  value={uniApp.country}
                  onChange={(e) => setUniApp({ ...uniApp, country: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Official Contact Email</label>
                <input
                  className="input"
                  type="email"
                  value={uniApp.contactEmail}
                  onChange={(e) => setUniApp({ ...uniApp, contactEmail: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Campus Use Case / Verification Notes</label>
              <textarea
                className="textarea"
                value={uniApp.justification}
                onChange={(e) => setUniApp({ ...uniApp, justification: e.target.value })}
              />
            </div>
            <button
              className="btn btn-secondary btn-sm"
              type="submit"
              disabled={!connected || (!isDemoMode && !apiOnline)}
            >
              {isDemoMode ? "Submit Demo Application" : "Sign & Submit Application"}
            </button>
          </form>
          {appStatus.text && (
            <div className={`alert alert-${appStatus.type}`} style={{ marginTop: 12 }}>
              {appStatus.text}
            </div>
          )}
        </div>
      </div>

      {/* Contract Addresses Override */}
      <div className="card">
        <h3 style={{ marginBottom: 8 }}>
          Smart Contract Interfaces (Chain {chainId || DEFAULT_CHAIN_ID})
        </h3>
        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: 14 }}>
          {isDemoMode
            ? "Simulated contract addresses shown below for architecture readiness. Switch to TESTNET to bind live deployed addresses."
            : "Configure deployed contract addresses for live Shardeum Testnet/Mainnet."}
        </p>
        <form onSubmit={handleSaveContracts}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">GradFlowToken (GFT)</label>
              <input
                className="input mono"
                value={contractForm.GradFlowToken}
                onChange={(e) => setContractForm({ ...contractForm, GradFlowToken: e.target.value })}
                disabled={isDemoMode}
                placeholder="0x..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">UniversityTokenFactory</label>
              <input
                className="input mono"
                value={contractForm.UniversityTokenFactory}
                onChange={(e) =>
                  setContractForm({ ...contractForm, UniversityTokenFactory: e.target.value })
                }
                disabled={isDemoMode}
                placeholder="0x..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">RewardDistribution</label>
              <input
                className="input mono"
                value={contractForm.RewardDistribution}
                onChange={(e) =>
                  setContractForm({ ...contractForm, RewardDistribution: e.target.value })
                }
                disabled={isDemoMode}
                placeholder="0x..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">WrappedBTCAsset (sWBTC)</label>
              <input
                className="input mono"
                value={contractForm.WrappedBTCAsset}
                onChange={(e) =>
                  setContractForm({ ...contractForm, WrappedBTCAsset: e.target.value })
                }
                disabled={isDemoMode}
                placeholder="0x..."
              />
            </div>
          </div>
          {!isDemoMode && (
            <button className="btn btn-primary btn-sm" type="submit">
              Save Contract Addresses
            </button>
          )}
          {contractSaved && (
            <span className="badge badge-green" style={{ marginLeft: 10 }}>
              Saved & Synced
            </span>
          )}
        </form>
      </div>
    </div>
  );
}
