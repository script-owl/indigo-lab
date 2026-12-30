// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// Educational units for an ephemeral Hardhat session only.
contract Indigo is ERC20 {
    constructor() ERC20("Indigo Lab", "CINDT") {
        require(block.chainid == 31337, "Local demo only");
    }

    function decimals() public pure override returns (uint8) {
        return 0;
    }

    function publicMint(uint256 amount) external {
        _mint(msg.sender, amount);
    }
}
