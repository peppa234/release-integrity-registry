// `rir revoke <file> --reason "<text>" [--replacement <safe file>] --account <n>`:
// marks a release as dangerous, forever (issue #48).
//
//   $ node index.js revoke etc-club-app-v1.2.txt --reason "Security bug" --replacement etc-club-app-v1.4.txt --account 1
//   Fingerprint: 0x32e294e5…1d06
//   Replacement: 0x3b50c16b…e336
//   Revoking ETC Club App v1.2 as 0x70997970…79C8…
//   Transaction 0x7c1d2e3f…4a5b sent, waiting for its block…
//   ✓ Revoked in block #14. `rir verify` now says REVOKED and points to the replacement.
//
// This is the revocation advisory (rule 6): anyone who checks the file is told it is
// dangerous, why, and which safe version to use instead. It can't be undone.

import { ZeroHash } from 'ethers'
import { sha256File } from '../lib/fingerprint.js'
import { short, v } from '../lib/format.js'
import { callContract, chooseSigner, getRegistryAs, sendTransaction } from '../lib/registry.js'

/**
 * Revokes the release of a file.
 * index.js has already checked that the file (and the replacement file, if given) exist.
 *
 * @param {string} filePath  the release file to revoke
 * @param {object} options   { reason, replacement, account, privateKey }
 */
export async function revoke(filePath, { reason, replacement, account, privateKey }) {
  // 1. Check the options before touching the blockchain.
  if (!reason?.trim()) {
    throw new Error('Missing --reason, e.g. --reason "Security bug"')
  }
  const who = chooseSigner({ account, privateKey }, 'revokes')

  // 2. The fingerprints, computed on this computer. The replacement is a FILE too:
  //    no --replacement means "no replacement", which the contract writes as 64 zeros.
  const fingerprint = await sha256File(filePath)
  console.log(`Fingerprint: ${short(fingerprint)}`)
  const replacementHash = replacement ? await sha256File(replacement) : ZeroHash
  console.log(`Replacement: ${replacement ? short(replacementHash) : 'none'}`)

  // 3. Connect as that account. checkFile never fails, so use it to say what is being revoked.
  const { registry, from } = await getRegistryAs(who)
  const { status, projectId, version } = await callContract(registry, () => registry.checkFile(fingerprint))
  if (Number(status) === 0) {
    console.log(`Revoking as ${short(from)}…`) // unknown file: the contract will say ReleaseNotFound
  } else {
    const name = await callContract(registry, () => registry.projectName(projectId))
    console.log(`Revoking ${name} ${v(version)} as ${short(from)}…`)
  }

  // 4. Send the transaction. The contract checks, in this order: the release exists,
  //    the caller is a maintainer of its project, it isn't revoked already, and the
  //    replacement (if any) is an Approved release of the same project. If it says no, nothing is sent.
  const receipt = await sendTransaction(registry, () =>
    registry.revokeRelease(fingerprint, reason.trim(), replacementHash),
  )

  const pointer = replacement ? ' and points to the replacement' : ''
  console.log(`✓ Revoked in block #${receipt.blockNumber}. \`rir verify\` now says REVOKED${pointer}.`)
}
