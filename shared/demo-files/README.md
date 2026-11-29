# Demo files

The "release files" of the demo story. Each one is a tiny text file, so its SHA-256
fingerprint is easy to check by hand.

| File | Contents | After `npm run seed:local` | Check page / `rir verify` says |
| --- | --- | --- | --- |
| `etc-club-app-v1.1.txt` | `demo v1.1` | Revoked ("Security bug", replaced by v1.2) | **Revoked** |
| `etc-club-app-v1.2.txt` | `demo v1.2` | Approved | **Genuine** |
| `etc-club-app-v1.3.txt` | `demo v1.3` | Proposed (not approved yet) | **Unknown** |
| `etc-club-app-v1.2-tampered.txt` | `demo v1.2 (tampered)` | never registered | **Unknown** |

The fingerprints are listed once, in `shared/mock/registry.mock.json` (`demoFiles`).
Everything else reads them from there or computes them from these files:
the seed, smoke and attack scripts, the tests, and the website's demo buttons.

**Don't edit these files**, not even to add a newline at the end: one changed byte gives a
different fingerprint. `contracts/test/demoFiles.test.ts` fails if a file and its
fingerprint stop matching, and `.gitattributes` stops git from changing their line endings.

For the demo video: drag `etc-club-app-v1.2.txt` and then `etc-club-app-v1.2-tampered.txt`
onto the Check page, or run `npm run attack:local` in `contracts/`.
