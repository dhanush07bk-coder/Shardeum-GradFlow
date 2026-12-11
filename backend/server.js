require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { ethers } = require("ethers");
const { readDb, writeDb } = require("./store");

const PORT = Number(process.env.BACKEND_PORT || 4000);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "*";
const RPC_URL = process.env.SHARDEUM_RPC_URL || "https://api-mezame.shardeum.org";
const FACTORY_ADDRESS = process.env.FACTORY_CONTRACT_ADDRESS || "";

const FACTORY_ADMIN_ABI = [
  "function DEFAULT_ADMIN_ROLE() view returns (bytes32)",
  "function hasRole(bytes32 role, address account) view returns (bool)",
  "function isUniversityAdmin(address account) view returns (bool)",
];

function createApp() {
  const app = express();

  app.use(
    cors({
      origin: FRONTEND_ORIGIN === "*" ? true : FRONTEND_ORIGIN.split(","),
      methods: ["GET", "POST", "PUT", "PATCH", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
    })
  );
  app.use(express.json({ limit: "1mb" }));

  function verifySignedPayload(expectedSigner, message, signature) {
    if (!expectedSigner || !ethers.isAddress(expectedSigner)) {
      return { ok: false, error: "Invalid wallet address" };
    }
    if (!message || typeof message !== "string" || !signature || typeof signature !== "string") {
      return { ok: false, error: "Wallet signature required" };
    }
    try {
      const recovered = ethers.verifyMessage(message, signature);
      if (recovered.toLowerCase() !== expectedSigner.toLowerCase()) {
        return { ok: false, error: "Signature does not match wallet address" };
      }
      return { ok: true, address: ethers.getAddress(recovered) };
    } catch (err) {
      return { ok: false, error: "Invalid wallet signature" };
    }
  }

  async function verifyPlatformAdminOnChain(address, factoryAddressOverride) {
    const targetFactory = factoryAddressOverride || FACTORY_ADDRESS;
    if (!targetFactory || !ethers.isAddress(targetFactory)) {
      return true;
    }
    try {
      const provider = new ethers.JsonRpcProvider(RPC_URL);
      const factory = new ethers.Contract(targetFactory, FACTORY_ADMIN_ABI, provider);
      const defaultAdminRole = await factory.DEFAULT_ADMIN_ROLE();
      return await factory.hasRole(defaultAdminRole, address);
    } catch (_) {
      return false;
    }
  }

  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      service: "gradflow-metadata-api",
      timestamp: new Date().toISOString(),
    });
  });

  // ── User Profiles & Notification Preferences (Off-Chain) ─────────────────

  app.get("/api/profile/:address", (req, res) => {
    const { address } = req.params;
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: "Invalid wallet address" });
    }
    const db = readDb();
    const key = address.toLowerCase();
    const profile = db.profiles[key] || {
      walletAddress: ethers.getAddress(address),
      displayName: "",
      university: "",
      studentId: "",
      bio: "",
      notifications: {
        tokenLaunches: true,
        rewardAlerts: true,
        incomingTransfers: true,
      },
      updatedAt: null,
    };
    return res.json({ profile });
  });

  app.put("/api/profile/:address", (req, res) => {
    const { address } = req.params;
    const { displayName, university, studentId, bio, notifications, message, signature } =
      req.body || {};

    const auth = verifySignedPayload(address, message, signature);
    if (!auth.ok) {
      return res.status(401).json({ error: auth.error });
    }

    const db = readDb();
    const key = auth.address.toLowerCase();
    const nextProfile = {
      walletAddress: auth.address,
      displayName: String(displayName || "").trim().slice(0, 80),
      university: String(university || "").trim().slice(0, 120),
      studentId: String(studentId || "").trim().slice(0, 48),
      bio: String(bio || "").trim().slice(0, 400),
      notifications: {
        tokenLaunches: Boolean(notifications?.tokenLaunches ?? true),
        rewardAlerts: Boolean(notifications?.rewardAlerts ?? true),
        incomingTransfers: Boolean(notifications?.incomingTransfers ?? true),
      },
      updatedAt: new Date().toISOString(),
    };

    db.profiles[key] = nextProfile;
    db.offChainActivity.unshift({
      id: `act_${Date.now()}`,
      source: "off-chain",
      type: "ProfileUpdated",
      actor: auth.address,
      summary: `Updated off-chain profile${nextProfile.displayName ? ` (${nextProfile.displayName})` : ""}`,
      timestamp: nextProfile.updatedAt,
    });
    db.offChainActivity = db.offChainActivity.slice(0, 200);
    writeDb(db);

    return res.json({ profile: nextProfile });
  });

  // ── University Registration & Admin Applications ─────────────────────────

  app.get("/api/applications", (req, res) => {
    const db = readDb();
    return res.json({ applications: db.applications });
  });

  app.post("/api/applications", (req, res) => {
    const {
      universityName,
      code,
      country,
      applicantWallet,
      contactEmail,
      justification,
      message,
      signature,
    } = req.body || {};

    const auth = verifySignedPayload(applicantWallet, message, signature);
    if (!auth.ok) {
      return res.status(401).json({ error: auth.error });
    }

    if (!universityName || !code || !contactEmail) {
      return res
        .status(400)
        .json({ error: "universityName, code, and contactEmail are required" });
    }

    const db = readDb();
    const appRecord = {
      id: `uni_app_${Date.now()}`,
      universityName: String(universityName).trim().slice(0, 120),
      code: String(code).trim().toUpperCase().slice(0, 16),
      country: String(country || "Global").trim().slice(0, 80),
      applicantWallet: auth.address,
      contactEmail: String(contactEmail).trim().slice(0, 120),
      justification: String(justification || "").trim().slice(0, 500),
      status: "pending",
      onChainTxHash: null,
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };

    db.applications.unshift(appRecord);
    db.offChainActivity.unshift({
      id: `act_${Date.now()}`,
      source: "off-chain",
      type: "UniversityApplicationSubmitted",
      actor: auth.address,
      summary: `Submitted University Admin application for ${appRecord.universityName} (${appRecord.code})`,
      timestamp: appRecord.createdAt,
    });
    db.offChainActivity = db.offChainActivity.slice(0, 200);
    writeDb(db);

    return res.status(201).json({ application: appRecord });
  });

  app.patch("/api/applications/:id", async (req, res) => {
    const { id } = req.params;
    const { status, onChainTxHash, adminWallet, factoryAddress, message, signature } =
      req.body || {};

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
    }

    const auth = verifySignedPayload(adminWallet, message, signature);
    if (!auth.ok) {
      return res.status(401).json({ error: auth.error });
    }

    const isAdmin = await verifyPlatformAdminOnChain(auth.address, factoryAddress);
    if (!isAdmin) {
      return res
        .status(403)
        .json({ error: "Signer does not hold Platform Administrator role on-chain" });
    }

    const db = readDb();
    const idx = db.applications.findIndex((a) => a.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: "Application not found" });
    }

    db.applications[idx] = {
      ...db.applications[idx],
      status,
      onChainTxHash: onChainTxHash || db.applications[idx].onChainTxHash,
      reviewedBy: auth.address,
      reviewedAt: new Date().toISOString(),
    };
    db.offChainActivity.unshift({
      id: `act_${Date.now()}`,
      source: "off-chain",
      type: `UniversityApplication${status === "approved" ? "Approved" : "Rejected"}`,
      actor: auth.address,
      summary: `${status.toUpperCase()} application for ${db.applications[idx].universityName}`,
      timestamp: db.applications[idx].reviewedAt,
    });
    db.offChainActivity = db.offChainActivity.slice(0, 200);
    writeDb(db);

    return res.json({ application: db.applications[idx] });
  });

  // ── Extended Token Metadata (Off-Chain) ──────────────────────────────────

  app.get("/api/tokens", (req, res) => {
    const db = readDb();
    return res.json({ tokens: db.tokenMetadata });
  });

  app.get("/api/tokens/:address", (req, res) => {
    const { address } = req.params;
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: "Invalid token contract address" });
    }
    const db = readDb();
    return res.json({ metadata: db.tokenMetadata[address.toLowerCase()] || null });
  });

  app.put("/api/tokens/:address", (req, res) => {
    const { address } = req.params;
    const { website, category, utilities, logoUrl, extendedDescription, signerAddress, message, signature } =
      req.body || {};

    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: "Invalid token contract address" });
    }
    const auth = verifySignedPayload(signerAddress, message, signature);
    if (!auth.ok) {
      return res.status(401).json({ error: auth.error });
    }

    const db = readDb();
    const key = address.toLowerCase();
    db.tokenMetadata[key] = {
      tokenAddress: ethers.getAddress(address),
      website: String(website || "").trim().slice(0, 200),
      category: String(category || "Campus Economy").trim().slice(0, 60),
      utilities: Array.isArray(utilities)
        ? utilities.map((u) => String(u).trim().slice(0, 60)).slice(0, 8)
        : [],
      logoUrl: String(logoUrl || "").trim().slice(0, 400),
      extendedDescription: String(extendedDescription || "").trim().slice(0, 800),
      updatedBy: auth.address,
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);

    return res.json({ metadata: db.tokenMetadata[key] });
  });

  // ── Off-Chain Activity Feed ──────────────────────────────────────────────

  app.get("/api/activity", (req, res) => {
    const db = readDb();
    return res.json({ activity: db.offChainActivity });
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`GradFlow Metadata API listening on http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
