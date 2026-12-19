import { useEffect, useState, type ReactNode } from 'react'
import Equations from './Equations'

/*
 * "Mystery code": shortly after the page opens, a short snippet types itself under the headline,
 * a hint at what AG is for without explaining it. A caret keeps blinking on the last line once it
 * is written, and the argument of simulate(…) starts cycling through physical laws. Reduced motion
 * shows the finished snippet at once.
 */

/** A run of text and its role: k keyword (ink), s the slot the equations replace, default muted. */
type Seg = [text: string, role?: 'k' | 's']
type Line = Seg[]

const CODE: Line[] = [
  [['while', 'k'], [' (unknown) {']],
  [['  world = agent.'], ['simulate', 'k'], ['('], ['question', 's'], [')']],
  [['  '], ['see', 'k'], ['(world)']],
  [['}']]
]

/** The headline is read first; then the snippet starts. */
const START_DELAY = 900
const CHAR_MS = 24
const LINE_PAUSE = 140

const lineText = (l: Line) => l.map((s) => s[0]).join('')

/** When each line starts and how long it types for. */
function schedule(lines: Line[]) {
  let t = 0
  return lines.map((l, i) => {
    if (i) t += LINE_PAUSE
    const start = t
    const dur = lineText(l).length * CHAR_MS
    t += dur
    return { start, dur }
  })
}
const SCHEDULE = schedule(CODE)
const TOTAL = SCHEDULE[SCHEDULE.length - 1]!.start + SCHEDULE[SCHEDULE.length - 1]!.dur

export default function MysteryCode({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [t, setT] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOpen(true)
      setT(TOTAL)
      return
    }
    let raf = 0
    const timer = window.setTimeout(() => {
      setOpen(true)
      const t0 = performance.now()
      const tick = () => {
        const e = performance.now() - t0
        setT(Math.min(e, TOTAL))
        if (e < TOTAL) raf = requestAnimationFrame(tick)
      }
      tick()
    }, START_DELAY)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [])

  const written = open && t >= TOTAL
  const lines = CODE.map((line, i) => {
    const { start, dur } = SCHEDULE[i]!
    if (!open || t < start) return null
    let shown = Math.floor(((t - start) / dur) * lineText(line).length)
    return line.map(([txt, role], k) => {
      const part = txt.slice(0, Math.max(0, shown))
      shown -= txt.length
      if (role === 's' && written) return <span key={k} className="mc-s"><Equations active /></span>
      return part ? <span key={k} className={role ? `mc-${role}` : undefined}>{part}</span> : null
    })
  })
  const caretAt = lines.reduce((at, n, i) => (n === null ? at : i), -1)

  return (
    <div className={`hero ${open ? 'is-open' : ''}`}>
      {children}
      <pre className="mystery" aria-hidden="true">
        {lines.map((n, i) =>
          n === null ? null : (
            <span key={i} className="mc-line">
              {n}
              {i === caretAt && <i className={`mc-caret ${written ? 'is-idle' : ''}`} />}
              {'\n'}
            </span>
          )
        )}
      </pre>
    </div>
  )
}
