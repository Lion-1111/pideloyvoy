"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { gsap } from "gsap"

export type Dish = {
  /** The thin first title line, e.g. "Burrito". */
  title: string
  /** The heavy second title line, e.g. "El Patrón". */
  subtitle: string
  /** Plate photo */
  image: string
  alt?: string
  /** Small line above the title. */
  eyebrow?: string
  /** Two-line label under the thumbnail. Defaults to title + subtitle. */
  label?: string
  rating: number
  price?: number
  chef: string
  /** Kitchen or restaurant, under the chef's name. */
  kitchen?: string
  description: string
  likes: number
  ingredients?: string[]
  /** Badge and band colour: hex or rgb(), so the band can morph between dishes. */
  accent: string
}

export type DishOrbitCarouselProps = {
  dishes: Dish[]
  /** Section height on desktop. */
  height?: string
  /** Optional photo behind the display, washed by the theme background. */
  backdrop?: string
  /** Auto-advance interval in ms (0 disables autoplay). */
  autoplayMs?: number
  onPlay?: (dish: Dish, index: number) => void
  onOrder?: (dish: Dish, index: number) => void
  onChange?: (index: number) => void
  className?: string
}

export function wrapIndex(i: number, n: number): number {
  if (n <= 0) return 0
  return ((Math.round(i) % n) + n) % n
}

export function stepDirection(from: number, to: number, n: number): 1 | -1 {
  if (n <= 0) return 1
  const fwd = (((to - from) % n) + n) % n
  return fwd <= n - fwd ? 1 : -1
}

export function stripStart(index: number, n: number, visible: number): number {
  if (n <= visible) return 0
  return Math.max(0, Math.min(index - 1, n - visible))
}

export function fitSize(chars: number, max: number, width: number, em: number): number {
  return Math.min(max, width / (Math.max(1, chars) * em))
}

export function arcPath(a0: number, a1: number, cx: number, cy: number, r: number, w: number, steps = 48): string {
  const outer: string[] = []
  const inner: string[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = ((a0 + (a1 - a0) * t) * Math.PI) / 180
    const h = (w / 2) * Math.pow(Math.sin(Math.PI * t), 0.45)
    const c = Math.cos(a)
    const s = Math.sin(a)
    outer.push((cx + c * (r + h)).toFixed(1) + " " + (cy + s * (r + h)).toFixed(1))
    inner.push((cx + c * (r - h)).toFixed(1) + " " + (cy + s * (r - h)).toFixed(1))
  }
  return "M" + outer.join("L") + "L" + inner.reverse().join("L") + "Z"
}

export const ARC_REST = [[50, 98], [46, 124], [60, 126], [40, 100]]
export function arcRest(index: number): number[] {
  return ARC_REST[((index % ARC_REST.length) + ARC_REST.length) % ARC_REST.length]
}

export const ARC_SWEEP = [38, 146]

const ORBIT_X = 299
const ORBIT_Y = -450
const ORBIT_R = 650
const SWING = 50
const ITEM = 118
const VISIBLE = 4

