const { expect } = require("chai");
const { ethers } = require("hardhat");
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createApp } = require("../backend/server");

function jsonRequest(baseUrl, method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : "";
    const req = http.request(
      `${baseUrl}${path}`,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(data),
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            body: raw ? JSON.parse(raw) : {},
          });
        });
      }
    );
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

describe("GradFlow Metadata Backend API", function () {
  let server;
  let baseUrl;
  let wallet;
  let otherWallet;
  let tempDbPath;

  before(async function () {
    tempDbPath = path.join(os.tmpdir(), `gradflow-test-db-${Date.now()}.json`);
    process.env.GRADFLOW_DB_PATH = tempDbPath;
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
    [wallet, otherWallet] = await ethers.getSigners();
  });

  after(async function () {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    delete process.env.GRADFLOW_DB_PATH;
    if (tempDbPath && fs.existsSync(tempDbPath)) {
      fs.unlinkSync(tempDbPath);
    }
  });

  it("responds to /api/health", async function () {
    const res = await jsonRequest(baseUrl, "GET", "/api/health");
    expect(res.status).to.equal(200);
    expect(res.body.status).to.equal("ok");
  });

  it("rejects profile updates without valid EIP-191 signature", async function () {
    const res = await jsonRequest(baseUrl, "PUT", `/api/profile/${wallet.address}`, {
      displayName: "Spoof",
      message: "Sign this",
      signature: "0xdeadbeef",
    });
    expect(res.status).to.equal(401);
  });

  it("saves and retrieves signed student profile", async function () {
    const msg = `GradFlow Profile ${wallet.address}`;
    const signature = await wallet.signMessage(msg);
    const res = await jsonRequest(baseUrl, "PUT", `/api/profile/${wallet.address}`, {
      displayName: "Dhanush",
      university: "Shardeum Institute",
      studentId: "GF-001",
      bio: "Web3 Builder",
      message: msg,
      signature,
    });
    expect(res.status).to.equal(200);
    expect(res.body.profile.displayName).to.equal("Dhanush");

    const fetched = await jsonRequest(baseUrl, "GET", `/api/profile/${wallet.address}`);
    expect(fetched.status).to.equal(200);
    expect(fetched.body.profile.university).to.equal("Shardeum Institute");
  });

  it("creates and reviews university admin applications with signature verification", async function () {
    const submitMsg = `Apply ${otherWallet.address}`;
    const submitSig = await otherWallet.signMessage(submitMsg);

    const created = await jsonRequest(baseUrl, "POST", "/api/applications", {
      universityName: "Test University",
      code: "TESTU",
      country: "India",
      applicantWallet: otherWallet.address,
      contactEmail: "admin@testu.edu",
      justification: "Campus pilot",
      message: submitMsg,
      signature: submitSig,
    });
    expect(created.status).to.equal(201);
    const appId = created.body.application.id;

    const reviewMsg = `Approve ${appId}`;
    const reviewSig = await wallet.signMessage(reviewMsg);
    const reviewed = await jsonRequest(baseUrl, "PATCH", `/api/applications/${appId}`, {
      status: "approved",
      adminWallet: wallet.address,
      message: reviewMsg,
      signature: reviewSig,
    });
    expect(reviewed.status).to.equal(200);
    expect(reviewed.body.application.status).to.equal("approved");
  });
});
