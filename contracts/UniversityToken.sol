// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title UniversityToken
 * @notice Dedicated ERC-20 token deployed per university through UniversityTokenFactory.
 *         Supports launchpad participation (GFT-denominated or free campus claims) and
 *         verified university administrator distribution.
 */
contract UniversityToken is ERC20, ERC20Burnable, AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant UNIVERSITY_ADMIN_ROLE = keccak256("UNIVERSITY_ADMIN_ROLE");

    uint256 public immutable universityId;
    string public universityName;
    string public description;
    string public logoURI;
    address public universityAdmin;
    address public immutable factory;
    IERC20 public immutable gftToken;

    uint256 public launchAllocation;
    uint256 public tokensSold;
    uint256 public priceInGFTWei; // GFT cost (in 18-decimal wei) per 1 whole UniversityToken (1e18 units)
    uint256 public maxPerWallet;  // 0 means no per-wallet limit
    bool public launchActive;
    uint256 public gftProceedsCollected;

    mapping(address => uint256) public purchasedByWallet;
    address[] private _holders;
    mapping(address => bool) private _knownHolder;

    event TokensAcquired(
        address indexed buyer,
        uint256 tokenAmount,
        uint256 gftPaid,
        uint256 timestamp
    );
    event TokensDistributed(
        address indexed admin,
        address indexed recipient,
        uint256 amount,
        string reason,
        uint256 timestamp
    );
    event LaunchConfigUpdated(bool active, uint256 priceInGFTWei, uint256 maxPerWallet);
    event ProceedsWithdrawn(address indexed to, uint256 gftAmount);
    event MetadataUpdated(string description, string logoURI);

    struct LaunchInit {
        uint256 universityId;
        string universityName;
        string name;
        string symbol;
        uint256 initialSupplyWhole;
        uint256 launchAllocationWhole;
        uint256 priceInGFTWei;
        uint256 maxPerWalletWhole;
        string description;
        string logoURI;
        address admin;
        address gftToken;
        address factory;
    }

    constructor(LaunchInit memory cfg) ERC20(cfg.name, cfg.symbol) {
        require(cfg.admin != address(0), "UniversityToken: zero admin");
        require(cfg.gftToken != address(0), "UniversityToken: zero GFT token");
        require(cfg.initialSupplyWhole > 0, "UniversityToken: zero initial supply");
        require(
            cfg.launchAllocationWhole <= cfg.initialSupplyWhole,
            "UniversityToken: launch allocation exceeds supply"
        );

        universityId = cfg.universityId;
        universityName = cfg.universityName;
        description = cfg.description;
        logoURI = cfg.logoURI;
        universityAdmin = cfg.admin;
        factory = cfg.factory;
        gftToken = IERC20(cfg.gftToken);

        uint256 unit = 10 ** decimals();
        uint256 totalMint = cfg.initialSupplyWhole * unit;
        uint256 launchMint = cfg.launchAllocationWhole * unit;
        uint256 treasuryMint = totalMint - launchMint;

        launchAllocation = launchMint;
        priceInGFTWei = cfg.priceInGFTWei;
        maxPerWallet = cfg.maxPerWalletWhole * unit;
        launchActive = launchMint > 0;

        _grantRole(DEFAULT_ADMIN_ROLE, cfg.admin);
        _grantRole(UNIVERSITY_ADMIN_ROLE, cfg.admin);
        if (cfg.factory != address(0)) {
            _grantRole(DEFAULT_ADMIN_ROLE, cfg.factory);
        }

        if (launchMint > 0) {
            _mint(address(this), launchMint);
        }
        if (treasuryMint > 0) {
            _mint(cfg.admin, treasuryMint);
        }
    }

    /**
     * @notice Participate in the university token launch by acquiring `tokenAmount` (18-decimal wei).
     *         If `priceInGFTWei > 0`, buyer must approve this contract to spend the GFT cost.
     */
    function buyTokens(uint256 tokenAmount) external nonReentrant {
        require(launchActive, "UniversityToken: launch is not active");
        require(tokenAmount > 0, "UniversityToken: amount must be > 0");
        require(balanceOf(address(this)) >= tokenAmount, "UniversityToken: insufficient launch supply");

        if (maxPerWallet > 0) {
            require(
                purchasedByWallet[msg.sender] + tokenAmount <= maxPerWallet,
                "UniversityToken: exceeds wallet allocation limit"
            );
        }

        uint256 gftCost = (tokenAmount * priceInGFTWei) / (10 ** decimals());
        if (priceInGFTWei > 0) {
            require(gftCost > 0, "UniversityToken: purchase amount too small");
            gftToken.safeTransferFrom(msg.sender, address(this), gftCost);
            gftProceedsCollected += gftCost;
        }

        tokensSold += tokenAmount;
        purchasedByWallet[msg.sender] += tokenAmount;
        _transfer(address(this), msg.sender, tokenAmount);

        emit TokensAcquired(msg.sender, tokenAmount, gftCost, block.timestamp);
    }

    /**
     * @notice Distribute tokens from the university administrator's treasury balance to a student wallet.
     */
    function distribute(
        address recipient,
        uint256 amount,
        string calldata reason
    ) external onlyRole(UNIVERSITY_ADMIN_ROLE) {
        require(recipient != address(0), "UniversityToken: recipient zero address");
        require(amount > 0, "UniversityToken: amount must be > 0");
        _transfer(msg.sender, recipient, amount);
        emit TokensDistributed(msg.sender, recipient, amount, reason, block.timestamp);
    }

    /**
     * @notice Batch distribute tokens from the university administrator's balance.
     */
    function batchDistribute(
        address[] calldata recipients,
        uint256[] calldata amounts,
        string calldata reason
    ) external onlyRole(UNIVERSITY_ADMIN_ROLE) {
        require(recipients.length == amounts.length, "UniversityToken: length mismatch");
        require(recipients.length > 0 && recipients.length <= 100, "UniversityToken: invalid batch size");

        for (uint256 i = 0; i < recipients.length; i++) {
            require(recipients[i] != address(0), "UniversityToken: recipient zero address");
            require(amounts[i] > 0, "UniversityToken: amount must be > 0");
            _transfer(msg.sender, recipients[i], amounts[i]);
            emit TokensDistributed(msg.sender, recipients[i], amounts[i], reason, block.timestamp);
        }
    }

    function setLaunchConfig(
        bool _active,
        uint256 _priceInGFTWei,
        uint256 _maxPerWallet
    ) external onlyRole(UNIVERSITY_ADMIN_ROLE) {
        launchActive = _active;
        priceInGFTWei = _priceInGFTWei;
        maxPerWallet = _maxPerWallet;
        emit LaunchConfigUpdated(_active, _priceInGFTWei, _maxPerWallet);
    }

    function updateMetadata(
        string calldata _description,
        string calldata _logoURI
    ) external onlyRole(UNIVERSITY_ADMIN_ROLE) {
        description = _description;
        logoURI = _logoURI;
        emit MetadataUpdated(_description, _logoURI);
    }

    function withdrawProceeds(address to) external onlyRole(UNIVERSITY_ADMIN_ROLE) nonReentrant {
        require(to != address(0), "UniversityToken: zero recipient");
        uint256 bal = gftToken.balanceOf(address(this));
        require(bal > 0, "UniversityToken: no proceeds to withdraw");
        gftToken.safeTransfer(to, bal);
        emit ProceedsWithdrawn(to, bal);
    }

    function getHolders() external view returns (address[] memory) {
        return _holders;
    }

    function getHolderCount() external view returns (uint256) {
        return _holders.length;
    }

    function getTokenSummary()
        external
        view
        returns (
            uint256 _universityId,
            string memory _universityName,
            string memory _name,
            string memory _symbol,
            uint256 _totalSupply,
            uint256 _launchAllocation,
            uint256 _launchRemaining,
            uint256 _tokensSold,
            uint256 _priceInGFTWei,
            uint256 _maxPerWallet,
            bool _launchActive,
            address _universityAdmin,
            string memory _description,
            string memory _logoURI
        )
    {
        return (
            universityId,
            universityName,
            name(),
            symbol(),
            totalSupply(),
            launchAllocation,
            balanceOf(address(this)),
            tokensSold,
            priceInGFTWei,
            maxPerWallet,
            launchActive,
            universityAdmin,
            description,
            logoURI
        );
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (to != address(0) && to != address(this) && value > 0 && !_knownHolder[to]) {
            _knownHolder[to] = true;
            _holders.push(to);
        }
    }
}
