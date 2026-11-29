# ReleaseRegistry: Contract API

This is the **function list** of our smart contract (`contracts/contracts/ReleaseRegistry.sol`).
These names, inputs, events and errors are fixed. Build your part against them.

- Interface (the source of truth): [`contracts/contracts/IReleaseRegistry.sol`](../contracts/contracts/IReleaseRegistry.sol)
- Fake data with the same shapes: [`shared/mock/registry.mock.json`](../shared/mock/registry.mock.json)

If something here is unclear or you need a change, ask Aicha **before** building on it.

---

## a) The rules

These are final team decisions.

1. The **admin** is the account that deploys the contract.
2. Project ids start at **1**. Id **0** means "no project".
3. Maintainers belong to a project. A maintainer can only act on releases of **their own project**.
4. `publishRelease` creates a release with status **Proposed**.
   The same fingerprint can never be registered twice (`DuplicateFingerprint`).
5. `approveRelease`:
   - the caller must be a maintainer of the same project,
   - the caller must **not** be the person who proposed it (`CannotApproveOwnRelease`),
   - the release must be **Proposed** (`NotProposed`).
6. `revokeRelease`:
   - works on **Proposed** or **Approved** releases,
   - is **final**: you cannot revoke twice (`AlreadyRevoked`),
   - `replacementHash` is the safe version to use instead. `0x000…000` (64 zeros) means "no replacement".
   - If a replacement is given, it must be an **Approved** release of the **same project** (`ReplacementNotApproved`).
7. `checkFile` **never fails**. An unknown fingerprint returns status **None**.
8. `getRelease` on an unknown fingerprint **fails** with `ReleaseNotFound`. (Use `checkFile` if you only want to know whether it exists.)
9. `projectName` on an unknown id **fails** with `ProjectNotFound`.
10. `addMaintainer` for someone who is **already** a maintainer, or `removeMaintainer` for someone who **isn't** one,
    **does nothing**: no event, no error.
11. A fingerprint can never be `0x000…000` (`InvalidFingerprint`).

A release moves like this:

```
publishRelease          approveRelease
   ─────────► Proposed ─────────────► Approved
                 │                       │
                 └────── revokeRelease ──┴──► Revoked  (final)
```

Status numbers: `0 = None`, `1 = Proposed`, `2 = Approved`, `3 = Revoked`.

**Careful:** ethers v6 returns every number from the contract (`status`, `projectId`, `publishedAt`) as a
BigInt, for example `2n`, not `2`. `2n === 2` is `false`! Convert first: `Number(status) === 2`.

---

## b) Functions

| Function | Who can call it | Inputs | What it does | Errors it can throw |
| --- | --- | --- | --- | --- |
| `createProject` | Admin | `name` (text) | Creates a project. Returns the new `projectId` (1, 2, 3…). | `NotAdmin` |
| `addMaintainer` | Admin | `projectId`, `account` (address) | Makes `account` a maintainer of the project. If they already are one: does nothing (no event, no error). | `ProjectNotFound`, `NotAdmin` |
| `removeMaintainer` | Admin | `projectId`, `account` (address) | Removes `account` from the project's maintainers. If they aren't one: does nothing (no event, no error). | `ProjectNotFound`, `NotAdmin` |
| `publishRelease` | Maintainer of that project | `projectId`, `version` (text), `fileHash` (bytes32), `gitCommit` (text), `downloadUrl` (text) | Registers a new release with status Proposed. | `InvalidFingerprint`, `ProjectNotFound`, `NotMaintainer`, `DuplicateFingerprint` |
| `approveRelease` | Another maintainer of the same project | `fileHash` | Changes the release from Proposed to Approved. | `ReleaseNotFound`, `NotMaintainer`, `CannotApproveOwnRelease`, `NotProposed` |
| `revokeRelease` | Maintainer of that project | `fileHash`, `reason` (text), `replacementHash` (bytes32 or zeros) | Marks the release as Revoked, forever. | `ReleaseNotFound`, `NotMaintainer`, `AlreadyRevoked`, `ReplacementNotApproved` |
| `checkFile` | Anyone (free) | `fileHash` | Returns `status`, `projectId`, `version`, `replacementHash`. | None (never fails) |
| `getRelease` | Anyone (free) | `fileHash` | Returns the full `Release` (all fields). | `ReleaseNotFound` |
| `isMaintainer` | Anyone (free) | `projectId`, `account` | Returns `true` or `false`. | None |
| `projectName` | Anyone (free) | `projectId` | Returns the project's name. | `ProjectNotFound` |

"Free" means it is a read-only `view` function: no MetaMask popup, no transaction.

