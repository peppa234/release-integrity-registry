#!/usr/bin/env node
// rir: Release Integrity Registry command-line tool.
//
//   node index.js hash <file>
//   node index.js verify <file>
//   node index.js publish <file> --version <v> --account <n>
//
// After `npm link` in this folder you can type `rir ...` instead of `node index.js ...`.
//
// Layout: this file only reads the command line. Each command lives in commands/,
// shared helpers in lib/ (fingerprint.js: SHA-256 of a file, registry.js: the contract,
// format.js: how hashes and versions are printed).

import { existsSync, statSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { publish } from './commands/publish.js'
import { verify } from './commands/verify.js'
import { sha256File } from './lib/fingerprint.js'

const USAGE = `Release Integrity Registry CLI

Usage:
  rir hash <file>                     Print the SHA-256 fingerprint of a file
  rir verify <file>                   Check a file against the registry (Genuine / Revoked / Unknown)
  rir publish <file> --version <v>    Publish a release fingerprint (maintainers only)
      --account <n>                   Sign as Hardhat account #n of the local node (e.g. 1)
                                      (or set RIR_PRIVATE_KEY instead)
      --project <id>                  Project id (default 1)
      --commit <sha>                  Git commit the file was built from
      --url <link>                    Official download link
  rir help                            Show this message

verify exit codes: 0 Genuine, 2 Revoked, 3 Unknown, 1 error.
`

function requireFile(filePath) {
  if (!filePath) {
    console.error('Error: missing <file>.\n')
    console.log(USAGE)
    process.exit(1)
  }
  if (!existsSync(filePath)) {
    console.error(`Error: file not found: ${filePath}`)
    process.exit(1)
  }
  // A folder exists too, but can't be hashed (Node would say "EISDIR: illegal operation on a directory").
  if (!statSync(filePath).isFile()) {
    console.error(`Error: ${filePath} is a folder, not a file.`)
    process.exit(1)
  }
}

async function main() {
  const [command, filePath] = process.argv.slice(2)

  switch (command) {
    case 'hash': {
      requireFile(filePath)
      console.log(await sha256File(filePath))
      break
    }
    case 'verify': {
      requireFile(filePath)
      // The exit code tells scripts the answer: 0 Genuine, 2 Revoked, 3 Unknown (1 = error).
      process.exitCode = await verify(filePath)
      break
    }
    case 'publish': {
      // Node's built-in parser: the options can come before or after the file.
      const { values, positionals } = parseArgs({
        args: process.argv.slice(3),
        allowPositionals: true,
        options: {
          version: { type: 'string' },
          account: { type: 'string' },
          project: { type: 'string' },
          commit: { type: 'string' },
          url: { type: 'string' },
        },
      })
      requireFile(positionals[0])
      await publish(positionals[0], { ...values, privateKey: process.env.RIR_PRIVATE_KEY })
      break
    }
    case undefined:
    case 'help':
    case '--help':
    case '-h':
      console.log(USAGE)
      break
    default:
      console.error(`Unknown command: ${command}\n`)
      console.log(USAGE)
      process.exit(1)
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`)
  process.exit(1)
})
