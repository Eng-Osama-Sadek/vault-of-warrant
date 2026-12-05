/** Basic magic-bytes mime detection (never trust extensions alone). */
export function sniffMime(head: Buffer): string | null {
  if (head.length < 12) return null
  // JPEG
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'image/jpeg'
  // PNG
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return 'image/png'
  // GIF
  if (head.slice(0, 3).toString('ascii') === 'GIF') return 'image/gif'
  // BMP
  if (head[0] === 0x42 && head[1] === 0x4d) return 'image/bmp'
  // WEBP: RIFF....WEBP
  if (
    head.slice(0, 4).toString('ascii') === 'RIFF' &&
    head.slice(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }
  // MP4 / MOV: ....ftyp
  if (head.slice(4, 8).toString('ascii') === 'ftyp') {
    const brand = head.slice(8, 12).toString('ascii')
    if (brand.startsWith('qt')) return 'video/quicktime'
    return 'video/mp4'
  }
  // MKV / WebM (EBML)
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) {
    // crude: webm is a subset, we accept MKV too
    return 'video/x-matroska'
  }
  // AVI: RIFF....AVI
  if (
    head.slice(0, 4).toString('ascii') === 'RIFF' &&
    head.slice(8, 12).toString('ascii') === 'AVI '
  ) {
    return 'video/x-msvideo'
  }
  return null
}