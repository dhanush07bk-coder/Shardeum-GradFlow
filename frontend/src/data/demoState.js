import { ethers } from "ethers";

export const DEMO_PERSONAS = {
  student: {
    id: "student",
    label: "Demo Student",
    name: "Maya Lin",
    university: "Shardeum Institute of Technology",
    address: "0x71C95911E9a5D330f4D621842Ec243EE1343A42E",
    roleBadge: "Student Wallet",
  },
  universityAdmin: {
    id: "universityAdmin",
    label: "Demo University Admin",
    name: "Dr. Aravind Rao",
    university: "Shardeum Institute of Technology",
    address: "0x94B20E47A3C19D8f218c6D3e1240a7B03112F108",
    roleBadge: "University Admin",
  },
  platformAdmin: {
    id: "platformAdmin",
    label: "Demo Platform Admin",
    name: "GradFlow Governance",
    university: "GradFlow Network",
    address: "0xA0019c8B3042F1E6a38D72b55c049A8214F9D99F",
    roleBadge: "Platform Admin",
  },
};

export const DEMO_CONTRACT_ADDRESSES = {
  GradFlowToken: "0xDE001100000000000000000000000000000006F7",
  UniversityTokenFactory: "0xDE0022000000000000000000000000000000FAc7",
  RewardDistribution: "0xDE00330000000000000000000000000000008E4D",
  WrappedBTCAsset: "0xDE0044000000000000000000000000000000B7C8",
};

