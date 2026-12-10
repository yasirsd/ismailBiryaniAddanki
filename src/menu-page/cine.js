// The /menu/ page's progressive enhancement. The page is complete without
// this file. Everything follows native scroll and touch (no scroll hijacking,
// no preventDefault on scroll input), sleeps when nothing moves, and falls
// back to the designed still composition (reduced motion: tier 0).
//
const doc = document.documentElement
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const dpr = () => window.devicePixelRatio || 1
const EASE = 'cubic-bezier(.45,0,.2,1)'

function pickTier() {
  if (reduce.matches) return 0
  const cores = navigator.hardwareConcurrency || 4
  const mem = navigator.deviceMemory || 4
  if (cores <= 4 || mem <= 2) return 1
  return matchMedia('(pointer: coarse)').matches ? 2 : 3
}
const SDA_OK = typeof window.ViewTimeline === 'function'
const stats = (window.__cine = { v: 2, tier: pickTier(), sda: false, gl: false, glScale: 0, silk: false, downgrades: 0, frames: [], longTasks: [], glFrames: 0, silkFrames: 0 })
try {
  new PerformanceObserver((l) => l.getEntries().forEach((e) => stats.longTasks.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true })
} catch { /* not supported (Safari) */ }

/* ---------- one frame scheduler: reads first, then writes; sleeps when idle ---------- */
const jobs = []
let raf = 0
let last = 0
const kick = () => { if (!raf) raf = requestAnimationFrame(frame) }
function frame(t) {
  raf = 0
  const dt = last ? Math.min(t - last, 100) : 16.7
  if (last) stats.frames.push(+dt.toFixed(2))
  if (stats.frames.length > 4000) stats.frames.splice(0, 2000)
  last = t
  sy = scrollY
  for (const j of jobs) j.read && j.read()
  let more = false
  for (const j of jobs) if (j.write && j.write(t, dt)) more = true
  if (more) kick()
  else last = 0
}
let sy = scrollY
let speed = 0
let lastY = scrollY
let lastT = performance.now()
addEventListener('scroll', () => { const t = performance.now(); const y = scrollY; speed = Math.abs(y - lastY) / Math.max(1, t - lastT); lastY = y; lastT = t; kick() }, { passive: true })

/* ---------- geometry cache: measured on resize / size change, never per frame ---------- */
let vh = innerHeight
const geo = new Map()
const track = (el) => { let g = geo.get(el); if (!g) { g = { top: 0, h: 1 }; geo.set(el, g) } return g }
let measureT = 0
function measureAll() {
  measureT = 0
  vh = innerHeight
  const y = scrollY
  geo.forEach((g, el) => { const r = el.getBoundingClientRect(); g.top = r.top + y; g.h = r.height || 1 })
  for (const j of jobs) j.resize && j.resize()
  for (const m of manual) m.p = -1
  kick()
}
const remeasure = () => { clearTimeout(measureT); measureT = setTimeout(measureAll, 120) }
addEventListener('resize', remeasure)
const ro = new ResizeObserver(remeasure)
ro.observe(document.body)
document.fonts && document.fonts.ready.then(remeasure)

// progress of the scroll position through a named range of a subject element
function progress(g, range, y) {
  const { top, h } = g
  let a, b
  if (range === 'cover') { a = top - vh; b = top + h }
  else if (range === 'contain') { a = Math.min(top, top + h - vh); b = Math.max(top, top + h - vh) }
  else { const e0 = top - vh; const e1 = e0 + Math.min(h, vh); a = e0 + ((e1 - e0) * range[1]) / 100; b = e0 + ((e1 - e0) * range[2]) / 100 }
  return b > a ? clamp((y - a) / (b - a), 0, 1) : y >= b ? 1 : 0
}

