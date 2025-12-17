const STORAGE_PREFIX = 'zorkifier'

export function getStorageKey(gameUrl: string, slot: string): string {
  return `${STORAGE_PREFIX}:${gameUrl}:${slot}`
}

export function encodeSnapshot(snapshot: Uint8Array): string {
  if (snapshot.byteLength === 0) return ''

  let binary = ''
  for (let i = 0; i < snapshot.byteLength; i++) {
    binary += String.fromCharCode(snapshot[i])
  }

  return typeof btoa === 'function' ? btoa(binary) : Buffer.from(binary, 'binary').toString('base64')
}

export function decodeSnapshot(encoded: string): Uint8Array {
  if (!encoded) return new Uint8Array(0)

  const binary =
    typeof atob === 'function'
      ? atob(encoded)
      : Buffer.from(encoded, 'base64').toString('binary')

  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}


