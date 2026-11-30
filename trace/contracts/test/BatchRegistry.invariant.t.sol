// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {StdInvariant} from "forge-std/StdInvariant.sol";
import {BatchRegistry} from "../src/BatchRegistry.sol";

contract BatchRegistryHandler is Test {
    BatchRegistry public registry;

    bytes32 public batchId;
    bytes32 public unitCode;
    bytes32 public unitLeaf;
    bytes32[] public proof;
    address public registrant;

    bytes32[] public claimedLeaves;
    mapping(bytes32 => bool) public leafTracked;
    bool public recalledObserved;
    bool public proposeViolation;

    address[] public actors;
    mapping(bytes32 => uint256) public commitmentsBlock;

    constructor(BatchRegistry _registry, bytes32 _batchId, bytes32 _unitCode, bytes32[] memory _proof, address _registrant) {
        registry = _registry;
        batchId = _batchId;
        unitCode = _unitCode;
        unitLeaf = keccak256(bytes.concat(keccak256(abi.encode(_unitCode))));
        proof = _proof;
        registrant = _registrant;

        for (uint256 i = 1; i <= 5; i++) {
            address actor = address(uint160(i + 100));
            actors.push(actor);
        }
    }

    function claimFlow(uint256 actorSeed) external {
        address actor = actors[actorSeed % actors.length];
        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, actor));

        (uint256 existingBlock,) = registry.getCommitment(commitment);
        if (existingBlock == 0 && !registry.isUnitClaimed(batchId, unitLeaf)) {
            vm.prank(actor);
            try registry.commitClaim(commitment) {
                commitmentsBlock[commitment] = block.number;
            } catch {}
        }

        vm.roll(block.number + 1);
        (uint256 commitBlock,) = registry.getCommitment(commitment);
        if (commitBlock != 0 && block.number > commitBlock && !registry.isUnitClaimed(batchId, unitLeaf)) {
            vm.prank(actor);
            try registry.revealClaim(batchId, unitCode, proof) {
                if (!leafTracked[unitLeaf]) {
                    leafTracked[unitLeaf] = true;
                    claimedLeaves.push(unitLeaf);
                }
            } catch {}
        }
    }

    function proposeTransfer(uint256 actorSeed, uint256 toSeed) external {
        address actor = actors[actorSeed % actors.length];
        address to = actors[toSeed % actors.length];
        BatchRegistry.Batch memory b = registry.getBatch(batchId);
        if (b.status != BatchRegistry.BatchStatus.Active) return;
        if (to == address(0) || to == b.currentHolder) to = address(uint160(999));

        vm.prank(actor);
        try registry.proposeTransfer(batchId, to) {
            if (actor != b.currentHolder) {
                proposeViolation = true;
            }
        } catch {}
    }

    function acceptTransfer(uint256 actorSeed) external {
        address actor = actors[actorSeed % actors.length];
        BatchRegistry.CustodyTransfer memory t = registry.getTransfer(batchId);
        if (t.status != BatchRegistry.TransferStatus.Proposed) return;
        vm.prank(actor);
        try registry.acceptTransfer(batchId) {} catch {}
    }

    function cancelTransfer(uint256 actorSeed) external {
        address actor = actors[actorSeed % actors.length];
        BatchRegistry.CustodyTransfer memory t = registry.getTransfer(batchId);
        if (t.status != BatchRegistry.TransferStatus.Proposed) return;
        vm.prank(actor);
        try registry.cancelTransfer(batchId) {} catch {}
    }

    function flag(uint256 actorSeed) external {
        address actor = actors[actorSeed % actors.length];
        vm.prank(actor);
        try registry.flagBatch(batchId, keccak256(abi.encode("reason", actorSeed))) {} catch {}
    }

    function recall() external {
        BatchRegistry.Batch memory b = registry.getBatch(batchId);
        if (b.status != BatchRegistry.BatchStatus.Active) return;
        vm.prank(registrant);
        try registry.recallBatch(batchId, keccak256("recall")) {
            recalledObserved = true;
        } catch {}
    }

    function claimedLeavesLength() external view returns (uint256) {
        return claimedLeaves.length;
    }
}

contract BatchRegistryInvariantTest is StdInvariant, Test {
    BatchRegistry public registry;
    BatchRegistryHandler public handler;

    bytes32 public constant BATCH_ID = keccak256("batch-invariant");
    bytes32 public constant UNIT_CODE = keccak256("unit-invariant");
    bytes32 public constant METADATA_HASH = keccak256("meta");

    function setUp() public {
        registry = new BatchRegistry();
        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(UNIT_CODE))));
        bytes32[] memory proof = new bytes32[](0);

        address registrant = makeAddr("registrant");
        vm.prank(registrant);
        registry.registerBatch(BATCH_ID, METADATA_HASH, leaf, 0);

        handler = new BatchRegistryHandler(registry, BATCH_ID, UNIT_CODE, proof, registrant);
        targetContract(address(handler));
    }

    /// @notice A claimed unit can never become unclaimed.
    function invariant_claimedUnitNeverUnclaimed() public view {
        uint256 len = handler.claimedLeavesLength();
        for (uint256 i = 0; i < len; i++) {
            bytes32 leaf = handler.claimedLeaves(i);
            assertTrue(registry.isUnitClaimed(BATCH_ID, leaf));
        }
    }

    /// @notice Only the current holder can propose a transfer.
    function invariant_onlyCurrentHolderCanPropose() public view {
        assertFalse(handler.proposeViolation());
    }

    /// @notice A recalled batch can never return to Active.
    function invariant_recalledBatchNeverReturnsActive() public view {
        if (handler.recalledObserved()) {
            assertEq(uint8(registry.getBatch(BATCH_ID).status), uint8(BatchRegistry.BatchStatus.Recalled));
        }
    }
}
