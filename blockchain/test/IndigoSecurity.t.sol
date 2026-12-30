// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Indigo} from "../contracts/Indigo.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";

contract DemoAccount {
    function mint(Indigo token, uint256 amount) external {
        token.publicMint(amount);
    }

    function spend(Indigo token, address owner, uint256 amount) external {
        require(token.transferFrom(owner, address(this), amount));
    }
}

interface ChainControl {
    function chainId(uint256 id) external;
}

contract IndigoSecurityTest {
    Indigo private token;
    DemoAccount private delegate;
    DemoAccount private stranger;

    function setUp() public {
        token = new Indigo();
        delegate = new DemoAccount();
        stranger = new DemoAccount();
    }

    function expectDenied(DemoAccount caller, uint256 n, uint256 allowed) private {
        try caller.spend(token, address(this), n) {
            revert("Unauthorized transfer succeeded");
        } catch (bytes memory reason) {
            require(keccak256(reason) == keccak256(abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientAllowance.selector, address(caller), allowed, n
            )));
        }
    }

    function testOnlyApprovedAccountCanSpend() public {
        token.publicMint(10);
        token.approve(address(delegate), 7);
        expectDenied(stranger, 1, 0);
        delegate.spend(token, address(this), 5);
        expectDenied(delegate, 3, 2);
        require(token.allowance(address(this), address(delegate)) == 2);
        require(token.balanceOf(address(this)) == 5 && token.balanceOf(address(delegate)) == 5);
        require(token.balanceOf(address(stranger)) == 0 && token.totalSupply() == 10);
    }

    function testRevocationStopsSpending() public {
        token.publicMint(10);
        token.approve(address(delegate), type(uint256).max);
        delegate.spend(token, address(this), 1);
        require(token.allowance(address(this), address(delegate)) == type(uint256).max);
        token.approve(address(delegate), 0);
        expectDenied(delegate, 1, 0);
        require(token.balanceOf(address(this)) == 9);
    }

    function testRejectedSpendPreservesAllowance() public {
        token.publicMint(2);
        token.approve(address(delegate), 5);
        try delegate.spend(token, address(this), 3) { revert(); }
        catch (bytes memory reason) {
            require(bytes4(reason) == IERC20Errors.ERC20InsufficientBalance.selector);
        }
        require(token.allowance(address(this), address(delegate)) == 5);
        require(token.balanceOf(address(this)) == 2 && token.balanceOf(address(delegate)) == 0);
    }

    function testZeroSpenderRejected() public {
        try token.approve(address(0), 1) { revert(); }
        catch (bytes memory reason) {
            require(bytes4(reason) == IERC20Errors.ERC20InvalidSpender.selector);
        }
    }

    // Documents a limitation of the historical demo, not a supply protection.
    function testAnyAccountCanExhaustSupply() public {
        stranger.mint(token, type(uint256).max);
        try token.publicMint(1) { revert(); }
        catch Panic(uint256 code) { require(code == 0x11); }
        require(token.totalSupply() == type(uint256).max);
        require(token.balanceOf(address(stranger)) == type(uint256).max);
        require(token.balanceOf(address(this)) == 0);
    }

    function testDeploymentRejectsDifferentChainId() public {
        ChainControl vm = ChainControl(address(uint160(uint256(keccak256("hevm cheat code")))));
        vm.chainId(12345);
        try new Indigo() { revert(); }
        catch Error(string memory reason) {
            require(keccak256(bytes(reason)) == keccak256("Local demo only"));
        }
        vm.chainId(31337);
    }

    function testFuzzConservation(uint128 initial, uint128 other, uint128 raw) public {
        token.publicMint(initial);
        stranger.mint(token, other);
        uint256 n = uint256(raw) % (uint256(initial) + 1);
        token.transfer(address(this), initial);
        token.transfer(address(stranger), n);
        token.transfer(address(delegate), 0);
        require(token.balanceOf(address(this)) == initial - n);
        require(token.balanceOf(address(stranger)) == uint256(other) + n);
        require(token.balanceOf(address(delegate)) == 0);
        require(token.totalSupply() == uint256(initial) + other);
    }
}
