// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";

/// Fixed collection of educational images for one local Hardhat session.
contract IndigoNFT is ERC721URIStorage {
    uint256 public constant MAX_ITEMS = 32;
    uint256 public immutable totalSupply;

    error InvalidCollectionSize(uint256 size);
    error MissingMetadata(uint256 tokenId);

    constructor(string[] memory uris) ERC721("Indigo Lab", "INFT") {
        require(block.chainid == 31337, "Local demo only");
        uint256 size = uris.length;
        if (size == 0 || size > MAX_ITEMS) revert InvalidCollectionSize(size);
        totalSupply = size;

        // IDs are one-based and follow the order of the generated collection.
        for (uint256 i = 0; i < size; i++) {
            uint256 id = i + 1;
            if (bytes(uris[i]).length == 0) revert MissingMetadata(id);
            _safeMint(msg.sender, id);
            _setTokenURI(id, uris[i]);
        }
    }
}
