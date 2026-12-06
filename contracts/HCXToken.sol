// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/**
 * @title Health Care X (HCX)
 * @notice Fixed-supply utility token of the Health Care X network.
 *         All 10,000,000,000 HCX are created once, at deployment, and sent to the
 *         distribution address. The contract has no owner and no mint function,
 *         so no new tokens can ever be created.
 */
contract HCXToken is ERC20, ERC20Burnable, ERC20Permit {
    uint256 public constant TOTAL_SUPPLY = 10_000_000_000 * 10 ** 18;

    constructor(address distributor) ERC20("Health Care X", "HCX") ERC20Permit("Health Care X") {
        require(distributor != address(0), "HCX: zero distributor");
        _mint(distributor, TOTAL_SUPPLY);
    }
}