const CSS =
  ".dsh-root{position:relative;overflow:hidden;width:100%;background:#181412;color:#faf6f0;" +
  "font-family:var(--font-body, ui-sans-serif,system-ui,sans-serif);container-type:inline-size;-webkit-tap-highlight-color:transparent}" +
  ".dsh-root *{box-sizing:border-box}" +
  ".dsh-bd{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;pointer-events:none}" +
  ".dsh-wash{position:absolute;inset:0;background:color-mix(in oklab,#181412 38%,transparent);pointer-events:none}" +
  ".dsh-dim{position:absolute;inset:0;background:#181412;mix-blend-mode:multiply;opacity:.72;pointer-events:none}" +
  ".dsh-root:focus-visible{outline:2px solid #e05a2b;outline-offset:-4px}" +
  ".dsh-canvas{position:absolute;left:50%;top:50%;width:960px;height:520px;transform:translate(-50%,-50%) scale(var(--dsh-s,1));transform-origin:50% 50%}" +
  ".dsh-arc{position:absolute;left:0;top:0;width:960px;height:520px;overflow:visible;pointer-events:none}" +
  ".dsh-btn{appearance:none;border:0;background:none;color:inherit;font:inherit;padding:0;margin:0;cursor:pointer}" +
  ".dsh-btn:focus-visible{outline:2px solid #e05a2b;outline-offset:3px;border-radius:10px}" +
  ".dsh-ico{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}" +
  ".dsh-pager{position:absolute;left:76px;top:155px;display:flex;flex-direction:column;align-items:center;gap:7px}" +
  ".dsh-dot{width:14px;height:10px;display:grid;place-items:center}" +
  ".dsh-dot i{display:block;width:3px;height:3px;border-radius:3px;background:currentColor;opacity:.4;transition:height .45s cubic-bezier(.3,.7,.2,1),opacity .3s}" +
  ".dsh-dot[aria-current] i{height:22px;opacity:.95;background:#e05a2b}" +
  ".dsh-dot[aria-current]{height:26px}" +
  ".dsh-dot{transition:height .45s cubic-bezier(.3,.7,.2,1)}" +
  ".dsh-plates{position:absolute;left:130px;top:68px;width:245px;height:245px;touch-action:pan-y}" +
  ".dsh-orbit{position:absolute;inset:0;transform-origin:69% -217%;visibility:hidden;will-change:transform}" +
  ".dsh-orbit>img{display:block;width:245px;height:245px;max-width:none;object-fit:cover;border-radius:50%;user-select:none;-webkit-user-drag:none;" +
  "box-shadow:0 20px 36px rgba(0,0,0,.45), 0 4px 10px rgba(0,0,0,.25);border:3px solid rgba(255,255,255,0.08)}" +
  ".dsh-head{position:absolute;left:392px;top:82px;width:315px;height:150px}" +
  ".dsh-hd{position:absolute;inset:0;visibility:hidden}" +
  ".dsh-eye{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#e05a2b;margin:0 0 4px 2px}" +
  ".dsh-t1,.dsh-t2{display:block;white-space:nowrap;line-height:1;text-transform:uppercase;margin:0}" +
  ".dsh-t1{font-weight:200;letter-spacing:-.015em;margin-top:6px}" +
  ".dsh-t2{font-weight:800;letter-spacing:-.025em;margin-top:6px;opacity:.95}" +
  ".dsh-acts{position:absolute;left:394px;top:262px;display:flex;align-items:center;gap:14px;font-size:12.5px;font-weight:600}" +
  ".dsh-acts .dsh-btn{display:flex;align-items:center;gap:8px;padding:10px 18px;border-radius:99px;background:rgba(255,255,255,0.08);transition:all .2s}" +
  ".dsh-acts .dsh-btn:hover{background:rgba(255,255,255,0.16);transform:translateY(-1px)}" +
  ".dsh-acts .dsh-order-btn{background:#e05a2b;color:#fff;box-shadow:0 8px 20px -6px rgba(224,90,43,0.5)}" +
  ".dsh-acts .dsh-order-btn:hover{background:#c94d22}" +
  ".dsh-acts .dsh-ico{width:13px;height:13px}" +
  ".dsh-acts .dsh-fill{fill:currentColor;stroke:none}" +
  ".dsh-card{position:absolute;left:718px;top:66px;width:236px;padding:18px 20px 20px;border-radius:20px;" +
  "background:rgba(30,24,20,0.9);color:#faf6f0;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);" +
  "border:1px solid rgba(255,255,255,0.1);box-shadow:0 18px 40px -24px rgba(0,0,0,.6)}" +
  ".dsh-tabs{display:flex;justify-content:space-between;padding:0 6px 0 8px;font-size:12px;margin-bottom:16px;border-bottom:1px solid rgba(255,255,255,0.08)}" +
  ".dsh-tab{opacity:.6;font-weight:500;padding:4px 4px 8px;border-bottom:2px solid transparent;margin-bottom:-1px;transition:all .2s}" +
  ".dsh-tab[aria-selected=true]{opacity:1;font-weight:700;border-bottom-color:#e05a2b}" +
  ".dsh-bodies{display:grid}" +
  ".dsh-body{grid-area:1/1;visibility:hidden}" +
  ".dsh-rate{position:relative;height:60px;margin:0 0 12px 4px;display:flex;align-items:center;justify-content:space-between}" +
  ".dsh-badge{position:relative;width:46px;height:60px;border-radius:10px}" +
  ".dsh-badge svg{position:absolute;left:17px;bottom:8px;width:12px;height:12px;fill:#fff;opacity:.9}" +
  ".dsh-num{position:absolute;left:10px;top:4px;font-size:32px;font-weight:700;letter-spacing:-.04em;line-height:1;color:#fff}" +
  ".dsh-price{font-size:26px;font-weight:800;color:#e05a2b;letter-spacing:-0.02em}" +
  ".dsh-chef{font-size:17px;font-weight:600;letter-spacing:-.01em;margin:0}" +
  ".dsh-kit{font-size:10.5px;opacity:.6;margin:3px 0 10px}" +
  ".dsh-desc{font-size:12px;line-height:1.42;margin:0;min-height:54px;opacity:.88}" +
  ".dsh-ing{display:flex;flex-wrap:wrap;gap:5px;margin:0;padding:0;list-style:none;min-height:54px;align-content:flex-start}" +
  ".dsh-ing li{font-size:11px;padding:4px 9px;border-radius:99px;background:rgba(255,255,255,.1);color:#faf6f0}" +
  ".dsh-react{display:flex;gap:10px;margin-top:16px}" +
  ".dsh-like{display:flex;align-items:center;gap:8px;height:34px;padding:0 14px 0 10px;border-radius:99px;font-size:10.5px;" +
  "background:rgba(255,255,255,.08);transition:background .25s}" +
  ".dsh-meh{width:34px;height:34px;display:grid;place-items:center;border-radius:99px;background:rgba(255,255,255,.08)}" +
  ".dsh-react .dsh-ico{width:15px;height:15px}" +
  ".dsh-react [aria-pressed=true] .dsh-ico{fill:#e05a2b;stroke:#e05a2b}" +
  ".dsh-strip{position:absolute;left:130px;top:362px;width:550px;height:122px;display:flex;align-items:center}" +
  ".dsh-arrow{width:36px;height:36px;display:grid;place-items:center;flex:none;border-radius:99px;background:rgba(255,255,255,0.06);transition:background .2s}" +
  ".dsh-arrow:hover{background:rgba(255,255,255,0.16)}" +
  ".dsh-arrow svg{width:11px;height:14px;fill:currentColor}" +
  ".dsh-win{position:relative;width:" + ITEM * VISIBLE + "px;height:122px;overflow:hidden;flex:none;margin:0 4px;" +
  "-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}" +
  ".dsh-track{position:absolute;left:0;top:0;display:flex;transition:transform .6s cubic-bezier(.65,0,.35,1)}" +
  ".dsh-th{width:" + ITEM + "px;height:122px;display:flex;justify-content:center;padding-top:3px}" +
  ".dsh-th .dsh-btn{width:88px;height:116px;border-radius:14px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:9px 6px 0;transition:all .35s}" +
  ".dsh-th .dsh-btn:hover{background:rgba(255,255,255,.06)}" +
  ".dsh-th .dsh-btn[aria-current]{background:rgba(255,255,255,.13);box-shadow:0 10px 24px -16px rgba(0,0,0,.5);outline:1px solid rgba(224,90,43,0.45)}" +
  ".dsh-th img{width:56px;height:56px;max-width:none;object-fit:cover;border-radius:50%;box-shadow:0 4px 10px rgba(0,0,0,.35);transition:transform .45s}" +
  ".dsh-th .dsh-btn[aria-current] img{transform:scale(1.08)}" +
  ".dsh-th span{font-size:10px;line-height:1.25;text-align:center;font-weight:500;opacity:.85;max-width:78px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}" +
  ".dsh-mob-nav{display:none}" +
  ".dsh-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@container (max-width:639px){" +
  ".dsh-root{height:auto !important;padding:28px 0 36px;min-height:500px;overflow-y:visible}" +
  ".dsh-canvas{position:relative;left:auto;top:auto;width:100%;height:auto;transform:none;display:flex;flex-direction:column;align-items:center;padding:28px 12px 36px}" +
  ".dsh-arc{width:220%;height:auto;left:-60%;top:-40px}" +
  ".dsh-pager{display:none}" +
  ".dsh-plates{position:relative;left:auto;top:auto;width:190px;height:190px;margin-top:4px}" +
  ".dsh-orbit>img{width:100%;height:100%}" +
  ".dsh-mob-nav{display:flex;align-items:center;gap:14px;margin-top:14px}" +
  ".dsh-head{position:relative;left:auto;top:auto;width:100%;height:auto;min-height:0;margin-top:16px;display:grid}" +
  ".dsh-hd{grid-area:1/1;position:relative;inset:auto;text-align:center;transform:none;transform-origin:50% 0}" +
  ".dsh-t1,.dsh-t2{white-space:normal;overflow-wrap:break-word}" +
  ".dsh-acts{position:relative;left:auto;top:auto;margin-top:18px;width:100%;flex-wrap:wrap;justify-content:center;gap:10px}" +
  ".dsh-card{position:relative;left:auto;top:auto;width:100%;max-width:420px;margin-top:24px;max-height:none;overflow-y:visible}" +
  ".dsh-strip{display:none}" +
  "}" +
  "@media (prefers-reduced-motion:reduce){.dsh-track,.dsh-dot,.dsh-dot i,.dsh-th .dsh-btn,.dsh-th img,.dsh-like{transition:none}}"

