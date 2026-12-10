// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {BatchRegistry} from "../src/BatchRegistry.sol";

contract BatchRegistryFindingsTest is Test {
    BatchRegistry public registry;

    address public registrant = makeAddr("registrant");
    address public alice = makeAddr("alice");
    address public bob = makeAddr("bob");

    bytes32 public constant BATCH_SALT = keccak256("batch-1");
    bytes32 public batchId;
    bytes32 public constant METADATA_HASH = keccak256("metadata");
    uint64 public constant EXPIRY = uint64(1_900_000_000);

    bytes32 public unitCode = keccak256("unit-1");
    bytes32[] public proof;
    bytes32 public unitsRoot;

    function setUp() public {
        registry = new BatchRegistry();
        (unitsRoot, proof) = _singleLeafRootAndProof(unitCode);
        batchId = registry.computeBatchId(registrant, BATCH_SALT);
        vm.prank(registrant);
        registry.registerBatch(BATCH_SALT, METADATA_HASH, unitsRoot, EXPIRY);
    }

    function test_finding1_attackerCopiesCommitment_honestUserStillSucceeds() public {
        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, alice));

        vm.prank(bob);
        registry.commitClaim(commitment);

        vm.prank(alice);
        registry.commitClaim(commitment);

        vm.roll(block.number + 1);

        vm.prank(alice);
        registry.revealClaim(batchId, unitCode, proof);

        assertTrue(registry.isUnitClaimed(batchId, _leaf(unitCode)));
        BatchRegistry.UnitClaim memory claim = registry.getUnitClaim(batchId, _leaf(unitCode));
        assertEq(claim.claimedBy, alice);
    }

    function test_finding1_attackerCannotRevealVictimsCommitment() public {
        bytes32 aliceCommitment = keccak256(abi.encode(batchId, unitCode, alice));

        // Bob copies Alice's commitment bytes and commits them under his own sender slot.
        vm.prank(bob);
        registry.commitClaim(aliceCommitment);
        vm.roll(block.number + 1);

        // Bob cannot reveal Alice's intended claim; his own derived commitment is different/missing.
        bytes32 bobCommitment = keccak256(abi.encode(batchId, unitCode, bob));
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.CommitmentMissing.selector, bobCommitment));
        registry.revealClaim(batchId, unitCode, proof);

        assertFalse(registry.isUnitClaimed(batchId, _leaf(unitCode)));
    }

    function test_finding1_sameSenderDoubleCommitReverts() public {
        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, alice));
        vm.prank(alice);
        registry.commitClaim(commitment);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.CommitmentAlreadyUsed.selector, commitment));
        registry.commitClaim(commitment);
    }

    function test_finding1_sameBlockRevealReverts() public {
        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, alice));
        vm.prank(alice);
        registry.commitClaim(commitment);

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(BatchRegistry.RevealTooEarly.selector, commitment, block.number, block.number + 1)
        );
        registry.revealClaim(batchId, unitCode, proof);
    }

    function testFuzz_finding1_copiedCommitmentDoesNotBlockVictim(address attacker) public {
        vm.assume(attacker != alice);

        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, alice));
        vm.prank(attacker);
        registry.commitClaim(commitment);

        vm.prank(alice);
        registry.commitClaim(commitment);
        vm.roll(block.number + 1);

        vm.prank(alice);
        registry.revealClaim(batchId, unitCode, proof);

        assertTrue(registry.isUnitClaimed(batchId, _leaf(unitCode)));
        assertEq(registry.getUnitClaim(batchId, _leaf(unitCode)).claimedBy, alice);
    }

    function test_finding2_victimCanRegisterAfterAttackerSquatsIntendedId() public {
        bytes32 intendedId = keccak256("victim-batch-id");
        bytes32 attackerMetadata = keccak256("attacker-metadata");
        bytes32 attackerRoot = keccak256("attacker-root");
        address attacker = makeAddr("attacker");
        address victim = makeAddr("victim");

        // Attacker front-runs and registers the victim's intended id first.
        vm.prank(attacker);
        registry.registerBatch(intendedId, attackerMetadata, attackerRoot, EXPIRY);

        // The attacker must not be able to block the victim from registering.
        vm.recordLogs();
        vm.prank(victim);
        registry.registerBatch(intendedId, METADATA_HASH, unitsRoot, EXPIRY);

        bytes32 registeredId;
        bool found;
        Vm.Log[] memory logs = vm.getRecordedLogs();
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].topics[0] == BatchRegistry.BatchRegistered.selector) {
                registeredId = logs[i].topics[1];
                found = true;
                break;
            }
        }

        assertTrue(found, "missing BatchRegistered event");
        BatchRegistry.Batch memory b = registry.getBatch(registeredId);
        assertEq(b.registrant, victim);
        assertEq(b.metadataHash, METADATA_HASH);
    }

    function test_finding2_twoSendersSameSaltGetDifferentIds() public {
        bytes32 salt = keccak256("shared-salt");
        address senderA = makeAddr("senderA");
        address senderB = makeAddr("senderB");

        bytes32 idA = registry.computeBatchId(senderA, salt);
        bytes32 idB = registry.computeBatchId(senderB, salt);
        assertTrue(idA != idB);

        vm.prank(senderA);
        registry.registerBatch(salt, METADATA_HASH, unitsRoot, EXPIRY);
        vm.prank(senderB);
        registry.registerBatch(salt, METADATA_HASH, unitsRoot, EXPIRY);

        assertEq(registry.getBatch(idA).registrant, senderA);
        assertEq(registry.getBatch(idB).registrant, senderB);
    }

    function test_finding2_sameSenderReusingSaltReverts() public {
        bytes32 salt = keccak256("reused-salt");
        address sender = makeAddr("reuse-sender");
        bytes32 derivedId = registry.computeBatchId(sender, salt);

        vm.prank(sender);
        registry.registerBatch(salt, METADATA_HASH, unitsRoot, EXPIRY);

        vm.prank(sender);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchAlreadyExists.selector, derivedId));
        registry.registerBatch(salt, METADATA_HASH, unitsRoot, EXPIRY);
    }

    function test_finding2_computeBatchIdMatchesEmittedEventId() public {
        bytes32 salt = keccak256("event-id-salt");
        address sender = makeAddr("event-id-sender");
        bytes32 expectedId = registry.computeBatchId(sender, salt);

        vm.recordLogs();
        vm.prank(sender);
        registry.registerBatch(salt, METADATA_HASH, unitsRoot, EXPIRY);

        bytes32 emittedId;
        bool found;
        Vm.Log[] memory logs = vm.getRecordedLogs();
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].topics[0] == BatchRegistry.BatchRegistered.selector) {
                emittedId = logs[i].topics[1];
                found = true;
                break;
            }
        }

        assertTrue(found, "missing BatchRegistered event");
        assertEq(emittedId, expectedId);
    }

    function testFuzz_finding2_idUniqueness(address senderA, address senderB, bytes32 saltA, bytes32 saltB) public view {
        vm.assume(senderA != senderB || saltA != saltB);
        assertTrue(registry.computeBatchId(senderA, saltA) != registry.computeBatchId(senderB, saltB));
    }

    function test_finding3_commitBeforeExpiryRevealAtExpiryReverts() public {
        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, alice));
        vm.prank(alice);
        registry.commitClaim(commitment);

        vm.warp(EXPIRY);
        vm.roll(block.number + 1);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchExpired.selector, batchId, EXPIRY));
        registry.revealClaim(batchId, unitCode, proof);
    }

    function test_finding3_revealAllowedAtExpiryMinusOne() public {
        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, alice));
        vm.prank(alice);
        registry.commitClaim(commitment);

        vm.warp(EXPIRY - 1);
        vm.roll(block.number + 1);

        vm.prank(alice);
        registry.revealClaim(batchId, unitCode, proof);
        assertTrue(registry.isUnitClaimed(batchId, _leaf(unitCode)));
    }

    function test_finding3_expiredBatchBlocksProposeTransfer() public {
        vm.warp(EXPIRY);

        vm.prank(registrant);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchExpired.selector, batchId, EXPIRY));
        registry.proposeTransfer(batchId, alice);
    }

    function test_finding3_proposeTransferAllowedAtExpiryMinusOne() public {
        vm.warp(EXPIRY - 1);

        vm.prank(registrant);
        registry.proposeTransfer(batchId, alice);
        assertEq(uint8(registry.getTransfer(batchId).status), uint8(BatchRegistry.TransferStatus.Proposed));
    }

    function test_finding3_expiredBatchBlocksAcceptTransfer() public {
        vm.prank(registrant);
        registry.proposeTransfer(batchId, alice);

        vm.warp(EXPIRY);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(BatchRegistry.BatchExpired.selector, batchId, EXPIRY));
        registry.acceptTransfer(batchId);
    }

    function test_finding3_flagBatchWorksAfterExpiry() public {
        vm.warp(EXPIRY);

        vm.prank(bob);
        registry.flagBatch(batchId, keccak256("reason"));
    }

    function test_finding3_recallBatchWorksAfterExpiry() public {
        vm.warp(EXPIRY);

        vm.prank(registrant);
        registry.recallBatch(batchId, keccak256("recall"));
        assertEq(uint8(registry.getBatch(batchId).status), uint8(BatchRegistry.BatchStatus.Recalled));
    }

    function test_finding3_cancelTransferWorksAfterExpiry() public {
        vm.prank(registrant);
        registry.proposeTransfer(batchId, alice);

        vm.warp(EXPIRY);

        vm.prank(registrant);
        registry.cancelTransfer(batchId);
        assertEq(uint8(registry.getTransfer(batchId).status), uint8(BatchRegistry.TransferStatus.Cancelled));
    }

    function test_finding3_zeroExpiryNeverExpires() public {
        bytes32 salt = keccak256("no-expiry");
        bytes32 noExpiryBatchId = registry.computeBatchId(registrant, salt);
        vm.prank(registrant);
        registry.registerBatch(salt, METADATA_HASH, unitsRoot, 0);

        vm.warp(uint256(EXPIRY) * 2);

        vm.prank(registrant);
        registry.proposeTransfer(noExpiryBatchId, alice);
        assertEq(uint8(registry.getTransfer(noExpiryBatchId).status), uint8(BatchRegistry.TransferStatus.Proposed));
    }

    function test_finding4_sameReporterCanFlagSameBatchTwice_eventsEmitted() public {
        address flagger = makeAddr("flagger");
        bytes32 reason1 = keccak256("first-reason");
        bytes32 reason2 = keccak256("second-reason");

        vm.recordLogs();
        vm.prank(flagger);
        registry.flagBatch(batchId, reason1);
        vm.prank(flagger);
        registry.flagBatch(batchId, reason2);

        Vm.Log[] memory logs = vm.getRecordedLogs();
        uint256 flagCount;
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].topics[0] != BatchRegistry.BatchFlagged.selector) continue;

            assertEq(logs[i].topics[1], batchId);
            assertEq(address(uint160(uint256(logs[i].topics[2]))), flagger);
            bytes32 reason = abi.decode(logs[i].data, (bytes32));
            if (flagCount == 0) {
                assertEq(reason, reason1);
            } else {
                assertEq(reason, reason2);
            }
            flagCount++;
        }

        assertEq(flagCount, 2);
    }

    function testFuzz_finding5_lowEntropyUnitCodeRecoverable(uint8 rawCode) public view {
        bytes32 lowEntropyCode = bytes32(uint256(rawCode));
        bytes32 commitment = keccak256(abi.encode(batchId, lowEntropyCode, alice));

        bytes32 recovered;
        bool found;
        for (uint256 i = 0; i < 256; i++) {
            bytes32 candidate = bytes32(i);
            if (keccak256(abi.encode(batchId, candidate, alice)) == commitment) {
                recovered = candidate;
                found = true;
                break;
            }
        }

        assertTrue(found);
        assertEq(recovered, lowEntropyCode);
    }

    function _leaf(bytes32 unit) internal pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(unit))));
    }

    function _singleLeafRootAndProof(bytes32 unit) internal pure returns (bytes32 root, bytes32[] memory p) {
        root = _leaf(unit);
        p = new bytes32[](0);
    }
}
