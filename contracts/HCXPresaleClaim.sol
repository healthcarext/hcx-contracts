// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title HCX presale claim
 * @notice Presale buyers claim their HCX here after launch.
 *         Release schedule: 25% at launch, then 25% every 30 days (fully released after 90 days).
 *         The owner can load buyer allocations only BEFORE launch. After launch nobody can
 *         change them, and the owner can only withdraw tokens that are not owed to buyers.
 */
contract HCXPresaleClaim is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    uint64 public immutable launchTime;
    uint256 public constant STEPS = 4;              // 25% x 4
    uint256 public constant INTERVAL = 30 days;

    mapping(address => uint256) public allocation;
    mapping(address => uint256) public claimed;
    uint256 public totalAllocated;
    uint256 public totalClaimed;

    event AllocationSet(address indexed buyer, uint256 amount);
    event Claimed(address indexed buyer, uint256 amount);

    constructor(IERC20 token_, uint64 launchTime_, address owner_) Ownable(owner_) {
        require(address(token_) != address(0), "Claim: zero token");
        token = token_;
        launchTime = launchTime_;
    }

    /// @notice Load or correct buyer allocations. Only possible before launch.
    function setAllocations(address[] calldata buyers, uint256[] calldata amounts) external onlyOwner {
        require(block.timestamp < launchTime, "Claim: launched, allocations locked");
        require(buyers.length == amounts.length, "Claim: length mismatch");
        for (uint256 i = 0; i < buyers.length; i++) {
            address b = buyers[i];
            require(b != address(0), "Claim: zero buyer");
            totalAllocated = totalAllocated - allocation[b] + amounts[i];
            allocation[b] = amounts[i];
            emit AllocationSet(b, amounts[i]);
        }
    }

    /// @notice How much of a buyer's allocation has unlocked so far.
    function unlocked(address buyer) public view returns (uint256) {
        if (block.timestamp < launchTime) return 0;
        uint256 steps = 1 + (block.timestamp - launchTime) / INTERVAL;
        if (steps > STEPS) steps = STEPS;
        return (allocation[buyer] * steps) / STEPS;
    }

    function claimable(address buyer) public view returns (uint256) {
        return unlocked(buyer) - claimed[buyer];
    }

    function claim() external nonReentrant {
        uint256 amount = claimable(msg.sender);
        require(amount > 0, "Claim: nothing to claim");
        claimed[msg.sender] += amount;
        totalClaimed += amount;
        token.safeTransfer(msg.sender, amount);
        emit Claimed(msg.sender, amount);
    }

    /// @notice Withdraw tokens that are NOT owed to buyers (for example leftover unsold presale tokens).
    function withdrawExcess(address to, uint256 amount) external onlyOwner {
        uint256 owed = totalAllocated - totalClaimed;
        require(token.balanceOf(address(this)) - amount >= owed, "Claim: would touch buyer tokens");
        token.safeTransfer(to, amount);
    }
}
