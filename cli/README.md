# cli/

Terminal tool `rir` (Node.js, ES modules). Owner: Aicha.

```bash
node index.js help
node index.js hash <file>                    # prints the file's SHA-256 fingerprint
node index.js verify <file>                  # Genuine / Revoked / Unknown, from the contract
node index.js publish <file> --version <v> --account <n>   # registers the file as a Proposed release
node index.js approve <file> --account <n>                  # a second maintainer approves it
node index.js revoke <file> --reason "<text>" [--replacement <safe file>] --account <n>   # marks it dangerous, forever
```

Optional: run `npm link` once in this folder, then you can type `rir hash <file>` from anywhere.

## `rir verify <file>`

Hashes the file on your computer (the file never leaves it) and asks the contract with
`checkFile`. It is free: no wallet and no transaction.

Needs the local blockchain: `npm run node`, then `npm run deploy:local` (and `npm run seed:local`
for the demo data) in `contracts/`.

```bash
$ node index.js verify ../shared/demo-files/etc-club-app-v1.2.txt
Fingerprint: 0x32e294e5b4182db55ac8453180e3f9a3fbd3a223ba45dc170b4e2cee8b461d06
GENUINE: ETC Club App v1.2
Approved by: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
Git commit:  8e41b7d

$ node index.js verify ../shared/demo-files/etc-club-app-v1.1.txt
Fingerprint: 0x7392df13eefe4c3983cd322bea1b3c12b22a93f086c4a6303c060bfd15495f64
REVOKED: ETC Club App v1.1. Reason: Security bug
Use v1.2 instead: https://example.com/etc-club-app/v1.2.zip

$ node index.js verify ../shared/demo-files/etc-club-app-v1.2-tampered.txt
Fingerprint: 0xec8bb6c22de38d40c4362c34b09ef2a9e0e871a24fa59259075e91214f896926
UNKNOWN: this file is not an approved release. Don't install it.
```

- The fingerprint is printed in full, so you can paste it into the website's Check page.
- GENUINE shows **who approved it** (the second maintainer) and the **git commit** it was built from.
- REVOKED shows the reason ("(none given)" if empty) and the safe version **with its download link**.
  If that replacement was revoked later too, it says so instead of recommending it.
- In a terminal the result word is coloured: GENUINE green, REVOKED red, UNKNOWN yellow.
  Piped into a file or another program, the output stays plain text (`NO_COLOR=1` also turns colours off).

| Contract status | Result | Exit code |
| --- | --- | --- |
| Approved | GENUINE | `0` |
| Revoked | REVOKED, with the reason and the safe version | `2` |
| None (never published) or Proposed (not approved yet) | UNKNOWN | `3` |
| Error (missing file, node not running, contract not deployed) | message | `1` |

The exit code lets other programs use the answer, e.g. install a file only if `rir verify` returns `0`.

## `rir publish <file> --version <v> --account <n>`

