// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface IUniversityFactory {
    function isUniversityAdminFor(uint256 universityId, address account) external view returns (bool);
}

/**
 * @title RewardDistribution
 * @notice On-chain GFT rewards and campus incentives distribution contract.
 *         Supports direct university rewards and escrowed campus reward campaigns.
 */
contract RewardDistribution is AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable gftToken;
    IUniversityFactory public immutable factory;

    uint256 public campaignCount;
    uint256 public rewardCount;

    struct RewardCampaign {
        uint256 id;
        uint256 universityId;
        address creator;
        string title;
        string category;
        string description;
        uint256 rewardPerStudent;
        uint256 maxClaims;
        uint256 claimedCount;
        bool active;
        uint256 createdAt;
    }

    struct RewardRecord {
        uint256 id;
        uint256 universityId;
        uint256 campaignId; // 0 for direct distribution
        address distributor;
        address recipient;
        uint256 amount;
        string category;
        string reason;
        uint256 timestamp;
    }

    mapping(uint256 => RewardCampaign) public campaigns;
    mapping(uint256 => mapping(address => bool)) public eligibleForCampaign;
    mapping(uint256 => mapping(address => bool)) public claimedCampaign;

    RewardRecord[] private _allRewards;
    mapping(address => uint256[]) private _studentRewardIds;
    mapping(uint256 => uint256[]) private _universityRewardIds;

    event RewardCampaignCreated(
        uint256 indexed campaignId,
        uint256 indexed universityId,
        address indexed creator,
        string title,
        string category,
        uint256 rewardPerStudent,
        uint256 maxClaims
    );
    event StudentEligibilityUpdated(
        uint256 indexed campaignId,
        address indexed student,
        bool eligible
    );
    event RewardDistributed(
        uint256 indexed rewardId,
        uint256 indexed universityId,
        uint256 indexed campaignId,
        address distributor,
        address recipient,
        uint256 amount,
        string category,
        string reason,
        uint256 timestamp
    );
    event CampaignStatusUpdated(uint256 indexed campaignId, bool active, uint256 refundedAmount);

    constructor(address _gftToken, address _factory, address platformAdmin) {
        require(_gftToken != address(0), "RewardDistribution: zero GFT token");
        require(_factory != address(0), "RewardDistribution: zero factory");
        require(platformAdmin != address(0), "RewardDistribution: zero admin");

        gftToken = IERC20(_gftToken);
        factory = IUniversityFactory(_factory);
        _grantRole(DEFAULT_ADMIN_ROLE, platformAdmin);
    }

    modifier onlyAuthorizedDistributor(uint256 universityId) {
        require(
            factory.isUniversityAdminFor(universityId, msg.sender) ||
                hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "RewardDistribution: caller is not authorized distributor"
        );
        _;
    }

    /**
     * @notice Distribute GFT reward directly from authorized university admin's approved GFT balance.
     */
    function distributeReward(
        uint256 universityId,
        address student,
        uint256 amount,
        string calldata category,
        string calldata reason
    ) external nonReentrant onlyAuthorizedDistributor(universityId) {
        require(student != address(0), "RewardDistribution: student zero address");
        require(amount > 0, "RewardDistribution: amount must be > 0");
        require(bytes(category).length > 0, "RewardDistribution: category required");

        gftToken.safeTransferFrom(msg.sender, student, amount);
        _recordReward(universityId, 0, msg.sender, student, amount, category, reason);
    }

    /**
     * @notice Create an escrowed campus reward campaign funded upfront with GFT.
     */
    function createRewardCampaign(
        uint256 universityId,
        string calldata title,
        string calldata category,
        string calldata description,
        uint256 rewardPerStudent,
        uint256 maxClaims
    ) external nonReentrant onlyAuthorizedDistributor(universityId) returns (uint256) {
        require(bytes(title).length > 0, "RewardDistribution: title required");
        require(bytes(category).length > 0, "RewardDistribution: category required");
        require(rewardPerStudent > 0, "RewardDistribution: reward must be > 0");
        require(maxClaims > 0, "RewardDistribution: maxClaims must be > 0");

        uint256 totalFunding = rewardPerStudent * maxClaims;
        gftToken.safeTransferFrom(msg.sender, address(this), totalFunding);

        campaignCount++;
        uint256 newId = campaignCount;
        campaigns[newId] = RewardCampaign({
            id: newId,
            universityId: universityId,
            creator: msg.sender,
            title: title,
            category: category,
            description: description,
            rewardPerStudent: rewardPerStudent,
            maxClaims: maxClaims,
            claimedCount: 0,
            active: true,
            createdAt: block.timestamp
        });

        emit RewardCampaignCreated(
            newId,
            universityId,
            msg.sender,
            title,
            category,
            rewardPerStudent,
            maxClaims
        );
        return newId;
    }

    /**
     * @notice Whitelist students eligible to claim from an escrowed campaign.
     */
    function setEligibleStudents(
        uint256 campaignId,
        address[] calldata students,
        bool eligible
    ) external {
        RewardCampaign storage c = campaigns[campaignId];
        require(c.id != 0, "RewardDistribution: campaign does not exist");
        require(
            factory.isUniversityAdminFor(c.universityId, msg.sender) ||
                hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "RewardDistribution: caller not authorized"
        );

        for (uint256 i = 0; i < students.length; i++) {
            require(students[i] != address(0), "RewardDistribution: zero student address");
            eligibleForCampaign[campaignId][students[i]] = eligible;
            emit StudentEligibilityUpdated(campaignId, students[i], eligible);
        }
    }

    /**
     * @notice University admin pushes a campaign reward directly from campaign escrow to a student.
     */
    function awardCampaignReward(
        uint256 campaignId,
        address student,
        string calldata reason
    ) external nonReentrant {
        RewardCampaign storage c = campaigns[campaignId];
        require(c.id != 0, "RewardDistribution: campaign does not exist");
        require(c.active, "RewardDistribution: campaign is inactive");
        require(
            factory.isUniversityAdminFor(c.universityId, msg.sender) ||
                hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "RewardDistribution: caller not authorized"
        );
        require(student != address(0), "RewardDistribution: zero student address");
        require(!claimedCampaign[campaignId][student], "RewardDistribution: student already rewarded");
        require(c.claimedCount < c.maxClaims, "RewardDistribution: campaign fully claimed");

        claimedCampaign[campaignId][student] = true;
        c.claimedCount++;

        gftToken.safeTransfer(student, c.rewardPerStudent);
        _recordReward(
            c.universityId,
            campaignId,
            msg.sender,
            student,
            c.rewardPerStudent,
            c.category,
            reason
        );
    }

    /**
     * @notice Eligible student claims their GFT reward from an escrowed campaign.
     */
    function claimCampaignReward(uint256 campaignId) external nonReentrant {
        RewardCampaign storage c = campaigns[campaignId];
        require(c.id != 0, "RewardDistribution: campaign does not exist");
        require(c.active, "RewardDistribution: campaign is inactive");
        require(eligibleForCampaign[campaignId][msg.sender], "RewardDistribution: not eligible");
        require(!claimedCampaign[campaignId][msg.sender], "RewardDistribution: already claimed");
        require(c.claimedCount < c.maxClaims, "RewardDistribution: campaign fully claimed");

        claimedCampaign[campaignId][msg.sender] = true;
        c.claimedCount++;

        gftToken.safeTransfer(msg.sender, c.rewardPerStudent);
        _recordReward(
            c.universityId,
            campaignId,
            c.creator,
            msg.sender,
            c.rewardPerStudent,
            c.category,
            c.title
        );
    }

    /**
     * @notice Close an active campaign and refund remaining unclaimed GFT to creator.
     */
    function closeCampaign(uint256 campaignId) external nonReentrant {
        RewardCampaign storage c = campaigns[campaignId];
        require(c.id != 0, "RewardDistribution: campaign does not exist");
        require(c.active, "RewardDistribution: already closed");
        require(
            factory.isUniversityAdminFor(c.universityId, msg.sender) ||
                hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "RewardDistribution: caller not authorized"
        );

        c.active = false;
        uint256 remaining = (c.maxClaims - c.claimedCount) * c.rewardPerStudent;
        if (remaining > 0) {
            gftToken.safeTransfer(c.creator, remaining);
        }
        emit CampaignStatusUpdated(campaignId, false, remaining);
    }

    // ── View Helpers ──────────────────────────────────────────────────────────

    function getAllCampaigns() external view returns (RewardCampaign[] memory) {
        RewardCampaign[] memory list = new RewardCampaign[](campaignCount);
        for (uint256 i = 0; i < campaignCount; i++) {
            list[i] = campaigns[i + 1];
        }
        return list;
    }

    function getAllRewards() external view returns (RewardRecord[] memory) {
        return _allRewards;
    }

    function getStudentRewards(address student) external view returns (RewardRecord[] memory) {
        uint256[] storage ids = _studentRewardIds[student];
        RewardRecord[] memory list = new RewardRecord[](ids.length);
        for (uint256 i = 0; i < ids.length; i++) {
            list[i] = _allRewards[ids[i] - 1];
        }
        return list;
    }

    function getUniversityRewards(uint256 universityId) external view returns (RewardRecord[] memory) {
        uint256[] storage ids = _universityRewardIds[universityId];
        RewardRecord[] memory list = new RewardRecord[](ids.length);
        for (uint256 i = 0; i < ids.length; i++) {
            list[i] = _allRewards[ids[i] - 1];
        }
        return list;
    }

    function _recordReward(
        uint256 universityId,
        uint256 campaignId,
        address distributor,
        address recipient,
        uint256 amount,
        string memory category,
        string memory reason
    ) internal {
        rewardCount++;
        uint256 newId = rewardCount;
        RewardRecord memory rec = RewardRecord({
            id: newId,
            universityId: universityId,
            campaignId: campaignId,
            distributor: distributor,
            recipient: recipient,
            amount: amount,
            category: category,
            reason: reason,
            timestamp: block.timestamp
        });

        _allRewards.push(rec);
        _studentRewardIds[recipient].push(newId);
        _universityRewardIds[universityId].push(newId);

        emit RewardDistributed(
            newId,
            universityId,
            campaignId,
            distributor,
            recipient,
            amount,
            category,
            reason,
            block.timestamp
        );
    }
}
