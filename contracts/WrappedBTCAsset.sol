// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title WrappedBTCAsset (sWBTC)
 * @notice ERC-20 Bitcoin-linked wrapped representation on the Shardeum EVM network.
 * @dev This is an ERC-20 token on Shardeum EVM — NOT native Bitcoin on the Bitcoin L1 network.
 *      Uses 8 decimals to match standard Bitcoin satoshi precision.
 */
contract WrappedBTCAsset is ERC20, ERC20Burnable, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    string public constant ASSET_DISCLOSURE =
        "Shardeum ERC-20 wrapped representation of BTC. Not native Bitcoin.";
    uint256 public constant INITIAL_DEMO_SUPPLY = 21 * 10 ** 8; // 21 sWBTC (8 decimals)

    constructor(address initialAdmin) ERC20("Shardeum Wrapped BTC", "sWBTC") {
        require(initialAdmin != address(0), "WrappedBTCAsset: zero admin");
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);
        _grantRole(MINTER_ROLE, initialAdmin);
        _mint(initialAdmin, INITIAL_DEMO_SUPPLY);
    }

    function decimals() public pure override returns (uint8) {
        return 8;
    }

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        require(to != address(0), "WrappedBTCAsset: zero recipient");
        require(amount > 0, "WrappedBTCAsset: amount must be > 0");
        _mint(to, amount);
    }
}
