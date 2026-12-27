/**
 * Movement and touch for /new. Scroll sets --p (0 to 1 across a section's trip
 * up the screen), --e (0 to 1 while it comes into view) and --out; new.css does
 * the rest. Everything with data-act answers a tap. Returns its own clean-up.
 * With reduced motion, taps still work but nothing moves on its own.
 */
type P = { x: number; y: number }
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export function startMotion(root: HTMLElement): () => void {
  const all = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s))
  const one = (s: string) => root.querySelector<HTMLElement>(s)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  let alive = true

  // A burst of powder, grass or saunf from one point, falling away
  const burst = (at: P, colours: string[], n = 34, size = 1, seed = false) => {
    if (calm) return
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i')
      const s = (seed ? 9 + Math.random() * 6 : 5 + Math.random() * 13) * size
      d.className = 'bit'
      d.style.cssText = `left:${at.x}px;top:${at.y}px;width:${s}px;height:${seed ? s * 2 : s}px;background:${colours[i % colours.length]}`
      root.appendChild(d)
      const a = Math.random() * Math.PI * 2, v = (70 + Math.random() * 210) * size
      const x = Math.cos(a) * v, y = Math.sin(a) * v - 90 * size, r = Math.random() * 900 - 450
      d.animate([
        { transform: 'translate(-50%,-50%)' },
        { transform: `translate(${x}px,${y}px) rotate(${r / 2}deg)`, offset: 0.4, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${x * 1.35}px,${y + 420 * size}px) rotate(${r}deg) scale(.5)` },
      ], { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => d.remove()
    }
  }
  const middle = (el: Element): P => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }
  // The one reaction everything shares: squash under the finger, spring back
  const poke = (el: Element | null, turn = 5) => {
    if (!el || calm) return
    el.animate([{ transform: 'none' }, { transform: `scale(.93) rotate(${-turn}deg)` }, { transform: `scale(1.05) rotate(${turn}deg)` }, { transform: `scale(.985) rotate(${-turn / 3}deg)` }, { transform: 'none' }], { duration: 620, easing: 'ease-out' })
  }

  // The shot: ball comes in, he hits it out of the ground, it hangs over the headline
  const bat = one('.bat'), ball = one('.ball'), who = one('.whos')
  let busy = false
  const pose = (n: number) => bat?.querySelectorAll('img').forEach((m) => m.classList.toggle('on', m.classList.contains(`b${n}`)))
  const swing = async () => {
    if (busy || !bat || !ball || calm) return
    busy = true
    if (who) who.textContent = 'Who’s'
    ball.getAnimations().forEach((a) => a.cancel())
    ball.classList.remove('gone')
    pose(2)
    const b = bat.getBoundingClientRect(), r = ball.getBoundingClientRect(), c = middle(ball)
    const hit = { x: b.left + b.width * 0.1 - c.x, y: b.top + b.height * 0.54 - c.y }
    const small = Math.min(1, (b.width * 0.055) / r.width)
    const to = (x: number, y: number, s: number, t: number) => `translate(${x}px,${y}px) scale(${s}) rotate(${t}deg)`
    const hold = 'forwards' as const
    ball.animate([{ transform: to(-c.x - r.width, hit.y - b.height * 0.2, small, -500) }, { transform: to(hit.x, hit.y, small, 0) }], { duration: 520, easing: 'cubic-bezier(.4,.1,.8,.8)', fill: hold })
    await wait(430); if (!alive) return
    pose(3); await wait(90); if (!alive) return
    burst({ x: c.x + hit.x, y: c.y + hit.y }, ['#fff', '#dfff1f'], 16, 0.7)
    ball.animate([{ transform: to(hit.x, hit.y, small, 0) }, { transform: to(-c.x * 0.35, -c.y - r.height * 2.2, 2.3, 900) }], { duration: 560, easing: 'cubic-bezier(.15,.5,.5,1)', fill: hold })
    await wait(110); if (!alive) return
    pose(1); poke(bat.querySelector('.b1'), 1.2)
    await wait(760); if (!alive) return
    const fall = ball.animate([{ transform: to(-r.width * 0.5, -c.y - r.height * 1.4, 1.25, 300) }, { transform: to(0, 0, 1, 0) }], { duration: 1500, easing: 'cubic-bezier(.12,.7,.2,1)', fill: hold })
    await fall.finished.catch(() => {})
    fall.cancel()
    busy = false
  }
  const catchBall = async () => {
    if (busy || !ball) return
    burst(middle(ball), ['#dfff1f', '#fff', '#d3122a'], 30)
    ball.classList.add('gone')
    if (who) { who.textContent = 'PROXe’s'; poke(who, 2) }
    await wait(2600)
    if (alive && !calm && ball.classList.contains('gone')) void swing()
    else ball.classList.remove('gone')
  }

  // What a tap does
  let weight = 0
  const acts: Record<string, (el: HTMLElement, at: P) => void> = {
    swing: () => { void swing() },
    catch: () => { void catchBall() },
    bowl: (el) => {
      const k = el.dataset.k, bowl = one(`.thali [data-k="${k}"]`), li = one(`.channels li [data-k="${k}"]`)
      if (!bowl) return
      burst(middle(bowl), [el.dataset.c ?? '#fff'], 46, Math.max(0.6, innerWidth / 1500))
      if (!calm) bowl.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-50%) scale(1.22) rotate(-9deg)' }, { transform: 'translate(-50%,-50%) scale(.96) rotate(4deg)' }, { transform: 'translate(-50%,-50%)' }], { duration: 750, easing: 'ease-out' })
      if (li) { li.classList.add('hit'); setTimeout(() => li.classList.remove('hit'), 900) }
    },
    ask: (el) => {
      const said = el.classList.toggle('answered')
      el.textContent = (said ? el.dataset.a : el.dataset.q) ?? ''
      poke(el, 1.5)
    },
    hand: (el, at) => { el.classList.toggle('up'); burst(at, ['#fff', '#000'], 10, 0.6) },
    scale: (el, at) => { weight = weight >= 80 ? -70 : weight + 40; el.style.setProperty('--w', `${weight}deg`); poke(el.querySelector('img'), 1); burst(at, ['#ffa51f', '#fff'], 12, 0.7) },
    clock: (el) => { el.classList.remove('jump'); void el.offsetWidth; el.classList.add('jump') },
    who: (el, at) => { const im = el.querySelector('img'); if (im && !calm) im.animate([{ rotate: '0deg', scale: '1' }, { rotate: '200deg', scale: '1.18' }, { rotate: '360deg', scale: '1' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' }); burst(at, ['#000', '#fff'], 12, 0.7) },
    saunf: (el) => { const r = el.getBoundingClientRect(); burst({ x: r.left + r.width * 0.78, y: r.top + r.height * 0.84 }, ['#f0439b', '#8dc63f', '#fff', '#ffd51f'], 40, 1, true); poke(el.querySelector('img'), 0.8) },
    horn: (el) => { poke(el.querySelector('img'), 4); all('.faq details').forEach((d, i) => { if (!calm) d.animate([{ transform: 'none' }, { transform: 'translateX(26px)' }, { transform: 'none' }], { duration: 420, delay: 90 * i, easing: 'ease-out' }) }) },
  }
  let dragged = false
  const onClick = (ev: MouseEvent) => {
    const el = (ev.target as Element).closest<HTMLElement>('[data-act]')
    if (dragged) { dragged = false; return }
    if (el) return acts[el.dataset.act ?? '']?.(el, ev.clientX || ev.clientY ? { x: ev.clientX, y: ev.clientY } : middle(el))
    // Bare colour answers too: a puff of whatever is on this screen
    const sec = (ev.target as Element).closest('section')
    if (sec && !(ev.target as Element).closest('a,button,input,details,video,label')) burst({ x: ev.clientX, y: ev.clientY }, ['#dfff1f', '#fff'], 9, 0.55)
  }
  root.addEventListener('click', onClick)

  // The thali turns under your finger, then swings back upright
  const thali = one('.thali')
  let spin = 0, vel = 0, held = false, last = 0, travel = 0
  const angle = (e: PointerEvent) => { const c = middle(thali!); return (Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180) / Math.PI }
  const down = (e: PointerEvent) => { held = true; travel = 0; last = angle(e) }
  const move = (e: PointerEvent) => {
    if (!held) return
    const a = angle(e); let d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360
    spin += d; vel = d; last = a; travel += Math.abs(d); if (travel > 6) dragged = true
  }
  const up = () => { if (!held) return; held = false; if (dragged) setTimeout(() => { dragged = false }, 60) }
  thali?.addEventListener('pointerdown', down)
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)

  // Objects lean towards the pointer
  let mx = 0, my = 0, tx = 0, ty = 0
  const lean = (e: PointerEvent) => { if (e.pointerType === 'mouse') { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1 } }
  addEventListener('pointermove', lean)

  const stop = () => {
    alive = false
    root.removeEventListener('click', onClick)
    thali?.removeEventListener('pointerdown', down)
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('pointermove', lean)
    all('.bit').forEach((b) => b.remove())
  }
  if (calm) return stop
  root.classList.add('js')

  // One-time entrances
  const once = new IntersectionObserver((es) => es.forEach((x) => {
    if (x.isIntersecting) { x.target.classList.remove('off'); once.unobserve(x.target) }
  }), { threshold: 0.3, rootMargin: '0px 0px 60px' })
  all('.price,.faq,.end').forEach((s) => {
    if (s.getBoundingClientRect().top > innerHeight * 0.6) { s.classList.add('off'); once.observe(s) }
  })

  // Things travel with the page and settle softly
  const movers = all('.top,.channels,.product,.how,.who li').map((el) => ({ el, p: -1, e: 0, o: 0 }))
  let raf = 0
  const frame = () => {
    const vh = innerHeight
    mx += (tx - mx) * 0.08; my += (ty - my) * 0.08
    root.style.setProperty('--mx', mx.toFixed(3)); root.style.setProperty('--my', my.toFixed(3))
    if (thali) {
      if (!held) { vel = (vel - (spin % 360) * 0.012) * 0.93; spin += vel }
      thali.style.setProperty('--spin', `${spin.toFixed(2)}deg`)
    }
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

  // First shot once the batsman's three pictures are in
  void Promise.all(Array.from(bat?.querySelectorAll('img') ?? []).map((m) => m.decode().catch(() => {}))).then(() => wait(500)).then(() => { if (alive && scrollY < innerHeight * 0.5) void swing() })

  return () => { stop(); cancelAnimationFrame(raf); once.disconnect() }
}
