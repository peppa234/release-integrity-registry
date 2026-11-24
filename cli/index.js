#!/usr/bin/env node
// rir: Release Integrity Registry command-line tool.
//
//   node index.js hash <file>
//   node index.js verify <file>                  (not implemented yet)
//   node index.js publish <file> --version <v>   (not implemented yet)
//
// After `npm link` in this folder you can type `rir ...` instead of `node index.js ...`.

import { createHash } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'

const USAGE = `Release Integrity Registry CLI

Usage:
  rir hash <file>                     Print the SHA-256 fingerprint of a file
  rir verify <file>                   Check a file against the registry (Genuine / Revoked / Unknown)
  rir publish <file> --version <v>    Publish a release fingerprint (maintainers only)
  rir help                            Show this message
`

// Computes the SHA-256 of a file and returns it as a 0x-prefixed hex string
// (the same format a Solidity bytes32 uses). Streams the file, so big files are fine.
export function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    createReadStream(filePath)
      .on('error', reject)
      .on('data', (chunk) => hash.update(chunk))
      .on('end', () => resolve('0x' + hash.digest('hex')))
  })
}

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
      // TODO (Aicha): read ../shared/deployments/localhost.json, hash the file,
      // ask the contract for its status and print Genuine / Revoked / Unknown.
      console.log('verify: not implemented yet')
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
