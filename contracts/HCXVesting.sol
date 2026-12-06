// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {VestingWallet} from "@openzeppelin/contracts/finance/VestingWallet.sol";

/**
 * @title HCX vesting wallet
 * @notice Standard OpenZeppelin VestingWallet. Tokens sent here are released to the
 *         beneficiary gradually, second by second, from `start` until `start + duration`.
 *         Nothing can be released before `start`, which is how lock periods (cliffs) work.
 *         Nobody, including the Health Care X team, can take tokens out early.
 */
contract HCXVesting is VestingWallet {
    string public label;

    constructor(string memory label_, address beneficiary, uint64 start, uint64 duration)
        VestingWallet(beneficiary, start, duration)
    {
        label = label_;
    }
}
