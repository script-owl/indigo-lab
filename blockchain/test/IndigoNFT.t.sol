// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IndigoNFT} from "../contracts/IndigoNFT.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC721Metadata} from "@openzeppelin/contracts/token/ERC721/extensions/IERC721Metadata.sol";
import {ERC721Holder} from "@openzeppelin/contracts/token/ERC721/utils/ERC721Holder.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

interface NFTTestVM {
    function chainId(uint256 id) external;
    function prank(address sender) external;
    function expectRevert(bytes calldata reason) external;
}

contract IndigoNFTTest is ERC721Holder {
    NFTTestVM private constant vm = NFTTestVM(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant bob = address(0xB0B);
    address private constant operator = address(0xCAFE);
    IndigoNFT private collection;

    function metadata(uint256 size) private pure returns (string[] memory uris) {
        uris = new string[](size);
        for (uint256 i = 0; i < size; i++) {
            uris[i] = string.concat("/collection/", Strings.toString(i + 1), ".json");
        }
    }

    function setUp() public {
        collection = new IndigoNFT(metadata(2));
    }

    function testCollectionMetadataAndOwnership() public view {
        require(collection.supportsInterface(type(IERC721).interfaceId));
        require(collection.supportsInterface(type(IERC721Metadata).interfaceId));
        require(keccak256(bytes(collection.name())) == keccak256("Indigo Lab"));
        require(keccak256(bytes(collection.symbol())) == keccak256("INFT"));
        require(collection.balanceOf(address(this)) == 2 && collection.totalSupply() == 2);
        require(collection.ownerOf(1) == address(this) && collection.ownerOf(2) == address(this));
        require(keccak256(bytes(collection.tokenURI(1))) == keccak256("/collection/1.json"));
        require(keccak256(bytes(collection.tokenURI(2))) == keccak256("/collection/2.json"));
    }

    function testCollectionBoundaries() public {
        vm.expectRevert(abi.encodeWithSelector(IndigoNFT.InvalidCollectionSize.selector, 0));
        new IndigoNFT(metadata(0));
        vm.expectRevert(abi.encodeWithSelector(IndigoNFT.InvalidCollectionSize.selector, 33));
        new IndigoNFT(metadata(33));
        IndigoNFT full = new IndigoNFT(metadata(32));
        require(full.totalSupply() == 32 && full.ownerOf(32) == address(this));
    }

    function testRejectMissingMetadata() public {
        string[] memory uris = metadata(2);
        uris[1] = "";
        vm.expectRevert(abi.encodeWithSelector(IndigoNFT.MissingMetadata.selector, 2));
        new IndigoNFT(uris);
    }

    function testRejectUnknownIds() public {
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 0));
        collection.ownerOf(0);
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 3));
        collection.tokenURI(3);
    }

    function testTransferPreservesMetadataAndSupply() public {
        collection.safeTransferFrom(address(this), bob, 2);
        require(collection.ownerOf(2) == bob && collection.ownerOf(1) == address(this));
        require(collection.balanceOf(bob) == 1 && collection.balanceOf(address(this)) == 1);
        require(keccak256(bytes(collection.tokenURI(2))) == keccak256("/collection/2.json"));
        require(collection.totalSupply() == 2);
        vm.prank(bob);
        collection.safeTransferFrom(bob, address(this), 2);
        require(collection.balanceOf(address(this)) == 2 && collection.ownerOf(2) == address(this));
    }

    function testApprovalAppliesToOneIdAndClearsAfterTransfer() public {
        collection.approve(operator, 1);
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InsufficientApproval.selector, operator, 2));
        vm.prank(operator);
        collection.transferFrom(address(this), bob, 2);
        vm.prank(operator);
        collection.safeTransferFrom(address(this), bob, 1);
        require(collection.getApproved(1) == address(0));
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InsufficientApproval.selector, operator, 1));
        vm.prank(operator);
        collection.transferFrom(bob, operator, 1);
        require(collection.ownerOf(1) == bob && collection.ownerOf(2) == address(this));
    }

    function testInvalidRecipientsCannotTakeOwnership() public {
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InvalidReceiver.selector, address(0)));
        collection.safeTransferFrom(address(this), address(0), 1);
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InvalidReceiver.selector, address(collection)));
        collection.safeTransferFrom(address(this), address(collection), 1);
        require(collection.ownerOf(1) == address(this));
    }

    function testSingleArtwork() public {
        IndigoNFT one = new IndigoNFT(metadata(1));
        require(one.totalSupply() == 1 && one.ownerOf(1) == address(this));
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 2));
        one.ownerOf(2);
    }

    function testOperatorRevocationAndOwnerScope() public {
        collection.setApprovalForAll(operator, true);
        vm.prank(operator);
        collection.transferFrom(address(this), bob, 1);
        // The previous owner's blanket approval cannot follow the token.
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InsufficientApproval.selector, operator, 1));
        vm.prank(operator);
        collection.transferFrom(bob, operator, 1);
        collection.setApprovalForAll(operator, false);
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InsufficientApproval.selector, operator, 2));
        vm.prank(operator);
        collection.transferFrom(address(this), operator, 2);
        require(!collection.isApprovedForAll(address(this), operator));
        require(collection.ownerOf(1) == bob && collection.ownerOf(2) == address(this));
    }

    function testStrangerCannotGrantApproval() public {
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InvalidApprover.selector, bob));
        vm.prank(bob);
        collection.approve(operator, 1);
        require(collection.getApproved(1) == address(0));
    }

    function testReceiverRejectionRestoresApprovalAndBalances() public {
        collection.approve(operator, 1);
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InvalidReceiver.selector, address(collection)));
        vm.prank(operator);
        collection.safeTransferFrom(address(this), address(collection), 1);
        require(collection.ownerOf(1) == address(this));
        require(collection.getApproved(1) == operator);
        require(collection.balanceOf(address(this)) == 2 && collection.balanceOf(address(collection)) == 0);
    }

    function testFuzzOwnershipSequence(uint8 transfers) public {
        address[2] memory owners = [address(this), address(this)];
        for (uint256 i = 0; i < 8; ++i) {
            uint256 index = (transfers >> i) & 1;
            address from = owners[index];
            address to = from == bob ? address(this) : bob;
            vm.prank(from);
            collection.safeTransferFrom(from, to, index + 1);
            owners[index] = to;
            require(collection.ownerOf(1) == owners[0] && collection.ownerOf(2) == owners[1]);
            uint256 count = (owners[0] == bob ? 1 : 0) + uint256(owners[1] == bob ? 1 : 0);
            require(collection.balanceOf(bob) == count && collection.balanceOf(address(this)) == 2 - count);
            require(collection.totalSupply() == 2);
        }
    }

    function testRejectOtherChain() public {
        vm.chainId(12345);
        vm.expectRevert(abi.encodeWithSignature("Error(string)", "Local demo only"));
        new IndigoNFT(metadata(1));
        vm.chainId(31337);
    }
}
