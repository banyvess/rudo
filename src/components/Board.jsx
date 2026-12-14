/**
 * RUDO - Board.jsx
 * The 15x15 Ludo board (CSS Grid) plus a token layer on top.
 * Looks like a physical board: thick frame, sunken playfield,
 * carved-out home trays and glossy 3D tokens.
 *
 * "Living Elements" theme: walking mini figures (CharacterToken.jsx),
 * rippling water in the home trays / home columns and shimmering gold.
 * Every animation only moves or scales layers ("transform"), so it stays
 * smooth on phones.
 *
 * Props:
 *   pieces        { red: [-1, 0, 12, 56], green: [...], ... }  (see logic.js)
 *   players       colors taking part (others are shown greyed out)
 *   currentColor  whose turn it is
 *   movable       token indexes the current player may move
 *   onPieceClick  (index) => void
 *   theme         theme id from game/themes.js
 *   width         CSS width of the board (default fits the screen)
 *
 * Sizes inside the board use "cqw" units (1cqw = 1% of the board width),
 * so shadows and highlights scale with the board on every screen.
 */
 import { useId } from 'react'
 import {
   BASE_ORIGIN,
   BASE_SLOTS,
   HOME_COLUMNS,
   HOME_STEP,
   LAST_TRACK_STEP,
   MAIN_TRACK,
   PLAYER_COLORS,
   SAFE_INDICES,
   START_INDEX,
   TRACK_LENGTH,
   getTokenPosition,
 } from '../game/logic.js'
 import { THEMES, getTheme } from '../game/themes.js'
 import CharacterToken from './CharacterToken.jsx'
 
 /* ------------------------------------------------------------------ */
 /*  Lookup tables built from logic.js (single source of truth)         */
 /* ------------------------------------------------------------------ */
 
 const keyOf = ([r, c]) => `${r}-${c}`
 
 const START_CELLS = {}
 Object.entries(START_INDEX).forEach(([color, idx]) => {
   START_CELLS[keyOf(MAIN_TRACK[idx])] = color
 })
 
 const SAFE_CELLS = new Set()
 SAFE_INDICES.forEach((idx) => {
   const key = keyOf(MAIN_TRACK[idx])
   if (!START_CELLS[key]) SAFE_CELLS.add(key)
 })
 
 const HOME_COLUMN_CELLS = {}
 Object.entries(HOME_COLUMNS).forEach(([color, cells]) => {
   cells.forEach((cell) => {
     HOME_COLUMN_CELLS[keyOf(cell)] = color
   })
 })
 
 // Arrow on the last track square before each home column
 const ARROW_ROTATION = { red: 0, green: 90, yellow: 180, blue: 270 }
 const ARROW_CELLS = {}
 Object.entries(START_INDEX).forEach(([color, idx]) => {
   const cell = MAIN_TRACK[(idx + LAST_TRACK_STEP) % TRACK_LENGTH]
   ARROW_CELLS[keyOf(cell)] = { color, rotate: ARROW_ROTATION[color] }
 })
 
 // Kept for older imports: { id: theme } for every theme
 export const BOARD_THEMES = Object.fromEntries(THEMES.map((t) => [t.id, t]))
 
 const inMiddle = (n) => n >= 6 && n <= 8
 const isTrack = (r, c) => (inMiddle(r) || inMiddle(c)) && !(inMiddle(r) && inMiddle(c))
 
 const pct = (n) => `${(n / 15) * 100}%`
 
 // Grid area covering each color's 5 home-column squares (for the water layer)
 const HOME_COLUMN_AREAS = Object.fromEntries(
   Object.entries(HOME_COLUMNS).map(([color, cells]) => {
     const rows = cells.map(([r]) => r)
     const cols = cells.map(([, c]) => c)
     return [
       color,
       {
         gridRow: `${Math.min(...rows) + 1} / ${Math.max(...rows) + 2}`,
         gridColumn: `${Math.min(...cols) + 1} / ${Math.max(...cols) + 2}`,
       },
     ]
   }),
 )
 
 /* ------------------------------------------------------------------ */
 /*  Living effects: water ripples + gold shimmer                       */
 /* ------------------------------------------------------------------ */
 
 // Two layers of soft light spots drifting in different directions.
 // Sizes are in cqw (1% of the board width) so the ripples look the same
 // in the square trays and the long home columns. Each layer moves exactly
 // one pattern tile per loop (see index.css), so the movement never "jumps".
 const WATER_A =
   'radial-gradient(ellipse 40% 26% at 30% 35%, rgba(255,255,255,0.30), rgba(255,255,255,0) 70%) 0 0 / 8cqw 8cqw'
 const WATER_B =
   'radial-gradient(ellipse 34% 22% at 70% 65%, rgba(170,255,245,0.26), rgba(170,255,245,0) 70%) 0 0 / 6cqw 6cqw'
 
 function Water({ radius = '0', opacity = 1 }) {
   return (
     <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: radius, opacity }} aria-hidden="true">
       <div className="absolute inset-[-12cqw] animate-water-a will-change-transform" style={{ background: WATER_A }} />
       <div className="absolute inset-[-12cqw] animate-water-b will-change-transform" style={{ background: WATER_B }} />
     </div>
   )
 }
 
 // A soft band of light that sweeps across gold surfaces now and then
 function Shimmer({ radius = '0', delay = 0, strength = 0.65 }) {
   return (
     <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: radius }} aria-hidden="true">
       <div
         className="absolute inset-y-[-20%] -left-1/2 w-1/2 animate-gold-sweep will-change-transform"
         style={{
           background: `linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,${strength}) 50%, rgba(255,255,255,0) 100%)`,
           animationDelay: `${delay}s`,
         }}
       />
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Icons                                                              */
 /* ------------------------------------------------------------------ */
 
 function StarIcon({ fill = '#94a3b8', stroke = 'none', className = '', style }) {
   return (
     <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true">
       <polygon
         points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"
         fill={fill}
         stroke={stroke}
         strokeWidth="1.5"
         strokeLinejoin="round"
       />
     </svg>
   )
 }
 
 function ArrowIcon({ color, rotate, glow }) {
   return (
     <svg
       viewBox="0 0 24 24"
       className="h-[70%] w-[70%]"
       style={{
         transform: `rotate(${rotate}deg)`,
         filter: glow ? `drop-shadow(0 0 3px ${color})` : 'drop-shadow(0 1px 0 rgba(255,255,255,0.5))',
       }}
       aria-hidden="true"
     >
       <path d="M4 12h12M11 6l6 6-6 6" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
     </svg>
   )
 }
 
 function CrownIcon({ color, className = '' }) {
   return (
     <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
       <path
         d="M3 18 L4.5 7.5 L9.2 11.5 L12 4.5 L14.8 11.5 L19.5 7.5 L21 18 Z"
         fill={color}
         stroke="rgba(0,0,0,0.35)"
         strokeWidth="0.8"
         strokeLinejoin="round"
       />
       <rect x="3" y="18.5" width="18" height="2.5" rx="1" fill={color} opacity="0.85" />
     </svg>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Token (piece) - glossy 3D resin / glass / metal / wood / pixel     */
 /* ------------------------------------------------------------------ */
 
 function tokenLook(p, finish, glow) {
   const glowShadow = glow ? `, 0 0 1.4cqw ${p.base}, 0 0 0.5cqw ${p.light}` : ''
   const depth = `0 0.35cqw 0 ${p.dark}, 0 0.7cqw 0.25cqw rgba(0,0,0,0.25)`
   const bevel = 'inset -0.35cqw -0.45cqw 0.6cqw rgba(0,0,0,0.42), inset 0.3cqw 0.35cqw 0.45cqw rgba(255,255,255,0.65)'
 
   switch (finish) {
     case 'metal':
       return {
         body: `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.95) 0 7%, rgba(255,255,255,0) 30%), conic-gradient(from 210deg, ${p.light}, ${p.base}, ${p.dark}, ${p.base}, ${p.light}, ${p.base}, ${p.dark}, ${p.light})`,
         shadow: `${bevel}, ${depth}${glowShadow}`,
         cap: `radial-gradient(circle at 40% 35%, ${p.light}, ${p.base} 60%, ${p.dark})`,
         specular: 0.9,
       }
     case 'glass':
       return {
         body: `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.95) 0 6%, ${p.light}d9 18%, ${p.base}c7 55%, ${p.dark}f0 100%)`,
         shadow: `inset -0.35cqw -0.45cqw 0.7cqw ${p.dark}cc, inset 0.25cqw 0.3cqw 0.5cqw rgba(255,255,255,0.75), 0 0 0 0.12cqw rgba(255,255,255,0.45), ${depth}${glowShadow}`,
         cap: `radial-gradient(circle at 50% 60%, ${p.light}, ${p.base}99 70%)`,
         specular: 1,
       }
     case 'matte':
       return {
         body: `radial-gradient(circle at 38% 32%, ${p.light} 0%, ${p.base} 55%, ${p.dark} 100%)`,
         shadow: `inset -0.3cqw -0.4cqw 0.7cqw rgba(0,0,0,0.35), inset 0.2cqw 0.25cqw 0.4cqw rgba(255,255,255,0.3), ${depth}${glowShadow}`,
         cap: `radial-gradient(circle at 45% 40%, ${p.base}, ${p.dark})`,
         specular: 0.3,
       }
     case 'wood':
       return {
         body: `repeating-radial-gradient(circle at 46% 52%, rgba(0,0,0,0.1) 0 0.3cqw, transparent 0.3cqw 0.75cqw), radial-gradient(circle at 38% 32%, ${p.light} 0%, ${p.base} 58%, ${p.dark} 100%)`,
         shadow: `inset -0.3cqw -0.4cqw 0.6cqw rgba(0,0,0,0.4), inset 0.25cqw 0.3cqw 0.4cqw rgba(255,255,255,0.35), ${depth}${glowShadow}`,
         cap: `radial-gradient(circle at 45% 40%, ${p.light}, ${p.base})`,
         specular: 0.45,
       }
     case 'pixel':
       return {
         body: p.base,
         shadow: `inset 0.45cqw 0.45cqw 0 ${p.light}, inset -0.45cqw -0.45cqw 0 ${p.dark}, 0.4cqw 0.4cqw 0 #000000`,
         cap: p.dark,
         specular: 0,
       }
     default: // gloss
       return {
         body: `radial-gradient(circle at 34% 28%, #ffffff 0 5%, ${p.light} 17%, ${p.base} 55%, ${p.dark} 100%)`,
         shadow: `${bevel}, ${depth}${glowShadow}`,
         cap: `radial-gradient(circle at 40% 35%, ${p.light}, ${p.base} 65%, ${p.dark})`,
         specular: 0.95,
       }
   }
 }
 
 export function Token({
   color,
   theme: themeId,
   bob = false,
   lifted = false,
   interactive = false,
   steps = -1,
   facing = 'right',
   idleDelay = 0,
 }) {
   const theme = typeof themeId === 'object' ? themeId : getTheme(themeId)
 
   // Living Elements: walking mini figures instead of round tokens
   if (theme.character) {
     return (
       <CharacterToken
         color={color}
         theme={theme}
         steps={steps}
         facing={facing}
         idleDelay={idleDelay}
         bob={bob}
         lifted={lifted}
         interactive={interactive}
       />
     )
   }
 
   const p = theme.pieces[color]
   const look = tokenLook(p, theme.finish, theme.glow)
   const pixel = theme.finish === 'pixel'
   const radius = pixel ? '20%' : '9999px'
 
   return (
     <div className="relative h-full w-full">
       {/* soft contact shadow on the board */}
       <span
         className="pointer-events-none absolute left-[8%] h-[34%] w-[84%] rounded-[50%]"
         style={{
           bottom: '-14%',
           background: pixel ? 'transparent' : 'radial-gradient(ellipse, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 70%)',
           filter: 'blur(0.25cqw)',
           opacity: lifted ? 0.45 : 0.85,
           transition: 'opacity 200ms',
         }}
       />
 
       {/* the piece */}
       <div
         className={`relative h-full w-full transition-[translate,scale] duration-200 ease-out ${bob ? 'animate-token-bob' : ''} ${
           interactive ? 'hover:-translate-y-1 hover:scale-110 active:translate-y-0 active:scale-95' : ''
         }`}
         style={{ borderRadius: radius, background: look.body, boxShadow: look.shadow }}
       >
         {/* raised cap (the "top" of the token) */}
         <span
           className="absolute inset-[24%]"
           style={{
             borderRadius: radius,
             background: look.cap,
             boxShadow: pixel
               ? `inset 0.3cqw 0.3cqw 0 ${p.base}`
               : 'inset 0 0.25cqw 0.35cqw rgba(0,0,0,0.35), 0 0.12cqw 0 rgba(255,255,255,0.55)',
           }}
         />
 
         {/* specular highlight */}
         {look.specular > 0 && (
           <span
             className="pointer-events-none absolute top-[9%] left-[16%] h-[30%] w-[46%] rounded-[50%]"
             style={{
               background: 'radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 72%)',
               opacity: look.specular,
               transform: 'rotate(-28deg)',
             }}
           />
         )}
 
         {/* small rim glint bottom-right */}
         {look.specular > 0 && (
           <span
             className="pointer-events-none absolute right-[14%] bottom-[12%] h-[14%] w-[22%] rounded-[50%]"
             style={{
               background: 'radial-gradient(ellipse, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 70%)',
               opacity: look.specular * 0.7,
               transform: 'rotate(-28deg)',
             }}
           />
         )}
       </div>
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Home base (6x6 corner) with a carved-out tray                      */
 /* ------------------------------------------------------------------ */
 
 function HomeBase({ color, active, inactive, theme }) {
   const c = theme.pieces[color]
   const [row, col] = BASE_ORIGIN[color]
   const pixel = theme.pixel
   const layers = [
     theme.baseTexture,
     `linear-gradient(135deg, ${c.light} 0%, ${c.base} 45%, ${c.dark} 100%)`,
   ].filter(Boolean)
 
   return (
     <div
       className="relative"
       style={{
         gridRow: `${row + 1} / span 6`,
         gridColumn: `${col + 1} / span 6`,
         background: pixel ? c.base : layers.join(', '),
         boxShadow: pixel
           ? `inset 0 0 0 0.5cqw #000000, inset 0.9cqw 0.9cqw 0 ${c.light}, inset -0.9cqw -0.9cqw 0 ${c.dark}`
           : 'inset 0 0 0 0.15cqw rgba(0,0,0,0.25), inset 0 0.4cqw 0.3cqw rgba(255,255,255,0.25), inset 0 -0.6cqw 1cqw rgba(0,0,0,0.3)',
         filter: inactive ? 'grayscale(0.85) brightness(0.8)' : 'none',
         transition: 'filter 300ms',
       }}
     >
       {/* glossy sheen */}
       {!pixel && (
         <div
           className="pointer-events-none absolute inset-0"
           style={{ background: 'linear-gradient(155deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 42%)' }}
         />
       )}
 
       {/* carved tray */}
       <div
         className="absolute inset-[12.5%] transition-shadow duration-300"
         style={{
           borderRadius: pixel ? '0' : '18%',
           background: theme.yard,
           boxShadow: [
             pixel
               ? 'inset 0 0 0 0.5cqw #000000'
               : 'inset 0 1.1cqw 1.6cqw rgba(0,0,0,0.5), inset 0 -0.3cqw 0.5cqw rgba(255,255,255,0.3), 0 0.25cqw 0 rgba(255,255,255,0.35), 0 -0.15cqw 0 rgba(0,0,0,0.25)',
             active ? `0 0 0 0.8cqw ${c.light}, 0 0 3.5cqw 0.8cqw ${c.base}` : null,
           ]
             .filter(Boolean)
             .join(', '),
         }}
       >
         {theme.liquid && <Water radius="18%" />}
       </div>
 
       {/* 4 carved cups / stepping stones (tokens are drawn by the token layer) */}
       {BASE_SLOTS.map(([sr, sc], i) => (
         <div
           key={i}
           className="absolute"
           style={{
             top: `${(sr / 6) * 100}%`,
             left: `${(sc / 6) * 100}%`,
             width: `${(1.5 / 6) * 100}%`,
             height: `${(1.5 / 6) * 100}%`,
             transform: 'translate(-50%, -50%)',
             borderRadius: pixel ? '0' : '9999px',
             background: theme.slot,
             boxShadow: pixel
               ? 'inset 0 0 0 0.35cqw #000000'
               : theme.slotRaised
                 ? [
                     '0 0.45cqw 0 #7a5c34',
                     '0 0.9cqw 0.8cqw rgba(0,0,0,0.45)',
                     '0 0 0 0.55cqw rgba(255,255,255,0.16)',
                     'inset 0 0.25cqw 0.2cqw rgba(255,255,255,0.75)',
                     'inset 0 -0.3cqw 0.4cqw rgba(0,0,0,0.25)',
                   ].join(', ')
                 : `inset 0 0.55cqw 0.8cqw rgba(0,0,0,0.55), inset 0 -0.2cqw 0.3cqw rgba(255,255,255,0.35), 0 0 0 0.25cqw ${c.base}44`,
           }}
         />
       ))}
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Center (finish triangles + emblem)                                 */
 /* ------------------------------------------------------------------ */
 
 function CenterHome({ theme, uid }) {
   const tri = (key) => (
     <linearGradient id={`${uid}-tri-${key}`} x1="0" y1="0" x2="1" y2="1">
       <stop offset="0%" stopColor={theme.pieces[key].light} />
       <stop offset="100%" stopColor={theme.pieces[key].dark} />
     </linearGradient>
   )
 
   return (
     <div className="relative" style={{ gridRow: '7 / span 3', gridColumn: '7 / span 3' }}>
       <svg viewBox="0 0 100 100" className="block h-full w-full" preserveAspectRatio="none">
         <defs>
           {tri('red')}
           {tri('green')}
           {tri('yellow')}
           {tri('blue')}
         </defs>
         <polygon points="0,0 50,50 0,100" fill={`url(#${uid}-tri-red)`} />
         <polygon points="0,0 100,0 50,50" fill={`url(#${uid}-tri-green)`} />
         <polygon points="100,0 100,100 50,50" fill={`url(#${uid}-tri-yellow)`} />
         <polygon points="0,100 50,50 100,100" fill={`url(#${uid}-tri-blue)`} />
         <g stroke={theme.pixel ? '#000000' : 'rgba(255,255,255,0.55)'} strokeWidth={theme.pixel ? 2 : 0.8}>
           <line x1="0" y1="0" x2="100" y2="100" />
           <line x1="100" y1="0" x2="0" y2="100" />
         </g>
       </svg>
 
       {/* sunken center */}
       <div
         className="pointer-events-none absolute inset-0"
         style={{ boxShadow: 'inset 0 0.6cqw 1.2cqw rgba(0,0,0,0.35)' }}
       />
 
       <div className="absolute inset-0 grid place-items-center">
         <div
           className="relative grid aspect-square w-[36%] place-items-center"
           style={{
             borderRadius: theme.pixel ? '0' : '9999px',
             background: theme.emblem.bg,
             boxShadow: theme.pixel
               ? '0 0 0 0.4cqw #000000, 0.4cqw 0.4cqw 0 #000000'
               : '0 0.6cqw 1.2cqw rgba(0,0,0,0.5), inset 0 0.25cqw 0.3cqw rgba(255,255,255,0.4), inset 0 -0.3cqw 0.4cqw rgba(0,0,0,0.35)',
           }}
         >
           <CrownIcon color={theme.emblem.icon} className="relative h-[62%] w-[62%]" />
           {theme.shimmer && <Shimmer radius="9999px" delay={1.2} strength={0.8} />}
         </div>
       </div>
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Single track cell                                                  */
 /* ------------------------------------------------------------------ */
 
 // Stagger the gold glints so the safe squares don't all flash together
 const GLINT_DELAY = {}
 ;[...SAFE_CELLS].forEach((key, i) => {
   GLINT_DELAY[key] = (i * 1.7) % 6
 })
 
 function TrackCell({ r, c, theme }) {
   const key = `${r}-${c}`
   const homeColor = HOME_COLUMN_CELLS[key]
   const startColor = START_CELLS[key]
   const arrow = ARROW_CELLS[key]
   const isSafe = SAFE_CELLS.has(key)
   const pixel = theme.pixel
 
   let background = theme.track
   let glow = null
   if (homeColor) {
     const col = theme.pieces[homeColor]
     background = pixel ? col.base : `linear-gradient(160deg, ${col.light} 0%, ${col.base} 70%, ${col.dark} 130%)`
     if (theme.glow) glow = `inset 0 0 1.2cqw ${col.base}`
   } else if (startColor) {
     const col = theme.pieces[startColor]
     background = pixel ? col.base : `linear-gradient(160deg, ${col.light} 0%, ${col.base} 60%, ${col.dark} 100%)`
     if (theme.glow) glow = `0 0 1.4cqw ${col.base}`
   } else if (isSafe && theme.safeTile) {
     background = theme.safeTile
   }
 
   const shadows = pixel
     ? ['inset 0 0 0 0.12cqw #000000']
     : [
         `inset 0 0 0 0.06cqw ${theme.line}`,
         `inset 0 0.18cqw 0 ${theme.dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.75)'}`,
         `inset 0 -0.2cqw 0.15cqw ${theme.dark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.1)'}`,
       ]
   if (glow) shadows.push(glow)
 
   return (
     <div
       className="relative grid place-items-center"
       style={{ gridRow: r + 1, gridColumn: c + 1, background, boxShadow: shadows.join(', '), zIndex: glow ? 1 : 0 }}
     >
       {isSafe && theme.safeTile && theme.shimmer && <Shimmer delay={GLINT_DELAY[key]} />}
       {startColor && (
         <StarIcon
           fill="rgba(255,255,255,0.95)"
           stroke="rgba(0,0,0,0.2)"
           className="h-[72%] w-[72%]"
           style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.35))' }}
         />
       )}
       {isSafe && (
         <StarIcon
           fill={theme.star.fill}
           stroke={theme.star.stroke}
           className="relative h-[72%] w-[72%]"
           style={{ filter: theme.glow ? `drop-shadow(0 0 3px ${theme.star.fill})` : 'drop-shadow(0 1px 0 rgba(255,255,255,0.6))' }}
         />
       )}
       {arrow && <ArrowIcon color={theme.pieces[arrow.color].base} rotate={arrow.rotate} glow={theme.glow} />}
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Token layer (absolutely positioned so moves slide smoothly)        */
 /* ------------------------------------------------------------------ */
 
 // Offsets (in cells) when several tokens share one square
 const STACK_OFFSETS = {
   2: [[-0.17, -0.17], [0.17, 0.17]],
   3: [[-0.19, -0.19], [-0.19, 0.19], [0.19, 0]],
   4: [[-0.19, -0.19], [-0.19, 0.19], [0.19, -0.19], [0.19, 0.19]],
 }
 
 // Which way a figure looks: the direction it last walked
 // (vertical moves and tokens at base / home look toward the middle)
 function facingOf(color, index, steps, col) {
   const towardMiddle = col < 7.5 ? 'right' : 'left'
   if (steps <= 0 || steps >= HOME_STEP) return towardMiddle
   const prev = getTokenPosition(color, index, steps - 1)
   if (col > prev.col) return 'right'
   if (col < prev.col) return 'left'
   return towardMiddle
 }
 
 function TokenLayer({ pieces, currentColor, movable, onPieceClick, theme }) {
   const tokens = []
   Object.entries(pieces).forEach(([color, arr]) => {
     arr.forEach((steps, index) => {
       tokens.push({ color, index, steps, ...getTokenPosition(color, index, steps) })
     })
   })
 
   // Group tokens that share a track / home-column square
   const stacks = {}
   tokens.forEach((t) => {
     if (t.steps >= 0 && t.steps < HOME_STEP) {
       const k = `${t.row}-${t.col}`
       ;(stacks[k] ||= []).push(t)
     }
   })
 
   return (
     <div className="pointer-events-none absolute inset-0 z-20">
       {tokens.map((t) => {
         let { row, col } = t
         let size = 0.8
         if (t.steps === HOME_STEP) size = theme.character ? 0.5 : 0.42
         if (t.steps === -1) size = theme.character ? 1.1 : 1.0
 
         const stack = t.steps >= 0 && t.steps < HOME_STEP ? stacks[`${t.row}-${t.col}`] : null
         if (stack && stack.length > 1) {
           const offsets = STACK_OFFSETS[Math.min(stack.length, 4)]
           const [dr, dc] = offsets[stack.indexOf(t) % offsets.length]
           row += dr
           col += dc
           size = 0.6
         }
 
         const isMovable = t.color === currentColor && movable.includes(t.index)
         const p = theme.pieces[t.color]
 
         return (
           <button
             key={`${t.color}-${t.index}`}
             type="button"
             disabled={!isMovable}
             onClick={() => onPieceClick?.(t.index)}
             aria-label={`${p.name} token ${t.index + 1}`}
             className={`absolute outline-none ${isMovable ? 'pointer-events-auto cursor-pointer' : ''}`}
             style={{
               top: pct(row),
               left: pct(col),
               width: pct(size),
               height: pct(size),
               transform: 'translate(-50%, -50%)',
               transition: 'top 140ms ease-out, left 140ms ease-out, width 200ms ease, height 200ms ease',
               zIndex: isMovable ? 40 : 10 + Math.floor(row),
             }}
           >
             {isMovable && (
               <>
                 <span
                   className="absolute -inset-[30%] animate-ring-pulse rounded-full"
                   style={{ boxShadow: `0 0 0 0.35cqw ${p.light}, 0 0 1.6cqw 0.3cqw ${p.base}` }}
                 />
                 <span
                   className="absolute -inset-[14%] rounded-full"
                   style={{ border: '0.3cqw solid rgba(255,255,255,0.95)', boxShadow: '0 0 1.2cqw rgba(255,255,255,0.9)' }}
                 />
               </>
             )}
             <Token
               color={t.color}
               theme={theme}
               bob={isMovable}
               lifted={isMovable}
               interactive={isMovable}
               steps={t.steps}
               facing={theme.character ? facingOf(t.color, t.index, t.steps, t.col) : 'right'}
               idleDelay={(PLAYER_COLORS.indexOf(t.color) * 4 + t.index) * 0.37}
             />
           </button>
         )
       })}
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Board                                                              */
 /* ------------------------------------------------------------------ */
 
 export default function Board({
   pieces = {},
   players = PLAYER_COLORS,
   currentColor = null,
   movable = [],
   onPieceClick,
   theme: themeId,
   width = 'min(94vw, 64vh, 640px)',
 }) {
   const theme = getTheme(themeId)
   // unique id prefix for the SVG gradients (several boards can be on one page)
   const uid = `rb${useId().replace(/[^a-zA-Z0-9]/g, '')}`
 
   const trackCells = []
   for (let r = 0; r < 15; r++) {
     for (let c = 0; c < 15; c++) {
       if (isTrack(r, c)) trackCells.push(<TrackCell key={`${r}-${c}`} r={r} c={c} theme={theme} />)
     }
   }
 
   const pixel = theme.pixel
 
   return (
     <div className="@container relative" style={{ width }}>
       {/* Frame */}
       <div
         className="relative p-[3.4%]"
         style={{
           borderRadius: pixel ? '1.5%' : '5%',
           background: theme.frame,
           boxShadow: [
             pixel ? '1.6cqw 1.6cqw 0 #000000' : '0 6cqw 9cqw -3cqw rgba(0,0,0,0.9)',
             pixel ? null : '0 2cqw 3cqw -1cqw rgba(0,0,0,0.6)',
             theme.frameGlow,
             pixel ? 'inset 0 0 0 0.6cqw #000000' : 'inset 0 0.35cqw 0.2cqw rgba(255,255,255,0.28)',
             pixel ? null : 'inset 0 -0.6cqw 0.8cqw rgba(0,0,0,0.55)',
             pixel ? null : 'inset 0 0 0 0.15cqw rgba(0,0,0,0.4)',
           ]
             .filter(Boolean)
             .join(', '),
         }}
       >
         {/* glossy varnish on the frame */}
         {!pixel && (
           <div
             className="pointer-events-none absolute inset-0"
             style={{
               borderRadius: '5%',
               background: 'linear-gradient(160deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 28%, rgba(255,255,255,0) 72%, rgba(255,255,255,0.08) 100%)',
             }}
           />
         )}
 
         {/* Inlay trim */}
         <div
           className="relative p-[0.9%]"
           style={{
             borderRadius: pixel ? '0' : '3%',
             background: theme.trim,
             boxShadow: pixel
               ? '0 0 0 0.4cqw #000000'
               : '0 0 0 0.2cqw rgba(0,0,0,0.45), inset 0 0.15cqw 0 rgba(255,255,255,0.6), 0 0.3cqw 0.5cqw rgba(0,0,0,0.35)',
           }}
         >
           {theme.shimmer && <Shimmer radius="3%" delay={0.4} strength={0.55} />}
           <div className="relative aspect-square w-full">
             {/* Playfield */}
             <div
               className="grid h-full w-full overflow-hidden"
               style={{
                 borderRadius: pixel ? '0' : '2.4%',
                 background: theme.surface,
                 gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
                 gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
               }}
             >
               {PLAYER_COLORS.map((color) => (
                 <HomeBase
                   key={color}
                   color={color}
                   active={color === currentColor}
                   inactive={!players.includes(color)}
                   theme={theme}
                 />
               ))}
               {trackCells}
               {theme.liquid &&
                 PLAYER_COLORS.map((color) => (
                   <div key={`water-${color}`} className="pointer-events-none relative z-[2]" style={HOME_COLUMN_AREAS[color]}>
                     <Water opacity={0.8} />
                   </div>
                 ))}
               <CenterHome theme={theme} uid={uid} />
             </div>
 
             {/* Sunken playfield shadow (on top of cells, under tokens) */}
             <div
               className="pointer-events-none absolute inset-0 z-10"
               style={{
                 borderRadius: pixel ? '0' : '2.4%',
                 boxShadow: pixel
                   ? 'inset 0 0 0 0.3cqw #000000'
                   : 'inset 0 1.1cqw 2cqw rgba(0,0,0,0.45), inset 0 0 0 0.2cqw rgba(0,0,0,0.25), inset 0 -0.3cqw 0.6cqw rgba(255,255,255,0.12)',
               }}
             />
 
             <TokenLayer
               pieces={pieces}
               currentColor={currentColor}
               movable={movable}
               onPieceClick={onPieceClick}
               theme={theme}
             />
           </div>
         </div>
       </div>
     </div>
   )
 }