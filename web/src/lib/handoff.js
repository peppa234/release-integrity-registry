/** Hands a dropped file from the home page's Quick Check to /check. */
let pending = null;

export function setPendingFile(file) {
  pending = file;
}
export function takePendingFile() {
  const f = pending;
  pending = null;
  return f;
}
