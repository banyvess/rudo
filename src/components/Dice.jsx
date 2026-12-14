/**
 * RUDO - Dice.jsx
 * A physical-looking 3D CSS die: rounded edges, beveled faces,
 * drilled pips and a contact shadow. Tumbles and lands on `value`.
 * Colors follow the board theme chosen in Settings.
 * Optional theme extras: dice.texture (grain layer on the faces) and
 * dice.metalOne (a polished gold "1" pip) - used by Living Elements.
 *
 * Props:
 *   value     1-6 (or null before the first roll)
 *   rollId    increases on every roll -> triggers a new tumble
 *   color     current player's color key ('red', 'green', ...)
 *   disabled  true when the player can't roll right now
 *   onRoll    called when the dice is tapped
 *   size      cube size in px (default 72)
 */
 import { useEffect, useRef } from 'react'
 import { COLORS } from '../game/logic.js'
 import { getTheme } from '../game/themes.js'
 import { useSettings } from '../hooks/useSettings.jsx'
 
 // Which of the 9 grid spots (0-8) hold a pip for each value
 const PIPS = {
   1: [4],
   2: [2, 6],
   3: [2, 4, 6],
   4: [0, 2, 6, 8],
   5: [0, 2, 4, 6, 8],
   6: [0, 2, 3, 5, 6, 8],
 }
 
 // How each face is placed on the cube (opposite faces add up to 7)
 const FACES = [
   { value: 1, transform: 'rotateY(0deg)' },
   { value: 6, transform: 'rotateY(180deg)' },
   { value: 2, transform: 'rotateY(90deg)' },
   { value: 5, transform: 'rotateY(-90deg)' },
   { value: 3, transform: 'rotateX(90deg)' },
   { value: 4, transform: 'rotateX(-90deg)' },
 ]
 
 // Cube rotation [x, y] that brings each value to the front
 const SHOW = {
   1: [0, 0],
   2: [0, -90],
   3: [-90, 0],
   4: [90, 0],
   5: [0, 90],
   6: [0, 180],
 }
 
 const ROLL_MS = 850
 
 function Face({ value, transform, half, size, look }) {
   const s = size
   const radius = look.square ? '12%' : '22%'
   return (
     <div
       className="absolute inset-0 grid grid-cols-3 grid-rows-3 p-[15%]"
       style={{
         transform: `${transform} translateZ(${half - 0.5}px)`,
         borderRadius: radius,
         background: [
           'radial-gradient(circle at 28% 22%, rgba(255,255,255,0.55), rgba(255,255,255,0) 55%)',
           look.texture,
           look.face,
         ]
           .filter(Boolean)
           .join(', '),
         boxShadow: look.square
           ? `inset 0 0 0 ${s * 0.04}px #000000`
           : [
               'inset 0 0 0 1px rgba(0,0,0,0.08)',
               `inset ${s * 0.05}px ${s * 0.05}px ${s * 0.08}px rgba(255,255,255,0.65)`,
               `inset -${s * 0.06}px -${s * 0.07}px ${s * 0.11}px rgba(0,0,0,0.28)`,
             ].join(', '),
         backfaceVisibility: 'hidden',
       }}
     >
       {Array.from({ length: 9 }).map((_, i) => {
         if (!PIPS[value].includes(i)) return <div key={i} />
         const pip = value === 1 ? look.one : look.pip
         const gold = value === 1 && look.metalOne
         return (
           <div key={i} className="grid place-items-center">
             <span
               className="block h-[70%] w-[70%]"
               style={{
                 borderRadius: look.square ? '10%' : '9999px',
                 background: look.square
                   ? pip
                   : gold
                     ? `radial-gradient(circle at 35% 30%, #fff8d0 0%, ${pip} 45%, #6e4a06 100%)`
                     : `radial-gradient(circle at 50% 70%, ${pip} 0%, ${pip} 45%, #000000 140%)`,
                 boxShadow: look.square
                   ? 'none'
                   : [
                       gold ? `0 ${s * 0.015}px ${s * 0.03}px rgba(0,0,0,0.45)` : `inset 0 ${s * 0.03}px ${s * 0.04}px rgba(0,0,0,0.75)`,
                       `0 ${s * 0.012}px 0 rgba(255,255,255,0.6)`,
                       look.glow ? `0 0 ${s * 0.09}px ${pip}` : null,
                     ]
                       .filter(Boolean)
                       .join(', '),
               }}
             />
           </div>
         )
       })}
     </div>
   )
 }
 
 // Planes through the middle of the cube: they fill the little gaps
 // at the rounded corners so the die looks solid.
 function Core({ color }) {
   return ['rotateY(0deg)', 'rotateY(90deg)', 'rotateX(90deg)'].map((t) => (
     <div key={t} className="absolute inset-[3%]" style={{ transform: t, background: color, borderRadius: '8%' }} />
   ))
 }
 
 export default function Dice({ value, rollId = 0, color = 'red', disabled = false, onRoll, size = 72 }) {
   const { settings } = useSettings()
   const look = getTheme(settings.theme).dice
   const bounceRef = useRef(null)
   const shadowRef = useRef(null)
   const half = size / 2
   const accent = COLORS[color]
 
   // Each roll adds two full spins on both axes, then lands on the right face
   const [fx, fy] = SHOW[value ?? 1]
   const spin = rollId * 720
   const cubeTransform = `rotateX(${fx + spin - 18}deg) rotateY(${fy + spin + 22}deg)`
 
   // Jump while the cube tumbles (the shadow shrinks while it's in the air)
   useEffect(() => {
     if (!rollId || !bounceRef.current?.animate) return
     bounceRef.current.animate(
       [
         { transform: 'translateY(0) scale(1)' },
         { transform: 'translateY(-45%) scale(1.08)', offset: 0.35 },
         { transform: 'translateY(0) scale(0.96)', offset: 0.7 },
         { transform: 'translateY(-9%) scale(1.02)', offset: 0.85 },
         { transform: 'translateY(0) scale(1)' },
       ],
       { duration: ROLL_MS, easing: 'ease-out' },
     )
     shadowRef.current?.animate(
       [
         { transform: 'translateX(-50%) scale(1)', opacity: 0.6 },
         { transform: 'translateX(-50%) scale(0.55)', opacity: 0.25, offset: 0.35 },
         { transform: 'translateX(-50%) scale(1.05)', opacity: 0.65, offset: 0.7 },
         { transform: 'translateX(-50%) scale(0.85)', opacity: 0.45, offset: 0.85 },
         { transform: 'translateX(-50%) scale(1)', opacity: 0.6 },
       ],
       { duration: ROLL_MS, easing: 'ease-out' },
     )
   }, [rollId])
 
   return (
     <button
       type="button"
       onClick={onRoll}
       disabled={disabled}
       aria-label={value ? `Dice showing ${value}. Tap to roll.` : 'Tap to roll the dice'}
       className="group relative grid place-items-center rounded-3xl p-4 pb-5 transition-transform duration-200 outline-none enabled:hover:scale-105 enabled:active:scale-95 disabled:cursor-not-allowed"
       style={{
         background: `radial-gradient(circle at 50% 40%, ${accent.base}55, ${accent.dark}22 65%, transparent 75%)`,
       }}
     >
       {/* glowing ring when it's your turn to roll */}
       {!disabled && (
         <span
           className="pointer-events-none absolute inset-1 animate-pulse rounded-3xl"
           style={{ boxShadow: `0 0 0 3px ${accent.light}, 0 0 28px 4px ${accent.base}` }}
         />
       )}
 
       {/* contact shadow */}
       <span
         ref={shadowRef}
         className="pointer-events-none absolute left-1/2 rounded-[50%]"
         style={{
           bottom: 10,
           width: size * 0.95,
           height: size * 0.22,
           transform: 'translateX(-50%)',
           opacity: 0.6,
           background: 'radial-gradient(ellipse, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 70%)',
           filter: 'blur(3px)',
         }}
         aria-hidden="true"
       />
 
       <div ref={bounceRef} style={{ width: size, height: size, perspective: size * 7 }}>
         <div
           className="relative h-full w-full"
           style={{
             transformStyle: 'preserve-3d',
             transform: cubeTransform,
             transition: `transform ${ROLL_MS}ms cubic-bezier(0.22, 0.9, 0.25, 1)`,
           }}
         >
           <Core color={look.core} />
           {FACES.map((f) => (
             <Face key={f.value} value={f.value} transform={f.transform} half={half} size={size} look={look} />
           ))}
         </div>
       </div>
     </button>
   )
 }