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

    bytes32 public constant BATCH_ID = keccak256("batch-1");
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
    }

    // ============================================================
    //                        REGISTRATION
    // ============================================================

    function test_registerBatch_storesBatchAndEmits() public {
        vm.prank(registrant);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.BatchRegistered(BATCH_ID, registrant, registrant, METADATA_HASH, unitsRoot, EXPIRY);
        registry.registerBatch(BATCH_ID, METADATA_HASH, unitsRoot, EXPIRY);

        BatchRegistry.Batch memory b = registry.getBatch(BATCH_ID);
        assertEq(b.batchId, BATCH_ID);
        assertEq(b.registrant, registrant);
        assertEq(b.currentHolder, registrant);
        assertEq(b.metadataHash, METADATA_HASH);
        assertEq(b.unitsRoot, unitsRoot);
        assertEq(b.expiry, EXPIRY);
        assertEq(uint8(b.status), uint8(BatchRegistry.BatchStatus.Active));
    }

    function test_registerBatch_revertsOnDuplicate() public {
        vm.startPrank(registrant);
        registry.registerBatch(BATCH_ID, METADATA_HASH, unitsRoot, EXPIRY);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchAlreadyExists.selector, BATCH_ID));
        registry.registerBatch(BATCH_ID, METADATA_HASH, unitsRoot, EXPIRY);
        vm.stopPrank();
    }

    function test_registerBatch_revertsOnInvalidInputs() public {
        vm.startPrank(registrant);
        vm.expectRevert(BatchRegistry.InvalidBatchId.selector);
        registry.registerBatch(bytes32(0), METADATA_HASH, unitsRoot, EXPIRY);

        vm.expectRevert(BatchRegistry.InvalidMetadataHash.selector);
        registry.registerBatch(BATCH_ID, bytes32(0), unitsRoot, EXPIRY);

        vm.expectRevert(BatchRegistry.InvalidUnitsRoot.selector);
        registry.registerBatch(BATCH_ID, METADATA_HASH, bytes32(0), EXPIRY);

        vm.expectRevert(BatchRegistry.InvalidExpiry.selector);
        registry.registerBatch(BATCH_ID, METADATA_HASH, unitsRoot, uint64(block.timestamp));
        vm.stopPrank();
    }

    // ============================================================
    //                        TRANSFERS
    // ============================================================

    function test_transfer_proposeAccept() public {
        _registerDefault();

        vm.prank(registrant);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.TransferProposed(BATCH_ID, registrant, holder2);
        registry.proposeTransfer(BATCH_ID, holder2);

        BatchRegistry.CustodyTransfer memory t = registry.getTransfer(BATCH_ID);
        assertEq(uint8(t.status), uint8(BatchRegistry.TransferStatus.Proposed));
        assertEq(t.from, registrant);
        assertEq(t.to, holder2);

        vm.prank(holder2);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.TransferAccepted(BATCH_ID, registrant, holder2);
        registry.acceptTransfer(BATCH_ID);

        BatchRegistry.Batch memory b = registry.getBatch(BATCH_ID);
        assertEq(b.currentHolder, holder2);
        assertEq(uint8(registry.getTransfer(BATCH_ID).status), uint8(BatchRegistry.TransferStatus.Accepted));
    }

    function test_transfer_cancel() public {
        _registerDefault();
        vm.prank(registrant);
        registry.proposeTransfer(BATCH_ID, holder2);

        vm.prank(registrant);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.TransferCancelled(BATCH_ID, registrant, holder2);
        registry.cancelTransfer(BATCH_ID);

        assertEq(uint8(registry.getTransfer(BATCH_ID).status), uint8(BatchRegistry.TransferStatus.Cancelled));
        assertEq(registry.getBatch(BATCH_ID).currentHolder, registrant);
    }

    function test_transfer_onlyCurrentHolderCanPropose() public {
        _registerDefault();
        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.NotCurrentHolder.selector, BATCH_ID, holder2));
        registry.proposeTransfer(BATCH_ID, holder3);
    }

    function test_transfer_onlyRecipientCanAccept() public {
        _registerDefault();
        vm.prank(registrant);
        registry.proposeTransfer(BATCH_ID, holder2);

        vm.prank(holder3);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.NotProposedRecipient.selector, BATCH_ID, holder3));
        registry.acceptTransfer(BATCH_ID);
    }

    function test_transfer_revertsOnBadState() public {
        _registerDefault();
        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.TransferNotProposed.selector, BATCH_ID, address(0)));
        registry.acceptTransfer(BATCH_ID);

        vm.prank(registrant);
        vm.expectRevert(BatchRegistry.InvalidAddress.selector);
        registry.proposeTransfer(BATCH_ID, address(0));

        vm.prank(registrant);
        vm.expectRevert(BatchRegistry.InvalidAddress.selector);
        registry.proposeTransfer(BATCH_ID, registrant);
    }

    // ============================================================
    //                        COMMIT-REVEAL
    // ============================================================

    function test_commitReveal_claimsUnit() public {
        _registerDefault();
        bytes32 commitment = _commitment(BATCH_ID, unitCode, scanner);

        vm.prank(scanner);
        vm.expectEmit(true, true, false, true);
        emit BatchRegistry.ClaimCommitted(commitment, scanner, block.number);
        registry.commitClaim(commitment);

        vm.roll(block.number + 1);
        vm.prank(scanner);
        bytes32 leaf = _leaf(unitCode);
        vm.expectEmit(true, true, true, true);
        emit BatchRegistry.UnitClaimed(BATCH_ID, leaf, scanner, uint64(block.timestamp));
        registry.revealClaim(BATCH_ID, unitCode, proof);

        assertTrue(registry.isUnitClaimed(BATCH_ID, leaf));
        BatchRegistry.UnitClaim memory claim = registry.getUnitClaim(BATCH_ID, leaf);
        assertEq(claim.claimedBy, scanner);
        assertEq(claim.batchId, BATCH_ID);
        assertEq(claim.unitLeaf, leaf);
        assertEq(registry.commitmentBlocks(commitment), 0);
    }

    function test_commitReveal_revertsOnSameBlockReveal() public {
        _registerDefault();
        bytes32 commitment = _commitment(BATCH_ID, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);

        vm.prank(scanner);
        vm.expectRevert(
            abi.encodeWithSelector(BatchRegistry.RevealTooEarly.selector, commitment, block.number, block.number + 1)
        );
        registry.revealClaim(BATCH_ID, unitCode, proof);
    }

    function test_commitReveal_revertsOnWrongSender() public {
        _registerDefault();
        bytes32 commitment = _commitment(BATCH_ID, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);

        bytes32 wrongCommitment = _commitment(BATCH_ID, unitCode, holder2);
        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.CommitmentMissing.selector, wrongCommitment));
        registry.revealClaim(BATCH_ID, unitCode, proof);
    }

    function test_commitReveal_revertsOnInvalidProof() public {
        _registerDefault();
        bytes32 commitment = _commitment(BATCH_ID, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);

        bytes32[] memory badProof = new bytes32[](1);
        badProof[0] = keccak256("bad");
        vm.prank(scanner);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.InvalidMerkleProof.selector, BATCH_ID, _leaf(unitCode)));
        registry.revealClaim(BATCH_ID, unitCode, badProof);
    }

    function test_commitReveal_revertsOnReplayClaim() public {
        _registerDefault();
        _claim(scanner, BATCH_ID, unitCode, proof);

        bytes32 commitment = _commitment(BATCH_ID, unitCode, holder2);
        vm.prank(holder2);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);

        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.UnitAlreadyClaimed.selector, BATCH_ID, _leaf(unitCode)));
        registry.revealClaim(BATCH_ID, unitCode, proof);
    }

    function test_commitReveal_revertsOnDuplicateCommitment() public {
        bytes32 commitment = _commitment(BATCH_ID, unitCode, scanner);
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
        emit BatchRegistry.BatchFlagged(BATCH_ID, reporter, REASON_HASH);
        registry.flagBatch(BATCH_ID, REASON_HASH);
    }

    function test_flagBatch_revertsOnInvalid() public {
        vm.prank(reporter);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchNotFound.selector, BATCH_ID));
        registry.flagBatch(BATCH_ID, REASON_HASH);

        _registerDefault();
        vm.prank(reporter);
        vm.expectRevert(BatchRegistry.InvalidReasonHash.selector);
        registry.flagBatch(BATCH_ID, bytes32(0));
    }

    function test_recallBatch_onlyRegistrant() public {
        _registerDefault();
        vm.prank(holder2);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.NotRegistrant.selector, BATCH_ID, holder2));
        registry.recallBatch(BATCH_ID, REASON_HASH);

        vm.prank(registrant);
        vm.expectEmit(true, true, false, true);
        emit BatchRegistry.BatchRecalled(BATCH_ID, registrant, REASON_HASH);
        registry.recallBatch(BATCH_ID, REASON_HASH);

        assertEq(uint8(registry.getBatch(BATCH_ID).status), uint8(BatchRegistry.BatchStatus.Recalled));
    }

    function test_recallBatch_cannotReturnToActive() public {
        _registerDefault();
        vm.prank(registrant);
        registry.recallBatch(BATCH_ID, REASON_HASH);

        vm.prank(registrant);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchNotActive.selector, BATCH_ID));
        registry.recallBatch(BATCH_ID, REASON_HASH);
    }

    function test_recalledBatch_blocksTransferAndClaim() public {
        _registerDefault();
        vm.prank(registrant);
        registry.recallBatch(BATCH_ID, REASON_HASH);

        vm.prank(registrant);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchNotActive.selector, BATCH_ID));
        registry.proposeTransfer(BATCH_ID, holder2);

        bytes32 commitment = _commitment(BATCH_ID, unitCode, scanner);
        vm.prank(scanner);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);
        vm.prank(scanner);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchNotActive.selector, BATCH_ID));
        registry.revealClaim(BATCH_ID, unitCode, proof);
    }

    // ============================================================
    //                         HELPERS
    // ============================================================

    function _registerDefault() internal {
        vm.prank(registrant);
        registry.registerBatch(BATCH_ID, METADATA_HASH, unitsRoot, EXPIRY);
    }

    function _commitment(bytes32 batchId, bytes32 unit, address sender) internal pure returns (bytes32) {
        return keccak256(abi.encode(batchId, unit, sender));
    }

    function _leaf(bytes32 unit) internal pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(unit))));
    }

    function _claim(address sender, bytes32 batchId, bytes32 unit, bytes32[] memory p) internal {
        bytes32 commitment = _commitment(batchId, unit, sender);
        vm.prank(sender);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);
        vm.prank(sender);
        registry.revealClaim(batchId, unit, p);
    }

    /// @dev Builds a single-leaf OpenZeppelin Merkle tree (double-hashed leaf).
    function _singleLeafRootAndProof(bytes32 unit) internal pure returns (bytes32 root, bytes32[] memory p) {
        root = _leaf(unit);
        p = new bytes32[](0);
    }
}
