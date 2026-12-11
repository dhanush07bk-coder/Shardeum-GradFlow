import React from "react";
import {
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  Wallet,
  Award,
  Coins,
  CheckCircle2,
  AlertCircle,
  Wifi,
  FlaskConical,
  Sparkles,
} from "lucide-react";
import { useWeb3 } from "../context/Web3Context";
import { DEFAULT_CHAIN_ID, ENV_MODES } from "../contracts/config";
import { DEMO_PERSONAS } from "../data/demoState";
import { shortAddr } from "../lib/format";

export function LandingPage({ onEnterApp, onConnectScreen }) {
  const { isDemoMode, enterDemoMode, connected, account } = useWeb3();

  return (
    <div className="landing-shell">
      <nav className="landing-nav">
        <div className="brand-row">
          <div className="brand-mark">GF</div>
          <div>
            <div className="brand-title">GradFlow</div>
            <div className="brand-sub">Shardeum Campus Finance</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span className="badge badge-amber">
            <FlaskConical size={12} /> Demo Environment Ready
          </span>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              enterDemoMode();
              onEnterApp();
            }}
          >
            Enter Demo
          </button>
          <button className="btn btn-primary btn-sm" onClick={onConnectScreen}>
            {connected && !isDemoMode ? shortAddr(account, 4) : "Demo Login / Wallet"}
          </button>
        </div>
      </nav>

      <section className="landing-hero">
        <div>
          <span className="badge badge-purple">
            Built for Shardeum EVM • {isDemoMode ? "Demo Mode Active (No MetaMask Needed)" : "Live Mode"}
          </span>
          <h1 className="hero-title">
            Powering the Future of <span className="hero-gradient">Campus Finance.</span>
          </h1>
          <p
            style={{
              marginTop: 18,
              color: "var(--text-secondary)",
              fontSize: "1.05rem",
              lineHeight: 1.65,
              maxWidth: 580,
            }}
          >
            GradFlow connects students, universities, and campus economies on Shardeum. Explore
            the full interactive platform immediately in Demo Mode—or switch to Shardeum Testnet
            when deploying live smart contracts.
          </p>

          <div style={{ display: "flex", gap: 12, marginTop: 28, flexWrap: "wrap" }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                enterDemoMode("student");
                onEnterApp();
              }}
            >
              <FlaskConical size={17} />
              Enter Demo Mode
              <ArrowRight size={16} />
            </button>
            <button className="btn btn-secondary" onClick={onConnectScreen}>
              <Wallet size={17} />
              Demo Login & Role Switcher
            </button>
          </div>
        </div>

        <div className="card" style={{ padding: 24 }}>
          <div className="stat-label">GradFlow Ecosystem</div>
          <h3 style={{ marginTop: 6, marginBottom: 16 }}>Interactive Campus Finance Modules</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              {
                icon: Coins,
                title: "GFT & Wrapped Assets",
                desc: "Manage GradFlow Token (1,000,000 GFT supply) and clearly labeled wrapped sWBTC representations.",
              },
              {
                icon: GraduationCap,
                title: "University Token Launchpad",
                desc: "Browse official campus tokens, participate in launches, and deploy new university ERC-20s.",
              },
              {
                icon: Award,
                title: "Rewards & Campus Incentives",
                desc: "Claim hackathon, academic, and event GFT rewards or distribute them as a University Admin.",
              },
              {
                icon: ShieldCheck,
                title: "3 Distinct Role Views",
                desc: "Switch between Student, University Administrator, and Platform Administrator workflows.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{
                    display: "flex",
                    gap: 12,
                    padding: 12,
                    borderRadius: 12,
                    background: "rgba(8, 13, 30, 0.7)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      background: "var(--purple-soft)",
                      display: "grid",
                      placeItems: "center",
                      color: "#c4b5fd",
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={17} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>{item.title}</div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: 2 }}>
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

