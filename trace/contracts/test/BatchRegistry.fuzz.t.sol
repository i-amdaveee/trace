// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {BatchRegistry} from "../src/BatchRegistry.sol";

contract BatchRegistryFuzzTest is Test {
    BatchRegistry public registry;
    address public registrant = makeAddr("registrant");
    address public scanner = makeAddr("scanner");

    function setUp() public {
        registry = new BatchRegistry();
    }

    /// @notice Fuzz: valid Merkle proof verifies and claim succeeds; invalid sibling fails.
    function testFuzz_merkleProof_validAndInvalid(bytes32 unitCode, bytes32 otherUnitCode, address claimer) public {
        vm.assume(unitCode != otherUnitCode);
        vm.assume(claimer != address(0));

        bytes32 leaf = _leaf(unitCode);
        bytes32 otherLeaf = _leaf(otherUnitCode);
        (bytes32 root, bytes32[] memory proof) = _twoLeafProof(unitCode, otherUnitCode);

        bytes32 salt = keccak256(abi.encode("batch", unitCode, otherUnitCode));
        bytes32 batchId = registry.computeBatchId(registrant, salt);
        vm.prank(registrant);
        registry.registerBatch(salt, keccak256("meta"), root, 0);

        // Valid proof claims.
        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, claimer));
        vm.prank(claimer);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);
        vm.prank(claimer);
        registry.revealClaim(batchId, unitCode, proof);
        assertTrue(registry.isUnitClaimed(batchId, leaf));

        // Invalid proof for unclaimed other leaf must fail.
        bytes32[] memory badProof = new bytes32[](1);
        badProof[0] = bytes32(uint256(proof[0]) ^ 1);
        bytes32 commitment2 = keccak256(abi.encode(batchId, otherUnitCode, claimer));
        vm.prank(claimer);
        registry.commitClaim(commitment2);
        vm.roll(block.number + 1);
        vm.prank(claimer);
        vm.expectRevert();
        registry.revealClaim(batchId, otherUnitCode, badProof);
        assertFalse(registry.isUnitClaimed(batchId, otherLeaf));
    }

    /// @notice Fuzz: reveal cannot happen before commit block + 1.
    function testFuzz_commitRevealOrdering(uint8 blockDelta) public {
        bytes32 unitCode = keccak256("unit");
        (bytes32 root, bytes32[] memory proof) = _singleLeaf(unitCode);
        bytes32 salt = keccak256("batch-order");
        bytes32 batchId = registry.computeBatchId(registrant, salt);
        vm.prank(registrant);
        registry.registerBatch(salt, keccak256("meta"), root, 0);

        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, scanner));
        vm.roll(100);
        vm.prank(scanner);
        registry.commitClaim(commitment);

        uint256 revealBlock = uint256(100) + uint256(blockDelta);
        vm.roll(revealBlock);

        vm.prank(scanner);
        if (revealBlock <= 100) {
            vm.expectRevert();
            registry.revealClaim(batchId, unitCode, proof);
            assertFalse(registry.isUnitClaimed(batchId, _leaf(unitCode)));
        } else {
            registry.revealClaim(batchId, unitCode, proof);
            assertTrue(registry.isUnitClaimed(batchId, _leaf(unitCode)));
        }
    }

    /// @notice Fuzz: commitment is bound to sender; another sender cannot reveal it.
    function testFuzz_commitmentBoundToSender(address attacker) public {
        vm.assume(attacker != scanner && attacker != address(0));
        bytes32 unitCode = keccak256("unit-sender");
        (bytes32 root, bytes32[] memory proof) = _singleLeaf(unitCode);
        bytes32 salt = keccak256("batch-sender");
        bytes32 batchId = registry.computeBatchId(registrant, salt);
        vm.prank(registrant);
        registry.registerBatch(salt, keccak256("meta"), root, 0);

        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, scanner));
        vm.prank(scanner);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);

        vm.prank(attacker);
        vm.expectRevert();
        registry.revealClaim(batchId, unitCode, proof);
        assertFalse(registry.isUnitClaimed(batchId, _leaf(unitCode)));
    }

    function _leaf(bytes32 unitCode) internal pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(unitCode))));
    }

    function _singleLeaf(bytes32 unitCode) internal pure returns (bytes32 root, bytes32[] memory proof) {
        root = _leaf(unitCode);
        proof = new bytes32[](0);
    }

    function _twoLeafProof(bytes32 unitA, bytes32 unitB) internal pure returns (bytes32 root, bytes32[] memory proofA) {
        bytes32 leafA = _leaf(unitA);
        bytes32 leafB = _leaf(unitB);
        proofA = new bytes32[](1);
        proofA[0] = leafB;
        if (leafA < leafB) {
            root = keccak256(abi.encodePacked(leafA, leafB));
        } else {
            root = keccak256(abi.encodePacked(leafB, leafA));
        }
    }
}
