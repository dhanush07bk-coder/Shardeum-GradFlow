const fs = require("fs");
const path = require("path");

const DEFAULT_DB = {
  profiles: {},
  applications: [],
  tokenMetadata: {},
  offChainActivity: [],
};

function getDbPaths() {
  const dbPath = process.env.GRADFLOW_DB_PATH || path.join(__dirname, "data", "db.json");
  return {
    dataDir: path.dirname(dbPath),
    dbPath,
  };
}

function ensureDb() {
  const { dataDir, dbPath } = getDbPaths();
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
  }
}

function readDb() {
  ensureDb();
  const { dbPath } = getDbPaths();
  try {
    const raw = fs.readFileSync(dbPath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      profiles: parsed.profiles || {},
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      tokenMetadata: parsed.tokenMetadata || {},
      offChainActivity: Array.isArray(parsed.offChainActivity) ? parsed.offChainActivity : [],
    };
  } catch (err) {
    return { ...DEFAULT_DB };
  }
}

function writeDb(nextDb) {
  ensureDb();
  const { dbPath } = getDbPaths();
  const tempPath = `${dbPath}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(nextDb, null, 2), "utf8");
  fs.renameSync(tempPath, dbPath);
}

module.exports = {
  readDb,
  writeDb,
};
