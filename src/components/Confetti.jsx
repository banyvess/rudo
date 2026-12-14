/**
 * RUDO - Confetti.jsx
 * A one-time confetti celebration for the winner popup:
 *   1. a burst from the winner's figure
 *   2. two "party poppers" from the bottom corners of the screen
 *
 * Smooth on phones: every piece only moves with "transform" (GPU), the
 * pieces are plain DOM elements animated with the Web Animations API (no
 * React re-renders), and everything is removed once it has fallen.
 * Nothing plays when the phone asks for reduced motion.
 *
 * Props:
 *   originRef  ref of the element the first burst comes from (optional,
 *              defaults to the middle of the screen)
 *   colors     list of CSS colors for the pieces
 */
 import { useEffect, useRef } from 'react'
 import { createPortal } from 'react-dom'
 
 const DRAG = [2.2, 3.2] // air resistance (higher = slows down sooner)
 const FALL_SPEED = [170, 300] // px / s once the piece is floating down
 const FRAMES = 18 // keyframes per piece (the path is a smooth curve)
 const MAX_SECONDS = 6
 
 const rand = (min, max) => min + Math.random() * (max - min)
 const pick = (list) => list[Math.floor(Math.random() * list.length)]
 
 // One piece of confetti thrown from (x0, y0) at the given angle and speed.
 // It shoots out fast, slows down in the air, then flutters down slowly.
 function launch(layer, { x0, y0, angle, speed, colors, fallTo }) {
   const el = document.createElement('span')
   const strip = Math.random() < 0.6
   const w = strip ? rand(6, 9) : rand(6, 8)
   const h = strip ? w * rand(1.4, 2) : w
   el.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;background:${pick(colors)};border-radius:${
     strip ? '2px' : '50%'
   };will-change:transform,opacity;box-shadow:inset 0 -2px 0 rgba(0,0,0,0.18)`
   layer.appendChild(el)
 
   const k = rand(DRAG[0], DRAG[1])
   const fall = rand(FALL_SPEED[0], FALL_SPEED[1])
   const vx = Math.cos(angle) * speed
   const vy = Math.sin(angle) * speed
   const spin = rand(-540, 540)
   const flutter = rand(360, 900) * (Math.random() < 0.5 ? -1 : 1)
   const sway = rand(8, 20)
   const swaySpeed = rand(3, 6)
 
   // position after t seconds (air drag + slow steady fall)
   const at = (t) => {
     const slow = (1 - Math.exp(-k * t)) / k
     return {
       x: x0 + vx * slow + Math.sin(t * swaySpeed) * sway * Math.min(1, t),
       y: y0 + fall * t + (vy - fall) * slow,
     }
   }
 
   // how long until the piece is below the screen
   let duration = 0.5
   while (duration < MAX_SECONDS && at(duration).y < fallTo) duration += 0.1
 
   const frames = []
   for (let i = 0; i <= FRAMES; i++) {
     const p = i / FRAMES
     const t = p * duration
     const { x, y } = at(t)
     frames.push({
       transform: `translate(${x - w / 2}px, ${y - h / 2}px) rotate(${spin * t}deg) rotateX(${flutter * t}deg)`,
       opacity: p > 0.9 ? (1 - p) / 0.1 : 1,
     })
   }
 
   const anim = el.animate(frames, { duration: duration * 1000, easing: 'linear', fill: 'forwards' })
   anim.onfinish = () => el.remove()
   return anim
 }
 
 export default function Confetti({ originRef = null, colors = ['#fbbf24', '#ffffff', '#e53935', '#2e9e48', '#1e7be5'] }) {
   const layerRef = useRef(null)
 
   useEffect(() => {
     const layer = layerRef.current
     if (!layer?.animate) return undefined
     if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
 
     const running = []
     const timers = []
     const W = window.innerWidth
     const H = window.innerHeight
     const fallTo = H + 40
     // fewer pieces on small phones, a few more on big screens
     const amount = W < 500 ? 1 : 1.4
 
     // 1. burst from the winner (wait one frame so the popup is in place)
     timers.push(
       setTimeout(() => {
         const box = originRef?.current?.getBoundingClientRect()
         const x0 = box ? box.left + box.width / 2 : W / 2
         const y0 = box ? box.top + box.height / 2 : H / 2.5
         for (let i = 0; i < 46 * amount; i++) {
           running.push(
             launch(layer, {
               x0,
               y0,
               angle: rand(-Math.PI * 0.92, -Math.PI * 0.08),
               speed: rand(900, 1700),
               colors,
               fallTo,
             }),
           )
         }
       }, 60),
     )
 
     // 2. party poppers from both bottom corners
     timers.push(
       setTimeout(() => {
         for (let i = 0; i < 26 * amount; i++) {
           running.push(
             launch(layer, { x0: -10, y0: H + 10, angle: rand(-Math.PI * 0.44, -Math.PI * 0.26), speed: rand(1500, 2300), colors, fallTo }),
           )
           running.push(
             launch(layer, { x0: W + 10, y0: H + 10, angle: rand(-Math.PI * 0.74, -Math.PI * 0.56), speed: rand(1500, 2300), colors, fallTo }),
           )
         }
       }, 380),
     )
 
     return () => {
       timers.forEach(clearTimeout)
       running.forEach((a) => a.cancel())
       layer.replaceChildren()
     }
     // play once when the popup opens
     // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [])
 
   // Rendered on <body> so the popup's own animation can't clip or move it
   return createPortal(
     <div
       ref={layerRef}
       aria-hidden="true"
       className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
       style={{ perspective: '600px' }}
     />,
     document.body,
   )
 }