/* ---------- scrub(): keyframes driven by scroll, natively or by the fallback job ---------- */
const anims = []
const manual = []
const timelines = new Map()
// fill: 'both' only where a state must persist outside the range (the intro). Reveals and photo drift
// need none: outside their range the element is off-screen and its natural state is the final one,
// and an animation without effect lets the browser drop the element's compositing layer.
const FILL = 'auto'
function scrub(el, kf, subject, range, fill = 'both') {
  if (FILL === 'both') fill = 'both'
  if (SDA_OK) {
    try {
      let tl = timelines.get(subject)
      if (!tl) { tl = new ViewTimeline({ subject, axis: 'block' }); timelines.set(subject, tl) }
      const [rs, re] = range === 'cover' ? ['cover 0%', 'cover 100%'] : range === 'contain' ? ['contain 0%', 'contain 100%'] : [`entry ${range[1]}%`, `entry ${range[2]}%`]
      anims.push(el.animate(kf, { timeline: tl, rangeStart: rs, rangeEnd: re, fill, easing: 'linear' }))
      stats.sda = true
      return
    } catch { /* fall back below */ }
  }
  const a = el.animate(kf, { duration: 1000, fill, easing: 'linear' })
  a.pause()
  a.currentTime = 0
  anims.push(a)
  manual.push({ a, g: track(subject), range, p: -1, fill })
}
jobs.push({
  write() {
    for (const m of manual) {
      const p = progress(m.g, m.range, sy)
      if (p !== m.p) { m.p = p; m.a.currentTime = m.fill === 'none' && (p <= 0 || p >= 1) ? (p <= 0 ? -1 : 1001) : p * 1000 }
    }
    return false
  },
})

/* ---------- WebGL helper: one full-surface fragment shader on a canvas ---------- */
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'
function glProgram(canvas, frag, opts) {
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, stencil: false, ...opts })
  if (!gl) return null
  const sh = (type, code) => { const o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null }
  const vs = sh(gl.VERTEX_SHADER, VERT)
  const fs = sh(gl.FRAGMENT_SHADER, frag)
  if (!vs || !fs) return null
  const prog = gl.createProgram()
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const U = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(prog, k))) })
  return { gl, U }
}

/* ---------- 1. Intro: the handi opens; inside, the biryani shimmers, steams and ripples ---------- */
const FOOD = `precision mediump float;
varying vec2 v;uniform sampler2D T;uniform vec2 R,I,F;uniform float t,P;uniform vec4 W[4];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){
  float ca=R.x/R.y,ia=I.x/I.y;
  vec2 s=ca>ia?vec2(1.,ia/ca):vec2(ca/ia,1.);
  vec2 c=clamp(F,s*.5,1.-s*.5);
  vec2 q=vec2(fb(v*3.+vec2(0.,t*.07)),fb(v*3.+vec2(5.2,1.3+t*.09)));
  vec2 d=(q-.5)*.022*mix(1.,.45,P);
  float glow=0.;
  for(int k=0;k<4;k++){vec4 w=W[k];if(w.w<=0.)continue;
    vec2 dv=(v-w.xy)*vec2(ca,1.);float r=length(dv);float rad=w.z*.45;
    float g=exp(-pow((r-rad)*18.,2.))*w.w*exp(-w.z*1.4);
    d+=dv/(r+1e-4)*g*.028*vec2(1./ca,1.);glow+=g;}
  vec3 col=texture2D(T,c+(v-.5)*s+d).rgb;
  col+=glow*.12*vec3(1.,.82,.5);
  float st=fb(vec2(v.x*2.4,v.y*1.4-t*.12)+q*1.6);
  st=smoothstep(.45,.95,st);
  col=mix(col,vec3(.97,.92,.84),st*mix(.55,.16,P));
  col*=mix(.55,1.06,P)*vec3(1.06,.98,.9);
  gl_FragColor=vec4(col,1.);
}`

