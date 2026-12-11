const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GradFlow Smart Contract Suite", function () {
  let platformAdmin;
  let uniAdmin1;
  let uniAdmin2;
  let student1;
  let student2;
  let unauthorized;

  let gft;
  let factory;
  let rewards;
  let sWBTC;

  const INITIAL_GFT = ethers.parseEther("1000000");

  beforeEach(async function () {
    [platformAdmin, uniAdmin1, uniAdmin2, student1, student2, unauthorized] =
      await ethers.getSigners();

    const GradFlowToken = await ethers.getContractFactory("GradFlowToken");
    gft = await GradFlowToken.deploy(platformAdmin.address);
    await gft.waitForDeployment();

    const UniversityTokenFactory = await ethers.getContractFactory("UniversityTokenFactory");
    factory = await UniversityTokenFactory.deploy(await gft.getAddress(), platformAdmin.address);
    await factory.waitForDeployment();

    const RewardDistribution = await ethers.getContractFactory("RewardDistribution");
    rewards = await RewardDistribution.deploy(
      await gft.getAddress(),
      await factory.getAddress(),
      platformAdmin.address
    );
    await rewards.waitForDeployment();

    const WrappedBTCAsset = await ethers.getContractFactory("WrappedBTCAsset");
    sWBTC = await WrappedBTCAsset.deploy(platformAdmin.address);
    await sWBTC.waitForDeployment();
  });

  describe("GradFlowToken (GFT)", function () {
    it("initializes with correct metadata and 1,000,000 GFT supply", async function () {
      expect(await gft.name()).to.equal("GradFlow Token");
      expect(await gft.symbol()).to.equal("GFT");
      expect(await gft.decimals()).to.equal(18);
      expect(await gft.totalSupply()).to.equal(INITIAL_GFT);
      expect(await gft.balanceOf(platformAdmin.address)).to.equal(INITIAL_GFT);
    });

    it("supports transfers, approvals, and transferFrom", async function () {
      const amount = ethers.parseEther("250");
      await gft.transfer(student1.address, amount);
      expect(await gft.balanceOf(student1.address)).to.equal(amount);

      await gft.connect(student1).approve(student2.address, ethers.parseEther("100"));
      await gft
        .connect(student2)
        .transferFrom(student1.address, student2.address, ethers.parseEther("75"));

      expect(await gft.balanceOf(student2.address)).to.equal(ethers.parseEther("75"));
      expect(await gft.allowance(student1.address, student2.address)).to.equal(
        ethers.parseEther("25")
      );
    });

    it("enforces MINTER_ROLE for minting and MAX_SUPPLY cap", async function () {
      await expect(
        gft.connect(unauthorized).mint(unauthorized.address, ethers.parseEther("10"))
      ).to.be.reverted;

      await gft.mint(student1.address, ethers.parseEther("500"));
      expect(await gft.balanceOf(student1.address)).to.equal(ethers.parseEther("500"));

      await expect(
        gft.mint(student1.address, ethers.parseEther("9500000"))
      ).to.be.revertedWith("GradFlowToken: max supply exceeded");
    });
  });

  describe("UniversityTokenFactory & UniversityToken", function () {
    it("allows only Platform Admin to register universities and approve admins", async function () {
      await expect(
        factory
          .connect(unauthorized)
          .registerUniversity("Stanford University", "STAN", "USA", uniAdmin1.address)
      ).to.be.reverted;

      await factory.registerUniversity("Stanford University", "STAN", "USA", uniAdmin1.address);
      const unis = await factory.getAllUniversities();
      expect(unis.length).to.equal(1);
      expect(unis[0].name).to.equal("Stanford University");
      expect(await factory.isUniversityAdmin(uniAdmin1.address)).to.equal(true);
      expect(await factory.isUniversityAdmin(unauthorized.address)).to.equal(false);
    });

    it("prevents unauthorized users from creating university tokens", async function () {
      await factory.registerUniversity("MIT", "MIT", "USA", uniAdmin1.address);
      await expect(
        factory
          .connect(unauthorized)
          .createUniversityToken(
            1,
            "MIT Campus Credit",
            "MITC",
            100000,
            40000,
            ethers.parseEther("1"),
            500,
            "MIT campus economy token",
            "https://example.com/mit.png"
          )
      ).to.be.revertedWith("Factory: caller is not an approved university admin");
    });

    it("deploys a dedicated UniversityToken, supports launchpad purchases, distribution, and proceeds withdrawal", async function () {
      await factory.registerUniversity("IIT Delhi", "IITD", "India", uniAdmin1.address);

      const tx = await factory
        .connect(uniAdmin1)
        .createUniversityToken(
          1,
          "IITD Campus Coin",
          "IITDC",
          100000,
          40000,
          ethers.parseEther("2"), // 2 GFT per 1 IITDC
          1000,
          "Official IIT Delhi student token",
          ""
        );
      await tx.wait();

      const allTokens = await factory.getAllTokens();
      expect(allTokens.length).to.equal(1);

      const UniversityToken = await ethers.getContractFactory("UniversityToken");
      const uniToken = UniversityToken.attach(allTokens[0].tokenAddress);

      expect(await uniToken.totalSupply()).to.equal(ethers.parseEther("100000"));
      expect(await uniToken.balanceOf(uniAdmin1.address)).to.equal(ethers.parseEther("60000"));
      expect(await uniToken.balanceOf(allTokens[0].tokenAddress)).to.equal(
        ethers.parseEther("40000")
      );

      // Fund student1 with GFT to participate in launchpad
      await gft.transfer(student1.address, ethers.parseEther("500"));
      await gft
        .connect(student1)
        .approve(allTokens[0].tokenAddress, ethers.parseEther("200"));

      // Buy 100 IITDC (costs 200 GFT)
      await uniToken.connect(student1).buyTokens(ethers.parseEther("100"));
      expect(await uniToken.balanceOf(student1.address)).to.equal(ethers.parseEther("100"));
      expect(await gft.balanceOf(student1.address)).to.equal(ethers.parseEther("300"));
      expect(await uniToken.tokensSold()).to.equal(ethers.parseEther("100"));

      // Exceeding maxPerWallet reverts
      await gft
        .connect(student1)
        .approve(allTokens[0].tokenAddress, ethers.parseEther("2000"));
      await expect(
        uniToken.connect(student1).buyTokens(ethers.parseEther("950"))
      ).to.be.revertedWith("UniversityToken: exceeds wallet allocation limit");

      // Direct distribution by university admin
      await uniToken
        .connect(uniAdmin1)
        .distribute(student2.address, ethers.parseEther("50"), "Hackathon winner");
      expect(await uniToken.balanceOf(student2.address)).to.equal(ethers.parseEther("50"));

      const holders = await uniToken.getHolders();
      expect(holders).to.include(student1.address);
      expect(holders).to.include(student2.address);

      // Withdraw GFT proceeds
      await uniToken.connect(uniAdmin1).withdrawProceeds(uniAdmin1.address);
      expect(await gft.balanceOf(uniAdmin1.address)).to.equal(ethers.parseEther("200"));
    });

    it("allows platform admin to pause launchpad and revoke university admins", async function () {
      await factory.registerUniversity("Oxford", "OXF", "UK", uniAdmin1.address);
      await factory.setPlatformSettings(250, true);
      expect(await factory.platformFeeBps()).to.equal(250);

      await expect(
        factory
          .connect(uniAdmin1)
          .createUniversityToken(1, "OxCoin", "OXC", 10000, 5000, 0, 100, "desc", "")
      ).to.be.revertedWith("Factory: launchpad is paused");

      await factory.setPlatformSettings(0, false);
      await factory.revokeUniversityAdmin(1, uniAdmin1.address);
      expect(await factory.isUniversityAdmin(uniAdmin1.address)).to.equal(false);
    });
  });

  describe("RewardDistribution", function () {
    beforeEach(async function () {
      await factory.registerUniversity("Berkeley", "UCB", "USA", uniAdmin1.address);
      await gft.transfer(uniAdmin1.address, ethers.parseEther("5000"));
    });

    it("allows authorized university admin to distribute direct GFT rewards", async function () {
      const rewardAmount = ethers.parseEther("150");
      await gft.connect(uniAdmin1).approve(await rewards.getAddress(), rewardAmount);

      await rewards
        .connect(uniAdmin1)
        .distributeReward(1, student1.address, rewardAmount, "Hackathon", "1st Place ETH Campus");

      expect(await gft.balanceOf(student1.address)).to.equal(rewardAmount);
      const studentHistory = await rewards.getStudentRewards(student1.address);
      expect(studentHistory.length).to.equal(1);
      expect(studentHistory[0].category).to.equal("Hackathon");
    });

    it("prevents unauthorized accounts from distributing rewards", async function () {
      await expect(
        rewards
          .connect(unauthorized)
          .distributeReward(1, student1.address, ethers.parseEther("10"), "Event", "Fake")
      ).to.be.revertedWith("RewardDistribution: caller is not authorized distributor");
    });

    it("supports escrowed reward campaigns, eligibility claims, and closing refunds", async function () {
      const perStudent = ethers.parseEther("100");
      const maxClaims = 5n;
      const totalFund = perStudent * maxClaims;

      await gft.connect(uniAdmin1).approve(await rewards.getAddress(), totalFund);
      await rewards
        .connect(uniAdmin1)
        .createRewardCampaign(
          1,
          "Dean's List Fall 2026",
          "Academic",
          "Top 5% GPA reward",
          perStudent,
          maxClaims
        );

      await rewards.connect(uniAdmin1).setEligibleStudents(1, [student1.address], true);

      // Ineligible student cannot claim
      await expect(rewards.connect(student2).claimCampaignReward(1)).to.be.revertedWith(
        "RewardDistribution: not eligible"
      );

      // Eligible student claims
      await rewards.connect(student1).claimCampaignReward(1);
      expect(await gft.balanceOf(student1.address)).to.equal(perStudent);

      // Double claim reverts
      await expect(rewards.connect(student1).claimCampaignReward(1)).to.be.revertedWith(
        "RewardDistribution: already claimed"
      );

      // Close campaign and refund remaining 400 GFT
      const balBefore = await gft.balanceOf(uniAdmin1.address);
      await rewards.connect(uniAdmin1).closeCampaign(1);
      const balAfter = await gft.balanceOf(uniAdmin1.address);
      expect(balAfter - balBefore).to.equal(ethers.parseEther("400"));
    });
  });

  describe("WrappedBTCAsset (sWBTC)", function () {
    it("uses 8 decimals and clearly exposes non-native ERC-20 disclosure", async function () {
      expect(await sWBTC.symbol()).to.equal("sWBTC");
      expect(await sWBTC.decimals()).to.equal(8);
      expect(await sWBTC.ASSET_DISCLOSURE()).to.include("Not native Bitcoin");
      expect(await sWBTC.balanceOf(platformAdmin.address)).to.equal(21n * 10n ** 8n);

      await sWBTC.transfer(student1.address, 50_000_000n); // 0.5 sWBTC
      expect(await sWBTC.balanceOf(student1.address)).to.equal(50_000_000n);
    });
  });
});
