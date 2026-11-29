#!/usr/bin/env node
// rir: Release Integrity Registry command-line tool.
//
//   node index.js hash <file>
//   node index.js verify <file>
//   node index.js publish <file> --version <v> --account <n>
//   node index.js approve <file> --account <n>
//   node index.js revoke <file> --reason "<text>" [--replacement <safe file>] --account <n>
//
// After `npm link` in this folder you can type `rir ...` instead of `node index.js ...`.
//
// Layout: this file only reads the command line. Each command lives in commands/,
// shared helpers in lib/ (fingerprint.js: SHA-256 of a file, registry.js: the contract,
// format.js: how hashes and versions are printed).

import { existsSync, statSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { approve } from './commands/approve.js'
import { publish } from './commands/publish.js'
import { revoke } from './commands/revoke.js'
import { verify } from './commands/verify.js'
import { sha256File } from './lib/fingerprint.js'

const USAGE = `Release Integrity Registry CLI

Usage:
  rir hash <file>                     Print the SHA-256 fingerprint of a file
  rir verify <file>                   Check a file against the registry (Genuine / Revoked / Unknown)
  rir publish <file> --version <v>    Publish a release fingerprint (maintainers only)
      --project <id>                  Project id (default 1)
      --commit <sha>                  Git commit the file was built from
      --url <link>                    Official download link
  rir approve <file>                  Approve a Proposed release (another maintainer of the project)
  rir revoke <file> --reason <text>   Mark a release as dangerous, forever (maintainers only)
      --replacement <file>            The safe file to use instead (an Approved release)
  rir help                            Show this message

publish, approve and revoke send a transaction, signed by:
      --account <n>                   Hardhat account #n of the local node (e.g. 1)
                                      (or set RIR_PRIVATE_KEY instead)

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

/**
 * Reads `<file> --option value…` for a command that sends a transaction.
 * Every such command takes --account (and RIR_PRIVATE_KEY); `options` lists its other ones.
 * Uses Node's built-in parser, so the options can come before or after the file.
 * Returns { file, options }.
 */
function readTransactionArgs(options = {}) {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(3),
    allowPositionals: true,
    options: { account: { type: 'string' }, ...options },
  })
  requireFile(positionals[0])
  return { file: positionals[0], options: { ...values, privateKey: process.env.RIR_PRIVATE_KEY } }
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
      const { file, options } = readTransactionArgs({
        version: { type: 'string' },
        project: { type: 'string' },
        commit: { type: 'string' },
        url: { type: 'string' },
      })
      await publish(file, options)
      break
    }
    case 'approve': {
      const { file, options } = readTransactionArgs()
      await approve(file, options)
      break
    }
    case 'revoke': {
      const { file, options } = readTransactionArgs({
        reason: { type: 'string' },
        replacement: { type: 'string' },
      })
      if (options.replacement !== undefined) requireFile(options.replacement)
      await revoke(file, options)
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
