import React, { useState } from "react";
import { Web3Provider } from "./context/Web3Context";
import Layout from "./components/Layout";
import { LandingPage, ConnectWalletPage } from "./pages/LandingPage";
import DashboardPage from "./pages/DashboardPage";
import {
  WalletPage,
  AssetsPage,
  SendPage,
  ReceivePage,
} from "./pages/WalletAssetsPages";
import {
  UniversityMarketplacePage,
  LaunchpadPage,
  TokenDetailsPage,
  CreateTokenPage,
} from "./pages/UniversityTokensPages";
import {
  RewardsPage,
  TransactionsPage,
  SettingsPage,
} from "./pages/RewardsTransactionsSettings";
import { UniversityAdminPage, PlatformAdminPage } from "./pages/AdminPages";

function GradFlowRouter() {
  const [page, setPage] = useState("landing");
  const [selectedTokenAddress, setSelectedTokenAddress] = useState("");

  const handleSelectToken = (address) => {
    setSelectedTokenAddress(address);
    setPage("token-details");
  };

  if (page === "landing") {
    return (
      <LandingPage
        onEnterApp={() => setPage("overview")}
        onConnectScreen={() => setPage("connect")}
      />
    );
  }

  return (
    <Layout currentPage={page} onNavigate={setPage}>
      {page === "connect" && <ConnectWalletPage onNavigate={setPage} />}
      {page === "overview" && (
        <DashboardPage onNavigate={setPage} onSelectToken={handleSelectToken} />
      )}
      {page === "wallet" && <WalletPage onNavigate={setPage} />}
      {page === "assets" && (
        <AssetsPage onNavigate={setPage} onSelectToken={handleSelectToken} />
      )}
      {page === "send" && <SendPage onNavigate={setPage} />}
      {page === "receive" && <ReceivePage onNavigate={setPage} />}
      {page === "university-tokens" && (
        <UniversityMarketplacePage onSelectToken={handleSelectToken} onNavigate={setPage} />
      )}
      {page === "launchpad" && (
        <LaunchpadPage onSelectToken={handleSelectToken} onNavigate={setPage} />
      )}
      {page === "token-details" && (
        <TokenDetailsPage
          tokenAddress={selectedTokenAddress}
          onBack={() => setPage("university-tokens")}
          onNavigate={setPage}
        />
      )}
      {page === "create-token" && <CreateTokenPage onNavigate={setPage} />}
      {page === "rewards" && <RewardsPage onNavigate={setPage} />}
      {page === "transactions" && <TransactionsPage />}
      {page === "settings" && <SettingsPage />}
      {page === "university-admin" && (
        <UniversityAdminPage onNavigate={setPage} onSelectToken={handleSelectToken} />
      )}
      {page === "platform-admin" && <PlatformAdminPage onNavigate={setPage} />}
    </Layout>
  );
}

export default function App() {
  return (
    <Web3Provider>
      <GradFlowRouter />
    </Web3Provider>
  );
}
