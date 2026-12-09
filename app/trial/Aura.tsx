'use client'

import { useEffect, useRef } from 'react'
import styles from './trial.module.css'

/**
 * The PROXe film background (Dialer film v15, Brain launch): violet-into-navy
 * field, five heavily blurred violet lights drifting slowly round the centre,
 * a vignette and faint film grain. Violet/navy only. Static for reduced motion.
 */
const AURA: [number, number, number][] = [
  [138, 36, 255],
  [106, 18, 240],
  [74, 2, 191],
  [124, 58, 237],
  [58, 7, 181],
]
const K = 0.5

function paint(el: HTMLDivElement, t: number) {
  const turn = t * 0.07
  el.style.background = AURA.map(([r, g, b], i) => {
    const a = turn + (i / 5) * Math.PI * 2
    const rad = 34 + Math.sin(t * 0.11 + i * 1.3) * 6
    const x = 50 + Math.cos(a) * rad
    const y = 50 + Math.sin(a) * rad * 0.9
    return `radial-gradient(ellipse 75% 85% at ${x.toFixed(2)}% ${y.toFixed(2)}%, rgba(${r},${g},${b},${K}) 0%, rgba(${r},${g},${b},${(K * 0.45).toFixed(3)}) 35%, transparent 72%)`
  }).join(',')
}

export default function Aura() {
  const lights = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = lights.current
    if (!el) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    paint(el, 0)
    if (still) return
    let raf = 0
    let last = 0
    const loop = (now: number) => {
      // The drift is very slow; ~15 fps is plenty and keeps the page light.
      if (now - last > 66) {
        paint(el, now / 1000)
        last = now
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className={styles.aura} aria-hidden>
      <div className={styles.auraBase} />
      <div ref={lights} className={styles.auraLights} />
      <div className={styles.auraVig} />
      <div className={styles.auraGrain} />
    </div>
  )
}
