// `rir publish <file> --version <v> --account <n>`: registers a release on the blockchain (issue #6).
//
//   $ node index.js publish build/etc-club-app-v1.4.zip --version v1.4 --account 1
//   Fingerprint: 0x5c1f0a2e…9b3d
//   Publishing ETC Club App v1.4 as 0x7099…79C8…
//   Transaction 0x8f3e…a1c2 sent, waiting for its block…
//   ✓ Published in block #12. Status: Proposed.
//   Another maintainer of ETC Club App must approve it before `rir verify` says GENUINE.
//
// Only a maintainer of the project can publish (the contract checks it, rule 3), and a
// release starts as Proposed (rule 4): this is the first half of the two-person approval.

import { sha256File } from '../lib/fingerprint.js'
import { short, v } from '../lib/format.js'
import { callContract, chooseSigner, getRegistryAs, sendTransaction } from '../lib/registry.js'

/**
 * Publishes a file's fingerprint as a new Proposed release.
 * index.js has already checked that the file exists.
 *
 * @param {string} filePath  the release file
 * @param {object} options   { version, project, commit, url, account, privateKey }
 */
export async function publish(filePath, { version, project = '1', commit = '', url = '', account, privateKey }) {
  // 1. Check the options before touching the blockchain.
  if (!version?.trim()) {
    throw new Error('Missing --version, e.g. --version v1.4')
  }
  const projectId = Number(project)
  if (!Number.isInteger(projectId) || projectId < 1) {
    throw new Error('--project must be a project id: 1, 2, 3… (ids start at 1)')
  }
  const who = chooseSigner({ account, privateKey }, 'publishes')

  // 2. The fingerprint, computed on this computer.
  const fingerprint = await sha256File(filePath)
  console.log(`Fingerprint: ${short(fingerprint)}`)

  // 3. Connect as that account, and check the project exists (gives a clear error early).
  const { registry, from } = await getRegistryAs(who)
  const name = await callContract(registry, () => registry.projectName(projectId))
  console.log(`Publishing ${name} ${v(version)} as ${short(from)}…`)

  // 4. Send the transaction. The contract checks the rest: maintainer of this project,
  //    fingerprint not registered yet. If it says no, nothing is sent.
  const receipt = await sendTransaction(registry, () =>
    registry.publishRelease(projectId, version.trim(), fingerprint, commit, url),
  )

  console.log(`✓ Published in block #${receipt.blockNumber}. Status: Proposed.`)
  console.log(`Another maintainer of ${name} must approve it before \`rir verify\` says GENUINE.`)
}
