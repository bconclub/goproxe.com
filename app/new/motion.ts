/**
 * Movement for /new. Sets --p (0 to 1 across a section's trip up the screen),
 * --e (0 to 1 while it comes into view) and --out on elements; new.css does the
 * rest. Returns its own clean-up. Does nothing but show the leads when the
 * visitor asks for reduced motion.
 */
export function startMotion(root: HTMLElement): () => void {
  const all = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s))
  const rows = all('.rows img').reverse()
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  root.classList.add('js')

  // One-time entrances
  const once = new IntersectionObserver((es) => es.forEach((x) => {
    if (x.isIntersecting) { x.target.classList.remove('off'); once.unobserve(x.target) }
  }), { threshold: 0.35, rootMargin: '0px 0px 60px' })
  all('.price,.faq,.end').forEach((s) => {
    if (s.getBoundingClientRect().top > innerHeight * 0.6) { s.classList.add('off'); once.observe(s) }
  })

  // Things travel with the page and settle softly
  const clamp = (x: number) => Math.max(0, Math.min(1, x))
  const movers = all('.top,.channels,.product,.how,.who li').map((el) => ({ el, p: -1, e: 0, o: 0 }))
  let raf = 0
  const frame = () => {
    const vh = innerHeight
    for (const m of movers) {
      const r = m.el.getBoundingClientRect()
      if (r.bottom < -vh || r.top > vh * 2) continue
      const p = clamp((vh - r.top) / (vh + r.height))
      const e = clamp((vh - r.top) / (m.el.tagName === 'LI' ? vh * 0.36 : Math.min(vh, r.height) * 0.8))
      const o = clamp(-r.top / r.height)
      if (m.p < 0) { m.p = p; m.e = e; m.o = o }
      m.p += (p - m.p) * 0.14; m.e += (e - m.e) * 0.14; m.o += (o - m.o) * 0.14
      m.el.style.setProperty('--p', m.p.toFixed(4))
      m.el.style.setProperty('--e', m.e.toFixed(4))
      if (m.el.classList.contains('top')) m.el.style.setProperty('--out', m.o.toFixed(4))
    }
    raf = requestAnimationFrame(frame)
  }
  frame()

  // Leads land in the inbox one by one, hold, then start again
  let on = false
  let timer = 0
  const land = (i: number) => {
    if (!on) return
    if (i < rows.length) {
      rows[i].classList.add('in')
      timer = window.setTimeout(land, i < 4 ? 260 : 820, i + 1)
    } else {
      timer = window.setTimeout(() => {
        rows.forEach((r, k) => { if (k > 3) r.classList.remove('in') })
        timer = window.setTimeout(land, 700, 4)
      }, 4200)
    }
  }
  const phone = new IntersectionObserver(([x]) => {
    if (x.isIntersecting && !on) { on = true; land(0) }
    else if (!x.isIntersecting && on) { on = false; clearTimeout(timer); rows.forEach((r) => r.classList.remove('in')) }
  }, { threshold: 0.2 })
  all('.phone.front').forEach((el) => phone.observe(el))

  return () => { on = false; clearTimeout(timer); cancelAnimationFrame(raf); once.disconnect(); phone.disconnect() }
}
