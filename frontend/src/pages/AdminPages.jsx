import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import {
  Building2,
  ShieldCheck,
  ShieldAlert,
  PlusCircle,
  Send,
  Award,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { useWeb3 } from "../context/Web3Context";
import { DEMO_PERSONAS } from "../data/demoState";
import {
  explorerTxUrl,
  formatAmount,
  formatTimestamp,
  parseWeb3Error,
  shortAddr,
} from "../lib/format";
import { fetchApplications, reviewApplication } from "../lib/api";

export function UniversityAdminPage({ onNavigate, onSelectToken }) {
  const {
    isDemoMode,
    connected,
    account,
    chainId,
    universities,
    universityTokens,
    rewardCampaigns,
    isUniversityAdmin,
    adminUniversityIds,
    switchDemoPersona,
    distributeUniversityToken,
    distributeDirectReward,
    createRewardCampaign,
    approveEligibleStudents,
  } = useWeb3();

  const managedUnis = universities.filter((u) => adminUniversityIds.includes(u.id) && u.active);
  const managedTokens = universityTokens.filter((t) => adminUniversityIds.includes(t.universityId));
  const managedCampaigns = rewardCampaigns.filter((c) =>
    adminUniversityIds.includes(c.universityId)
  );

  const [distToken, setDistToken] = useState("");
  const [distRecipient, setDistRecipient] = useState("");
  const [distAmount, setDistAmount] = useState("");
  const [distReason, setDistReason] = useState("Campus contribution");

  const [rewardUniId, setRewardUniId] = useState("");
  const [rewardStudent, setRewardStudent] = useState("");
  const [rewardAmount, setRewardAmount] = useState("");
  const [rewardCategory, setRewardCategory] = useState("Hackathon");
  const [rewardReason, setRewardReason] = useState("");

  const [campUniId, setCampUniId] = useState("");
  const [campTitle, setCampTitle] = useState("");
  const [campCategory, setCampCategory] = useState("Academic");
  const [campDesc, setCampDesc] = useState("");
  const [campPerStudent, setCampPerStudent] = useState("50");
  const [campMaxClaims, setCampMaxClaims] = useState("10");

  const [wlCampaignId, setWlCampaignId] = useState("");
  const [wlStudent, setWlStudent] = useState("");

  const [status, setStatus] = useState({ state: "", message: "", hash: "" });

  useEffect(() => {
    if (!distToken && managedTokens.length > 0) setDistToken(managedTokens[0].address);
    if (!rewardUniId && managedUnis.length > 0) setRewardUniId(String(managedUnis[0].id));
    if (!campUniId && managedUnis.length > 0) setCampUniId(String(managedUnis[0].id));
    if (!wlCampaignId && managedCampaigns.length > 0) setWlCampaignId(String(managedCampaigns[0].id));
  }, [managedTokens, managedUnis, managedCampaigns, distToken, rewardUniId, campUniId, wlCampaignId]);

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

  if (!isUniversityAdmin) {
    return (
      <div className="card">
        <div className="alert alert-amber">
          <ShieldAlert size={20} style={{ flexShrink: 0 }} />
          <div>
            <strong>University Administrator Role Not Detected</strong>
            <div style={{ marginTop: 4 }}>
              Your active wallet (<span className="mono">{shortAddr(account, 6)}</span>) is not
              approved as a University Administrator.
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

  const handleDistributeToken = async (e) => {
    e.preventDefault();
    try {
      const res = await distributeUniversityToken(
        { tokenAddress: distToken, recipient: distRecipient.trim(), amountStr: distAmount, reason: distReason.trim() },
        (prog) => setStatus(prog)
      );
      setStatus({
        state: "success",
        message: `${isDemoMode ? "[DEMO DATA] Simulated distribution of" : "Distributed"} ${distAmount} tokens to ${shortAddr(distRecipient.trim(), 5)}!`,
        hash: res.hash,
      });
      setDistAmount("");
      setDistRecipient("");
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  const handleDistributeReward = async (e) => {
    e.preventDefault();
    try {
      const res = await distributeDirectReward(
        {
          universityId: rewardUniId,
          student: rewardStudent.trim(),
          amountStr: rewardAmount,
          category: rewardCategory,
          reason: rewardReason.trim(),
        },
        (prog) => setStatus(prog)
      );
      setStatus({
        state: "success",
        message: `${isDemoMode ? "[DEMO DATA] Simulated" : "Sent"} ${rewardAmount} GFT reward to ${shortAddr(rewardStudent.trim(), 5)}!`,
        hash: res.hash,
      });
      setRewardStudent("");
      setRewardAmount("");
      setRewardReason("");
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    try {
      const res = await createRewardCampaign(
        {
          universityId: campUniId,
          title: campTitle.trim(),
          category: campCategory,
          description: campDesc.trim(),
          perStudentStr: campPerStudent,
          maxClaims: campMaxClaims,
        },
        (prog) => setStatus(prog)
      );
      setStatus({
        state: "success",
        message: `${isDemoMode ? "[DEMO DATA] Created simulated" : "Created"} reward campaign "${campTitle.trim()}"!`,
        hash: res.hash,
      });
      setCampTitle("");
      setCampDesc("");
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  const handleWhitelistStudent = async (e) => {
    e.preventDefault();
    if (!ethers.isAddress(wlStudent.trim())) {
      setStatus({ state: "error", message: "Invalid student address.", hash: "" });
      return;
    }
    try {
      const res = await approveEligibleStudents(
        { campaignId: wlCampaignId, students: [wlStudent.trim()] },
        (prog) => setStatus(prog)
      );
      setStatus({
        state: "success",
        message: "Student approved to claim campaign reward!",
        hash: res.hash,
      });
      setWlStudent("");
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">University Administrator Dashboard</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Simulate token creation, student distributions, and GFT rewards (DEMO DATA)"
              : "Manage campus tokens, launchpad pools, student distributions, and GFT reward incentives"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {isDemoMode && <span className="badge badge-amber">DEMO ADMIN</span>}
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate("create-token")}>
            <PlusCircle size={15} /> Create University Token
          </button>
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
          {status.state === "pending" ? (
            <Loader2 size={18} />
          ) : status.state === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <div>
            {status.message}
            {status.hash && !isDemoMode && explorerTxUrl(chainId, status.hash) && (
              <div>
                <a href={explorerTxUrl(chainId, status.hash)} target="_blank" rel="noreferrer">
                  View Tx <ExternalLink size={12} />
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Managed Universities & Tokens */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Managed Universities</h3>
          {managedUnis.map((u) => (
            <div
              key={u.id}
              style={{
                padding: 12,
                borderRadius: 10,
                background: "rgba(8,13,30,0.72)",
                border: "1px solid var(--border-subtle)",
                marginBottom: 8,
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <div>
                <strong>{u.name}</strong> <span className="mono">({u.code})</span>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{u.country}</div>
              </div>
              <span className="badge badge-green">Approved</span>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Your University Tokens</h3>
          {managedTokens.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.86rem" }}>
              No tokens deployed for your universities yet.
            </div>
          ) : (
            managedTokens.map((t) => (
              <div
                key={t.address}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: "rgba(8,13,30,0.72)",
                  border: "1px solid var(--border-subtle)",
                  marginBottom: 8,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <strong>
                    {t.name} ({t.symbol})
                  </strong>
                  <div className="mono" style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                    Treasury Balance: {formatAmount(t.balance, 18, 2)} {t.symbol} • Holders:{" "}
                    {t.holders?.length || 0}
                  </div>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSelectToken(t.address)}
                >
                  Holders & Logs
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Action Forms */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>
            <Send size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Distribute University Tokens
          </h3>
          <form onSubmit={handleDistributeToken}>
            <div className="form-group">
              <label className="form-label">Select Token</label>
              <select
                className="select"
                value={distToken}
                onChange={(e) => setDistToken(e.target.value)}
                required
              >
                {managedTokens.map((t) => (
                  <option key={t.address} value={t.address}>
                    {t.name} ({t.symbol}) — {formatAmount(t.balance, 18, 2)} avail
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label className="form-label">Student Wallet Address</label>
                {isDemoMode && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: "2px 6px", fontSize: "0.75rem" }}
                    onClick={() => setDistRecipient(DEMO_PERSONAS.student.address)}
                  >
                    Fill Demo Student
                  </button>
                )}
              </div>
              <input
                className="input mono"
                value={distRecipient}
                onChange={(e) => setDistRecipient(e.target.value)}
                placeholder="0x..."
                required
              />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Amount</label>
                <input
                  className="input mono"
                  type="number"
                  step="any"
                  min="0"
                  value={distAmount}
                  onChange={(e) => setDistAmount(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <input
                  className="input"
                  value={distReason}
                  onChange={(e) => setDistReason(e.target.value)}
                  required
                />
              </div>
            </div>
            <button
              className="btn btn-primary btn-sm"
              type="submit"
              disabled={managedTokens.length === 0 || status.state === "pending"}
            >
              {isDemoMode ? "Simulate Distribution" : "Distribute Tokens"}
            </button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>
            <Award size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Direct GFT Reward Distribution
          </h3>
          <form onSubmit={handleDistributeReward}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">University</label>
                <select
                  className="select"
                  value={rewardUniId}
                  onChange={(e) => setRewardUniId(e.target.value)}
                >
                  {managedUnis.map((u) => (
                    <option key={u.id} value={String(u.id)}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="select"
                  value={rewardCategory}
                  onChange={(e) => setRewardCategory(e.target.value)}
                >
                  <option value="Academic">Academic Achievement</option>
                  <option value="Hackathon">Hackathon Participation</option>
                  <option value="Event">University Event</option>
                  <option value="Contribution">Student Contribution</option>
                  <option value="Campus Activity">Campus Activity</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label className="form-label">Student Wallet Address</label>
                {isDemoMode && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: "2px 6px", fontSize: "0.75rem" }}
                    onClick={() => setRewardStudent(DEMO_PERSONAS.student.address)}
                  >
                    Fill Demo Student
                  </button>
                )}
              </div>
              <input
                className="input mono"
                value={rewardStudent}
                onChange={(e) => setRewardStudent(e.target.value)}
                placeholder="0x..."
                required
              />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">GFT Amount</label>
                <input
                  className="input mono"
                  type="number"
                  step="any"
                  min="0"
                  value={rewardAmount}
                  onChange={(e) => setRewardAmount(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Achievement Reason</label>
                <input
                  className="input"
                  value={rewardReason}
                  onChange={(e) => setRewardReason(e.target.value)}
                  placeholder="1st Place Web3 Track"
                  required
                />
              </div>
            </div>
            <button
              className="btn btn-primary btn-sm"
              type="submit"
              disabled={status.state === "pending"}
            >
              {isDemoMode ? "Simulate GFT Reward" : "Send GFT Reward"}
            </button>
          </form>
        </div>
      </div>

      {/* Reward Campaigns */}
      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Create Escrowed GFT Reward Campaign</h3>
          <form onSubmit={handleCreateCampaign}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input
                  className="input"
                  value={campTitle}
                  onChange={(e) => setCampTitle(e.target.value)}
                  placeholder="Spring Hackathon Grants"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="select"
                  value={campCategory}
                  onChange={(e) => setCampCategory(e.target.value)}
                >
                  <option value="Academic">Academic</option>
                  <option value="Hackathon">Hackathon</option>
                  <option value="Event">Event</option>
                  <option value="Contribution">Contribution</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input
                className="input"
                value={campDesc}
                onChange={(e) => setCampDesc(e.target.value)}
                required
              />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Reward / Student (GFT)</label>
                <input
                  className="input mono"
                  type="number"
                  min="1"
                  value={campPerStudent}
                  onChange={(e) => setCampPerStudent(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Claims</label>
                <input
                  className="input mono"
                  type="number"
                  min="1"
                  value={campMaxClaims}
                  onChange={(e) => setCampMaxClaims(e.target.value)}
                  required
                />
              </div>
            </div>
            <button className="btn btn-secondary btn-sm" type="submit" disabled={status.state === "pending"}>
              Fund & Launch Campaign
            </button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Approve Eligible Student for Campaign Claim</h3>
          <form onSubmit={handleWhitelistStudent}>
            <div className="form-group">
              <label className="form-label">Campaign</label>
              <select
                className="select"
                value={wlCampaignId}
                onChange={(e) => setWlCampaignId(e.target.value)}
              >
                {managedCampaigns.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    #{c.id} {c.title} ({c.claimedCount}/{c.maxClaims})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Student Wallet Address</label>
              <input
                className="input mono"
                value={wlStudent}
                onChange={(e) => setWlStudent(e.target.value)}
                placeholder="0x..."
                required
              />
            </div>
            <button
              className="btn btn-secondary btn-sm"
              type="submit"
              disabled={managedCampaigns.length === 0 || status.state === "pending"}
            >
              Approve Student Claim
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function PlatformAdminPage({ onNavigate }) {
  const {
    isDemoMode,
    demoState,
    persistDemoState,
    switchDemoPersona,
    connected,
    account,
    chainId,
    addresses,
    universities,
    universityTokens,
    rewardHistory,
    isPlatformAdmin,
    platformSettings,
    registerUniversity,
    toggleUniversityActive,
    updatePlatformSettings,
    signMessage,
  } = useWeb3();

  const [applications, setApplications] = useState([]);
  const [uniName, setUniName] = useState("");
  const [uniCode, setUniCode] = useState("");
  const [uniCountry, setUniCountry] = useState("");
  const [uniAdminWallet, setUniAdminWallet] = useState("");
  const [feeBps, setFeeBps] = useState(String(platformSettings.feeBps || 0));
  const [paused, setPaused] = useState(Boolean(platformSettings.launchpadPaused));
  const [status, setStatus] = useState({ state: "", message: "", hash: "" });

  useEffect(() => {
    setFeeBps(String(platformSettings.feeBps || 0));
    setPaused(Boolean(platformSettings.launchpadPaused));
  }, [platformSettings]);

  const loadApps = () => {
    if (isDemoMode) {
      setApplications(demoState.applications || []);
      return;
    }
    fetchApplications()
      .then(setApplications)
      .catch(() => setApplications([]));
  };

  useEffect(() => {
    loadApps();
  }, [isDemoMode, demoState.applications]);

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

  if (!isPlatformAdmin) {
    return (
      <div className="card">
        <div className="alert alert-rose">
          <ShieldAlert size={20} style={{ flexShrink: 0 }} />
          <div>
            <strong>Platform Administrator Access Denied</strong>
            <div style={{ marginTop: 4 }}>
              Active wallet (<span className="mono">{shortAddr(account, 6)}</span>) does not hold
              Platform Administrator permissions.
            </div>
            {isDemoMode && (
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: 12 }}
                onClick={() => switchDemoPersona("platformAdmin")}
              >
                Switch to Demo Platform Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const handleRegisterUniversity = async (e) => {
    e.preventDefault();
    try {
      const res = await registerUniversity(
        {
          name: uniName,
          code: uniCode,
          country: uniCountry,
          adminWallet: uniAdminWallet.trim(),
        },
        (prog) => setStatus(prog)
      );
      setStatus({
        state: "success",
        message: `${isDemoMode ? "[DEMO DATA] Simulated registration of" : "Registered"} ${uniName}!`,
        hash: res.hash,
      });
      setUniName("");
      setUniCode("");
      setUniCountry("");
      setUniAdminWallet("");
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  const handleApproveApplication = async (app) => {
    try {
      const res = await registerUniversity(
        {
          name: app.universityName,
          code: app.code,
          country: app.country || "Global",
          adminWallet: app.applicantWallet,
        },
        (prog) => setStatus(prog)
      );

      if (isDemoMode) {
        persistDemoState((prev) => ({
          ...prev,
          applications: prev.applications.map((item) =>
            item.id === app.id
              ? { ...item, status: "approved", reviewedAt: new Date().toISOString() }
              : item
          ),
        }));
      } else {
        const msg = `Approve GradFlow University Application ${app.id}`;
        const signature = await signMessage(msg);
        await reviewApplication(app.id, {
          status: "approved",
          onChainTxHash: res.hash,
          adminWallet: account,
          factoryAddress: addresses.UniversityTokenFactory,
          message: msg,
          signature,
        });
        loadApps();
      }

      setStatus({
        state: "success",
        message: `Approved & registered ${app.universityName}!`,
        hash: res.hash,
      });
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  const handleRejectApplication = async (app) => {
    if (isDemoMode) {
      persistDemoState((prev) => ({
        ...prev,
        applications: prev.applications.map((item) =>
          item.id === app.id
            ? { ...item, status: "rejected", reviewedAt: new Date().toISOString() }
            : item
        ),
      }));
      return;
    }
    try {
      const msg = `Reject GradFlow University Application ${app.id}`;
      const signature = await signMessage(msg);
      await reviewApplication(app.id, {
        status: "rejected",
        adminWallet: account,
        factoryAddress: addresses.UniversityTokenFactory,
        message: msg,
        signature,
      });
      loadApps();
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  const handleUpdateSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await updatePlatformSettings({ feeBps, launchpadPaused: paused }, (prog) =>
        setStatus(prog)
      );
      setStatus({ state: "success", message: "Platform settings updated.", hash: res.hash });
    } catch (err) {
      setStatus({ state: "error", message: parseWeb3Error(err), hash: "" });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Administrator Console</h1>
          <p className="page-subtitle">
            {isDemoMode
              ? "Simulate ecosystem governance, university onboarding, and launchpad controls (DEMO DATA)"
              : "Ecosystem governance, university onboarding, admin approvals, and launchpad controls"}
          </p>
        </div>
        <span className="badge badge-purple">
          <ShieldCheck size={14} /> {isDemoMode ? "Demo Root Admin" : "Root Admin Active"}
        </span>
      </div>

      <div className="grid-3" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="stat-label">Registered Universities</div>
          <div className="stat-value">{universities.length}</div>
          <div className="stat-sub">{universities.filter((u) => u.active).length} active</div>
        </div>
        <div className="card">
          <div className="stat-label">Launched University Tokens</div>
          <div className="stat-value">{universityTokens.length}</div>
          <div className="stat-sub">
            {universityTokens.filter((t) => t.launchActive).length} launches live
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Total Campus Rewards</div>
          <div className="stat-value">{rewardHistory.length}</div>
          <div className="stat-sub">{isDemoMode ? "Simulated GFT payouts" : "Verified GFT payouts"}</div>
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
          {status.state === "pending" ? <Loader2 size={18} /> : <CheckCircle2 size={18} />}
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

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>
            <Building2 size={17} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Register University & Approve Admin
          </h3>
          <form onSubmit={handleRegisterUniversity}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">University Name</label>
                <input
                  className="input"
                  value={uniName}
                  onChange={(e) => setUniName(e.target.value)}
                  placeholder="MIT"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Code</label>
                <input
                  className="input mono"
                  value={uniCode}
                  onChange={(e) => setUniCode(e.target.value.toUpperCase())}
                  placeholder="MIT"
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Country</label>
              <input
                className="input"
                value={uniCountry}
                onChange={(e) => setUniCountry(e.target.value)}
                placeholder="USA"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Primary University Admin Wallet</label>
              <input
                className="input mono"
                value={uniAdminWallet}
                onChange={(e) => setUniAdminWallet(e.target.value)}
                placeholder="0x..."
                required
              />
            </div>
            <button className="btn btn-primary btn-sm" type="submit" disabled={status.state === "pending"}>
              {isDemoMode ? "Register University (Demo)" : "Register On-Chain"}
            </button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Platform-Level Settings</h3>
          <form onSubmit={handleUpdateSettings}>
            <div className="form-group">
              <label className="form-label">Platform Fee (basis points, max 1000 = 10%)</label>
              <input
                className="input mono"
                type="number"
                min="0"
                max="1000"
                value={feeBps}
                onChange={(e) => setFeeBps(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.9rem" }}>
                <input
                  type="checkbox"
                  checked={paused}
                  onChange={(e) => setPaused(e.target.checked)}
                />
                Pause University Token Launchpad Factory
              </label>
            </div>
            <button className="btn btn-secondary btn-sm" type="submit" disabled={status.state === "pending"}>
              Update Factory Settings
            </button>
          </form>
        </div>
      </div>

      {/* Pending Applications */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 12 }}>University Admin Applications Queue</h3>
        {applications.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: "0.86rem" }}>
            No university administrator applications submitted.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>University</th>
                  <th>Applicant Wallet</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <strong>{app.universityName}</strong> <span className="mono">({app.code})</span>
                    </td>
                    <td className="mono">{shortAddr(app.applicantWallet, 5)}</td>
                    <td>{app.contactEmail}</td>
                    <td>
                      <span
                        className={`badge ${
                          app.status === "approved"
                            ? "badge-green"
                            : app.status === "rejected"
                            ? "badge-rose"
                            : "badge-amber"
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td>{formatTimestamp(app.createdAt)}</td>
                    <td>
                      {app.status === "pending" && (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleApproveApplication(app)}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRejectApplication(app)}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Registered Universities */}
      <div className="card">
        <h3 style={{ marginBottom: 12 }}>Registered Universities</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>University</th>
                <th>Primary Admin</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {universities.map((u) => (
                <tr key={u.id}>
                  <td className="mono">#{u.id}</td>
                  <td>
                    <strong>{u.name}</strong> ({u.code})
                  </td>
                  <td className="mono">{shortAddr(u.primaryAdmin, 6)}</td>
                  <td>
                    <span className={`badge ${u.active ? "badge-green" : "badge-rose"}`}>
                      {u.active ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleUniversityActive(u)}
                    >
                      {u.active ? "Suspend" : "Activate"}
                    </button>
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
