/**
 * Unsplash stand-ins are requested at the size the layout paints.
 * The photo id stays the same. Non-Unsplash sources are returned unchanged.
 * These files are stock stand-ins; this module does not record a license.
 */
export function remoteImage(src, { widths = [640, 960, 1280], sizes, quality = 75, srcSet } = {}) {
  // A local image may bring its own responsive set (see assets/images).
  if (srcSet) return { src, srcSet, sizes }
  if (typeof src !== 'string' || !src.includes('images.unsplash.com')) {
    return { src, srcSet: undefined, sizes: undefined }
  }
  const make = (w) =>
    src.replace(/([?&])w=\d+/, `$1w=${w}`).replace(/([?&])q=\d+/, `$1q=${quality}`)
  return {
    src: make(widths[widths.length - 1]),
    srcSet: widths.map((w) => `${make(w)} ${w}w`).join(', '),
    sizes,
  }
}
