// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {BatchRegistry} from "../src/BatchRegistry.sol";

contract BatchRegistryTest is Test {
    BatchRegistry public registry;

    address public registrant = makeAddr("registrant");
    address public holder2 = makeAddr("holder2");
    address public holder3 = makeAddr("holder3");
    address public scanner = makeAddr("scanner");
    address public reporter = makeAddr("reporter");

    bytes32 public constant BATCH_SALT = keccak256("batch-1");
    bytes32 public batchId;
    bytes32 public constant METADATA_HASH = keccak256("metadata");
    bytes32 public constant REASON_HASH = keccak256("reason");
    uint64 public constant EXPIRY = uint64(1_900_000_000);

    bytes32 public unitCode = keccak256("unit-1");
    bytes32 public unitCode2 = keccak256("unit-2");
    bytes32[] public proof;
    bytes32 public unitsRoot;

    function setUp() public {
        registry = new BatchRegistry();
        (unitsRoot, proof) = _singleLeafRootAndProof(unitCode);
        batchId = registry.computeBatchId(registrant, BATCH_SALT);
    }

    // ============================================================
    //                        REGISTRATION
    // ============================================================

    function test_registerBatch_storesBatchAndEmits() public {
        vm.prank(registrant);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.BatchRegistered(batchId, registrant, registrant, METADATA_HASH, unitsRoot, EXPIRY);
        registry.registerBatch(BATCH_SALT, METADATA_HASH, unitsRoot, EXPIRY);

        BatchRegistry.Batch memory b = registry.getBatch(batchId);
        assertEq(b.batchId, batchId);
        assertEq(b.registrant, registrant);
        assertEq(b.currentHolder, registrant);
        assertEq(b.metadataHash, METADATA_HASH);
        assertEq(b.unitsRoot, unitsRoot);
        assertEq(b.expiry, EXPIRY);
        assertEq(uint8(b.status), uint8(BatchRegistry.BatchStatus.Active));
    }

    function test_registerBatch_revertsOnDuplicate() public {
        vm.startPrank(registrant);
        registry.registerBatch(BATCH_SALT, METADATA_HASH, unitsRoot, EXPIRY);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchAlreadyExists.selector, batchId));
        registry.registerBatch(BATCH_SALT, METADATA_HASH, unitsRoot, EXPIRY);
        vm.stopPrank();
    }

    function test_registerBatch_revertsOnInvalidInputs() public {
        vm.startPrank(registrant);
        vm.expectRevert(BatchRegistry.InvalidBatchId.selector);
        registry.registerBatch(bytes32(0), METADATA_HASH, unitsRoot, EXPIRY);

        vm.expectRevert(BatchRegistry.InvalidMetadataHash.selector);
        registry.registerBatch(BATCH_SALT, bytes32(0), unitsRoot, EXPIRY);

        vm.expectRevert(BatchRegistry.InvalidUnitsRoot.selector);
        registry.registerBatch(BATCH_SALT, METADATA_HASH, bytes32(0), EXPIRY);

        vm.expectRevert(BatchRegistry.InvalidExpiry.selector);
        registry.registerBatch(BATCH_SALT, METADATA_HASH, unitsRoot, uint64(block.timestamp));
        vm.stopPrank();
    }

    // ============================================================
    //                        TRANSFERS
    // ============================================================

    function test_transfer_proposeAccept() public {
        _registerDefault();

        vm.prank(registrant);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.TransferProposed(batchId, registrant, holder2);
        registry.proposeTransfer(batchId, holder2);

        BatchRegistry.CustodyTransfer memory t = registry.getTransfer(batchId);
        assertEq(uint8(t.status), uint8(BatchRegistry.TransferStatus.Proposed));
        assertEq(t.from, registrant);
        assertEq(t.to, holder2);

        vm.prank(holder2);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.TransferAccepted(batchId, registrant, holder2);
        registry.acceptTransfer(batchId);

        BatchRegistry.Batch memory b = registry.getBatch(batchId);
        assertEq(b.currentHolder, holder2);
        assertEq(uint8(registry.getTransfer(batchId).status), uint8(BatchRegistry.TransferStatus.Accepted));
    }

    function test_transfer_cancel() public {
        _registerDefault();
        vm.prank(registrant);
        registry.proposeTransfer(batchId, holder2);

        vm.prank(registrant);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.TransferCancelled(batchId, registrant, holder2);
        registry.cancelTransfer(batchId);

        assertEq(uint8(registry.getTransfer(batchId).status), uint8(BatchRegistry.TransferStatus.Cancelled));
        assertEq(registry.getBatch(batchId).currentHolder, registrant);
    }

    function test_transfer_onlyCurrentHolderCanPropose() public {
        _registerDefault();
        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.NotCurrentHolder.selector, batchId, holder2));
        registry.proposeTransfer(batchId, holder3);
    }

    function test_transfer_onlyRecipientCanAccept() public {
        _registerDefault();
        vm.prank(registrant);
        registry.proposeTransfer(batchId, holder2);

        vm.prank(holder3);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.NotProposedRecipient.selector, batchId, holder3));
        registry.acceptTransfer(batchId);
    }

    function test_transfer_revertsOnBadState() public {
        _registerDefault();
        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.TransferNotProposed.selector, batchId, address(0)));
        registry.acceptTransfer(batchId);

        vm.prank(registrant);
        vm.expectRevert(BatchRegistry.InvalidAddress.selector);
        registry.proposeTransfer(batchId, address(0));

        vm.prank(registrant);
        vm.expectRevert(BatchRegistry.InvalidAddress.selector);
        registry.proposeTransfer(batchId, registrant);
    }

    // ============================================================
    //                        COMMIT-REVEAL
    // ============================================================

    function test_commitReveal_claimsUnit() public {
        _registerDefault();
        bytes32 commitment = _commitment(batchId, unitCode, scanner);

        vm.prank(scanner);
        vm.expectEmit(true, true, false, true);
        emit BatchRegistry.ClaimCommitted(commitment, scanner, block.number);
        registry.commitClaim(commitment);

        vm.roll(block.number + 1);
        vm.prank(scanner);
        bytes32 leaf = _leaf(unitCode);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.UnitClaimed(batchId, leaf, scanner, uint64(block.timestamp));
        registry.revealClaim(batchId, unitCode, proof);

        assertTrue(registry.isUnitClaimed(batchId, leaf));
        BatchRegistry.UnitClaim memory claim = registry.getUnitClaim(batchId, leaf);
        assertEq(claim.claimedBy, scanner);
        assertEq(claim.batchId, batchId);
        assertEq(claim.unitLeaf, leaf);
        assertEq(registry.getCommitment(scanner, commitment), 0);
    }

    function test_commitReveal_revertsOnSameBlockReveal() public {
        _registerDefault();
        bytes32 commitment = _commitment(batchId, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);

        vm.prank(scanner);
        vm.expectRevert(
            abi.encodeWithSelector(BatchRegistry.RevealTooEarly.selector, commitment, block.number, block.number + 1)
        );
        registry.revealClaim(batchId, unitCode, proof);
    }

    function test_commitReveal_revertsOnWrongSender() public {
        _registerDefault();
        bytes32 commitment = _commitment(batchId, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);

        bytes32 wrongCommitment = _commitment(batchId, unitCode, holder2);
        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.CommitmentMissing.selector, wrongCommitment));
        registry.revealClaim(batchId, unitCode, proof);
    }

    function test_commitReveal_revertsOnInvalidProof() public {
        _registerDefault();
        bytes32 commitment = _commitment(batchId, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);

        bytes32[] memory badProof = new bytes32[](1);
        badProof[0] = keccak256("bad");
        vm.prank(scanner);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.InvalidMerkleProof.selector, batchId, _leaf(unitCode)));
        registry.revealClaim(batchId, unitCode, badProof);
    }

    function test_commitReveal_revertsOnReplayClaim() public {
        _registerDefault();
        _claim(scanner, batchId, unitCode, proof);

        bytes32 commitment = _commitment(batchId, unitCode, holder2);
        vm.prank(holder2);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);

        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.UnitAlreadyClaimed.selector, batchId, _leaf(unitCode)));
        registry.revealClaim(batchId, unitCode, proof);
    }

    function test_commitReveal_revertsOnDuplicateCommitment() public {
        bytes32 commitment = _commitment(batchId, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);

        vm.prank(scanner);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.CommitmentAlreadyUsed.selector, commitment));
        registry.commitClaim(commitment);
    }

    // ============================================================
    //                        FLAGS / RECALL
    // ============================================================

    function test_flagBatch_emits() public {
        _registerDefault();
        vm.prank(reporter);
        vm.expectEmit(true, true, false, true);
        emit BatchRegistry.BatchFlagged(batchId, reporter, REASON_HASH);
        registry.flagBatch(batchId, REASON_HASH);
    }

    function test_flagBatch_revertsOnInvalid() public {
        vm.prank(reporter);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchNotFound.selector, batchId));
        registry.flagBatch(batchId, REASON_HASH);

        _registerDefault();
        vm.prank(reporter);
        vm.expectRevert(BatchRegistry.InvalidReasonHash.selector);
        registry.flagBatch(batchId, bytes32(0));
    }

    function test_recallBatch_onlyRegistrant() public {
        _registerDefault();
        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.NotRegistrant.selector, batchId, holder2));
        registry.recallBatch(batchId, REASON_HASH);

        vm.prank(registrant);
        vm.expectEmit(true, true, false, true);
        emit BatchRegistry.BatchRecalled(batchId, registrant, REASON_HASH);
        registry.recallBatch(batchId, REASON_HASH);

        assertEq(uint8(registry.getBatch(batchId).status), uint8(BatchRegistry.BatchStatus.Recalled));
    }

    function test_recallBatch_cannotReturnToActive() public {
        _registerDefault();
        vm.prank(registrant);
        registry.recallBatch(batchId, REASON_HASH);

        vm.prank(registrant);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchNotActive.selector, batchId));
        registry.recallBatch(batchId, REASON_HASH);
    }

    function test_recalledBatch_blocksTransferAndClaim() public {
        _registerDefault();
        vm.prank(registrant);
        registry.recallBatch(batchId, REASON_HASH);

        vm.prank(registrant);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchNotActive.selector, batchId));
        registry.proposeTransfer(batchId, holder2);

        bytes32 commitment = _commitment(batchId, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);
        vm.prank(scanner);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchNotActive.selector, batchId));
        registry.revealClaim(batchId, unitCode, proof);
    }

    // ============================================================
    //                         HELPERS
    // ============================================================

    function _registerDefault() internal {
        vm.prank(registrant);
        registry.registerBatch(BATCH_SALT, METADATA_HASH, unitsRoot, EXPIRY);
    }

    function _commitment(bytes32 id, bytes32 unit, address sender) internal pure returns (bytes32) {
        return keccak256(abi.encode(id, unit, sender));
    }

    function _leaf(bytes32 unit) internal pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(unit))));
    }

    function _claim(address sender, bytes32 id, bytes32 unit, bytes32[] memory p) internal {
        bytes32 commitment = _commitment(id, unit, sender);
        vm.prank(sender);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);
        vm.prank(sender);
        registry.revealClaim(id, unit, p);
    }

    /// @dev Builds a single-leaf OpenZeppelin Merkle tree (double-hashed leaf).
    function _singleLeafRootAndProof(bytes32 unit) internal pure returns (bytes32 root, bytes32[] memory p) {
        root = _leaf(unit);
        p = new bytes32[](0);
    }
}
