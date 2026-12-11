// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./UniversityToken.sol";

/**
 * @title UniversityTokenFactory
 * @notice Platform registry & launchpad factory for official university tokens on Shardeum.
 *         Enforces Platform Administrator approval of universities and University Administrators.
 */
contract UniversityTokenFactory is AccessControl {
    address public immutable gftToken;

    uint256 public universityCount;
    uint256 public platformFeeBps;
    bool public launchpadPaused;

    struct University {
        uint256 id;
        string name;
        string code;
        string country;
        address primaryAdmin;
        bool active;
        uint256 createdAt;
    }

    struct LaunchedTokenInfo {
        address tokenAddress;
        uint256 universityId;
        address creator;
        string name;
        string symbol;
        uint256 initialSupplyWhole;
        uint256 launchedAt;
    }

    mapping(uint256 => University) public universities;
    mapping(uint256 => mapping(address => bool)) public universityAdmins;
    mapping(address => uint256[]) private _adminUniversityIds;

    LaunchedTokenInfo[] private _allTokens;
    mapping(uint256 => address[]) private _universityTokens;
    mapping(address => bool) public isLaunchedToken;

    event UniversityRegistered(
        uint256 indexed universityId,
        string name,
        string code,
        address indexed primaryAdmin
    );
    event UniversityAdminUpdated(
        uint256 indexed universityId,
        address indexed admin,
        bool approved
    );
    event UniversityStatusUpdated(uint256 indexed universityId, bool active);
    event PlatformSettingsUpdated(uint256 platformFeeBps, bool launchpadPaused);
    event UniversityTokenLaunched(
        uint256 indexed universityId,
        address indexed tokenAddress,
        address indexed creator,
        string name,
        string symbol,
        uint256 initialSupplyWhole,
        uint256 launchAllocationWhole,
        uint256 priceInGFTWei
    );

    constructor(address _gftToken, address platformAdmin) {
        require(_gftToken != address(0), "Factory: zero GFT token");
        require(platformAdmin != address(0), "Factory: zero platform admin");
        gftToken = _gftToken;
        _grantRole(DEFAULT_ADMIN_ROLE, platformAdmin);
    }

    // ── Platform Administrator Functions ──────────────────────────────────────

    function registerUniversity(
        string calldata name,
        string calldata code,
        string calldata country,
        address adminWallet
    ) external onlyRole(DEFAULT_ADMIN_ROLE) returns (uint256) {
        require(bytes(name).length > 0, "Factory: university name required");
        require(bytes(code).length > 0, "Factory: university code required");
        require(adminWallet != address(0), "Factory: admin zero address");

        universityCount++;
        uint256 newId = universityCount;

        universities[newId] = University({
            id: newId,
            name: name,
            code: code,
            country: country,
            primaryAdmin: adminWallet,
            active: true,
            createdAt: block.timestamp
        });

        _grantUniversityAdmin(newId, adminWallet);

        emit UniversityRegistered(newId, name, code, adminWallet);
        return newId;
    }

    function approveUniversityAdmin(
        uint256 universityId,
        address adminWallet
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(universities[universityId].id != 0, "Factory: university does not exist");
        require(adminWallet != address(0), "Factory: admin zero address");
        _grantUniversityAdmin(universityId, adminWallet);
    }

    function revokeUniversityAdmin(
        uint256 universityId,
        address adminWallet
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(universities[universityId].id != 0, "Factory: university does not exist");
        require(universityAdmins[universityId][adminWallet], "Factory: not an admin");
        universityAdmins[universityId][adminWallet] = false;
        emit UniversityAdminUpdated(universityId, adminWallet, false);
    }

    function setUniversityActive(
        uint256 universityId,
        bool active
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(universities[universityId].id != 0, "Factory: university does not exist");
        universities[universityId].active = active;
        emit UniversityStatusUpdated(universityId, active);
    }

    function setPlatformSettings(
        uint256 _platformFeeBps,
        bool _launchpadPaused
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(_platformFeeBps <= 1000, "Factory: fee cannot exceed 10%");
        platformFeeBps = _platformFeeBps;
        launchpadPaused = _launchpadPaused;
        emit PlatformSettingsUpdated(_platformFeeBps, _launchpadPaused);
    }

    // ── University Administrator Functions ────────────────────────────────────

    function createUniversityToken(
        uint256 universityId,
        string calldata name,
        string calldata symbol,
        uint256 initialSupplyWhole,
        uint256 launchAllocationWhole,
        uint256 priceInGFTWei,
        uint256 maxPerWalletWhole,
        string calldata description,
        string calldata logoURI
    ) external returns (address) {
        require(!launchpadPaused, "Factory: launchpad is paused");
        University storage uni = universities[universityId];
        require(uni.id != 0, "Factory: university does not exist");
        require(uni.active, "Factory: university is inactive");
        require(universityAdmins[universityId][msg.sender], "Factory: caller is not an approved university admin");
        require(bytes(name).length > 0 && bytes(symbol).length > 0, "Factory: name and symbol required");
        require(initialSupplyWhole > 0, "Factory: supply must be > 0");
        require(launchAllocationWhole <= initialSupplyWhole, "Factory: launch allocation exceeds supply");

        UniversityToken token = new UniversityToken(
            UniversityToken.LaunchInit({
                universityId: universityId,
                universityName: uni.name,
                name: name,
                symbol: symbol,
                initialSupplyWhole: initialSupplyWhole,
                launchAllocationWhole: launchAllocationWhole,
                priceInGFTWei: priceInGFTWei,
                maxPerWalletWhole: maxPerWalletWhole,
                description: description,
                logoURI: logoURI,
                admin: msg.sender,
                gftToken: gftToken,
                factory: address(this)
            })
        );

        address tokenAddr = address(token);
        isLaunchedToken[tokenAddr] = true;
        _universityTokens[universityId].push(tokenAddr);
        _allTokens.push(
            LaunchedTokenInfo({
                tokenAddress: tokenAddr,
                universityId: universityId,
                creator: msg.sender,
                name: name,
                symbol: symbol,
                initialSupplyWhole: initialSupplyWhole,
                launchedAt: block.timestamp
            })
        );

        emit UniversityTokenLaunched(
            universityId,
            tokenAddr,
            msg.sender,
            name,
            symbol,
            initialSupplyWhole,
            launchAllocationWhole,
            priceInGFTWei
        );

        return tokenAddr;
    }

    // ── View Helpers ──────────────────────────────────────────────────────────

    function isUniversityAdminFor(uint256 universityId, address account) external view returns (bool) {
        return universities[universityId].active && universityAdmins[universityId][account];
    }

    function isUniversityAdmin(address account) external view returns (bool) {
        uint256[] storage ids = _adminUniversityIds[account];
        for (uint256 i = 0; i < ids.length; i++) {
            uint256 uid = ids[i];
            if (universities[uid].active && universityAdmins[uid][account]) {
                return true;
            }
        }
        return false;
    }

    function getAdminUniversityIds(address account) external view returns (uint256[] memory) {
        return _adminUniversityIds[account];
    }

    function getAllUniversities() external view returns (University[] memory) {
        University[] memory list = new University[](universityCount);
        for (uint256 i = 0; i < universityCount; i++) {
            list[i] = universities[i + 1];
        }
        return list;
    }

    function getAllTokens() external view returns (LaunchedTokenInfo[] memory) {
        return _allTokens;
    }

    function getTokenCount() external view returns (uint256) {
        return _allTokens.length;
    }

    function getUniversityTokens(uint256 universityId) external view returns (address[] memory) {
        return _universityTokens[universityId];
    }

    function _grantUniversityAdmin(uint256 universityId, address adminWallet) internal {
        if (!universityAdmins[universityId][adminWallet]) {
            universityAdmins[universityId][adminWallet] = true;
            bool exists = false;
            uint256[] storage ids = _adminUniversityIds[adminWallet];
            for (uint256 i = 0; i < ids.length; i++) {
                if (ids[i] == universityId) {
                    exists = true;
                    break;
                }
            }
            if (!exists) {
                ids.push(universityId);
            }
        }
        emit UniversityAdminUpdated(universityId, adminWallet, true);
    }
}