Two extra read-only values, not in the interface: `admin()` (the admin's address) and
`projectCount()` (how many projects exist; ids go from 1 to `projectCount`).

### Error order

When several things are wrong at once, every function reports the **first** problem in this order,
so tests can predict exactly which error comes back:

0. **Is the input valid?** `InvalidFingerprint`
1. **Does the thing exist?** `ProjectNotFound`, `ReleaseNotFound`
2. **Is the caller allowed?** `NotAdmin`, `NotMaintainer`, `CannotApproveOwnRelease`
3. **Is the state right?** `DuplicateFingerprint`, `NotProposed`, `AlreadyRevoked`, `ReplacementNotApproved`

The "Errors" column above lists each function's errors in this order. Example: if the proposer tries to
approve their own release that is already Approved, the error is `CannotApproveOwnRelease` (step 2),
not `NotProposed` (step 3).

The `Release` fields are: `projectId`, `version`, `fileHash`, `gitCommit`, `downloadUrl`, `proposedBy`,
`approvedBy`, `status`, `publishedAt` (Unix time in seconds), `revokeReason`, `replacementHash`.

---

## c) Check page mapping

The Check page calls `checkFile(fingerprint)` and shows:

| Contract status | Show the user | Colour | Extra |
| --- | --- | --- | --- |
| `Approved` (2) | **Genuine** | Green | Show the version. |
| `Revoked` (3) | **Revoked** | Red | If `replacementHash` is not zeros, show the replacement's version (call `checkFile(replacementHash)` to get it). |
| `None` (0) or `Proposed` (1) | **Unknown** | Grey | A Proposed release is not approved yet, so it is **not** safe. |

---

## d) Fingerprint format

**A fingerprint is the file's SHA-256 written as a bytes32 hex string: `"0x"` followed by 64 lowercase hex characters.**

Example: `0x32e294e5b4182db55ac8453180e3f9a3fbd3a223ba45dc170b4e2cee8b461d06`

Browser (Web Crypto), for the website:

```js
const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
const fingerprint = '0x' + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
```

Node, for the CLI:

```js
import { createHash } from 'node:crypto'; import { readFileSync } from 'node:fs'
const fingerprint = '0x' + createHash('sha256').update(readFileSync(filePath)).digest('hex')
```

**Both must give exactly the same string for the same file. If they don't, genuine files will show as Unknown.**

Quick self-test: the demo file `shared/demo-files/etc-club-app-v1.2.txt` (its contents are `demo v1.2`)
must give the example fingerprint above.
`node cli/index.js hash <file>` already prints fingerprints in this format.

---

## e) Events for the History page

Every change to the registry emits an event. The History page reads them in order and shows a timeline.
Every event also has a block number and a timestamp. Show the date.

| Event | When it fires | Fields to display |
| --- | --- | --- |
| `ProjectCreated` | Admin creates a project | `projectId`, `name` |
| `MaintainerAdded` | Admin adds a maintainer | `projectId`, `account` |
| `MaintainerRemoved` | Admin removes a maintainer | `projectId`, `account` |
| `ReleaseProposed` | A maintainer publishes a release | `projectId`, `version`, `fileHash` (shortened), `by` |
| `ReleaseApproved` | A second maintainer approves | `projectId`, `fileHash` (shortened), `by` |
| `ReleaseRevoked` | A maintainer revokes a release | `projectId`, `fileHash` (shortened), `reason`, `replacementHash` (or "none"), `by` |

`ReleaseApproved` and `ReleaseRevoked` don't include the version. Look it up with `checkFile(fileHash)`,
or remember it from the matching `ReleaseProposed` event.

---

## f) Errors (for Sofia)

When the contract rejects an action, MetaMask/ethers gives you the error name.
With ethers v6 you can read it as `err.revert?.name` inside a `catch`.

The messages below live in [`shared/contract-errors.json`](../shared/contract-errors.json), which both the
website and the CLI read, so they always say the same thing. If you change a message, change it in both places.

| Error | When it happens | Suggested message for the user |
| --- | --- | --- |
| `NotAdmin` | Someone who is not the admin tries an admin action | "Only the admin can do this." |
| `ProjectNotFound` | The project id does not exist | "This project does not exist." |
| `NotMaintainer` | The wallet is not a maintainer of this project | "Only a maintainer of this project can do this." |
| `DuplicateFingerprint` | This file was already registered | "This file is already registered." |
| `ReleaseNotFound` | No release has this fingerprint | "No release found for this file." |
| `NotProposed` | Approving a release that is not waiting for approval | "This release is not waiting for approval." |
| `CannotApproveOwnRelease` | The proposer tries to approve their own release | "You can't approve your own release. Another maintainer must approve it." |
| `AlreadyRevoked` | Revoking a release that is already revoked | "This release has already been revoked." |
| `ReplacementNotApproved` | The replacement is not an Approved release of the same project | "The replacement must be an approved release of the same project." |
| `InvalidFingerprint` | Publishing with the fingerprint `0x000…000` | "This isn't a valid file fingerprint." |

---

## g) Who uses what

| Person | Uses |
| --- | --- |
| **Sofia** (web) | Admin functions (`createProject`, `addMaintainer`, `removeMaintainer`) on the Admin page; maintainer functions (`publishRelease`, `approveRelease`, `revokeRelease`) on the Maintainer page; `checkFile` on the Check page; the errors table for messages. |
| **Noor and Amani** (tests + History) | Every rule in section a) gets at least one test. The events table for the History page. |
| **Aicha** (contract + CLI) | Writes the contract. In the CLI: `checkFile` and `getRelease` for `rir verify`, `publishRelease` for `rir publish`, `approveRelease` for `rir approve`, `revokeRelease` for `rir revoke`. |

---

## Mock data (demo mode)

[`shared/mock/registry.mock.json`](../shared/mock/registry.mock.json) contains fake data with the same shapes as the interface:

- 1 project: id 1, "ETC Club App". Admin = Hardhat account #0. Maintainers = Hardhat accounts #1 and #2.
- 3 releases: **v1.1 Revoked** ("Security bug", replaced by v1.2), **v1.2 Approved**, **v1.3 Proposed**.
- Fingerprints are the real SHA-256 of the demo files in [`shared/demo-files`](../shared/demo-files/README.md)
  (`etc-club-app-v1.1.txt`, `v1.2`, `v1.3`, plus a tampered v1.2 that is never registered), listed under `demoFiles`.
- An `events` array in time order that tells that story (for the History page).
- `status` is a number. Use `statusNames[status]` to get the name.

In the website you can load it with:

```js
import mock from '../../shared/mock/registry.mock.json'
```

The website uses it only in demo mode (`?demo=1`); otherwise it reads the deployed contract. The shapes are the same.
