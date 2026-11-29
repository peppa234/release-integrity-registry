// `rir verify <file>`: is this file Genuine, Revoked or Unknown? (issue #5)
//
// What it prints for the demo files after `npm run seed:local` (in a terminal, the result
// word is green, red or yellow):
//
//   $ node index.js verify ../shared/demo-files/etc-club-app-v1.2.txt
//   Fingerprint: 0x32e294e5b4182db55ac8453180e3f9a3fbd3a223ba45dc170b4e2cee8b461d06
//   GENUINE: ETC Club App v1.2
//   Approved by: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
//   Git commit:  8e41b7d
//
//   $ node index.js verify ../shared/demo-files/etc-club-app-v1.1.txt
//   Fingerprint: 0x7392df13eefe4c3983cd322bea1b3c12b22a93f086c4a6303c060bfd15495f64
//   REVOKED: ETC Club App v1.1. Reason: Security bug
//   Use v1.2 instead: https://example.com/etc-club-app/v1.2.zip
//
//   $ node index.js verify ../shared/demo-files/etc-club-app-v1.2-tampered.txt
//   Fingerprint: 0xec8bb6c22de38d40c4362c34b09ef2a9e0e871a24fa59259075e91214f896926
//   UNKNOWN: this file is not an approved release. Don't install it.
//
// The rules are in docs/CONTRACT_API.md, section c.

import { ZeroHash } from 'ethers'
import { sha256File } from '../lib/fingerprint.js'
import { green, red, v, yellow } from '../lib/format.js'
import { getRegistry } from '../lib/registry.js'

/** Exit codes, so scripts can use the result: `rir verify file && install file`. */
export const EXIT = { GENUINE: 0, REVOKED: 2, UNKNOWN: 3 }

/** Contract status values (same order as the enum in IReleaseRegistry.sol). */
const STATUS = { NONE: 0, PROPOSED: 1, APPROVED: 2, REVOKED: 3 }

/**
 * Checks a file against the registry, prints the result and returns the exit code.
 * index.js has already checked that the file exists.
 */
export async function verify(filePath) {
  // the fingerprint, computed on this computer (the file never leaves it).
  // Printed in full, so it can be pasted into the website's Check page or compared with another tool.
  const fingerprint = await sha256File(filePath)
  console.log(`Fingerprint: ${fingerprint}`)

  // connect to the contract (throws a clear message if the node or contract is missing).
  const registry = await getRegistry()

  // Ask the contract. checkFile never fails: an unknown file just gives status 0.
  const { status, projectId, version, replacementHash } = await registry.checkFile(fingerprint)
  const s = Number(status) // BigInt → number, because 2n === 2 is false

  // Status: GENUINE, with who approved it (the second maintainer) and the source it was built from
  if (s === STATUS.APPROVED) {
    const name = await registry.projectName(projectId)
    const release = await registry.getRelease(fingerprint)
    console.log(`${green('GENUINE')}: ${name} ${v(version)}`)
    console.log(`Approved by: ${release.approvedBy}`)
    if (release.gitCommit) console.log(`Git commit:  ${release.gitCommit}`)
    return EXIT.GENUINE
  }

  // Status: REVOKED, with the reason and the safe version
  if (s === STATUS.REVOKED) {
    const name = await registry.projectName(projectId)
    const release = await registry.getRelease(fingerprint)
    console.log(`${red('REVOKED')}: ${name} ${v(version)}. Reason: ${release.revokeReason || '(none given)'}`)

    if (replacementHash === ZeroHash) {
      console.log('No safe replacement was published. Do not install it.')
    } else {
      const replacement = await registry.getRelease(replacementHash)
      if (Number(replacement.status) === STATUS.APPROVED) {
        const link = replacement.downloadUrl ? `: ${replacement.downloadUrl}` : '.'
        console.log(`Use ${v(replacement.version)} instead${link}`)
      } else {
        // The replacement was safe when this release was revoked, but it was revoked later too.
        console.log(`Its replacement ${v(replacement.version)} has been revoked too. Do not install either.`)
      }
    }
    return EXIT.REVOKED
  }

  // Status: UNKNOWN (None, or Proposed but not approved by a second maintainer yet)
  if (s === STATUS.PROPOSED) {
    console.log(`${yellow('UNKNOWN')}: this release is waiting for a second maintainer to approve it. Don't install it yet.`)
  } else {
    console.log(`${yellow('UNKNOWN')}: this file is not an approved release. Don't install it.`)
  }
  return EXIT.UNKNOWN
}