/**
 * Hands a file chosen on the home page's quick check over to /check.
 * Payload: { file, fingerprint } (the fingerprint is already computed).
 */
let pending = null;

export function setPendingFile(payload) {
  pending = payload;
}
export function takePendingFile() {
  const p = pending;
  pending = null;
  return p;
}