function createFoodGL(canvas, tier, getP) {
  let ctx = null
  let ready = false
  let lost = false
  let scale = tier >= 3 ? Math.min(dpr(), 2) : Math.min(dpr(), 1.5) * 0.75
  let imgW = 1
  let imgH = 1
  const focus = (canvas.dataset.focus || '50% 50%').split(' ').map((x) => parseFloat(x) / 100)
  const src = canvas.clientWidth * dpr() > 700 ? canvas.dataset.texLg : canvas.dataset.texSm
  const ripples = []
  const t0 = performance.now()
  const w = new Float32Array(16)

  async function load() {
    const im = new Image()
    im.src = src
    await im.decode()
    if (lost || !ctx) return
    const { gl } = ctx
    imgW = im.naturalWidth; imgH = im.naturalHeight
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im)
    for (const [p, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, val)
    resize()
    ready = true
    kick()
  }
  function resize() {
    if (!ctx) return
    const W = Math.max(1, Math.round(canvas.clientWidth * scale))
    const H = Math.max(1, Math.round(canvas.clientHeight * scale))
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
    ctx.gl.viewport(0, 0, W, H)
    stats.glScale = +scale.toFixed(2)
  }
  const win = []
  function adapt(dt) {
    if (document.hidden) return true
    win.push(dt)
    if (win.length < 90) return true
    const avg = win.reduce((a, b) => a + b, 0) / win.length
    win.length = 0
    if (avg > 24) { stats.downgrades++; if (scale > 0.6) { scale *= 0.7; resize(); return true } return false }
    return true
  }
  function draw(now, dt) {
    if (!ready || lost) return true
    const { gl, U } = ctx
    gl.uniform1i(U.T, 0)
    gl.uniform2f(U.R, canvas.width, canvas.height)
    gl.uniform2f(U.I, imgW, imgH)
    gl.uniform2f(U.F, focus[0], 1 - focus[1])
    gl.uniform1f(U.t, (now - t0) / 1000)
    gl.uniform1f(U.P, getP())
    w.fill(0)
    for (let i = ripples.length - 1; i >= 0; i--) if (now - ripples[i].born > 2600) ripples.splice(i, 1)
    ripples.slice(-4).forEach((r, i) => w.set([r.x, r.y, (now - r.born) / 1000, r.s], i * 4))
    gl.uniform4fv(U.W, w)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    stats.glFrames++
    if (!canvas.classList.contains('on')) { canvas.classList.add('on'); stats.gl = true }
    return adapt(dt)
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; ready = false; canvas.classList.remove('on'); stats.gl = false })
  canvas.addEventListener('webglcontextrestored', () => { lost = false; ctx = glProgram(canvas, FOOD, { alpha: false }); if (ctx) load().catch(() => {}) })
  ctx = glProgram(canvas, FOOD, { alpha: false, powerPreference: tier >= 3 ? 'high-performance' : 'default' })
  if (!ctx) return null
  load().catch(() => { ready = false })
  return {
    draw,
    resize,
    rippling: (now) => ripples.some((r) => now - r.born < 2600),
    ripple(x, y, s = 1) { ripples.push({ x, y, born: performance.now(), s }) },
    destroy() { const ext = ctx && ctx.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); ctx = null; ready = false; canvas.classList.remove('on') },
  }
}

