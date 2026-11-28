// SPDX-License-Identifier: MIT
pragma solidity ^0.8.34;

/// @title Release Integrity Registry: public interface
/// @notice The function list the whole team builds against. See docs/CONTRACT_API.md.
interface IReleaseRegistry {
    /// @notice Lifecycle of a release. None = fingerprint never registered.
    enum Status { None, Proposed, Approved, Revoked }

    /// @notice Everything stored about one release, looked up by its file fingerprint.
    struct Release {
        uint256 projectId;
        string  version;
        bytes32 fileHash;
        string  gitCommit;
        string  downloadUrl;
        address proposedBy;
        address approvedBy;
        Status  status;
        uint64  publishedAt;
        string  revokeReason;
        bytes32 replacementHash;
    }

    // Admin

    /// @notice Creates a new project and returns its id (ids start at 1). Admin only.
    function createProject(string calldata name) external returns (uint256 projectId);

    /// @notice Gives `account` the maintainer role for project `projectId`. Admin only.
    function addMaintainer(uint256 projectId, address account) external;

    /// @notice Removes the maintainer role of `account` for project `projectId`. Admin only.
    function removeMaintainer(uint256 projectId, address account) external;

    // Maintainer of that project

    /// @notice Registers a new release fingerprint with status Proposed. Maintainer of the project only.
    function publishRelease(uint256 projectId, string calldata version, bytes32 fileHash,
                            string calldata gitCommit, string calldata downloadUrl) external;

    /// @notice Approves a Proposed release. Must be a different maintainer of the same project.
    function approveRelease(bytes32 fileHash) external;

    /// @notice Revokes a Proposed or Approved release (final). `replacementHash` = 0 means no replacement.
    function revokeRelease(bytes32 fileHash, string calldata reason, bytes32 replacementHash) external;

    // Anyone (read-only, free)

    /// @notice Quick status check used by the Check page and the CLI. Never reverts; unknown = Status.None.
    function checkFile(bytes32 fileHash) external view
        returns (Status status, uint256 projectId, string memory version, bytes32 replacementHash);

    /// @notice Returns the full stored release for a fingerprint.
    function getRelease(bytes32 fileHash) external view returns (Release memory);

    /// @notice True if `account` is a maintainer of project `projectId`.
    function isMaintainer(uint256 projectId, address account) external view returns (bool);

    /// @notice Returns the name of project `projectId`.
    function projectName(uint256 projectId) external view returns (string memory);

    // Events (used by the History page)

    /// @notice A project was created by the admin.
    event ProjectCreated(uint256 indexed projectId, string name);

    /// @notice An account became a maintainer of a project.
    event MaintainerAdded(uint256 indexed projectId, address indexed account);

    /// @notice An account stopped being a maintainer of a project.
    event MaintainerRemoved(uint256 indexed projectId, address indexed account);

    /// @notice A maintainer published a new release (status Proposed).
    event ReleaseProposed(uint256 indexed projectId, bytes32 indexed fileHash, string version, address indexed by);

    /// @notice A second maintainer approved a release (status Approved).
    event ReleaseApproved(uint256 indexed projectId, bytes32 indexed fileHash, address indexed by);

    /// @notice A maintainer revoked a release (status Revoked).
    event ReleaseRevoked(uint256 indexed projectId, bytes32 indexed fileHash, string reason,
                         bytes32 replacementHash, address indexed by);

    // Errors

    /// @notice Caller is not the admin (the deployer).
    error NotAdmin();

    /// @notice No project exists with this id.
    error ProjectNotFound(uint256 projectId);

    /// @notice `account` is not a maintainer of project `projectId`.
    error NotMaintainer(uint256 projectId, address account);

    /// @notice This fingerprint is already registered (each fingerprint can be registered only once).
    error DuplicateFingerprint(bytes32 fileHash);

    /// @notice No release is registered with this fingerprint.
    error ReleaseNotFound(bytes32 fileHash);

    /// @notice The release is not in status Proposed, so it cannot be approved.
    error NotProposed(bytes32 fileHash);

    /// @notice The maintainer who proposed a release cannot also approve it.
    error CannotApproveOwnRelease();

    /// @notice The release is already revoked (revocation is final).
    error AlreadyRevoked(bytes32 fileHash);

    /// @notice The replacement must be an Approved release of the same project.
    error ReplacementNotApproved(bytes32 replacementHash);

    /// @notice The fingerprint is 0x000…000, which is not a real file fingerprint
    ///         (it means "no replacement" in revokeRelease).
    error InvalidFingerprint();
}
