import React, { useState } from "react";
import {
  LayoutDashboard,
  Wallet,
  Coins,
  GraduationCap,
  Rocket,
  Award,
  ArrowLeftRight,
  Settings,
  ShieldCheck,
  Building2,
  PlusCircle,
  Copy,
  Check,
  LogOut,
  RefreshCw,
  Menu,
  X,
  AlertTriangle,
  Wifi,
  FlaskConical,
  RotateCcw,
} from "lucide-react";
import { useWeb3 } from "../context/Web3Context";
import { DEFAULT_CHAIN_ID, ENV_INFO, ENV_MODES } from "../contracts/config";
import { DEMO_PERSONAS } from "../data/demoState";
import { shortAddr } from "../lib/format";

const STUDENT_NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "wallet", label: "My Wallet", icon: Wallet },
  { id: "assets", label: "Assets", icon: Coins },
  { id: "university-tokens", label: "University Tokens", icon: GraduationCap },
  { id: "launchpad", label: "Launchpad", icon: Rocket },
  { id: "rewards", label: "Rewards", icon: Award },
  { id: "transactions", label: "Transactions", icon: ArrowLeftRight },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function Layout({ currentPage, onNavigate, children }) {
  const {
    envMode,
    setEnvMode,
    isDemoMode,
    activePersona,
    switchDemoPersona,
    resetDemoData,
    account,
    chainId,
    connected,
    networkConfig,
    hasDeployedContracts,
    loadingData,
    isUniversityAdmin,
    isPlatformAdmin,
    disconnectWallet,
    switchNetwork,
    refreshChainData,
  } = useWeb3();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!account) return;
    navigator.clipboard.writeText(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const go = (pageId) => {
    onNavigate(pageId);
    setMobileOpen(false);
  };

  const roleLabel = isPlatformAdmin
    ? "Platform Admin"
    : isUniversityAdmin
    ? "University Admin"
    : "Student";

  return (
    <div className="app-layout">
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div className="brand-row" onClick={() => go("landing")}>
            <div className="brand-mark">GF</div>
            <div>
              <div className="brand-title">GradFlow</div>
              <div className="brand-sub">Shardeum Campus Finance</div>
            </div>
          </div>
          <button
            className="btn btn-ghost btn-sm mobile-menu-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div>
          <div className="nav-section-label">Campus Workspace</div>
          <div className="nav-list">
            {STUDENT_NAV.map((item) => {
              const Icon = item.icon;
              const isActive =
                currentPage === item.id ||
                (item.id === "wallet" && (currentPage === "send" || currentPage === "receive")) ||
                (item.id === "university-tokens" && currentPage === "token-details");
              return (
                <button
                  key={item.id}
                  className={`nav-item ${isActive ? "active" : ""}`}
                  onClick={() => go(item.id)}
                >
                  <span className="nav-item-left">
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="nav-section-label">Administration</div>
          <div className="nav-list">
            <button
              className={`nav-item ${currentPage === "university-admin" ? "active" : ""}`}
              onClick={() => go("university-admin")}
            >
              <span className="nav-item-left">
                <Building2 size={17} />
                <span>University Admin</span>
              </span>
              {isUniversityAdmin && <span className="badge badge-blue">Active</span>}
            </button>
            <button
              className={`nav-item ${currentPage === "create-token" ? "active" : ""}`}
              onClick={() => go("create-token")}
            >
              <span className="nav-item-left">
                <PlusCircle size={17} />
                <span>Launch Token</span>
              </span>
            </button>
            <button
              className={`nav-item ${currentPage === "platform-admin" ? "active" : ""}`}
              onClick={() => go("platform-admin")}
            >
              <span className="nav-item-left">
                <ShieldCheck size={17} />
                <span>Platform Admin</span>
              </span>
              {isPlatformAdmin && <span className="badge badge-purple">Root</span>}
            </button>
          </div>
        </div>

        <div style={{ marginTop: "auto", paddingTop: 12, borderTop: "1px solid var(--border-subtle)" }}>
          <div className="form-group" style={{ marginBottom: 8 }}>
            <label className="form-label" style={{ fontSize: "0.72rem" }}>
              Environment Mode
            </label>
            <select
              className="select"
              style={{ padding: "7px 10px", fontSize: "0.82rem" }}
              value={envMode}
              onChange={(e) => setEnvMode(e.target.value)}
            >
              <option value={ENV_MODES.DEMO}>DEMO (Simulated)</option>
              <option value={ENV_MODES.TESTNET}>TESTNET (Shardeum 8119)</option>
              <option value={ENV_MODES.MAINNET}>MAINNET (Future 8118)</option>
            </select>
          </div>
          <div style={{ fontSize: "0.73rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
            {ENV_INFO[envMode]?.description}
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="btn btn-secondary btn-sm mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={17} />
            </button>

            {isDemoMode ? (
              <span className="badge badge-amber">
                <FlaskConical size={13} />
                DEMO MODE • Simulated Data
              </span>
            ) : (
              <span className={`badge ${networkConfig ? "badge-green" : "badge-amber"}`}>
                <Wifi size={13} />
                {networkConfig
                  ? networkConfig.shortName
                  : chainId
                  ? `Unsupported Chain (${chainId})`
                  : "Wallet Disconnected"}
              </span>
            )}

            {!isDemoMode && connected && !networkConfig && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => switchNetwork(DEFAULT_CHAIN_ID)}
              >
                Switch to Shardeum Testnet
              </button>
            )}
          </div>

          <div className="topbar-right">
            {isDemoMode && (
              <select
                className="select"
                style={{ width: "auto", padding: "6px 10px", fontSize: "0.8rem" }}
                value={activePersona}
                onChange={(e) => switchDemoPersona(e.target.value)}
                title="Switch Demo Role Persona"
              >
                <option value="student">Role: {DEMO_PERSONAS.student.label}</option>
                <option value="universityAdmin">Role: {DEMO_PERSONAS.universityAdmin.label}</option>
                <option value="platformAdmin">Role: {DEMO_PERSONAS.platformAdmin.label}</option>
              </select>
            )}

            {connected ? (
              <>
                <span className="badge badge-purple">{roleLabel}</span>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => refreshChainData()}
                  disabled={loadingData}
                  title="Sync balances & activity"
                >
                  <RefreshCw size={14} className={loadingData ? "spin" : ""} />
                  {loadingData ? "Syncing..." : "Sync"}
                </button>
                <button className="btn btn-secondary btn-sm mono" onClick={handleCopy}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {shortAddr(account, 5)}
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    disconnectWallet();
                    go("connect");
                  }}
                  title="Disconnect wallet"
                >
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => go("connect")}>
                {isDemoMode ? "Enter Demo Wallet" : "Connect MetaMask"}
              </button>
            )}
          </div>
        </header>

        <main className="page-container">
          {isDemoMode && (
            <div
              className="alert alert-amber"
              style={{
                marginBottom: 20,
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <FlaskConical size={18} style={{ flexShrink: 0 }} />
                <div>
                  <strong>DEMO DATA ENVIRONMENT:</strong> Balances, token launches, rewards, and
                  transactions are simulated locally. No real blockchain transactions are executed.
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={resetDemoData}>
                  <RotateCcw size={13} /> Reset Demo
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEnvMode(ENV_MODES.TESTNET)}
                >
                  Switch to Testnet
                </button>
              </div>
            </div>
          )}

          {!isDemoMode && connected && !hasDeployedContracts && (
            <div className="alert alert-amber" style={{ marginBottom: 20 }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>GradFlow contracts are not configured for chain {chainId}.</strong> Native
                SHM and custom ERC-20 imports work right away. Deploy contracts or switch back to{" "}
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ padding: "2px 6px", color: "#fde68a", textDecoration: "underline" }}
                  onClick={() => setEnvMode(ENV_MODES.DEMO)}
                >
                  Demo Mode
                </button>
                .
              </div>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