function setupIntro(tier) {
  const intro = $('.intro')
  if (!intro) return
  const stage = $('[data-stage]')
  const scene = $('[data-scene]')
  const food = $('[data-food]')
  const g = track(intro)
  const local = []
  const add = (el, kf) => { if (!el) return; const n = anims.length; scrub(el, kf, intro, 'contain'); local.push(anims[n]) }

  function build() {
    local.forEach((a) => { a.cancel(); const i = anims.indexOf(a); if (i >= 0) anims.splice(i, 1); const m = manual.findIndex((x) => x.a === a); if (m >= 0) manual.splice(m, 1) })
    local.length = 0
    const D = scene.offsetWidth
    const px = (k) => `${(D * k).toFixed(1)}px`
    add($('[data-pot]'), [
      { offset: 0, transform: 'translate3d(0,6%,0) rotateX(62deg) scale(0.84)' },
      { offset: 0.24, transform: 'translate3d(0,5%,0) rotateX(60deg) scale(0.85)', easing: EASE },
      { offset: 0.92, transform: 'translate3d(0,4%,0) rotateX(24deg) scale(1)' },
      { offset: 1, transform: 'translate3d(0,4%,0) rotateX(24deg) scale(1)' },
    ])
    add($('[data-lid]'), [
      { offset: 0, transform: `translate3d(0,0,${px(0.03)}) rotateX(0deg)`, opacity: 1 },
      { offset: 0.1, transform: `translate3d(0,0,${px(0.03)}) rotateX(0deg)`, opacity: 1 },
      { offset: 0.17, transform: `translate3d(0,-2%,${px(0.08)}) rotateX(-4deg)`, opacity: 1, easing: EASE },
      { offset: 0.5, transform: `translate3d(0,-62%,${px(0.95)}) rotateX(-42deg)`, opacity: 1 },
      { offset: 0.64, transform: `translate3d(0,-100%,${px(1.35)}) rotateX(-58deg)`, opacity: 0 },
      { offset: 1, transform: `translate3d(0,-100%,${px(1.35)}) rotateX(-58deg)`, opacity: 0 },
    ])
    $$('.crumb').forEach((c, k) => {
      const dir = k % 2 ? 1 : -1
      const lag = (k % 4) * 0.012
      add(c, [
        { offset: 0, transform: 'translate3d(0,0,0) rotate(0deg)', opacity: 1 },
        { offset: 0.1 + lag, transform: 'translate3d(0,0,0) rotate(0deg)', opacity: 1 },
        { offset: 0.17 + lag, transform: `translate3d(${dir * 2}px,-${px(0.012)},${px(0.02)}) rotate(${dir * 6}deg)`, opacity: 1, easing: 'cubic-bezier(.3,0,.6,1)' },
        { offset: 0.3 + lag, transform: `translate3d(${dir * D * 0.03}px,-${px(0.12)},${px(0.1)}) rotateX(22deg) rotate(${dir * 18}deg)`, opacity: 0.85 },
        { offset: 0.4 + lag, transform: `translate3d(${dir * D * 0.04}px,-${px(0.17)},${px(0.13)}) rotateX(30deg) rotate(${dir * 26}deg)`, opacity: 0 },
        { offset: 1, transform: `translate3d(${dir * D * 0.04}px,-${px(0.17)},${px(0.13)}) rotateX(30deg) rotate(${dir * 26}deg)`, opacity: 0 },
      ])
    })
    add($('[data-body]'), [{ offset: 0, opacity: 1 }, { offset: 0.55, opacity: 1 }, { offset: 0.86, opacity: 0 }, { offset: 1, opacity: 0 }])
    add($('[data-veil]'), [{ offset: 0, opacity: 0.62 }, { offset: 0.16, opacity: 0.55 }, { offset: 0.62, opacity: 0.1 }, { offset: 1, opacity: 0.06 }])
    add($('[data-steam]'), [{ offset: 0, opacity: 0.1, transform: 'translate3d(0,4%,0)' }, { offset: 0.17, opacity: 0.4, transform: 'translate3d(0,2%,0)' }, { offset: 0.42, opacity: 1, transform: 'translate3d(0,-4%,0)' }, { offset: 1, opacity: 0.75, transform: 'translate3d(0,-8%,0)' }])
    add($('[data-pshadow]'), [{ offset: 0, transform: 'scale(0.86,0.8)', opacity: 1 }, { offset: 0.92, transform: 'scale(1.04,1.12)', opacity: 0.7 }, { offset: 1, transform: 'scale(1.04,1.12)', opacity: 0.7 }])
    $$('.sp').forEach((sp) => {
      const d = +sp.dataset.depth || 1
      add(sp, [{ transform: 'translate3d(0,0,0) rotate(0deg)' }, { transform: `translate3d(${(d - 1) * 14}px,${(-vh * 0.16 * d).toFixed(1)}px,0) rotate(${(d * 14).toFixed(1)}deg)` }])
    })
    add($('[data-copy]'), [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,-28px,0)' }])
    add($('[data-hint]'), [{ offset: 0, opacity: 1 }, { offset: 0.05, opacity: 0 }, { offset: 1, opacity: 0 }])
  }
  build()

  // Visibility: steam loops and the GL plate only run while the intro is on screen.
  let visible = false
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; intro.classList.toggle('live', visible); kick() })
  io.observe(intro)

  const getP = () => clamp((progress(g, 'contain', sy) - 0.1) / 0.6, 0, 1)
  let glx = tier >= 2 ? createFoodGL($('[data-gl]'), tier, getP) : null
  let skip = false
  let lastD = 0
  const job = {
    write(now, dt) {
      if (!glx || !visible) return false
      skip = !skip && speed > 0.25 && !glx.rippling(now) // while the page moves, steam redraws at half rate
      if (skip) return true
      if (!glx.draw(now, dt)) { glx.destroy(); glx = null }
      return !!glx
    },
    resize() {
      glx && glx.resize()
      const D = scene.offsetWidth
      if (D !== lastD) { if (lastD) build(); lastD = D }
    },
  }
  jobs.push(job)

  if (glx) {
    let lastR = 0
    const ripple = (e, s) => {
      if (!glx) return
      const r = food.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = 1 - (e.clientY - r.top) / r.height
      if (x < 0 || x > 1 || y < 0 || y > 1) return
      glx.ripple(x, y, s)
      kick()
    }
    stage.addEventListener('pointerdown', (e) => ripple(e, 1), { passive: true })
    stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.timeStamp - lastR < 140) return; lastR = e.timeStamp; ripple(e, 0.45) }, { passive: true })
  }
  return () => { io.disconnect(); intro.classList.remove('live'); glx && glx.destroy(); glx = null }
}

