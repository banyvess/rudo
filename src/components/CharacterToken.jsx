/**
 * RUDO - CharacterToken.jsx
 * Mini figures for the "Living Elements" theme.
 *
 *   red    -> Soldier         (helmet, armor, boots)
 *   green  -> Policeman       (blue uniform, cap, badge)
 *   yellow -> Kung Fu Master  (robe, sash, headband)
 *   blue   -> Ninja           (dark outfit, mask, headband)
 *
 * Every figure stands on a round base in its team color, like a
 * tabletop miniature, so teams are easy to tell apart at a glance.
 *
 * Animations (all GPU-friendly "transform" animations):
 *   - idle:  slow breathing (CSS, see index.css -> animate-breathe)
 *   - walk:  a little hop + swinging arms and legs on every square
 *   - leave base / captured / reach home: bigger jump / spin / cheer
 *
 * Props:
 *   color        'red' | 'green' | 'yellow' | 'blue'
 *   theme        theme object (themes.js)
 *   steps        token position (-1 base ... 56 home) - a change = walk
 *   facing       'left' | 'right'
 *   idleDelay    seconds, so the 16 figures don't breathe in sync
 *   bob          true when the token can be moved
 *   lifted       true when the token can be moved (shadow gets lighter)
 *   interactive  hover/press effects
 */
 import { memo, useEffect, useId, useRef } from 'react'

 /* ------------------------------------------------------------------ */
 /*  Shared parts                                                       */
 /* ------------------------------------------------------------------ */
 
 function Grad({ id, light, base, dark, vertical = false }) {
   return (
     <linearGradient id={id} x1="0" y1="0" x2={vertical ? '0' : '1'} y2="1">
       <stop offset="0%" stopColor={light} />
       <stop offset="45%" stopColor={base} />
       <stop offset="100%" stopColor={dark} />
     </linearGradient>
   )
 }
 
 // Round team-colored stand (like a miniature's base)
 function Stand({ ids }) {
   return (
     <g>
       <ellipse cx="50" cy="121" rx="35" ry="8.5" fill={`url(#${ids.standSide})`} />
       <ellipse cx="50" cy="117" rx="35" ry="8.5" fill={`url(#${ids.stand})`} />
       <ellipse cx="50" cy="117" rx="35" ry="8.5" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
       <ellipse cx="44" cy="114.5" rx="18" ry="3" fill="rgba(255,255,255,0.35)" />
     </g>
   )
 }
 
 function Face({ skin, eyeY = 39, brows = null }) {
   return (
     <g>
       {/* eyes look slightly to the right (the figure is flipped to face left) */}
       <ellipse cx="45.5" cy={eyeY} rx="2.4" ry="3" fill="#1b1410" />
       <ellipse cx="57.5" cy={eyeY} rx="2.4" ry="3" fill="#1b1410" />
       <circle cx="46.3" cy={eyeY - 1.1} r="0.9" fill="#ffffff" />
       <circle cx="58.3" cy={eyeY - 1.1} r="0.9" fill="#ffffff" />
       {brows}
       {skin && (
         <>
           <ellipse cx="41.5" cy={eyeY + 5.5} rx="3.2" ry="2" fill="#ff7a6a" opacity="0.35" />
           <ellipse cx="61.5" cy={eyeY + 5.5} rx="3.2" ry="2" fill="#ff7a6a" opacity="0.35" />
           <path d={`M48 ${eyeY + 7} Q51.5 ${eyeY + 9.5} 55 ${eyeY + 7}`} fill="none" stroke="#7a3b28" strokeWidth="1.4" strokeLinecap="round" />
         </>
       )}
     </g>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  The four characters                                                */
 /*  (viewBox 0 0 100 130: head at the top, stand at the bottom)        */
 /* ------------------------------------------------------------------ */
 
 function Soldier({ ids, refs, team }) {
   const skin = '#f2c9a1'
   return (
     <>
       {/* legs */}
       <g ref={refs.legL} className="rudo-limb">
         <rect x="38" y="86" width="10.5" height="24" rx="4" fill="#4a5232" />
         <rect x="35.5" y="104" width="14" height="9" rx="3.5" fill="#2a1f16" />
       </g>
       <g ref={refs.legR} className="rudo-limb">
         <rect x="51.5" y="86" width="10.5" height="24" rx="4" fill="#3f472a" />
         <rect x="50.5" y="104" width="14" height="9" rx="3.5" fill="#21180f" />
       </g>
 
       {/* back arm */}
       <g ref={refs.armR} className="rudo-limb">
         <rect x="64" y="56" width="10" height="27" rx="5" fill={team.dark} />
         <circle cx="69" cy="85" r="5" fill={skin} />
       </g>
 
       {/* body armor */}
       <path d="M31 62 Q31 53 39 52 L61 52 Q69 53 69 62 L67 92 Q50 97 33 92 Z" fill={`url(#${ids.body})`} />
       <path d="M39 58 L61 58 L58 80 Q50 83 42 80 Z" fill={team.light} opacity="0.35" />
       <path d="M50 58 L50 81" stroke={team.dark} strokeWidth="1.4" opacity="0.6" />
       <rect x="32" y="83" width="36" height="5.5" rx="2" fill="#3a2a1a" />
       <rect x="47" y="83" width="6" height="5.5" rx="1" fill="#e3b341" />
       {/* shoulder pads */}
       <ellipse cx="35" cy="56" rx="8" ry="5.5" fill={team.dark} />
       <ellipse cx="65" cy="56" rx="8" ry="5.5" fill={team.dark} />
       <ellipse cx="34" cy="54.5" rx="5" ry="2" fill="rgba(255,255,255,0.3)" />
 
       {/* front arm */}
       <g ref={refs.armL} className="rudo-limb">
         <rect x="26" y="56" width="10" height="27" rx="5" fill={team.base} />
         <circle cx="31" cy="85" r="5" fill={skin} />
       </g>
 
       {/* head */}
       <rect x="45" y="47" width="10" height="7" fill="#d9a77d" />
       <circle cx="51" cy="37" r="17" fill={`url(#${ids.skin})`} />
       <Face skin eyeY={40} />
       {/* helmet */}
       <path d="M31 37 Q31 15 51 15 Q71 15 71 37 L74 39 Q51 31 28 39 Z" fill={`url(#${ids.helmet})`} />
       <path d="M36 25 Q46 18 58 19" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.4" strokeLinecap="round" />
       <path d="M33 33 Q51 27 69 33" fill="none" stroke={team.base} strokeWidth="3" />
       <path d="M34 39 Q36 52 46 54" fill="none" stroke="#2b2b1e" strokeWidth="1.4" />
     </>
   )
 }
 
 function Policeman({ ids, refs, team }) {
   const skin = '#c98e62'
   const shirt = '#2f58b5'
   return (
     <>
       <g ref={refs.legL} className="rudo-limb">
         <rect x="38" y="86" width="10.5" height="24" rx="4" fill="#1b2a55" />
         <rect x="35.5" y="105" width="14" height="8" rx="3.5" fill="#111111" />
       </g>
       <g ref={refs.legR} className="rudo-limb">
         <rect x="51.5" y="86" width="10.5" height="24" rx="4" fill="#16234a" />
         <rect x="50.5" y="105" width="14" height="8" rx="3.5" fill="#0a0a0a" />
       </g>
 
       <g ref={refs.armR} className="rudo-limb">
         <rect x="64" y="55" width="10" height="27" rx="5" fill="#244893" />
         <circle cx="69" cy="84" r="5" fill={skin} />
       </g>
 
       {/* uniform */}
       <path d="M32 61 Q32 53 40 52 L60 52 Q68 53 68 61 L66 92 Q50 96 34 92 Z" fill={`url(#${ids.shirt})`} />
       <path d="M44 52 L50 60 L56 52" fill="#dfe6f5" />
       <path d="M49 59 L51 59 L52.5 74 L50 77 L47.5 74 Z" fill={team.base} />
       <rect x="33" y="84" width="34" height="5" rx="2" fill="#151515" />
       <rect x="47.5" y="84" width="5" height="5" rx="1" fill="#d9d9d9" />
       {/* badge */}
       <path d="M59 63 l1.6 3.3 3.6 .5 -2.6 2.5 .6 3.6 -3.2-1.7 -3.2 1.7 .6-3.6 -2.6-2.5 3.6-.5 Z" fill="#f2c443" stroke="#9a7212" strokeWidth=".6" />
       <rect x="37" y="63" width="8" height="5" rx="1" fill="#244893" stroke="#1a356d" strokeWidth=".8" />
 
       <g ref={refs.armL} className="rudo-limb">
         <rect x="26" y="55" width="10" height="27" rx="5" fill={shirt} />
         <circle cx="31" cy="84" r="5" fill={skin} />
       </g>
 
       {/* head */}
       <rect x="45" y="47" width="10" height="7" fill="#b37a50" />
       <circle cx="51" cy="38" r="16.5" fill={`url(#${ids.skin})`} />
       <Face skin eyeY={40} brows={<path d="M42.5 34.5 L48 33.8 M55 33.8 L60.5 34.5" stroke="#2a1a10" strokeWidth="1.6" strokeLinecap="round" />} />
       {/* cap */}
       <path d="M32 30 Q31 14 51 13 Q71 14 70 30 Z" fill="#1b2c5e" />
       <rect x="32" y="25" width="38" height="6" rx="1.5" fill={team.base} />
       <rect x="32" y="25" width="38" height="2" fill="rgba(255,255,255,0.3)" />
       <circle cx="51" cy="21" r="3.2" fill="#f2c443" stroke="#9a7212" strokeWidth=".7" />
       <path d="M31 31 Q51 27 75 33 Q64 37 31 33 Z" fill="#0d1530" />
       <path d="M38 17 Q46 14 55 15" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
     </>
   )
 }
 
 function KungFuMaster({ ids, refs, team }) {
   const skin = '#f0c08a'
   return (
     <>
       <g ref={refs.legL} className="rudo-limb">
         <rect x="38" y="88" width="10.5" height="22" rx="4" fill="#1f1f24" />
         <rect x="36" y="106" width="13" height="7" rx="3.5" fill="#0d0d0f" />
       </g>
       <g ref={refs.legR} className="rudo-limb">
         <rect x="51.5" y="88" width="10.5" height="22" rx="4" fill="#18181c" />
         <rect x="51" y="106" width="13" height="7" rx="3.5" fill="#08080a" />
       </g>
 
       <g ref={refs.armR} className="rudo-limb">
         <path d="M63 55 L75 57 L73 82 L63 82 Z" fill={team.dark} />
         <circle cx="68.5" cy="85" r="5" fill={skin} />
       </g>
 
       {/* robe */}
       <path d="M31 62 Q31 53 39 52 L61 52 Q69 53 69 62 L71 96 Q50 101 29 96 Z" fill={`url(#${ids.body})`} />
       <path d="M43 52 L50 66 L57 52" fill="none" stroke={team.dark} strokeWidth="2.2" strokeLinejoin="round" />
       <path d="M38 62 h5 M38 68 h5 M38 74 h5" stroke={team.dark} strokeWidth="1.6" strokeLinecap="round" />
       {/* black sash with tails */}
       <rect x="31" y="79" width="38" height="6.5" rx="2" fill="#1c1a1a" />
       <path d="M58 84 L63 98 L59 99 L55 86 Z" fill="#1c1a1a" />
       <path d="M61 84 L68 96 L64.5 98 L58 86 Z" fill="#2a2626" />
 
       <g ref={refs.armL} className="rudo-limb">
         <path d="M37 55 L25 57 L27 82 L37 82 Z" fill={team.base} />
         <path d="M25 80 L37 80 L37 83 L27 83 Z" fill={team.dark} />
         <circle cx="31.5" cy="85" r="5" fill={skin} />
       </g>
 
       {/* head */}
       <rect x="45" y="47" width="10" height="7" fill="#d79f6a" />
       <circle cx="51" cy="37" r="17" fill={`url(#${ids.skin})`} />
       {/* top knot hair */}
       <path d="M34 31 Q35 17 51 17 Q67 17 68 31 Q60 24 51 24 Q42 24 34 31 Z" fill="#1a1412" />
       <circle cx="51" cy="14.5" r="4.6" fill="#1a1412" />
       <Face
         skin
         eyeY={40}
         brows={<path d="M42 35 Q45 33 48.5 34.5 M54.5 34.5 Q58 33 61 35" fill="none" stroke="#1a1412" strokeWidth="2" strokeLinecap="round" />}
       />
       {/* headband with flowing tails */}
       <path d="M33.5 27.5 Q51 22 68.5 27.5 L68 32 Q51 26.5 34 32 Z" fill="#d32f2f" />
       <path d="M33 29 Q24 27 19 33 Q25 31 30 33 Q24 36 21 41 Q29 36 34 32 Z" fill="#b71c1c" />
     </>
   )
 }
 
 function Ninja({ ids, refs, team }) {
   const cloth = '#1d2233'
   return (
     <>
       {/* sword on the back */}
       <rect x="58" y="40" width="3.6" height="42" rx="1.5" fill="#8a6a3c" transform="rotate(28 60 61)" />
       <rect x="57.5" y="38" width="4.6" height="9" rx="1.5" fill="#2a2a2a" transform="rotate(28 60 61)" />
 
       <g ref={refs.legL} className="rudo-limb">
         <rect x="38" y="86" width="10.5" height="24" rx="4" fill={cloth} />
         <rect x="36" y="105" width="13" height="8" rx="3.5" fill="#0c0e15" />
         <path d="M38 96 h10.5 M38 100 h10.5" stroke="#2c3248" strokeWidth="1.2" />
       </g>
       <g ref={refs.legR} className="rudo-limb">
         <rect x="51.5" y="86" width="10.5" height="24" rx="4" fill="#181c2b" />
         <rect x="51" y="105" width="13" height="8" rx="3.5" fill="#090b11" />
       </g>
 
       <g ref={refs.armR} className="rudo-limb">
         <rect x="64" y="55" width="10" height="27" rx="5" fill="#181c2b" />
         <circle cx="69" cy="84" r="5" fill="#2c3248" />
       </g>
 
       {/* outfit */}
       <path d="M32 61 Q32 53 40 52 L60 52 Q68 53 68 61 L66 92 Q50 96 34 92 Z" fill={`url(#${ids.hood})`} />
       <path d="M40 53 L50 70 L60 53" fill="none" stroke="#2c3248" strokeWidth="2" />
       {/* team sash */}
       <rect x="32" y="80" width="36" height="6.5" rx="2" fill={team.base} />
       <rect x="32" y="80" width="36" height="2" fill="rgba(255,255,255,0.35)" />
       <path d="M36 85 L32 97 L36 97.5 L40 86 Z" fill={team.dark} />
 
       <g ref={refs.armL} className="rudo-limb">
         <rect x="26" y="55" width="10" height="27" rx="5" fill={cloth} />
         <path d="M26 74 h10 M26 78 h10" stroke="#2c3248" strokeWidth="1.2" />
         <circle cx="31" cy="84" r="5" fill="#2c3248" />
       </g>
 
       {/* hooded head with eye slit */}
       <circle cx="51" cy="37" r="17.5" fill={`url(#${ids.hood})`} />
       <rect x="36" y="33" width="31" height="11" rx="5.5" fill="#e8b48a" />
       <Face eyeY={38.5} brows={<path d="M42 34.8 L48.5 36 M54.5 36 L61 34.8" stroke="#0c0e15" strokeWidth="1.8" strokeLinecap="round" />} />
       {/* blue headband + tails */}
       <path d="M34 26 Q51 21 68 26 L68 31 Q51 26 34 31 Z" fill={team.base} />
       <path d="M34 28 Q25 26 20 31 Q26 30 30 32 Q25 35 22 40 Q30 35 35 31 Z" fill={team.dark} />
       <path d="M40 23 Q47 21 55 21.5" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeLinecap="round" />
     </>
   )
 }
 
 const FIGURES = { red: Soldier, green: Policeman, yellow: KungFuMaster, blue: Ninja }
 
 /* ------------------------------------------------------------------ */
 /*  Walking animations (Web Animations API: smooth, no re-renders)     */
 /* ------------------------------------------------------------------ */
 
 const LIMB_MS = 170
 
 function swing(el, deg, duration = LIMB_MS) {
   el?.animate?.(
     [{ transform: 'rotate(0deg)' }, { transform: `rotate(${deg}deg)`, offset: 0.45 }, { transform: 'rotate(0deg)' }],
     { duration, easing: 'ease-in-out' },
   )
 }
 
 function playMove(body, refs, from, to) {
   if (!body?.animate) return
 
   // Captured: knocked back to base with a spin
   if (to === -1) {
     body.animate(
       [
         { transform: 'translateY(0) rotate(0deg) scale(1)' },
         { transform: 'translateY(-45%) rotate(200deg) scale(0.8)', offset: 0.5 },
         { transform: 'translateY(0) rotate(360deg) scale(1)' },
       ],
       { duration: 520, easing: 'ease-out' },
     )
     return
   }
 
   // Reached home: a happy double jump with arms up
   if (to === 56) {
     body.animate(
       [
         { transform: 'translateY(0)' },
         { transform: 'translateY(-40%)', offset: 0.3 },
         { transform: 'translateY(0)', offset: 0.55 },
         { transform: 'translateY(-22%)', offset: 0.78 },
         { transform: 'translateY(0)' },
       ],
       { duration: 650, easing: 'ease-out' },
     )
     swing(refs.armL.current, 150, 650)
     swing(refs.armR.current, -150, 650)
     return
   }
 
   // Leaving base: a big jump onto the start square
   const big = from === -1
   const height = big ? -38 : -15
   const side = to % 2 === 0 ? 1 : -1
   body.animate(
     [
       { transform: 'translateY(0) rotate(0deg) scale(1, 1)' },
       { transform: `translateY(${height}%) rotate(${side * 5}deg) scale(0.97, 1.04)`, offset: 0.45 },
       { transform: 'translateY(0) rotate(0deg) scale(1.05, 0.95)', offset: 0.85 },
       { transform: 'translateY(0) rotate(0deg) scale(1, 1)' },
     ],
     { duration: big ? 330 : LIMB_MS, easing: 'ease-out' },
   )
 
   // alternate left / right steps
   swing(refs.legL.current, 26 * side)
   swing(refs.legR.current, -26 * side)
   swing(refs.armL.current, -32 * side)
   swing(refs.armR.current, 32 * side)
 }
 
 /* ------------------------------------------------------------------ */
 /*  Component                                                          */
 /* ------------------------------------------------------------------ */
 
 function CharacterToken({
   color,
   theme,
   steps = -1,
   facing = 'right',
   idleDelay = 0,
   bob = false,
   lifted = false,
   interactive = false,
 }) {
   const team = theme.pieces[color]
   const Figure = FIGURES[color] ?? Soldier
   const uid = `ct${useId().replace(/[^a-zA-Z0-9]/g, '')}`
   const ids = {
     stand: `${uid}-stand`,
     standSide: `${uid}-standside`,
     body: `${uid}-body`,
     shirt: `${uid}-shirt`,
     skin: `${uid}-skin`,
     helmet: `${uid}-helmet`,
     hood: `${uid}-hood`,
   }
 
   const bodyRef = useRef(null)
   const refs = { legL: useRef(null), legR: useRef(null), armL: useRef(null), armR: useRef(null) }
   const prevSteps = useRef(steps)
 
   // Walk / jump whenever the position changes (not on first render)
   useEffect(() => {
     const from = prevSteps.current
     prevSteps.current = steps
     if (from === steps) return
     playMove(bodyRef.current, refs, from, steps)
     // refs are stable objects; only "steps" should trigger a walk
     // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [steps])
 
   return (
     <div className="relative h-full w-full">
       {/* soft contact shadow on the board */}
       <span
         className="pointer-events-none absolute left-[6%] h-[30%] w-[88%] rounded-[50%]"
         style={{
           bottom: '-8%',
           background: 'radial-gradient(ellipse, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 70%)',
           filter: 'blur(0.3cqw)',
           opacity: lifted ? 0.5 : 0.9,
           transition: 'opacity 200ms',
         }}
       />
 
       {/* idle breathing (CSS) */}
       <div
         className="absolute inset-0 animate-breathe will-change-transform"
         style={{ animationDelay: `${-idleDelay}s`, transformOrigin: '50% 92%' }}
       >
         {/* hop / walk (Web Animations) + "pick me" bob */}
         <div
           ref={bodyRef}
           className={`absolute inset-0 transition-[translate,scale] duration-200 ease-out ${bob ? 'animate-token-bob' : ''} ${
             interactive ? 'hover:-translate-y-1 hover:scale-110 active:translate-y-0 active:scale-95' : ''
           }`}
           style={{ transformOrigin: '50% 92%' }}
         >
           <svg
             viewBox="0 0 100 130"
             className="absolute bottom-[-4%] left-[-11.5%] h-[160%] w-[123%] overflow-visible"
             style={{
               transform: facing === 'left' ? 'scaleX(-1)' : 'none',
               filter: 'drop-shadow(0 0.25cqw 0.25cqw rgba(0,0,0,0.35))',
             }}
             aria-hidden="true"
           >
             <defs>
               <Grad id={ids.stand} light={team.light} base={team.base} dark={team.dark} />
               <linearGradient id={ids.standSide} x1="0" y1="0" x2="1" y2="0">
                 <stop offset="0%" stopColor={team.dark} />
                 <stop offset="50%" stopColor={team.base} />
                 <stop offset="100%" stopColor={team.dark} />
               </linearGradient>
               <Grad id={ids.body} light={team.light} base={team.base} dark={team.dark} />
               <Grad id={ids.shirt} light="#5b84de" base="#2f58b5" dark="#1a3577" />
               <radialGradient id={ids.skin} cx="38%" cy="32%" r="75%">
                 <stop offset="0%" stopColor="#ffe2c4" />
                 <stop offset="55%" stopColor={color === 'green' ? '#c98e62' : '#f0c39a'} />
                 <stop offset="100%" stopColor={color === 'green' ? '#8e5a35' : '#c98d62'} />
               </radialGradient>
               <radialGradient id={ids.helmet} cx="35%" cy="25%" r="80%">
                 <stop offset="0%" stopColor="#8d9a6c" />
                 <stop offset="50%" stopColor="#56613e" />
                 <stop offset="100%" stopColor="#2c321e" />
               </radialGradient>
               <radialGradient id={ids.hood} cx="35%" cy="28%" r="80%">
                 <stop offset="0%" stopColor="#4a5270" />
                 <stop offset="55%" stopColor="#1d2233" />
                 <stop offset="100%" stopColor="#0b0d14" />
               </radialGradient>
             </defs>
 
             <Stand ids={ids} />
             <Figure ids={ids} refs={refs} team={team} />
           </svg>
         </div>
       </div>
     </div>
   )
 }
 
 export default memo(CharacterToken)