export function ConnectWalletPage({ onNavigate }) {
  const {
    envMode,
    setEnvMode,
    isDemoMode,
    activePersona,
    enterDemoMode,
    generateNewDemoWallet,
    connected,
    connecting,
    account,
    chainId,
    networkConfig,
    error,
    connectWallet,
    switchNetwork,
  } = useWeb3();

  const hasMetaMask = typeof window !== "undefined" && Boolean(window.ethereum);

  return (
    <div style={{ maxWidth: 760, margin: "16px auto" }}>
      <div className="card" style={{ padding: 28, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span className="badge badge-amber">
            <FlaskConical size={13} /> Demo Login & Environment Selector
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            {[ENV_MODES.DEMO, ENV_MODES.TESTNET, ENV_MODES.MAINNET].map((mode) => (
              <button
                key={mode}
                className={`btn btn-sm ${envMode === mode ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setEnvMode(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {isDemoMode ? (
          <>
            <h2 style={{ marginTop: 14, fontSize: "1.6rem" }}>Enter GradFlow Demo Environment</h2>
            <p style={{ color: "var(--text-secondary)", lineHeight: 1.6, marginTop: 8 }}>
              Explore the complete GradFlow experience without MetaMask or live contract deployment.
              All balances, tokens, and transactions are clearly marked as <strong>DEMO DATA</strong>.
            </p>

            <div className="grid-3" style={{ marginTop: 18 }}>
              {Object.values(DEMO_PERSONAS).map((persona) => {
                const isSelected = activePersona === persona.id && connected;
                return (
                  <div
                    key={persona.id}
                    className="card card-interactive"
                    style={{
                      padding: 16,
                      cursor: "pointer",
                      borderColor: isSelected ? "var(--purple)" : "var(--border-subtle)",
                    }}
                    onClick={() => {
                      enterDemoMode(persona.id);
                      onNavigate("overview");
                    }}
                  >
                    <span className="badge badge-purple">{persona.roleBadge}</span>
                    <div style={{ fontWeight: 700, marginTop: 10 }}>{persona.label}</div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: 2 }}>
                      {persona.name}
                    </div>
                    <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 8 }}>
                      {shortAddr(persona.address, 5)}
                    </div>
                    <button className="btn btn-primary btn-sm" style={{ marginTop: 12, width: "100%" }}>
                      Demo Login
                    </button>
                  </div>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap", alignItems: "center" }}>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  generateNewDemoWallet();
                  onNavigate("wallet");
                }}
              >
                <Sparkles size={16} />
                Generate Fresh Demo Wallet Address
              </button>
              {connected && (
                <button className="btn btn-primary" onClick={() => onNavigate("overview")}>
                  Continue as {shortAddr(account, 5)} <ArrowRight size={15} />
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <h2 style={{ marginTop: 14, fontSize: "1.6rem" }}>
              Connect MetaMask ({envMode === ENV_MODES.MAINNET ? "Mainnet" : "Shardeum Testnet"})
            </h2>
            <p style={{ color: "var(--text-secondary)", lineHeight: 1.6, marginTop: 8 }}>
              In {envMode} mode, GradFlow interacts with live Shardeum EVM smart contracts via MetaMask.
            </p>

            {!hasMetaMask && (
              <div className="alert alert-amber" style={{ marginTop: 16 }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <div>
                  MetaMask browser extension was not detected. Install MetaMask or switch back to{" "}
                  <strong>DEMO</strong> mode above.
                </div>
              </div>
            )}

            {error && (
              <div className="alert alert-rose" style={{ marginTop: 16 }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <div>{error}</div>
              </div>
            )}

            {connected ? (
              <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="alert alert-green">
                  <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                  <div>
                    Connected as <strong className="mono">{account}</strong> on{" "}
                    <strong>{networkConfig ? networkConfig.name : `Chain ID ${chainId}`}</strong>.
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  {!networkConfig && (
                    <button
                      className="btn btn-secondary"
                      onClick={() => switchNetwork(DEFAULT_CHAIN_ID)}
                    >
                      <Wifi size={16} /> Switch to Shardeum Testnet
                    </button>
                  )}
                  <button className="btn btn-primary" onClick={() => onNavigate("overview")}>
                    Go to Dashboard <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 20, display: "flex", gap: 12, flexWrap: "wrap" }}>
                <button
                  className="btn btn-primary"
                  onClick={connectWallet}
                  disabled={connecting || !hasMetaMask}
                >
                  <Wallet size={17} />
                  {connecting ? "Connecting MetaMask..." : "Connect MetaMask"}
                </button>
                <button className="btn btn-secondary" onClick={() => switchNetwork(8119)}>
                  Add / Switch Shardeum Testnet
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
