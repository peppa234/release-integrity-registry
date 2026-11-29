# cli/

Terminal tool `rir` (Node.js, ES modules). Owner: Aicha.

```bash
node index.js help
node index.js hash <file>                    # prints the file's SHA-256 fingerprint
node index.js verify <file>                  # Genuine / Revoked / Unknown, from the contract
node index.js publish <file> --version <v>   # not implemented yet
```

Optional: run `npm link` once in this folder, then you can type `rir hash <file>` from anywhere.

## `rir verify <file>`

Hashes the file on your computer (the file never leaves it) and asks the contract with
`checkFile`. It is free: no wallet and no transaction.

Needs the local blockchain: `npm run node`, then `npm run deploy:local` (and `npm run seed:local`
for the demo data) in `contracts/`.

```bash
$ node index.js verify ../shared/demo-files/etc-club-app-v1.2.txt
Fingerprint: 0x32e294e5…1d06
GENUINE: ETC Club App v1.2

$ node index.js verify ../shared/demo-files/etc-club-app-v1.1.txt
Fingerprint: 0x7392df13…5f64
REVOKED: ETC Club App v1.1. Reason: Security bug
Use v1.2 instead.

$ node index.js verify ../shared/demo-files/etc-club-app-v1.2-tampered.txt
Fingerprint: 0xec8bb6c2…6926
UNKNOWN: this file is not an approved release. Don't install it.
```

| Contract status | Result | Exit code |
| --- | --- | --- |
| Approved | GENUINE | `0` |
| Revoked | REVOKED, with the reason and the safe version | `2` |
| None (never published) or Proposed (not approved yet) | UNKNOWN | `3` |
| Error (missing file, node not running, contract not deployed) | message | `1` |

The exit code lets other programs use the answer, e.g. install a file only if `rir verify` returns `0`.

## Layout

| File | What it does |
| --- | --- |
| `index.js` | Reads the command line and calls the command |
| `commands/verify.js` | `rir verify` |
| `lib/fingerprint.js` | SHA-256 of a file, as `0x` + 64 hex (same format as the contract) |
| `lib/registry.js` | Connects to the deployed contract (read-only), with clear errors when the node or contract is missing |