/* ---------- B5: silk ribbon between the open pot and the plates ---------- */
const SILK = `precision mediump float;
varying vec2 v;uniform vec2 R;uniform float t,S;
float H(vec2 p){return sin(p.x*1.6+sin(p.y*2.3+t*.35+S*2.4)*1.3+S*3.2)*.55+sin(p.x*3.1-p.y*1.9+t*.22-S*1.7)*.25+sin(p.x*.7+p.y*4.+t*.15)*.12;}
void main(){
  float a=R.x/R.y;
  float y0=.52+.2*sin(v.x*2.4+S*2.2+t*.12)+.05*sin(v.x*7.+t*.3);
  float w=.19+.07*sin(v.x*3.3-S*1.4+t*.2);
  float al=1.-smoothstep(w*.55,w,abs(v.y-y0));
  if(al<=0.){gl_FragColor=vec4(0.);return;}
  vec2 p=vec2(v.x*a,(v.y-y0)*1.4)*2.2;
  float e=.01;float h=H(p),hx=H(p+vec2(e,0.)),hy=H(p+vec2(0.,e));
  vec3 n=normalize(vec3((h-hx)/e*.45,(h-hy)/e*.45,1.));
  vec3 L=normalize(vec3(-.5,.6,.7));
  float dif=clamp(dot(n,L),0.,1.);
  float sp=pow(clamp(dot(reflect(-L,n),vec3(0.,0.,1.)),0.,1.),26.);
  vec3 base=mix(vec3(.30,.03,.06),vec3(.9,.52,.15),smoothstep(-.6,.75,h));
  vec3 col=base*(.3+.85*dif)+sp*vec3(1.,.86,.55)*.85;
  gl_FragColor=vec4(col*al,al);
}`
function setupSilk(tier) {
  const band = $('[data-silk-band]')
  const canvas = $('[data-silk]')
  if (!band || !canvas || tier < 2) return
  const ctx = glProgram(canvas, SILK, { alpha: true, premultipliedAlpha: true })
  if (!ctx) return
  const { gl, U } = ctx
  const g = track(band)
  const scale = tier >= 3 ? Math.min(dpr(), 1.5) * 0.75 : 0.6
  let visible = false
  let lost = false
  const t0 = performance.now()
  const size = () => { canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale)); canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale)); gl.viewport(0, 0, canvas.width, canvas.height) }
  size()
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick() })
  io.observe(band)
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; band.classList.remove('gl') })
  jobs.push({
    write(now) {
      if (!visible || lost) return false
      gl.uniform2f(U.R, canvas.width, canvas.height)
      gl.uniform1f(U.t, (now - t0) / 1000)
      gl.uniform1f(U.S, progress(g, 'cover', sy))
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      stats.silkFrames++
      if (!band.classList.contains('gl')) { band.classList.add('gl'); stats.silk = true }
      return true
    },
    resize: size,
  })
  return () => { io.disconnect(); band.classList.remove('gl'); const ext = gl.getExtension('WEBGL_lose_context'); ext && ext.loseContext() }
}

