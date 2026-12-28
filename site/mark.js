// The BrightStack mark for the plain HTML pages, drawn and animated exactly like the home page's
// AnimatedMark: a bright line traces each layer from the top down, then the solid layers build back
// up from the bottom one, every 3 seconds. Put <span data-bs-mark></span> where the mark should go.

const LAYERS = [
  'M50 7 L7 31 V39 L50 63 L79 46.5 Q86 42 86 34.5 Q86 27 79 23 Z',
  'M50 34 L7 58 V66 L50 90 L79 73.5 Q86 69 86 61.5 Q86 54 79 50 Z',
  'M50 61 L7 85 V93 L50 117 L85 97 Q93 92 93 83.5 Q93 75 85 70.5 Z',
]
const CYCLE = 3000
let n = 0

function markSvg(id) {
  const mask = (k, d) => `<mask id="${id}m${k}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="108" height="133"><rect x="-4" y="-4" width="108" height="133" fill="#fff"/><path d="${d}" fill="#000" stroke="#000" stroke-width="20" stroke-linejoin="round"/></mask>`
  const layer = (d, i) => `<g${i ? ` mask="url(#${id}m${i + 1})"` : ''}>
    <path class="solid" d="${d}" pathLength="100" stroke-dasharray="100 100" stroke="currentColor" stroke-width="13" stroke-linejoin="round"/>
    <path class="trace" d="${d}" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="100" stroke="url(#${id}g)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 3px rgba(242,243,245,.9))"/>
  </g>`
  return `<svg class="bs-mark" viewBox="-4 -4 108 133" fill="none" aria-hidden="true"><defs>${mask(2, LAYERS[0])}${mask(3, LAYERS[1])}<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9cdd3"/></linearGradient></defs>${LAYERS.map(layer).join('')}</svg>`
}

function animate(svg) {
  if (!svg.animate) return
  svg.querySelectorAll('.trace').forEach((p, i) => {
    const s = 0.02 + i * 0.1
    p.animate([
      { strokeDashoffset: 100, opacity: 1, offset: 0 },
      { strokeDashoffset: 100, opacity: 1, offset: s, easing: 'ease-in-out' },
      { strokeDashoffset: 0, opacity: 1, offset: s + 0.3 },
      { strokeDashoffset: 0, opacity: 0, offset: Math.min(0.85, s + 0.5) },
      { strokeDashoffset: 0, opacity: 0, offset: 1 },
    ], { duration: CYCLE, iterations: Infinity })
  })
  svg.querySelectorAll('.solid').forEach((p, i) => {
    const s = 0.42 + (2 - i) * 0.08
    p.animate([
      { strokeDashoffset: 100, opacity: 0.18, offset: 0 },
      { strokeDashoffset: 100, opacity: 0.18, offset: s, easing: 'cubic-bezier(.16,1,.3,1)' },
      { strokeDashoffset: 0, opacity: 1, offset: s + 0.2 },
      { strokeDashoffset: 0, opacity: 1, offset: 0.94, easing: 'ease-in' },
      { strokeDashoffset: 100, opacity: 0.18, offset: 1 },
    ], { duration: CYCLE, iterations: Infinity })
  })
}

document.querySelectorAll('[data-bs-mark]').forEach(el => {
  el.outerHTML = markSvg(`bsmark${n++}`)
})
document.querySelectorAll('svg.bs-mark').forEach(animate)
