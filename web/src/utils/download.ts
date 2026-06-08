/**
 * Trigger a file download by navigating to a URL that already carries
 * Content-Disposition: attachment (e.g. an S3 presigned download URL).
 * Uses a hidden <a> click so it works without any fetch/CORS requirements.
 */
export function downloadFromUrl(url: string, filename?: string): void {
  const a = document.createElement('a')
  a.href = url
  if (filename) a.download = filename
  a.rel = 'noopener noreferrer'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function guessFilename(url: string): string {
  try {
    const path = new URL(url).pathname
    const last = path.split('/').pop() ?? 'document'
    return decodeURIComponent(last).replace(/^[0-9a-f-]{36}_/, '')
  } catch {
    return 'document'
  }
}
