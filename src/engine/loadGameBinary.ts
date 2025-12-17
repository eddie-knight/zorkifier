/**
 * Fetches a Z-machine story file and returns its raw bytes.
 * On failure, logs a warning and returns an empty ArrayBuffer.
 */
export async function loadGameBinary(url: string): Promise<ArrayBuffer> {
  if (!url) {
    return new ArrayBuffer(0)
  }

  try {
    const res = await fetch(url)
    if (!res.ok) {
      // eslint-disable-next-line no-console
      console.warn(
        `[loadGameBinary] Failed to fetch game binary from ${url} (status ${res.status}), using empty buffer stub.`,
      )
      return new ArrayBuffer(0)
    }

    return await res.arrayBuffer()
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn(
      `[loadGameBinary] Error fetching game binary from ${url}, using empty buffer stub.`,
      err,
    )
    return new ArrayBuffer(0)
  }
}


