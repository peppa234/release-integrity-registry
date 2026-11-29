# cli/

Terminal tool `rir` (Node.js, ES modules). Owner: Aicha.

```bash
node index.js help
node index.js hash <file>                    # works now: prints the file's SHA-256
node index.js verify <file>                  # Genuine / Revoked / Unknown (exit code 0 / 2 / 3)
node index.js publish <file> --version <v> --account 1   # publish as Hardhat account #1
```

`verify` and `publish` need the local node running and the contract deployed (see the main README).
`publish` takes `--project <id>` (default 1), `--commit <sha>`, `--url <link>`, and signs with
`--account <n>` (a local Hardhat account) or the key in `RIR_PRIVATE_KEY`.

Optional: run `npm link` once in this folder, then you can type `rir hash <file>` from anywhere.
