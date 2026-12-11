export interface DownloadableResponse {
  status: number
  data: unknown
  headers: Headers
}

export function getDownloadFilename(headers: Headers, fallback: string): string {
  const contentDisposition = headers.get('content-disposition')
  const match = contentDisposition?.match(/filename\*?=(?:UTF-8'')?["]?([^;"\r\n]+)["]?/i)
  if (!match?.[1]) return fallback

  try {
    return decodeURIComponent(match[1].trim())
  } catch {
    return match[1].trim()
  }
}

export function saveBlob(blob: Blob, filename: string): void {
  if (blob.size === 0) {
    throw new Error('Downloaded file is empty.')
  }

  const href = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  document.body.appendChild(link)
  link.click()
  window.setTimeout(() => {
    link.remove()
    window.URL.revokeObjectURL(href)
  }, 100)
}

/** Saves an Orval-style binary response after checking its HTTP status. */
export function saveDownloadResponse(response: DownloadableResponse, fallbackFilename: string): void {
  if (response.status !== 200) throw response.data
  saveBlob(response.data as Blob, getDownloadFilename(response.headers, fallbackFilename))
}
