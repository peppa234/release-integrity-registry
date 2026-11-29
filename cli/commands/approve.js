// `rir approve <file> --account <n>`: a second maintainer approves a Proposed release (issue #47).
//
//   $ node index.js approve etc-club-app-v1.4.txt --account 2
//   Fingerprint: 0x3b50c16b…e336
//   Approving ETC Club App v1.4 as 0x3C44CdDd…93BC…
//   Transaction 0x1a2b3c4d…9f8e sent, waiting for its block…
//   ✓ Approved in block #12. `rir verify` now says GENUINE.
//
// This is the second half of the two-person approval (rule 5): the approver must be a
// maintainer of the same project and NOT the one who published it.

import { sha256File } from '../lib/fingerprint.js'
import { short, v } from '../lib/format.js'
import { callContract, chooseSigner, getRegistryAs, sendTransaction } from '../lib/registry.js'

/**
 * Approves the release of a file.
 * index.js has already checked that the file exists.
 *
 * @param {string} filePath  the release file
 * @param {object} options   { account, privateKey }
 */
export async function approve(filePath, { account, privateKey }) {
  // 1. Who signs (before touching the blockchain).
  const who = chooseSigner({ account, privateKey }, 'approves')

  // 2. The fingerprint, computed on this computer.
  const fingerprint = await sha256File(filePath)
  console.log(`Fingerprint: ${short(fingerprint)}`)

  // 3. Connect as that account. checkFile never fails, so use it to say what is being approved.
  const { registry, from } = await getRegistryAs(who)
  const { status, projectId, version } = await callContract(registry, () => registry.checkFile(fingerprint))
  if (Number(status) === 0) {
    console.log(`Approving as ${short(from)}…`) // unknown file: the contract will say ReleaseNotFound
  } else {
    const name = await callContract(registry, () => registry.projectName(projectId))
    console.log(`Approving ${name} ${v(version)} as ${short(from)}…`)
  }

  // 4. Send the transaction. The contract checks, in this order: the release exists,
  //    the caller is a maintainer of its project, not the one who published it,
  //    and the release is still Proposed. If it says no, nothing is sent.
  const receipt = await sendTransaction(registry, () => registry.approveRelease(fingerprint))

  console.log(`✓ Approved in block #${receipt.blockNumber}. \`rir verify\` now says GENUINE.`)
}
