// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title LostLinkRegistry
 * @notice Decentralized, tamper-resistant item ownership and recovery status registry for LostLink.
 * @dev Intentionally stores NO personally identifiable information (PII) on-chain.
 *      Only cryptographic item hashes (keccak256 of canonical non-PII metadata + salt),
 *      wallet addresses, timestamps, and recovery status enums are recorded.
 */
contract LostLinkRegistry {
    enum ItemStatus {
        Registered,
        Lost,
        Found,
        RecoveryPending,
        Recovered
    }

    struct ItemRecord {
        bytes32 itemId;           // Unique on-chain identifier
        bytes32 itemHash;         // SHA-256 / Keccak-256 hash of canonical item metadata (no PII)
        address owner;            // Wallet address of the registered owner
        address finder;           // Optional wallet address of verified finder during recovery
        ItemStatus status;        // Current lifecycle status
        uint256 registeredAt;     // Block timestamp when registered
        uint256 updatedAt;        // Block timestamp of last status update
        bool exists;              // Existence flag
    }

    address public contractOwner;
    bool public paused;
    uint256 public totalItems;

    mapping(bytes32 => ItemRecord) private items;
    mapping(bytes32 => bool) private registeredHashes;
    mapping(address => bytes32[]) private ownerItems;

    // Custom errors for gas efficiency and clear diagnostics
    error NotContractOwner();
    error NotItemOwner();
    error ContractPaused();
    error ZeroAddress();
    error InvalidItemHash();
    error ItemAlreadyExists(bytes32 itemId);
    error HashAlreadyRegistered(bytes32 itemHash);
    error ItemNotFound(bytes32 itemId);
    error InvalidStatusTransition(ItemStatus current, ItemStatus next);
    error ItemAlreadyRecovered(bytes32 itemId);

    // Events
    event ItemRegistered(
        bytes32 indexed itemId,
        bytes32 indexed itemHash,
        address indexed owner,
        ItemStatus status,
        uint256 timestamp
    );

    event ItemStatusUpdated(
        bytes32 indexed itemId,
        ItemStatus previousStatus,
        ItemStatus newStatus,
        address indexed updatedBy,
        address finder,
        uint256 timestamp
    );

    event ItemOwnershipTransferred(
        bytes32 indexed itemId,
        address indexed previousOwner,
        address indexed newOwner,
        uint256 timestamp
    );

    event ContractPausedStateChanged(bool isPaused, address indexed by);
    event ContractOwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    modifier onlyContractOwner() {
        if (msg.sender != contractOwner) revert NotContractOwner();
        _;
    }

    modifier whenNotPaused() {
        if (paused) revert ContractPaused();
        _;
    }

    modifier onlyExistingItem(bytes32 itemId) {
        if (!items[itemId].exists) revert ItemNotFound(itemId);
        _;
    }

    modifier onlyItemOwner(bytes32 itemId) {
        if (!items[itemId].exists) revert ItemNotFound(itemId);
        if (items[itemId].owner != msg.sender) revert NotItemOwner();
        _;
    }

    constructor() {
        contractOwner = msg.sender;
        emit ContractOwnershipTransferred(address(0), msg.sender);
    }

    /**
     * @notice Generates a deterministic unique bytes32 item ID from owner, itemHash, and salt.
     * @param owner Wallet address of the item owner
     * @param itemHash Cryptographic hash of the item metadata
     * @param clientRefHash Optional hash of the off-chain reference ID (e.g. keccak256("LL-ABC123"))
     */
    function computeItemId(
        address owner,
        bytes32 itemHash,
        bytes32 clientRefHash
    ) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(owner, itemHash, clientRefHash));
    }

    /**
     * @notice Register a new item on-chain. Prevents duplicate item hashes and duplicate item IDs.
     * @param itemHash Cryptographic hash of item metadata (must be non-zero)
     * @param clientRefHash Hash of the platform reference ID (e.g. keccak256("LL-2026-0001"))
     * @param initialStatus Must be Registered, Lost, or Found
     * @return itemId The unique generated on-chain item ID
     */
    function registerItem(
        bytes32 itemHash,
        bytes32 clientRefHash,
        ItemStatus initialStatus
    ) external whenNotPaused returns (bytes32 itemId) {
        if (itemHash == bytes32(0)) revert InvalidItemHash();
        if (registeredHashes[itemHash]) revert HashAlreadyRegistered(itemHash);
        if (
            initialStatus != ItemStatus.Registered &&
            initialStatus != ItemStatus.Lost &&
            initialStatus != ItemStatus.Found
        ) {
            revert InvalidStatusTransition(ItemStatus.Registered, initialStatus);
        }

        itemId = computeItemId(msg.sender, itemHash, clientRefHash);
        if (items[itemId].exists) revert ItemAlreadyExists(itemId);

        uint256 nowTs = block.timestamp;
        items[itemId] = ItemRecord({
            itemId: itemId,
            itemHash: itemHash,
            owner: msg.sender,
            finder: address(0),
            status: initialStatus,
            registeredAt: nowTs,
            updatedAt: nowTs,
            exists: true
        });

        registeredHashes[itemHash] = true;
        ownerItems[msg.sender].push(itemId);
        unchecked {
            totalItems += 1;
        }

        emit ItemRegistered(itemId, itemHash, msg.sender, initialStatus, nowTs);
        return itemId;
    }

    /**
     * @notice Update the recovery status of an item. Only the item owner may update it.
     * @param itemId Unique on-chain item ID
     * @param newStatus Target ItemStatus
     * @param finderAddress Optional finder wallet address (set when pending recovery or recovered)
     */
    function updateRecoveryStatus(
        bytes32 itemId,
        ItemStatus newStatus,
        address finderAddress
    ) external whenNotPaused onlyItemOwner(itemId) {
        ItemRecord storage record = items[itemId];
        ItemStatus currentStatus = record.status;

        if (currentStatus == ItemStatus.Recovered && newStatus != ItemStatus.Registered) {
            // Once recovered, allow re-registering as active or prevent arbitrary rollback to Pending/Lost without explicit reset
            if (newStatus != ItemStatus.Lost) {
                revert ItemAlreadyRecovered(itemId);
            }
        }

        record.status = newStatus;
        if (finderAddress != address(0)) {
            record.finder = finderAddress;
        } else if (newStatus == ItemStatus.Registered || newStatus == ItemStatus.Lost) {
            record.finder = address(0);
        }
        record.updatedAt = block.timestamp;

        emit ItemStatusUpdated(
            itemId,
            currentStatus,
            newStatus,
            msg.sender,
            record.finder,
            block.timestamp
        );
    }

    /**
     * @notice Transfer item ownership record to a new wallet address (e.g. gifting/selling an item).
     * @param itemId Unique on-chain item ID
     * @param newOwner Recipient wallet address
     */
    function transferItemOwnership(
        bytes32 itemId,
        address newOwner
    ) external whenNotPaused onlyItemOwner(itemId) {
        if (newOwner == address(0)) revert ZeroAddress();

        ItemRecord storage record = items[itemId];
        address previousOwner = record.owner;
        record.owner = newOwner;
        record.updatedAt = block.timestamp;

        ownerItems[newOwner].push(itemId);

        emit ItemOwnershipTransferred(itemId, previousOwner, newOwner, block.timestamp);
    }

    /**
     * @notice Verify whether an item exists and whether a supplied itemHash matches the on-chain hash.
     * @param itemId Unique on-chain item ID
     * @param expectedHash Hash to check against stored itemHash
     */
    function verifyItem(
        bytes32 itemId,
        bytes32 expectedHash
    )
        external
        view
        returns (
            bool exists,
            bool hashMatches,
            address owner,
            ItemStatus status,
            uint256 registeredAt,
            uint256 updatedAt
        )
    {
        ItemRecord storage record = items[itemId];
        if (!record.exists) {
            return (false, false, address(0), ItemStatus.Registered, 0, 0);
        }
        return (
            true,
            record.itemHash == expectedHash,
            record.owner,
            record.status,
            record.registeredAt,
            record.updatedAt
        );
    }

    /**
     * @notice Verify if a given wallet address is the registered owner of an item.
     */
    function verifyOwnership(bytes32 itemId, address claimedOwner) external view returns (bool) {
        if (!items[itemId].exists) return false;
        return items[itemId].owner == claimedOwner;
    }

    /**
     * @notice Fetch complete on-chain item record.
     */
    function getItem(bytes32 itemId) external view onlyExistingItem(itemId) returns (ItemRecord memory) {
        return items[itemId];
    }

    /**
     * @notice Check if an item hash has already been registered on-chain.
     */
    function isHashRegistered(bytes32 itemHash) external view returns (bool) {
        return registeredHashes[itemHash];
    }

    /**
     * @notice Get all item IDs historically registered or transferred to a wallet.
     */
    function getItemsByOwner(address owner) external view returns (bytes32[] memory) {
        return ownerItems[owner];
    }

    /**
     * @notice Pause or unpause state-mutating operations in case of emergency.
     */
    function setPaused(bool _paused) external onlyContractOwner {
        paused = _paused;
        emit ContractPausedStateChanged(_paused, msg.sender);
    }

    /**
     * @notice Transfer contract administration to another wallet.
     */
    function transferContractOwnership(address newContractOwner) external onlyContractOwner {
        if (newContractOwner == address(0)) revert ZeroAddress();
        address prev = contractOwner;
        contractOwner = newContractOwner;
        emit ContractOwnershipTransferred(prev, newContractOwner);
    }
}
