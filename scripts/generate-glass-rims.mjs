// Liquid Glass (LG3): generates the two nine-slice rim textures used by the
// optical glass material (src/styles/optical-glass.css). Run once when the
// optics change; the PNGs are committed, so the browser does no texture work.
//
//   node scripts/generate-glass-rims.mjs
//
// Each texture is a rounded rectangle of radius R whose bevel width is a fixed
// fraction of R. Drawn as a nine-slice (border-image), it fits any rounded
// rectangle of radius r when the slice width is set to r: the corners scale,
// the straight edges stretch, and the bevel stays proportional to the radius.
//
// Optics (an approximation, not a renderer; same model as the LG2 prototype):
//   surface: a convex squircle bezel of width B, h(t) = (1 - (1 - t)^4)^(1/4)
//   normal from the bezel slope; light from the upper left, toward the viewer
//   Blinn specular, Lambert delta, Fresnel rim, edge hairline, an internal
//   reflection on the opposite rim, thickness shade and a faint amber caustic.
// Dependency-free: a minimal PNG encoder (zlib from Node) writes the files.
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'glass')
const R = 32          // reference radius (CSS px)
const DPR = 2         // 2x: one texel per device pixel for a 22px control on a 3x phone; ~25 KB for both files
const Q = 4           // colour quantisation step (alpha stays exact): about 15% smaller files, no visible change

const TEXTURES = [
  // controls, pills, chips, circles and small panels: bevel 0.68 r
  { name: 'rim-control', bevel: 0.68 },
  // large information cards and sheets: a deeper bevel, 0.93 r
  { name: 'rim-card', bevel: 0.93 },
]

const norm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l] }
const L = norm(-0.5, -0.78, 0.62)
const L2 = norm(0.5, 0.78, 0.62)
const Hv = norm(L[0], L[1], L[2] + 1)
const dheight = (t) => { t = Math.max(t, 0.015); const a = 1 - t; return (a * a * a) / Math.pow(1 - a * a * a * a, 0.75) }

function geom(x, y, w, h, r) {
  const px = x - w / 2, py = y - h / 2
  const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r)
  let d, nx, ny
  if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); d = l - r; nx = qx / l; ny = qy / l }
  else if (qx > qy) { d = qx - r; nx = 1; ny = 0 }
  else { d = qy - r; nx = 0; ny = 1 }
  return { d, nx: px < 0 ? -nx : nx, ny: py < 0 ? -ny : ny }
}

function draw(bevel) {
  const B = R * bevel, T = B * 0.78
  const S = 2 * R + 2                       // R | 2px straight edge | R
  const n = S * DPR
  const px = new Uint8Array(n * n * 4)
  const champ = [255, 238, 210], amber = [238, 168, 78], dark = [8, 5, 2]
  const kSpec = 0.62, kLam = 0.42, kFres = 0.4, kEdge = 0.55, kBack = 0.2, kShade = 0.5, kCaus = 0.16
  const hz = Math.pow(Hv[2], 70)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const g = geom((x + 0.5) / DPR, (y + 0.5) / DPR, S, S, R)
      const cov = Math.max(0, Math.min(1, 0.5 - g.d * DPR))
      const dist = -g.d
      if (cov <= 0 || dist > B) continue
      const t = Math.max(0, dist) / B
      const s = (T / B) * dheight(t)
      const N = norm(g.nx * s, g.ny * s, 1)
      const top = Math.max(0, -(g.nx * 0.54 + g.ny * 0.84))
      const lam = N[0] * L[0] + N[1] * L[1] + N[2] * L[2] - L[2]
      const sp = Math.max(0, Math.pow(Math.max(0, N[0] * Hv[0] + N[1] * Hv[1] + N[2] * Hv[2]), 70) - hz)
      const fres = Math.pow(1 - N[2], 2.4)
      const edge = Math.exp(-Math.max(0, dist) / 1.1)
      const back = Math.max(0, N[0] * L2[0] + N[1] * L2[1] + N[2] * L2[2] - L2[2])
      const li = kSpec * sp + kLam * Math.max(0, lam) + kFres * fres * (0.45 + 0.55 * top) + kEdge * edge * (0.35 + 0.65 * top) + kBack * back * 0.6
      const sh = kShade * Math.max(0, -lam) * (1 - top)
      const ca = kCaus * Math.pow(Math.max(0, g.ny), 2) * Math.sin(Math.PI * Math.min(1, t * 1.2)) * (1 - top)
      let a = li + sh + ca
      if (a <= 0.002) continue
      const i = (y * n + x) * 4
      px[i] = Math.round((champ[0] * li + dark[0] * sh + amber[0] * ca) / a)
      px[i + 1] = Math.round((champ[1] * li + dark[1] * sh + amber[1] * ca) / a)
      px[i + 2] = Math.round((champ[2] * li + dark[2] * sh + amber[2] * ca) / a)
      a = Math.min(1, a) * cov
      px[i + 3] = Math.round(a * 255)
      for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, Math.round(px[i + k] / Q) * Q)
    }
  }
  return { n, px }
}

// ---- minimal PNG (RGBA, 8-bit, filter 0 rows) ----
const CRC = new Uint32Array(256).map((_, k) => { let c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length)
  out.writeUInt32BE(data.length, 0); out.write(type, 4, 'ascii'); data.copy(out, 8)
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length)
  return out
}
// Per-row adaptive filter (minimum sum of absolute differences), as encoders do.
function filterRow(px, n, y) {
  const w = n * 4, cur = px.subarray(y * w, y * w + w), up = y ? px.subarray((y - 1) * w, y * w) : new Uint8Array(w)
  let best = null, bestSum = Infinity
  for (let f = 0; f < 5; f++) {
    const o = new Uint8Array(w + 1); o[0] = f; let sum = 0
    for (let i = 0; i < w; i++) {
      const a = i >= 4 ? cur[i - 4] : 0, b = up[i], c = i >= 4 ? up[i - 4] : 0
      let p = 0
      if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
      const v = (cur[i] - p) & 0xff; o[i + 1] = v; sum += v < 128 ? v : 256 - v
    }
    if (sum < bestSum) { bestSum = sum; best = o }
  }
  return best
}
function png(n, px) {
  const raw = Buffer.concat(Array.from({ length: n }, (_, y) => filterRow(px, n, y)))
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

mkdirSync(OUT, { recursive: true })
for (const t of TEXTURES) {
  const { n, px } = draw(t.bevel)
  const file = path.join(OUT, `${t.name}.png`)
  const buf = png(n, px)
  writeFileSync(file, buf)
  console.log(`${t.name}.png  ${n}x${n}px  slice ${R * DPR}px  ${buf.length} bytes`)
}
