# cli/

Terminal tool `rir` (Node.js, ES modules). Owner: Aicha.

```bash
node index.js help
node index.js hash <file>                    # works now: prints the file's SHA-256
node index.js verify <file>                  # not implemented yet
node index.js publish <file> --version <v>   # not implemented yet
```

Optional: run `npm link` once in this folder, then you can type `rir hash <file>` from anywhere.
