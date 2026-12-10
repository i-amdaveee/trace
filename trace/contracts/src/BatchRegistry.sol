// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {MerkleProof} from "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

/// @title BatchRegistry
/// @author Supply Trace
/// @notice Demo-only product batch registry for verification flows on a public EVM testnet.
/// @dev Stores only hashes/ids on-chain. No personal data should ever be written to this contract.
contract BatchRegistry {
    // ============================================================
    //                           TYPES
    // ============================================================

    enum BatchStatus {
        None,
        Active,
        Recalled
    }

    enum TransferStatus {
        None,
        Proposed,
        Accepted,
        Cancelled
    }

    struct Batch {
        bytes32 batchId;
        address registrant;
        address currentHolder;
        bytes32 metadataHash;
        bytes32 unitsRoot;
        uint64 expiry;
        BatchStatus status;
    }

    struct UnitClaim {
        bytes32 batchId;
        bytes32 unitLeaf;
        address claimedBy;
        uint64 claimedAt;
    }

    struct CustodyTransfer {
        bytes32 batchId;
        address from;
        address to;
        TransferStatus status;
    }

    // ============================================================
    //                          ERRORS
    // ============================================================

    error BatchAlreadyExists(bytes32 batchId);
    error BatchNotFound(bytes32 batchId);
    error InvalidAddress();
    error InvalidBatchId();
    error InvalidMetadataHash();
    error InvalidUnitsRoot();
    error InvalidExpiry();
    error NotCurrentHolder(bytes32 batchId, address caller);
    error NotRegistrant(bytes32 batchId, address caller);
    error BatchNotActive(bytes32 batchId);
    error BatchExpired(bytes32 batchId, uint64 expiry);
    error TransferNotProposed(bytes32 batchId, address to);
    error NotProposedRecipient(bytes32 batchId, address caller);
    error CommitmentAlreadyUsed(bytes32 commitment);
    error CommitmentMissing(bytes32 commitment);
    error RevealTooEarly(bytes32 commitment, uint256 currentBlock, uint256 requiredBlock);
    error InvalidMerkleProof(bytes32 batchId, bytes32 unitLeaf);
    error UnitAlreadyClaimed(bytes32 batchId, bytes32 unitLeaf);
    error InvalidReasonHash();

    // ============================================================
    //                          EVENTS
    // ============================================================

    event BatchRegistered(
        bytes32 indexed batchId,
        address indexed registrant,
        address indexed currentHolder,
        bytes32 metadataHash,
        bytes32 unitsRoot,
        uint64 expiry
    );

    event TransferProposed(bytes32 indexed batchId, address indexed from, address indexed to);
    event TransferAccepted(bytes32 indexed batchId, address indexed from, address indexed to);
    event TransferCancelled(bytes32 indexed batchId, address indexed from, address indexed to);

    event ClaimCommitted(bytes32 indexed commitment, address indexed sender, uint256 blockNumber);
    event UnitClaimed(bytes32 indexed batchId, bytes32 indexed unitLeaf, address indexed claimedBy, uint64 claimedAt);

    event BatchFlagged(bytes32 indexed batchId, address indexed reporter, bytes32 reasonHash);
    event BatchRecalled(bytes32 indexed batchId, address indexed registrant, bytes32 reasonHash);

    // ============================================================
    //                         STORAGE
    // ============================================================

    mapping(bytes32 batchId => Batch) private batches;
    mapping(bytes32 batchId => CustodyTransfer) private transfers;
    mapping(address sender => mapping(bytes32 commitment => uint256 blockNumber)) public commitmentBlocks;
    mapping(bytes32 batchId => mapping(bytes32 unitLeaf => UnitClaim)) private unitClaims;
    mapping(bytes32 batchId => mapping(bytes32 unitLeaf => bool)) public isUnitClaimed;

    // ============================================================
    //                         REGISTRATION
    // ============================================================

    /// @notice Derives the unique on-chain batch id for a registrant and salt.
    /// @param registrant Address that will register the batch.
    /// @param salt Non-zero value chosen by the registrant.
    function computeBatchId(address registrant, bytes32 salt) public pure returns (bytes32) {
        return keccak256(abi.encode(registrant, salt));
    }

    /// @notice Registers a new product batch.
    /// @dev The caller-supplied salt is combined with `msg.sender` to derive a unique batch id.
    /// Only hashes/ids are stored on-chain.
    /// @param salt Non-zero value used with the caller's address to derive the batch id.
    /// @param metadataHash Hash of off-chain BatchMetadata.
    /// @param unitsRoot Merkle root of unit leaves for this batch.
    /// @param expiry Unix timestamp when the batch expires; 0 means no expiry.
    function registerBatch(bytes32 salt, bytes32 metadataHash, bytes32 unitsRoot, uint64 expiry) external {
        if (salt == bytes32(0)) revert InvalidBatchId();
        bytes32 batchId = computeBatchId(msg.sender, salt);
        if (batches[batchId].status != BatchStatus.None) revert BatchAlreadyExists(batchId);
        if (metadataHash == bytes32(0)) revert InvalidMetadataHash();
        if (unitsRoot == bytes32(0)) revert InvalidUnitsRoot();
        if (expiry != 0 && expiry <= block.timestamp) revert InvalidExpiry();

        batches[batchId] = Batch({
            batchId: batchId,
            registrant: msg.sender,
            currentHolder: msg.sender,
            metadataHash: metadataHash,
            unitsRoot: unitsRoot,
            expiry: expiry,
            status: BatchStatus.Active
        });

        emit BatchRegistered(batchId, msg.sender, msg.sender, metadataHash, unitsRoot, expiry);
    }

    // ============================================================
    //                      CUSTODY TRANSFER
    // ============================================================

    /// @notice Proposes custody transfer of an active batch to another address.
    /// @param batchId Batch identifier.
    /// @param to Proposed recipient.
    function proposeTransfer(bytes32 batchId, address to) external {
        Batch storage batch = _getActiveBatch(batchId);
        if (batch.currentHolder != msg.sender) revert NotCurrentHolder(batchId, msg.sender);
        if (to == address(0) || to == batch.currentHolder) revert InvalidAddress();

        transfers[batchId] = CustodyTransfer({
            batchId: batchId,
            from: msg.sender,
            to: to,
            status: TransferStatus.Proposed
        });

        emit TransferProposed(batchId, msg.sender, to);
    }

    /// @notice Accepts a proposed custody transfer.
    /// @param batchId Batch identifier.
    function acceptTransfer(bytes32 batchId) external {
        Batch storage batch = _getActiveBatch(batchId);
        CustodyTransfer storage transfer = transfers[batchId];
        if (transfer.status != TransferStatus.Proposed) revert TransferNotProposed(batchId, address(0));
        if (transfer.to != msg.sender) revert NotProposedRecipient(batchId, msg.sender);

        transfer.status = TransferStatus.Accepted;
        batch.currentHolder = msg.sender;

        emit TransferAccepted(batchId, transfer.from, msg.sender);
    }

    /// @notice Cancels a proposed custody transfer.
    /// @param batchId Batch identifier.
    function cancelTransfer(bytes32 batchId) external {
        Batch storage batch = _getBatch(batchId);
        if (batch.status == BatchStatus.None) revert BatchNotFound(batchId);
        CustodyTransfer storage transfer = transfers[batchId];
        if (transfer.status != TransferStatus.Proposed) revert TransferNotProposed(batchId, address(0));
        if (transfer.from != msg.sender) revert NotCurrentHolder(batchId, msg.sender);

        transfer.status = TransferStatus.Cancelled;
        emit TransferCancelled(batchId, msg.sender, transfer.to);
    }

    // ============================================================
    //                        COMMIT-REVEAL CLAIM
    // ============================================================

    /// @notice Commits to a future unit claim.
    /// @dev Commitment must be keccak256(abi.encode(batchId, unitCode, msg.sender)).
    /// Unit codes must be 32 random bytes generated with a cryptographically secure source in the
    /// browser. Low-entropy codes (small integers, sequential values, short strings) can be
    /// brute-forced from the commitment because batchId and msg.sender are public.
    /// @param commitment Commitment hash.
    function commitClaim(bytes32 commitment) external {
        if (commitment == bytes32(0)) revert CommitmentMissing(commitment);
        if (commitmentBlocks[msg.sender][commitment] != 0) revert CommitmentAlreadyUsed(commitment);

        commitmentBlocks[msg.sender][commitment] = block.number;

        emit ClaimCommitted(commitment, msg.sender, block.number);
    }

    /// @notice Reveals and claims a unit after a valid commitment.
    /// @dev Uses OpenZeppelin double-hashed Merkle leaves: keccak256(bytes.concat(keccak256(abi.encode(unitCode)))).
    /// @param batchId Batch identifier.
    /// @param unitCode Unit code being claimed.
    /// @param proof Merkle proof for the unit leaf.
    function revealClaim(bytes32 batchId, bytes32 unitCode, bytes32[] calldata proof) external {
        Batch storage batch = _getActiveBatch(batchId);

        bytes32 commitment = keccak256(abi.encode(batchId, unitCode, msg.sender));
        uint256 commitBlock = commitmentBlocks[msg.sender][commitment];
        if (commitBlock == 0) revert CommitmentMissing(commitment);
        if (block.number <= commitBlock) revert RevealTooEarly(commitment, block.number, commitBlock + 1);

        bytes32 unitLeaf = keccak256(bytes.concat(keccak256(abi.encode(unitCode))));
        if (isUnitClaimed[batchId][unitLeaf]) revert UnitAlreadyClaimed(batchId, unitLeaf);
        if (!MerkleProof.verify(proof, batch.unitsRoot, unitLeaf)) revert InvalidMerkleProof(batchId, unitLeaf);

        delete commitmentBlocks[msg.sender][commitment];

        uint64 claimedAt = uint64(block.timestamp);
        unitClaims[batchId][unitLeaf] = UnitClaim({
            batchId: batchId,
            unitLeaf: unitLeaf,
            claimedBy: msg.sender,
            claimedAt: claimedAt
        });
        isUnitClaimed[batchId][unitLeaf] = true;

        emit UnitClaimed(batchId, unitLeaf, msg.sender, claimedAt);
    }

    // ============================================================
    //                         FLAGS / RECALL
    // ============================================================

    /// @notice Flags a batch as suspicious.
    /// @dev Anyone can flag. Reason text/evidence stay off-chain; only reasonHash is stored/emitted.
    /// The reporter is the submitting address and may be a relayer, so flag counts must be
    /// de-duplicated off-chain (for example by device id and reasonHash).
    /// @param batchId Batch identifier.
    /// @param reasonHash Hash of off-chain flag reason/evidence.
    function flagBatch(bytes32 batchId, bytes32 reasonHash) external {
        Batch storage batch = _getBatch(batchId);
        if (batch.status == BatchStatus.None) revert BatchNotFound(batchId);
        if (reasonHash == bytes32(0)) revert InvalidReasonHash();

        emit BatchFlagged(batchId, msg.sender, reasonHash);
    }

    /// @notice Recalls a batch. Only the original registrant may recall.
    /// @param batchId Batch identifier.
    /// @param reasonHash Hash of off-chain recall reason/evidence.
    function recallBatch(bytes32 batchId, bytes32 reasonHash) external {
        Batch storage batch = _getBatch(batchId);
        if (batch.status == BatchStatus.None) revert BatchNotFound(batchId);
        if (batch.registrant != msg.sender) revert NotRegistrant(batchId, msg.sender);
        if (batch.status == BatchStatus.Recalled) revert BatchNotActive(batchId);
        if (reasonHash == bytes32(0)) revert InvalidReasonHash();

        batch.status = BatchStatus.Recalled;
        emit BatchRecalled(batchId, msg.sender, reasonHash);
    }

    // ============================================================
    //                           VIEWS
    // ============================================================

    function getBatch(bytes32 batchId) external view returns (Batch memory) {
        return batches[batchId];
    }

    function getTransfer(bytes32 batchId) external view returns (CustodyTransfer memory) {
        return transfers[batchId];
    }

    function getUnitClaim(bytes32 batchId, bytes32 unitLeaf) external view returns (UnitClaim memory) {
        return unitClaims[batchId][unitLeaf];
    }

    function getCommitment(address sender, bytes32 commitment) external view returns (uint256 blockNumber) {
        return commitmentBlocks[sender][commitment];
    }

    // ============================================================
    //                         INTERNAL
    // ============================================================

    function _getBatch(bytes32 batchId) internal view returns (Batch storage batch) {
        batch = batches[batchId];
    }

    function _getActiveBatch(bytes32 batchId) internal view returns (Batch storage batch) {
        batch = batches[batchId];
        if (batch.status == BatchStatus.None) revert BatchNotFound(batchId);
        if (batch.status != BatchStatus.Active) revert BatchNotActive(batchId);
        if (batch.expiry != 0 && block.timestamp >= batch.expiry) revert BatchExpired(batchId, batch.expiry);
    }
}
