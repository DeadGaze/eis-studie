// Load a clip completely into memory before playback (SPEC §4), so nothing
// buffers during a trial.

/**
 * Fetch a URL completely and return a blob URL.
 * @param {string} url  relative URL (the app may run under a sub-path)
 * @param {(loaded: number, total: number|null) => void} [onProgress]
 */
export async function loadAsBlobUrl(url, onProgress) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const total = Number(response.headers.get('Content-Length')) || null;

  if (!response.body || !onProgress) {
    const blob = await response.blob();
    onProgress?.(blob.size, total);
    return URL.createObjectURL(blob);
  }

  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress(loaded, total);
  }
  const type = response.headers.get('Content-Type') || 'video/mp4';
  return URL.createObjectURL(new Blob(chunks, { type }));
}