export function generateDemoHexHash() {
  const bytes = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 32; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return (
    "0x" +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function generateDemoWalletAddress() {
  const bytes = new Uint8Array(20);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 20; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const raw =
    "0x" +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  return ethers.getAddress(raw);
}

const e18 = (n) => ethers.parseUnits(String(n), 18).toString();
const e8 = (n) => ethers.parseUnits(String(n), 8).toString();

export function createInitialDemoState() {
  const now = Math.floor(Date.now() / 1000);
  const studentAddr = DEMO_PERSONAS.student.address;
  const uniAdminAddr = DEMO_PERSONAS.universityAdmin.address;
  const platAdminAddr = DEMO_PERSONAS.platformAdmin.address;

  return {
    activePersona: "student",
    customWalletAddress: "",
    platformSettings: {
      feeBps: 50,
      launchpadPaused: false,
    },
    universities: [
      {
        id: 1,
        name: "Shardeum Institute of Technology",
        code: "SIT",
        country: "India",
        primaryAdmin: uniAdminAddr,
        active: true,
        createdAt: now - 86400 * 14,
      },
      {
        id: 2,
        name: "Stanford Blockchain Lab",
        code: "SBL",
        country: "USA",
        primaryAdmin: uniAdminAddr,
        active: true,
        createdAt: now - 86400 * 10,
      },
      {
        id: 3,
        name: "Oxford Web3 Guild",
        code: "OXW",
        country: "UK",
        primaryAdmin: "0x55E90112a400B1C79c3a8E4511a3A12000001003",
        active: true,
        createdAt: now - 86400 * 6,
      },
    ],
    universityTokens: [
      {
        address: "0xDE1000000000000000000000000000000000517C",
        universityId: 1,
        universityName: "Shardeum Institute of Technology",
        name: "Shardeum Tech Coin",
        symbol: "SITC",
        decimals: 18,
        totalSupply: e18(500000),
        launchAllocation: e18(200000),
        launchRemaining: e18(138500),
        tokensSold: e18(61500),
        priceInGFTWei: e18(2),
        maxPerWallet: e18(5000),
        launchActive: true,
        universityAdmin: uniAdminAddr,
        description:
          "Official campus economy token for Shardeum Institute of Technology hackathons, dining credits, lab bookings, and student research grants.",
        logoURI: "",
        launchedAt: now - 86400 * 12,
        balances: {
          [studentAddr.toLowerCase()]: e18(1250),
          [uniAdminAddr.toLowerCase()]: e18(280000),
          [platAdminAddr.toLowerCase()]: e18(500),
        },
        purchasedByWallet: {
          [studentAddr.toLowerCase()]: e18(1000),
        },
      },
      {
        address: "0xDE20000000000000000000000000000000005B1C",
        universityId: 2,
        universityName: "Stanford Blockchain Lab",
        name: "Stanford Campus Credit",
        symbol: "SBLC",
        decimals: 18,
        totalSupply: e18(250000),
        launchAllocation: e18(100000),
        launchRemaining: e18(54000),
        tokensSold: e18(46000),
        priceInGFTWei: e18(3.5),
        maxPerWallet: e18(3000),
        launchActive: true,
        universityAdmin: uniAdminAddr,
        description:
          "Research & campus utility token issued by Stanford Blockchain Lab for seminar access, peer mentorship bounties, and campus bookstore discounts.",
        logoURI: "",
        launchedAt: now - 86400 * 8,
        balances: {
          [studentAddr.toLowerCase()]: e18(420),
          [uniAdminAddr.toLowerCase()]: e18(145000),
        },
        purchasedByWallet: {
          [studentAddr.toLowerCase()]: e18(420),
        },
      },
      {
        address: "0xDE30000000000000000000000000000000000F0D",
        universityId: 3,
        universityName: "Oxford Web3 Guild",
        name: "Oxford Scholar Token",
        symbol: "OXST",
        decimals: 18,
        totalSupply: e18(100000),
        launchAllocation: e18(40000),
        launchRemaining: e18(27500),
        tokensSold: e18(12500),
        priceInGFTWei: "0",
        maxPerWallet: e18(500),
        launchActive: true,
        universityAdmin: "0x55E90112a400B1C79c3a8E4511a3A12000001003",
        description:
          "Free-claim student governance & library voting token for Oxford Web3 Guild fellows and visiting hackathon contributors.",
        logoURI: "",
        launchedAt: now - 86400 * 5,
        balances: {
          [studentAddr.toLowerCase()]: e18(150),
        },
        purchasedByWallet: {
          [studentAddr.toLowerCase()]: e18(150),
        },
      },
    ],
    wallets: {
      [studentAddr.toLowerCase()]: {
        shm: e18(125.45),
        gft: e18(18500),
        swbtc: e8(0.185),
      },
      [uniAdminAddr.toLowerCase()]: {
        shm: e18(420.0),
        gft: e18(125000),
        swbtc: e8(0.75),
      },
      [platAdminAddr.toLowerCase()]: {
        shm: e18(980.0),
        gft: e18(856500),
        swbtc: e8(20.065),
      },
    },
    customTokens: [],
    rewardCampaigns: [
      {
        id: 1,
        universityId: 1,
        creator: uniAdminAddr,
        title: "Shardeum Campus Builder Grant",
        category: "Hackathon",
        description: "Verified GFT incentive pool for students shipping Web3 prototypes during Campus Build Week.",
        rewardPerStudent: e18(250),
        maxClaims: 40,
        claimedCount: 14,
        active: true,
        createdAt: now - 86400 * 7,
        eligibleWallets: [studentAddr.toLowerCase()],
        claimedWallets: [],
      },
      {
        id: 2,
        universityId: 2,
        creator: uniAdminAddr,
        title: "Dean's List Academic Excellence",
        category: "Academic",
        description: "Semester GPA honors reward redeemable by verified top-5% engineering students.",
        rewardPerStudent: e18(500),
        maxClaims: 25,
        claimedCount: 9,
        active: true,
        createdAt: now - 86400 * 5,
        eligibleWallets: [studentAddr.toLowerCase()],
        claimedWallets: [],
      },
      {
        id: 3,
        universityId: 1,
        creator: uniAdminAddr,
        title: "Freshers Orientation Check-In",
        category: "Campus Activity",
        description: "Onboarding GFT welcome reward for attending the Campus Finance Workshop.",
        rewardPerStudent: e18(100),
        maxClaims: 200,
        claimedCount: 112,
        active: true,
        createdAt: now - 86400 * 11,
        eligibleWallets: [studentAddr.toLowerCase()],
        claimedWallets: [studentAddr.toLowerCase()],
      },
    ],
    rewardHistory: [
      {
        id: 1,
        universityId: 1,
        campaignId: 3,
        distributor: uniAdminAddr,
        recipient: studentAddr,
        amount: e18(100),
        category: "Campus Activity",
        reason: "Freshers Orientation Check-In",
        timestamp: now - 86400 * 9,
        source: "demo",
      },
      {
        id: 2,
        universityId: 1,
        campaignId: 0,
        distributor: uniAdminAddr,
        recipient: studentAddr,
        amount: e18(400),
        category: "Hackathon",
        reason: "2nd Place — Shardeum Smart Contract Sprint",
        timestamp: now - 86400 * 4,
        source: "demo",
      },
      {
        id: 3,
        universityId: 2,
        campaignId: 0,
        distributor: uniAdminAddr,
        recipient: "0x38A100000000000000000000000000000000C812",
        amount: e18(175),
        category: "Contribution",
        reason: "Open-source SDK documentation PR",
        timestamp: now - 86400 * 2,
        source: "demo",
      },
    ],
    applications: [
      {
        id: "demo_app_1",
        universityName: "ETH Zurich Campus DAO",
        code: "ETHZ",
        country: "Switzerland",
        applicantWallet: "0x82D100000000000000000000000000000000E742",
        contactEmail: "treasury@ethz-dao.ch",
        justification: "Student research grants and cafeteria micro-payments on Shardeum.",
        status: "pending",
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: "demo_app_2",
        universityName: "NUS Web3 Society",
        code: "NUSW",
        country: "Singapore",
        applicantWallet: "0x63F900000000000000000000000000000000A190",
        contactEmail: "leads@nusweb3.sg",
        justification: "Cross-faculty hackathon rewards and club membership badges.",
        status: "pending",
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    transactions: [
      {
        id: "demo_tx_1",
        hash: "0x9a4f7c21b08e3d651200881144ff2299aa11cc33dd55ee77bb00991122334455",
        type: "Launchpad Acquire",
        tokenSymbol: "SITC",
        decimals: 18,
        amount: e18(1000),
        from: "0xDE1000000000000000000000000000000000517C",
        to: studentAddr,
        blockNumber: 140218,
        timestamp: now - 86400 * 6,
        status: "confirmed",
        source: "demo",
      },
      {
        id: "demo_tx_2",
        hash: "0x4d8e1a90c7b25f1133997755aa22cc44ee660088bb11dd33ff557799aa22cc44",
        type: "Reward Claim",
        tokenSymbol: "GFT",
        decimals: 18,
        amount: e18(400),
        from: DEMO_CONTRACT_ADDRESSES.RewardDistribution,
        to: studentAddr,
        blockNumber: 142904,
        timestamp: now - 86400 * 4,
        status: "confirmed",
        source: "demo",
      },
      {
        id: "demo_tx_3",
        hash: "0x7c12b904f8a1e3355779911bbddff0022446688aaccee1133557799bbddff002",
        type: "Token Receive",
        tokenSymbol: "sWBTC",
        decimals: 8,
        amount: e8(0.185),
        from: platAdminAddr,
        to: studentAddr,
        blockNumber: 144110,
        timestamp: now - 86400 * 3,
        status: "confirmed",
        source: "demo",
      },
      {
        id: "demo_tx_4",
        hash: "0x1f3e5d7c9b0a246813579bdf02468ace13579bdf02468ace13579bdf02468ace",
        type: "Token Send",
        tokenSymbol: "GFT",
        decimals: 18,
        amount: e18(150),
        from: studentAddr,
        to: "0x44B000000000000000000000000000000000991A",
        blockNumber: 145820,
        timestamp: now - 86400 * 1,
        status: "confirmed",
        source: "demo",
      },
    ],
    profiles: {
      [studentAddr.toLowerCase()]: {
        walletAddress: studentAddr,
        displayName: "Maya Lin",
        university: "Shardeum Institute of Technology",
        studentId: "SIT-2026-084",
        bio: "Computer Science undergrad & Web3 campus treasury contributor.",
        notifications: {
          tokenLaunches: true,
          rewardAlerts: true,
          incomingTransfers: true,
        },
        updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
    },
  };
}
