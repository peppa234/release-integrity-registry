// SPDX-License-Identifier: MIT
pragma solidity ^0.8.34;

import {IReleaseRegistry} from "./IReleaseRegistry.sol";

/// @title Release Integrity Registry
/// @notice A public, tamper-proof list of software release fingerprints (SHA-256).
///         Maintainers publish the fingerprint of each release, a second maintainer
///         approves it, and anyone can check a downloaded file against the list for free.
/// @dev The function list, events and errors come from IReleaseRegistry (see docs/CONTRACT_API.md).
///      Every state-changing function follows the same pattern:
///        1. checks, in a fixed order: is the input valid? does the thing exist? is the caller allowed?
///           is the state right?
///        2. state changes
///        3. the event
///      The contract never holds money: no payable functions, no receive/fallback.
contract ReleaseRegistry is IReleaseRegistry {
    // ---------------------------------------------------------------------
    // State
    // ---------------------------------------------------------------------

    /// @notice The admin: the account that deployed the contract. Creates projects and chooses maintainers.
    /// @dev `immutable`: set once in the constructor and can never change afterwards.
    address public immutable admin;

    /// @notice How many projects exist. Project ids go from 1 to projectCount (0 means "no project").
    uint256 public projectCount;

    /// @dev What we store per project. `exists` tells a real project apart from an empty mapping slot.
    struct Project {
        string name;
        bool exists;
    }

    /// @dev projectId => project.
    mapping(uint256 => Project) private _projects;

    /// @dev projectId => account => is this account a maintainer of this project?
    mapping(uint256 => mapping(address => bool)) private _maintainers;

    /// @dev fileHash (SHA-256 fingerprint) => release. A release exists when its status is not None.
    mapping(bytes32 => Release) private _releases;

    // ---------------------------------------------------------------------
    // Constructor
    // ---------------------------------------------------------------------

    /// @notice Whoever deploys the contract becomes the admin (rule 1).
    constructor() {
        admin = msg.sender;
    }

    // ---------------------------------------------------------------------
    // Admin functions
    // ---------------------------------------------------------------------

    /// @notice Creates a new project and returns its id. Ids start at 1 (rule 2). Admin only.
    /// @dev Reverts with NotAdmin if the caller is not the admin.
    function createProject(string calldata name) external returns (uint256 projectId) {
        // 2) is the caller allowed?
        if (msg.sender != admin) revert NotAdmin();

        // State: the counter starts at 0, so the first project gets id 1.
        projectId = ++projectCount;
        _projects[projectId] = Project({name: name, exists: true});

        emit ProjectCreated(projectId, name);
    }

    /// @notice Makes `account` a maintainer of project `projectId`. Admin only.
    /// @dev If `account` is already a maintainer, nothing happens: no event, no error (rule 10).
    function addMaintainer(uint256 projectId, address account) external {
        // 1) does the project exist?   2) is the caller allowed?
        if (!_projects[projectId].exists) revert ProjectNotFound(projectId);
        if (msg.sender != admin) revert NotAdmin();

        // Already a maintainer: nothing to change.
        if (_maintainers[projectId][account]) return;

        _maintainers[projectId][account] = true;
        emit MaintainerAdded(projectId, account);
    }

    /// @notice Removes `account` from the maintainers of project `projectId`. Admin only.
    /// @dev If `account` is not a maintainer, nothing happens: no event, no error (rule 10).
    ///      Releases they already proposed or approved stay as they are.
    function removeMaintainer(uint256 projectId, address account) external {
        // 1) does the project exist?   2) is the caller allowed?
        if (!_projects[projectId].exists) revert ProjectNotFound(projectId);
        if (msg.sender != admin) revert NotAdmin();

        // Not a maintainer: nothing to change.
        if (!_maintainers[projectId][account]) return;

        _maintainers[projectId][account] = false;
        emit MaintainerRemoved(projectId, account);
    }

    // ---------------------------------------------------------------------
    // Maintainer functions
    // ---------------------------------------------------------------------

    /// @notice Registers a release fingerprint for a project, with status Proposed (rule 4).
    ///         It is not trusted yet: a second maintainer must approve it.
    /// @param projectId The project the release belongs to.
    /// @param version The version text, e.g. "v1.2".
    /// @param fileHash The SHA-256 fingerprint of the release file ("0x" + 64 hex characters).
    /// @param gitCommit The git commit the release was built from.
    /// @param downloadUrl The official download link.
    /// @dev Reverts with InvalidFingerprint for 0x000…000: that value means "no replacement"
    ///      in revokeRelease, so it must never be a real release.
    function publishRelease(
        uint256 projectId,
        string calldata version,
        bytes32 fileHash,
        string calldata gitCommit,
        string calldata downloadUrl
    ) external {
        // 0) is the input valid? The all-zeros value is not a fingerprint.
        if (fileHash == bytes32(0)) revert InvalidFingerprint();
        // 1) does the project exist?
        if (!_projects[projectId].exists) revert ProjectNotFound(projectId);
        // 2) is the caller a maintainer of this project? (rule 3)
        if (!_maintainers[projectId][msg.sender]) revert NotMaintainer(projectId, msg.sender);
        // 3) is the state right? The same fingerprint can never be registered twice (rule 4).
        if (_releases[fileHash].status != Status.None) revert DuplicateFingerprint(fileHash);

        _releases[fileHash] = Release({
            projectId: projectId,
            version: version,
            fileHash: fileHash,
            gitCommit: gitCommit,
            downloadUrl: downloadUrl,
            proposedBy: msg.sender,
            approvedBy: address(0),
            status: Status.Proposed,
            publishedAt: uint64(block.timestamp),
            revokeReason: "",
            replacementHash: bytes32(0)
        });

        emit ReleaseProposed(projectId, fileHash, version, msg.sender);
    }

    /// @notice Approves a Proposed release. This is the TWO-PERSON APPROVAL: the approver must be
    ///         a different maintainer of the same project than the one who proposed it (rule 5).
    ///         Only after this does the release check as Genuine.
    function approveRelease(bytes32 fileHash) external {
        Release storage release = _releases[fileHash];

        // 1) does the release exist?
        if (release.status == Status.None) revert ReleaseNotFound(fileHash);
        // 2) is the caller allowed? A maintainer of the release's project, and not the proposer.
        if (!_maintainers[release.projectId][msg.sender]) {
            revert NotMaintainer(release.projectId, msg.sender);
        }
        if (msg.sender == release.proposedBy) revert CannotApproveOwnRelease();
        // 3) is the state right? Only a release waiting for approval can be approved.
        if (release.status != Status.Proposed) revert NotProposed(fileHash);

        release.approvedBy = msg.sender;
        release.status = Status.Approved;

        emit ReleaseApproved(release.projectId, fileHash, msg.sender);
    }

    /// @notice Revokes a Proposed or Approved release. This is the REVOCATION ADVISORY: everyone who
    ///         checks this file is told it is dangerous, why, and which safe version to use instead.
    ///         Revoking is final (rule 6).
    /// @param fileHash The fingerprint of the release to revoke.
    /// @param reason Why it is revoked, shown publicly (e.g. "Security bug").
    /// @param replacementHash The fingerprint of the safe version, or bytes32(0) for "no replacement".
    ///        If given, it must be an Approved release of the same project, other than this one.
    function revokeRelease(bytes32 fileHash, string calldata reason, bytes32 replacementHash) external {
        Release storage release = _releases[fileHash];

        // 1) does the release exist?
        if (release.status == Status.None) revert ReleaseNotFound(fileHash);
        // 2) is the caller a maintainer of the release's project?
        if (!_maintainers[release.projectId][msg.sender]) {
            revert NotMaintainer(release.projectId, msg.sender);
        }
        // 3) is the state right? Revoking is final, so it can only happen once.
        if (release.status == Status.Revoked) revert AlreadyRevoked(fileHash);
        //    A replacement must be safe: Approved, same project, and not the release being revoked.
        if (replacementHash != bytes32(0)) {
            Release storage replacement = _releases[replacementHash];
            if (
                replacementHash == fileHash ||
                replacement.status != Status.Approved ||
                replacement.projectId != release.projectId
            ) {
                revert ReplacementNotApproved(replacementHash);
            }
        }

        release.status = Status.Revoked;
        release.revokeReason = reason;
        release.replacementHash = replacementHash;

        emit ReleaseRevoked(release.projectId, fileHash, reason, replacementHash, msg.sender);
    }

    // ---------------------------------------------------------------------
    // Read-only functions (free, anyone can call them)
    // ---------------------------------------------------------------------

    /// @notice Quick check used by the website and the CLI. Never reverts (rule 7):
    ///         an unknown fingerprint returns (None, 0, "", 0x0).
    function checkFile(bytes32 fileHash)
        external
        view
        returns (Status status, uint256 projectId, string memory version, bytes32 replacementHash)
    {
        // An unknown fingerprint reads an empty slot, which is exactly (None, 0, "", 0x0).
        Release storage release = _releases[fileHash];
        return (release.status, release.projectId, release.version, release.replacementHash);
    }

    /// @notice Returns everything stored about a release.
    /// @dev Reverts with ReleaseNotFound for an unknown fingerprint (rule 8). Use checkFile to test existence.
    function getRelease(bytes32 fileHash) external view returns (Release memory) {
        Release storage release = _releases[fileHash];
        if (release.status == Status.None) revert ReleaseNotFound(fileHash);
        return release;
    }

    /// @notice True if `account` is a maintainer of project `projectId`. False for unknown projects.
    function isMaintainer(uint256 projectId, address account) external view returns (bool) {
        return _maintainers[projectId][account];
    }

    /// @notice Returns the name of a project.
    /// @dev Reverts with ProjectNotFound for an unknown id (rule 9).
    function projectName(uint256 projectId) external view returns (string memory) {
        Project storage project = _projects[projectId];
        if (!project.exists) revert ProjectNotFound(projectId);
        return project.name;
    }
}