const HIDE_1 = "inset(0% 0% 0% 100%)"
const HIDE_2 = "inset(0% 100% 0% 0%)"
const SHOW = "inset(0% 0% 0% 0%)"

const Icon = {
  play: <svg className="dsh-ico dsh-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.5z" /></svg>,
  order: <svg className="dsh-ico dsh-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5 3 15h18zM3 18h18v2.5H3z" /></svg>,
  up: <svg className="dsh-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v10H3.5V10zM7 10l4-7c1.6 0 2.6 1.2 2.2 2.8L12.6 9H19a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 17.7 20H7" /></svg>,
  down: <svg className="dsh-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 14V4h3.5v10zM17 14l-4 7c-1.6 0-2.6-1.2-2.2-2.8l.6-3.2H5a2 2 0 0 1-2-2.3l1.3-7A2 2 0 0 1 6.3 4H17" /></svg>,
}

export function DishOrbitCarousel({
  dishes,
  height = "clamp(580px, 84vh, 700px)",
  backdrop,
  autoplayMs = 6000,
  onPlay,
  onOrder,
  onChange,
  className,
}: DishOrbitCarouselProps) {
  const n = dishes.length
  const [rawIndex, setIndex] = useState(0)
  const [containerWidth, setContainerWidth] = useState(960)
  const index = n > 0 ? Math.min(rawIndex, n - 1) : 0
  const [tab, setTab] = useState<"overview" | "ingredients">("overview")
  const [liked, setLiked] = useState<Record<number, boolean>>({})
  const [disliked, setDisliked] = useState<Record<number, boolean>>({})
  const [hovered, setHovered] = useState(false)
  const [addedFeedback, setAddedFeedback] = useState(false)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const indexRef = useRef(0)
  indexRef.current = index
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const orbits = useRef<(HTMLDivElement | null)[]>([])
  const heads = useRef<(HTMLDivElement | null)[]>([])
  const bodies = useRef<(HTMLDivElement | null)[]>([])
  const arcRef = useRef<SVGPathElement | null>(null)
  const arc = useRef({ a0: 0, a1: 0 })
  const shown = useRef(-1)
  const dirRef = useRef<1 | -1>(1)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const reducedRef = useRef(false)
  const swipe = useRef<{ x: number; y: number } | null>(null)

  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const fit = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      setContainerWidth(w)
      if (w < 640) return
      el.style.setProperty("--dsh-s", String(Math.min((w - 24) / 960, (h - 24) / 520, 1.32)))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => { reducedRef.current = mq.matches }
    on()
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])

  useLayoutEffect(() => {
    if (n === 0) return
    const from = shown.current >= n ? -1 : shown.current
    const to = index
    const parts = (i: number) => {
      const head = heads.current[i]
      return {
        orbit: orbits.current[i],
        head,
        eye: head && head.querySelector(".dsh-eye"),
        t1: head && head.querySelector(".dsh-t1"),
        t2: head && head.querySelector(".dsh-t2"),
        body: bodies.current[i],
      }
    }
    const drawArc = () =>
      arcRef.current?.setAttribute("d", arcPath(arc.current.a0, arc.current.a1, ORBIT_X, ORBIT_Y, ORBIT_R, 118))
    const rest = arcRest(to)
    const tint = dishes[to] ? dishes[to].accent : "transparent"
    if (tlRef.current) tlRef.current.progress(1).kill()
    const b = parts(to)
    if (from === -1 || from === to || reducedRef.current) {
      for (let i = 0; i < n; i++) {
        if (i !== to) {
          const p = parts(i)
          gsap.set([p.orbit, p.head, p.body], { autoAlpha: 0 })
        }
      }
      gsap.set([b.orbit, b.head, b.body, b.eye], { autoAlpha: 1, rotation: 0, y: 0 })
      gsap.set(b.t1, { clipPath: SHOW })
      gsap.set(b.t2, { clipPath: SHOW })
      arc.current.a0 = rest[0]
      arc.current.a1 = rest[1]
      drawArc()
      if (arcRef.current) gsap.set(arcRef.current, { fill: tint })
      shown.current = to
      return
    }
    const a = parts(from)
    const d = dirRef.current
    const tl = gsap.timeline({ onComplete: () => { tlRef.current = null } })
    tlRef.current = tl
    tl.to(a.orbit, { rotation: SWING * d, duration: 0.62, ease: "power2.in" }, 0)
      .set(a.orbit, { autoAlpha: 0, rotation: 0 }, 0.62)
      .fromTo(b.orbit, { autoAlpha: 1, rotation: -SWING * d }, { rotation: 0, duration: 0.95, ease: "power3.out" }, 0.3)
    tl.to(a.t1, { clipPath: HIDE_1, duration: 0.42, ease: "power2.in" }, 0)
      .to(a.t2, { clipPath: HIDE_2, duration: 0.42, ease: "power2.in" }, 0.06)
      .to(a.eye, { autoAlpha: 0, duration: 0.25 }, 0)
      .set(a.head, { autoAlpha: 0 }, 0.5)
      .set(b.head, { autoAlpha: 1 }, 0.5)
      .fromTo(b.eye, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 0.55)
      .fromTo(b.t1, { clipPath: HIDE_1 }, { clipPath: SHOW, duration: 0.7, ease: "power3.out" }, 0.55)
      .fromTo(b.t2, { clipPath: HIDE_2 }, { clipPath: SHOW, duration: 0.7, ease: "power3.out" }, 0.62)
    tl.to(a.body, { autoAlpha: 0, y: -6, duration: 0.3, ease: "power1.in" }, 0.05)
      .set(b.body, { autoAlpha: 1, y: 0 }, 0.4)
    if (b.body) {
      tl.fromTo(b.body.children, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, ease: "power2.out" }, 0.4)
    }
    tl.to(arc.current, { a0: ARC_SWEEP[0], a1: ARC_SWEEP[1], duration: 0.6, ease: "power2.inOut", onUpdate: drawArc }, 0)
      .to(arc.current, { a0: rest[0], a1: rest[1], duration: 0.85, ease: "power3.out", onUpdate: drawArc }, 0.6)
    if (arcRef.current) tl.to(arcRef.current, { fill: tint, duration: 1.1, ease: "power1.inOut" }, 0.1)
    shown.current = to
  }, [index, n, dishes])

  useEffect(() => () => { tlRef.current?.kill() }, [])

  const go = (to: number, dir?: 1 | -1) => {
    if (n < 2) return
    const next = wrapIndex(to, n)
    if (next === indexRef.current) return
    dirRef.current = dir ?? stepDirection(indexRef.current, next, n)
    indexRef.current = next
    setIndex(next)
    onChangeRef.current?.(next)
  }

  const step = (d: 1 | -1) => go(index + d, d)

  // Gentle auto-advance that pauses when user hovers
  useEffect(() => {
    if (n < 2 || autoplayMs <= 0 || hovered) return
    const id = window.setInterval(() => {
      go(indexRef.current + 1, 1)
    }, autoplayMs)
    return () => window.clearInterval(id)
  }, [n, autoplayMs, hovered])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1) }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1) }
  }
  const onPointerDown = (e: React.PointerEvent) => { swipe.current = { x: e.clientX, y: e.clientY } }
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.4) step(dx < 0 ? 1 : -1)
  }

  if (n === 0) return null

  const start = stripStart(index, n, VISIBLE)
  const dish = dishes[index]

  const handleOrderClick = () => {
    if (!dish) return
    onOrder?.(dish, index)
    setAddedFeedback(true)
    window.setTimeout(() => setAddedFeedback(false), 1200)
  }

  const isMobile = containerWidth < 640
  const titleW = isMobile ? containerWidth - 40 : 315
  const subtitleW = isMobile ? containerWidth - 50 : 305

  return (
    <section
      ref={rootRef}
      className={"dsh-root" + (className ? " " + className : "")}
      style={{ height: isMobile ? "auto" : height }}
      role="region"
      aria-roledescription="carousel"
      aria-label="Especialidades del Patrón"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <style>{CSS}</style>
      {backdrop ? <img className="dsh-bd" src={backdrop} alt="" width={1200} height={900} /> : null}
      {backdrop ? <div className="dsh-dim" /> : null}
      {backdrop ? <div className="dsh-wash" /> : null}

      <div className="dsh-canvas">
        <svg className="dsh-arc" viewBox="0 0 960 520" aria-hidden="true">
          <path ref={arcRef} style={{ opacity: 0.34 }} />
        </svg>

        <div className="dsh-pager" role="tablist" aria-label="Elegir platillo">
          {dishes.map((d, i) => (
            <button key={i} type="button" role="tab" className="dsh-btn dsh-dot" aria-selected={i === index}
              aria-current={i === index ? "true" : undefined} aria-label={d.title + " " + d.subtitle} onClick={() => go(i)}>
              <i />
            </button>
          ))}
        </div>

        <div className="dsh-plates" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (swipe.current = null)}>
          {dishes.map((d, i) => (
            <div key={i} ref={(el) => { orbits.current[i] = el }} className="dsh-orbit" aria-hidden={i !== index}>
              <img src={d.image} alt={d.alt ?? d.title + " " + d.subtitle} width={245} height={245} draggable={false} />
            </div>
          ))}
        </div>

        <div className="dsh-mob-nav">
          <button type="button" className="dsh-btn dsh-arrow" aria-label="Platillo anterior" onClick={() => step(-1)}>
            <svg viewBox="0 0 12 16" aria-hidden="true"><path d="M11 0v16L0 8z" /></svg>
          </button>
          <span style={{ fontSize: "12px", opacity: 0.75, fontWeight: 600 }}>
            {index + 1} / {n}
          </span>
          <button type="button" className="dsh-btn dsh-arrow" aria-label="Siguiente platillo" onClick={() => step(1)}>
            <svg viewBox="0 0 12 16" aria-hidden="true"><path d="M1 0v16l11-8z" /></svg>
          </button>
        </div>

        <div className="dsh-head" aria-live="polite">
          {dishes.map((d, i) => (
            <div key={i} ref={(el) => { heads.current[i] = el }} className="dsh-hd" aria-hidden={i !== index}>
              <p className="dsh-eye">{d.eyebrow ?? "#" + (i + 1) + " Platillo favorito"}</p>
              <h2 style={{ margin: 0, font: "inherit" }}>
                <span className="dsh-t1" style={{ fontSize: fitSize(d.title.length, isMobile ? 40 : 54, titleW, 0.56) + "px" }}>{d.title}</span>
                <span className="dsh-t2" style={{ fontSize: fitSize(d.subtitle.length, isMobile ? 44 : 58, subtitleW, 0.64) + "px" }}>{d.subtitle}</span>
              </h2>
            </div>
          ))}
        </div>

        <div className="dsh-acts">
          <button type="button" className="dsh-btn dsh-order-btn" onClick={handleOrderClick}>
            {Icon.order} {addedFeedback ? "✓ Agregado" : `Ordenar ahora${dish?.price ? ` · $${dish.price}` : ""}`}
          </button>
          {onPlay && (
            <button type="button" className="dsh-btn" onClick={() => dish && onPlay?.(dish, index)}>
              {Icon.play} Ver menú
            </button>
          )}
        </div>

        <div className="dsh-card">
          <div className="dsh-tabs" role="tablist" aria-label="Detalles del platillo">
            {(["overview", "ingredients"] as const).map((t) => (
              <button key={t} type="button" role="tab" className="dsh-btn dsh-tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                {t === "overview" ? "Resumen" : "Ingredientes"}
              </button>
            ))}
          </div>
          <div className="dsh-bodies">
            {dishes.map((d, i) => (
              <div key={i} ref={(el) => { bodies.current[i] = el }} className="dsh-body" aria-hidden={i !== index}>
                <div className="dsh-rate">
                  <div className="dsh-badge" style={{ background: d.accent }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" /></svg>
                  </div>
                  <span className="dsh-num" aria-label={"Calificación " + d.rating.toFixed(1) + " de 5"}>{d.rating.toFixed(1)}</span>
                  {d.price !== undefined && (
                    <span className="dsh-price">${d.price}</span>
                  )}
                </div>
                <p className="dsh-chef">{d.chef}</p>
                <p className="dsh-kit">{d.kitchen ?? "Tacos El Patrón"}</p>
                {tab === "overview" || !d.ingredients?.length ? (
                  <p className="dsh-desc">{d.description}</p>
                ) : (
                  <ul className="dsh-ing">{d.ingredients.map((x) => <li key={x}>{x}</li>)}</ul>
                )}
                <div className="dsh-react">
                  <button type="button" className="dsh-btn dsh-like" aria-pressed={!!liked[i]} tabIndex={i === index ? 0 : -1}
                    onClick={() => { setLiked((s) => ({ ...s, [i]: !s[i] })); setDisliked((s) => ({ ...s, [i]: false })) }}>
                    {Icon.up}{d.likes + (liked[i] ? 1 : 0)} me gusta
                  </button>
                  <button type="button" className="dsh-btn dsh-meh" aria-pressed={!!disliked[i]} aria-label="No es para mí" tabIndex={i === index ? 0 : -1}
                    onClick={() => { setDisliked((s) => ({ ...s, [i]: !s[i] })); setLiked((s) => ({ ...s, [i]: false })) }}>
                    {Icon.down}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dsh-strip">
          <button type="button" className="dsh-btn dsh-arrow" aria-label="Platillo anterior" onClick={() => step(-1)}>
            <svg viewBox="0 0 12 16" aria-hidden="true"><path d="M11 0v16L0 8z" /></svg>
          </button>
          <div className="dsh-win">
            <div className="dsh-track" style={{ transform: "translateX(" + -start * ITEM + "px)" }}>
              {dishes.map((d, i) => (
                <div key={i} className="dsh-th">
                  <button type="button" className="dsh-btn" aria-current={i === index ? "true" : undefined} onClick={() => go(i)}>
                    <img src={d.image} alt="" width={56} height={56} draggable={false} />
                    <span>{d.label ?? d.title + " " + d.subtitle}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <button type="button" className="dsh-btn dsh-arrow" aria-label="Siguiente platillo" onClick={() => step(1)}>
            <svg viewBox="0 0 12 16" aria-hidden="true"><path d="M1 0v16l11-8z" /></svg>
          </button>
        </div>
      </div>
      <p className="dsh-sr" aria-live="polite">{dish ? "Platillo " + (index + 1) + " de " + n + ": " + dish.title + " " + dish.subtitle : ""}</p>
    </section>
  )
}

export default DishOrbitCarousel
