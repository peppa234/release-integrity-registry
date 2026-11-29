// `rir verify <file>`: is this file Genuine, Revoked or Unknown? (issue #5)
//
// What it should print, for the demo files after `npm run seed:local`:
//
//   $ node index.js verify ../shared/demo-files/etc-club-app-v1.2.txt
//   Fingerprint: 0x32e294e5…1d06
//   GENUINE: ETC Club App v1.2
//
//   $ node index.js verify ../shared/demo-files/etc-club-app-v1.1.txt
//   Fingerprint: 0x7392df13…5f64
//   REVOKED: ETC Club App v1.1. Reason: Security bug
//   Use v1.2 instead.
//
//   $ node index.js verify ../shared/demo-files/etc-club-app-v1.2-tampered.txt
//   Fingerprint: 0xec8bb6c2…6926
//   UNKNOWN: this file is not an approved release. Don't install it.
//
// The rules are in docs/CONTRACT_API.md, section c.

import { ZeroHash } from 'ethers'
import { sha256File } from '../lib/fingerprint.js'
import { getRegistry } from '../lib/registry.js'

/** Exit codes, so scripts can use the result: `rir verify file && install file`. */
export const EXIT = { GENUINE: 0, REVOKED: 2, UNKNOWN: 3 }

/** Contract status values (same order as the enum in IReleaseRegistry.sol). */
const STATUS = { NONE: 0, PROPOSED: 1, APPROVED: 2, REVOKED: 3 }

/** "0x32e294e5…1d06": first 10 and last 4 characters, easier to read in a terminal. */
function short(hash) {
  return `${hash.slice(0, 10)}…${hash.slice(-4)}`
}

/**
 * A version with exactly one "v" in front, whether it was published as "1.2" or "v1.2"
 * (same helper as v() in web/src/lib/format.js).
 */
function v(version) {
  return `v${String(version).replace(/^v/i, '')}`
}

/**
 * Checks a file against the registry, prints the result and returns the exit code.
 * index.js has already checked that the file exists.
 */
export async function verify(filePath) {
  // the fingerprint, computed on this computer (the file never leaves it).
  const fingerprint = await sha256File(filePath)
  console.log(`Fingerprint: ${short(fingerprint)}`)

  // connect to the contract (throws a clear message if the node or contract is missing).
  const registry = await getRegistry()

  // Ask the contract. checkFile never fails: an unknown file just gives status 0.
  const { status, projectId, version, replacementHash } = await registry.checkFile(fingerprint)
  const s = Number(status) // BigInt → number, because 2n === 2 is false

  // Status: GENUINE
  if (s === STATUS.APPROVED) {
    const name = await registry.projectName(projectId)
    console.log(`GENUINE: ${name} ${v(version)}`)
    return EXIT.GENUINE
  }

  // Status: REVOKED, with the reason and the safe version
  if (s === STATUS.REVOKED) {
    const name = await registry.projectName(projectId)
    const release = await registry.getRelease(fingerprint)
    console.log(`REVOKED: ${name} ${v(version)}. Reason: ${release.revokeReason}`)

    if (replacementHash !== ZeroHash) {
      const replacement = await registry.checkFile(replacementHash)
      console.log(`Use ${v(replacement.version)} instead.`)
    } else {
      console.log('No safe replacement was published. Do not install it.')
    }
    return EXIT.REVOKED
  }

  // Status: UNKNOWN (None, or Proposed but not approved by a second maintainer yet)
  if (s === STATUS.PROPOSED) {
    console.log('UNKNOWN: this release is waiting for a second maintainer to approve it. Don\'t install it yet.')
  } else {
    console.log('UNKNOWN: this file is not an approved release. Don\'t install it.')
  }
  return EXIT.UNKNOWN
}