Registers the file's fingerprint as a new release with status **Proposed** (a transaction).
Only a maintainer of the project can do it, and another maintainer must then approve it
(with `rir approve` or on the website's Maintainer page) before `rir verify` says GENUINE: that's the two-person approval.

```bash
$ node index.js publish build/etc-club-app-v1.4.zip --version v1.4 --account 1 --commit 9a8b7c6 --url https://example.com/etc-club-app/v1.4.zip
Fingerprint: 0x5c1f0a2e…9b3d
Publishing ETC Club App v1.4 as 0x70997970…79C8…
Transaction 0xd4d333b2…6c69 sent, waiting for its block…
✓ Published in block #11. Status: Proposed.
Another maintainer of ETC Club App must approve it before `rir verify` says GENUINE.
```

| Option | Meaning |
| --- | --- |
| `--version <v>` | Required. The version text, e.g. `v1.4` |
| `--account <n>` | Sign as Hardhat account #n of the local node (`npm run node` prints them; #1 and #2 are the demo maintainers) |
| `RIR_PRIVATE_KEY` | Instead of `--account`: environment variable with the signer's private key. If both are set, `--account` wins and the CLI prints a note saying the key is ignored. |
| `--project <id>` | Project id, default `1` |
| `--commit <sha>` | Git commit the file was built from (optional) |
| `--url <link>` | Official download link (optional) |

When the contract says no, nothing is sent and the CLI prints the same message as the website
(from `shared/contract-errors.json`), e.g. `Error: This file is already registered. (DuplicateFingerprint)`
or `Error: Only a maintainer of this project can do this. (NotMaintainer)`. Exit code `0` = published, `1` = error.

## `rir approve <file> --account <n>`

A second maintainer approves a Proposed release (a transaction). This is the other half of the
two-person approval: the approver must be a maintainer of the same project and **not** the one
who published it. After that, `rir verify` says GENUINE.

```bash
$ node index.js approve etc-club-app-v1.4.txt --account 2
Fingerprint: 0x3b50c16b…e336
Approving ETC Club App v1.4 as 0x3C44CdDd…93BC…
Transaction 0x1a2b3c4d…9f8e sent, waiting for its block…
✓ Approved in block #12. `rir verify` now says GENUINE.
```

Signs with `--account <n>` or `RIR_PRIVATE_KEY`, like `publish`. When the contract says no, nothing is sent:

| Error | When |
| --- | --- |
| `No release found for this file. (ReleaseNotFound)` | The file was never published |
| `Only a maintainer of this project can do this. (NotMaintainer)` | The account is not a maintainer of the release's project |
| `You can't approve your own release. Another maintainer must approve it. (CannotApproveOwnRelease)` | The account published it |
| `This release is not waiting for approval. (NotProposed)` | Already approved, or revoked |

## `rir revoke <file> --reason "<text>" [--replacement <safe file>] --account <n>`

Marks a release as dangerous (a transaction). This is the revocation advisory: anyone who checks
the file is told it is dangerous, why, and which safe version to use instead. **It is final.**
Works on Proposed and Approved releases.

The replacement is given as a **file**: the CLI hashes it like the release file. Without
`--replacement`, the release is revoked with no safe version to suggest.

```bash
$ node index.js revoke etc-club-app-v1.2.txt --reason "Security bug" --replacement etc-club-app-v1.4.txt --account 1
Fingerprint: 0x32e294e5…1d06
Replacement: 0x3b50c16b…e336
Revoking ETC Club App v1.2 as 0x70997970…79C8…
Transaction 0x7c1d2e3f…4a5b sent, waiting for its block…
✓ Revoked in block #14. `rir verify` now says REVOKED and points to the replacement.

$ node index.js verify etc-club-app-v1.2.txt
Fingerprint: 0x32e294e5b4182db55ac8453180e3f9a3fbd3a223ba45dc170b4e2cee8b461d06
REVOKED: ETC Club App v1.2. Reason: Security bug
Use v1.4 instead.
```

Signs with `--account <n>` or `RIR_PRIVATE_KEY`, like `publish`. When the contract says no, nothing is sent:

| Error | When |
| --- | --- |
| `No release found for this file. (ReleaseNotFound)` | The file was never published |
| `Only a maintainer of this project can do this. (NotMaintainer)` | The account is not a maintainer of the release's project |
| `This release has already been revoked. (AlreadyRevoked)` | Revoking is final: it can only happen once |
| `The replacement must be an approved release of the same project. (ReplacementNotApproved)` | The replacement is not Approved, is from another project, or is the file itself |

## Layout

| File | What it does |
| --- | --- |
| `index.js` | Reads the command line and calls the command |
| `commands/verify.js` | `rir verify` |
| `commands/publish.js` | `rir publish` |
| `commands/approve.js` | `rir approve` |
| `commands/revoke.js` | `rir revoke` |
| `lib/fingerprint.js` | SHA-256 of a file, as `0x` + 64 hex (same format as the contract) |
| `lib/registry.js` | Connects to the deployed contract (read-only, or signing as an account), with clear errors when the node or contract is missing; shared helpers for transactions (who signs, contract error messages, send and wait) |
| `lib/format.js` | How hashes (`0x32e294e5…1d06`) and versions (`v1.2`) are printed |
