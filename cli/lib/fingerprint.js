// SHA-256 fingerprint of a file, in the format the contract uses.
// (Moved here from index.js so every command can import it.)

import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'

/**
 * Computes the SHA-256 of a file and returns it as "0x" + 64 lowercase hex
 * (the same format as a Solidity bytes32). Streams the file, so big files are fine.
 */
export function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    createReadStream(filePath)
      .on('error', reject)
      .on('data', (chunk) => hash.update(chunk))
      .on('end', () => resolve('0x' + hash.digest('hex')))
  })
}
