// Android content viewers and restricted browsers may deny localStorage
// even on the first read. Keep the run playable for the life of the page.
type Key = "run" | "best" | "crown" | "settings";
const memory = new Map<Key, string>();
export let temporary = false;

export function read(key: Key) {
  if (!temporary) {
    try {
      return window.localStorage.getItem(key) ?? "";
    } catch {
      temporary = true;
    }
  }
  return memory.get(key) ?? "";
}

export function write(key: Key, value?: string) {
  if (value === undefined) memory.delete(key);
  else memory.set(key, value);
  if (temporary) return;
  try {
    if (value === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    temporary = true;
  }
}
