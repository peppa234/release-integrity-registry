#!/usr/bin/env node
// rir: Release Integrity Registry command-line tool.
//
//   node index.js hash <file>
//   node index.js verify <file>
//   node index.js publish <file> --version <v>   (not implemented yet)
//
// After `npm link` in this folder you can type `rir ...` instead of `node index.js ...`.
//
// Layout: this file only reads the command line. Each command lives in commands/,
// shared helpers in lib/ (fingerprint.js: SHA-256 of a file, registry.js: the contract).

import { existsSync } from 'node:fs'
import { verify } from './commands/verify.js'
import { sha256File } from './lib/fingerprint.js'

const USAGE = `Release Integrity Registry CLI

Usage:
  rir hash <file>                     Print the SHA-256 fingerprint of a file
  rir verify <file>                   Check a file against the registry (Genuine / Revoked / Unknown)
  rir publish <file> --version <v>    Publish a release fingerprint (maintainers only)
  rir help                            Show this message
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
}

async function main() {
  const [command, filePath, ...rest] = process.argv.slice(2)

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
      // TODO (Aicha): parse --version from `rest`, hash the file and send a publish transaction.
      void rest
      console.log('publish: not implemented yet')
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
