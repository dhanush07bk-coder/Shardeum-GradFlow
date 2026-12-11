// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title GradFlowToken (GFT)
 * @notice Native ERC-20 utility and rewards token for the GradFlow campus finance ecosystem on Shardeum.
 */
contract GradFlowToken is ERC20, ERC20Burnable, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    uint256 public constant INITIAL_SUPPLY = 1_000_000 * 10 ** 18;
    uint256 public constant MAX_SUPPLY = 10_000_000 * 10 ** 18;

    event TokensMinted(address indexed to, uint256 amount, address indexed minter);

    constructor(address initialAdmin) ERC20("GradFlow Token", "GFT") {
        require(initialAdmin != address(0), "GradFlowToken: admin cannot be zero address");
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);
        _grantRole(MINTER_ROLE, initialAdmin);
        _mint(initialAdmin, INITIAL_SUPPLY);
    }

    /**
     * @notice Mint additional GFT tokens up to MAX_SUPPLY (restricted to MINTER_ROLE).
     */
    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        require(to != address(0), "GradFlowToken: mint to zero address");
        require(amount > 0, "GradFlowToken: amount must be greater than zero");
        require(totalSupply() + amount <= MAX_SUPPLY, "GradFlowToken: max supply exceeded");
        _mint(to, amount);
        emit TokensMinted(to, amount, msg.sender);
    }
}
