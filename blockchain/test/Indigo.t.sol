// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import {Indigo} from "../contracts/Indigo.sol";

contract IndigoTest {
    Indigo private token;

    function setUp() public { token = new Indigo(); }

    function testInitialState() public view {
        require(token.totalSupply() == 0 && token.decimals() == 0);
        require(keccak256(bytes(token.symbol())) == keccak256("CINDT"));
        require(keccak256(bytes(token.name())) == keccak256("Indigo Lab"));
    }

    function testDistribution() public {
        token.publicMint(12);
        require(token.transfer(address(2), 5));
        require(token.balanceOf(address(this)) == 7);
        require(token.balanceOf(address(2)) == 5 && token.totalSupply() == 12);
    }

    function testRejectedTransfers() public {
        token.publicMint(1);
        try token.transfer(address(0), 1) { revert(); } catch {}
        try token.transfer(address(2), 2) { revert(); } catch {}
        require(token.balanceOf(address(this)) == 1);
    }

    function testNoDelegationByDefault() public {
        token.publicMint(1);
        try token.transferFrom(address(this), address(2), 1) { revert(); } catch {}
        require(token.allowance(address(this), address(this)) == 0);
    }
}