/* ---------- 2. Signature plates on a turning table: drag, swipe, buttons, keys ---------- */
function setupRing() {
  const wrap = $('[data-ring]')
  const list = $('[data-ring-list]')
  const cards = $$('[data-card]', list)
  const dims = cards.map((c) => $('.plate-dim', c))
  const infos = $$('[data-di]')
  const info = $('[data-info]')
  const ctrl = $('[data-ring-ctrl]')
  const now = $('[data-now]')
  const status = $('[data-status]')
  const goWrap = $('[data-go-wrap]')
  const go = $('[data-go]')
  const n = cards.length
  if (!n) return
  doc.classList.add('ring-3d')
  ctrl.hidden = false
  info.hidden = false
  goWrap.hidden = false
  const step = (Math.PI * 2) / n
  let W = 300
  let Rx = 280
  let Rz = 330
  let Ry = 36
  let pos = 0
  let target = 0
  let vel = 0
  let drawn = NaN
  let drag = null
  let active = -1
  const measure = () => { W = cards[0].offsetWidth; const wide = innerWidth >= 1100; Rx = W * (wide ? 1.3 : 1.0); Rz = W * 1.5; Ry = W * 0.32; drawn = NaN }
  measure()
  const wrapD = (d) => ((((d % n) + n + n / 2) % n) - n / 2)
  const goTo = (i) => { target = target + wrapD(i - target); kick() }

  jobs.push({
    write(t, dt) {
      let moving = false
      if (!drag) {
        const s = dt / 1000
        const acc = 150 * (target - pos) - 2 * Math.sqrt(150) * vel
        vel += acc * s
        pos += vel * s
        if (Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.0005) { pos = target; vel = 0 } else moving = true
      }
      if (pos !== drawn) {
        drawn = pos
        for (let i = 0; i < n; i++) {
          const a = wrapD(i - pos) * step
          const c = Math.cos(a)
          const back = 1 - c // 0 front .. 2 back
          const x = Math.sin(a) * Rx
          const z = -back * Rz
          const y = -back * Ry
          const el = cards[i]
          el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(-Math.sin(a) * 16).toFixed(2)}deg)`
          el.style.opacity = back > 1.6 ? '0' : back > 1.1 ? ((1.6 - back) / 0.5).toFixed(3) : '1'
          el.style.zIndex = String(100 - Math.round(back * 40))
          el.style.pointerEvents = back > 0.8 ? 'none' : ''
          dims[i].style.opacity = Math.min(0.78, back * 0.62).toFixed(3)
        }
        const ai = ((Math.round(pos) % n) + n) % n
        if (ai !== active) {
          if (active >= 0) { cards[active].classList.remove('active'); infos[active].classList.remove('on') }
          active = ai
          cards[ai].classList.add('active')
          infos[ai].classList.add('on')
          now.innerHTML = `<b>${String(ai + 1).padStart(2, '0')}</b> / ${String(n).padStart(2, '0')}`
          const name = infos[ai].querySelector('.di-name').textContent
          status.textContent = `Plate ${ai + 1} of ${n}: ${name}`
          go.href = cards[ai].querySelector('a').getAttribute('href')
          go.textContent = `See ${name} in the menu`
        }
      }
      return moving || !!drag
    },
    resize: measure,
  })

  list.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    const st = { x: e.clientX, y: e.clientY, pos, mode: '', samples: [[e.timeStamp, pos]] }
    const move = (ev) => {
      const dx = ev.clientX - st.x
      const dy = ev.clientY - st.y
      if (!st.mode && Math.hypot(dx, dy) > 6) {
        st.mode = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'
        if (st.mode === 'h') { drag = st; vel = 0; list.setPointerCapture(ev.pointerId); list.classList.add('dragging') }
      }
      if (st.mode !== 'h') return
      pos = st.pos - dx / (Rx * step)
      st.samples.push([ev.timeStamp, pos])
      if (st.samples.length > 6) st.samples.shift()
      kick()
    }
    const up = () => {
      list.removeEventListener('pointermove', move)
      list.removeEventListener('pointerup', up)
      list.removeEventListener('pointercancel', up)
      if (st.mode === 'h') {
        const [t0, p0] = st.samples[0]
        const [t1, p1] = st.samples[st.samples.length - 1]
        vel = clamp(t1 > t0 ? ((p1 - p0) / (t1 - t0)) * 1000 : 0, -10, 10)
        target = Math.round(pos + vel * 0.2)
        list.classList.remove('dragging')
        drag = null
        list.dataset.dragged = '1'
        setTimeout(() => delete list.dataset.dragged, 0)
        kick()
      }
    }
    list.addEventListener('pointermove', move, { passive: true })
    list.addEventListener('pointerup', up)
    list.addEventListener('pointercancel', up)
  }, { passive: true })
  list.addEventListener('click', (e) => {
    const a = e.target.closest('a')
    if (!a) return
    if (list.dataset.dragged) { e.preventDefault(); return }
    const i = cards.indexOf(a.parentElement)
    if (i !== active) { e.preventDefault(); goTo(i) }
  })
  list.addEventListener('focusin', (e) => { const i = cards.indexOf(e.target.closest('[data-card]')); if (i >= 0) goTo(i) })
  $('[data-prev]').addEventListener('click', () => { target = Math.round(target) - 1; kick() })
  $('[data-next]').addEventListener('click', () => { target = Math.round(target) + 1; kick() })
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { target = Math.round(target) - 1; kick() }
    if (e.key === 'ArrowRight') { target = Math.round(target) + 1; kick() }
  })
  scrub(list, [{ opacity: 0.35, transform: 'translate3d(0,48px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], wrap, ['entry', 0, 60])
  kick()
  return () => { doc.classList.remove('ring-3d'); ctrl.hidden = true; info.hidden = true; goWrap.hidden = true; cards.forEach((c) => (c.style.cssText = '')); dims.forEach((d) => (d.style.cssText = '')) }
}

/* ---------- 3-4. Collection: feature photos drift inside their frames, rows rise in, live category chip ---------- */
function setupCollection() {
  {
    doc.classList.add('par')
    $$('[data-par]').forEach((f) => scrub(f.firstElementChild, [{ transform: 'translate3d(0,-6%,0) scale(1.14)' }, { transform: 'translate3d(0,6%,0) scale(1.14)' }], f, 'cover', 'none'))
  }
  $$('[data-dish]').forEach((r) => scrub(r, [{ opacity: 0.001, transform: 'translate3d(0,24px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], r, ['entry', 0, 55], 'none'))
  const chips = new Map($$('[data-cat-link]').map((a) => [a.dataset.catLink, a]))
  const track = $('.cats-track')
  let on = null
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return
    const a = chips.get(e.target.dataset.cat)
    if (!a || a === on) return
    on && on.classList.remove('on')
    on = a
    a.classList.add('on')
    track.scrollTo({ left: a.offsetLeft - track.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce.matches ? 'auto' : 'smooth' })
  }), { rootMargin: '-40% 0px -55% 0px' })
  $$('[data-cat]').forEach((s) => cio.observe(s))
  return () => { doc.classList.remove('par'); cio.disconnect() }
}

/* ---------- 5. Book: the cover opens as you arrive ---------- */
function setupBook() {
  const book = $('[data-book]')
  if (!book) return
  scrub(book, [{ transform: 'rotateX(8deg) rotateY(-34deg)' }, { transform: 'rotateX(8deg) rotateY(-12deg)' }], book, 'cover')
  scrub($('[data-cover]'), [{ offset: 0, transform: 'rotateY(0deg)' }, { offset: 0.35, transform: 'rotateY(0deg)' }, { offset: 1, transform: 'rotateY(-42deg)' }], book, 'cover')
}

/* ---------- boot, and live response to reduced-motion changes ---------- */
let teardown = []
function boot() {
  stats.tier = pickTier()
  doc.classList.toggle('fx', stats.tier > 0)
  if (stats.tier === 0) return
  teardown = [
    setupIntro(stats.tier),
    setupSilk(stats.tier),
    setupRing(),
    setupCollection(),
    setupBook(),
  ].filter(Boolean)
  measureAll()
}
reduce.addEventListener('change', () => {
  teardown.forEach((f) => f()); teardown = []
  anims.forEach((a) => a.cancel()); anims.length = 0; manual.length = 0
  jobs.splice(1); geo.clear(); timelines.clear()
  boot()
})
boot()
