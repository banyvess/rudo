/**
 * RUDO - Settings.jsx
 * Profile name, sound effects, music volume, vibration, AI difficulty,
 * board theme (12 themes with a live 3D preview) and stats reset.
 * "Living Elements" (the default) shows its figures walking in the preview.
 * Everything saves automatically.
 */
 import { useEffect, useState } from 'react'
 import Board, { Token } from '../components/Board.jsx'
 import Dice from '../components/Dice.jsx'
 import ScreenHeader from '../components/ScreenHeader.jsx'
 import {
   BotIcon,
   CheckIcon,
   MusicIcon,
   PaletteIcon,
   RefreshIcon,
   UserIcon,
   VibrateIcon,
   VolumeIcon,
   VolumeOffIcon,
 } from '../components/Icons.jsx'
 import { useSettings } from '../hooks/useSettings.jsx'
 import { sfx, vibrate } from '../game/sounds.js'
 import { THEMES, getTheme } from '../game/themes.js'
 
 /* ------------------------------------------------------------------ */
 /*  Building blocks                                                    */
 /* ------------------------------------------------------------------ */
 
 function Section({ title, icon, children }) {
   return (
     <section className="glass mb-4 rounded-3xl p-4">
       <h2 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-slate-400 uppercase">
         {icon}
         {title}
       </h2>
       {children}
     </section>
   )
 }
 
 function Row({ icon, label, description, children }) {
   return (
     <div className="flex items-center gap-3 py-2">
       <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-slate-200">{icon}</span>
       <div className="min-w-0 flex-1">
         <p className="text-sm font-semibold text-white">{label}</p>
         {description && <p className="text-xs text-slate-400">{description}</p>}
       </div>
       {children}
     </div>
   )
 }
 
 function Toggle({ checked, onChange, label }) {
   return (
     <button
       type="button"
       role="switch"
       aria-checked={checked}
       aria-label={label}
       onClick={() => onChange(!checked)}
       className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300 ${
         checked ? 'bg-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.55)]' : 'bg-white/15'
       }`}
     >
       <span
         className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-300 ${
           checked ? 'translate-x-6' : 'translate-x-0'
         }`}
       />
     </button>
   )
 }
 
 function Segmented({ options, value, onChange }) {
   return (
     <div className="grid gap-1 rounded-2xl bg-black/30 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
       {options.map((o) => (
         <button
           key={o.value}
           type="button"
           onClick={() => onChange(o.value)}
           className={`rounded-xl px-2 py-2 text-sm font-semibold transition ${
             value === o.value ? 'bg-white text-slate-900 shadow' : 'text-slate-300 hover:text-white'
           }`}
         >
           {o.label}
         </button>
       ))}
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Theme picker                                                       */
 /* ------------------------------------------------------------------ */
 
 // A few tokens out on the board so the preview looks like a real game
 const PREVIEW_PIECES = {
   red: [-1, -1, 4, 56],
   green: [-1, 9, -1, -1],
   yellow: [-1, 30, 53, -1],
   blue: [-1, -1, -1, 17],
 }
 
 // Squares the preview Soldier walks back and forth on (Living Elements)
 const WALK_PATH = [4, 5, 6, 7, 8, 9, 10, 11, 12, 11, 10, 9, 8, 7, 6, 5]
 const WALK_MS = 420
 
 function useWalkingPreview(enabled) {
   const [i, setI] = useState(0)
   useEffect(() => {
     if (!enabled) return undefined
     const timer = setInterval(() => setI((n) => (n + 1) % WALK_PATH.length), WALK_MS)
     return () => clearInterval(timer)
   }, [enabled])
   if (!enabled) return PREVIEW_PIECES
   return { ...PREVIEW_PIECES, red: [-1, -1, WALK_PATH[i], 56] }
 }
 
 function ThemeCard({ theme, selected, onSelect }) {
   const p = theme.pieces
   return (
     <button
       type="button"
       onClick={onSelect}
       aria-pressed={selected}
       className={`group relative flex flex-col gap-2 rounded-2xl p-2 text-left transition duration-200 active:scale-[0.97] ${
         selected ? 'bg-white/15 ring-2 ring-amber-300' : 'bg-black/20 hover:bg-white/10'
       }`}
     >
       {/* Mini board: frame material + playfield + the "vs" pair */}
       <div
         className="@container relative aspect-[16/10] w-full p-[6%]"
         style={{
           borderRadius: theme.pixel ? '6px' : '14px',
           background: theme.frame,
           boxShadow: theme.pixel
             ? '3px 3px 0 #000000, inset 0 0 0 2px #000000'
             : 'inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -3px 6px rgba(0,0,0,0.5), 0 8px 16px -6px rgba(0,0,0,0.7)',
         }}
       >
         <div
           className="relative flex h-full w-full items-center justify-center gap-[10%] overflow-hidden"
           style={{
             borderRadius: theme.pixel ? '0' : '8px',
             background: theme.surface,
             boxShadow: 'inset 0 3px 8px rgba(0,0,0,0.45), 0 0 0 2px rgba(0,0,0,0.25)',
           }}
         >
           {/* the track strip */}
           <span
             className="absolute inset-x-0 top-1/2 h-[34%] -translate-y-1/2"
             style={{ background: theme.track, boxShadow: `inset 0 0 0 1px ${theme.line}` }}
           />
           <div className="relative h-[46%] aspect-square transition group-hover:-translate-y-0.5">
             <Token color="red" theme={theme} />
           </div>
           <span
             className="relative font-display text-[10cqw] font-bold"
             style={{ color: theme.dark ? '#ffffff' : '#1f1f1f', textShadow: '0 1px 2px rgba(0,0,0,0.35)' }}
           >
             vs
           </span>
           <div className="relative h-[46%] aspect-square transition group-hover:-translate-y-0.5">
             <Token color="yellow" theme={theme} />
           </div>
         </div>
       </div>
 
       <div className="px-1 pb-1">
         <p className="truncate text-sm font-semibold text-white">{theme.name}</p>
         <p className="truncate text-[10px] leading-tight text-slate-400">
           {p.red.name} vs {p.yellow.name}
         </p>
       </div>
 
       {theme.character && (
         <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2 py-0.5 text-[9px] font-bold tracking-wider text-amber-200 uppercase backdrop-blur">
           Animated
         </span>
       )}
 
       {selected && (
         <span className="absolute -top-2 -right-2 grid h-6 w-6 place-items-center rounded-full bg-amber-300 text-slate-900 shadow-lg">
           <CheckIcon className="h-4 w-4" />
         </span>
       )}
     </button>
   )
 }
 
 function ThemePicker({ value, onChange }) {
   const current = getTheme(value)
   const [preview, setPreview] = useState({ dice: 6, rollId: 0 })
   const pieces = useWalkingPreview(Boolean(current.character))
 
   return (
     <>
       {/* Live preview */}
       <div className="mb-4 flex flex-col items-center gap-3">
         <div className="pointer-events-none w-full max-w-sm">
           <Board theme={current.id} pieces={pieces} currentColor="red" width="100%" />
         </div>
         <div className="flex w-full max-w-sm items-center justify-between gap-3">
           <div className="min-w-0">
             <p className="font-display text-xl font-bold text-white">{current.name}</p>
             <p className="text-xs text-slate-400">{current.tagline}</p>
           </div>
           <Dice
             value={preview.dice}
             rollId={preview.rollId}
             color="red"
             size={48}
             onRoll={() => {
               sfx.roll()
               setPreview((p) => ({ dice: 1 + Math.floor(Math.random() * 6), rollId: p.rollId + 1 }))
             }}
           />
         </div>
       </div>
 
       {/* All themes */}
       <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
         {THEMES.map((t) => (
           <ThemeCard
             key={t.id}
             theme={t}
             selected={current.id === t.id}
             onSelect={() => {
               sfx.click()
               onChange(t.id)
             }}
           />
         ))}
       </div>
     </>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Settings screen                                                    */
 /* ------------------------------------------------------------------ */
 
 export default function Settings({ onBack }) {
   const { settings, update, resetStats } = useSettings()
   const [confirmReset, setConfirmReset] = useState(false)
   const { stats } = settings
 
   return (
     <div className="mx-auto w-full max-w-lg">
       <ScreenHeader title="Settings" subtitle="Changes are saved automatically" onBack={onBack} />
 
       {/* Profile */}
       <Section title="Profile" icon={<UserIcon className="h-4 w-4" />}>
         <label htmlFor="player-name" className="mb-2 block text-sm font-semibold text-white">
           Your name
         </label>
         <input
           id="player-name"
           type="text"
           value={settings.name}
           maxLength={16}
           autoComplete="off"
           onChange={(e) => update({ name: e.target.value })}
           onBlur={(e) => update({ name: e.target.value.trim() || 'Player' })}
           placeholder="Player"
           className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-base font-medium text-white placeholder-slate-500 transition outline-none focus:border-amber-300/70 focus:ring-4 focus:ring-amber-300/20"
         />
         <p className="mt-2 text-xs text-slate-500">Shown to other players and on the leaderboard.</p>
       </Section>
 
       {/* Audio */}
       <Section title="Audio" icon={<MusicIcon className="h-4 w-4" />}>
         <Row
           icon={settings.sound ? <VolumeIcon className="h-5 w-5" /> : <VolumeOffIcon className="h-5 w-5" />}
           label="Sound effects"
           description="Dice, moves, captures"
         >
           <Toggle
             label="Sound effects"
             checked={settings.sound}
             onChange={(v) => {
               update({ sound: v })
               if (v) setTimeout(() => sfx.click(), 0)
             }}
           />
         </Row>
 
         <div className="py-2">
           <div className="mb-2 flex items-center gap-3">
             <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-slate-200">
               <MusicIcon className="h-5 w-5" />
             </span>
             <div className="flex-1">
               <p className="text-sm font-semibold text-white">Music volume</p>
               <p className="text-xs text-slate-400">{settings.musicVolume === 0 ? 'Muted' : 'Background music'}</p>
             </div>
             <span className="w-12 text-right font-display text-lg font-bold text-amber-300">{settings.musicVolume}%</span>
           </div>
           <input
             type="range"
             min="0"
             max="100"
             step="5"
             value={settings.musicVolume}
             onChange={(e) => update({ musicVolume: Number(e.target.value) })}
             aria-label="Music volume"
             className="h-2 w-full cursor-pointer accent-amber-400"
           />
         </div>
       </Section>
 
       {/* Gameplay */}
       <Section title="Gameplay" icon={<BotIcon className="h-4 w-4" />}>
         <Row icon={<VibrateIcon className="h-5 w-5" />} label="Vibration" description="Buzz on captures and wins">
           <Toggle
             label="Vibration"
             checked={settings.vibration}
             onChange={(v) => {
               update({ vibration: v })
               vibrate(40, v)
             }}
           />
         </Row>
         <div className="pt-2">
           <p className="mb-2 text-sm font-semibold text-white">Computer difficulty</p>
           <Segmented
             value={settings.aiLevel}
             onChange={(v) => update({ aiLevel: v })}
             options={[
               { value: 'easy', label: 'Easy' },
               { value: 'normal', label: 'Normal' },
               { value: 'hard', label: 'Hard' },
             ]}
           />
         </div>
       </Section>
 
       {/* Board theme */}
       <Section title={`Board theme · ${THEMES.length}`} icon={<PaletteIcon className="h-4 w-4" />}>
         <ThemePicker value={settings.theme} onChange={(id) => update({ theme: id, themeChosen: true })} />
       </Section>
 
       {/* Stats */}
       <Section title="Your stats" icon={<RefreshIcon className="h-4 w-4" />}>
         <div className="grid grid-cols-4 gap-2 text-center">
           {[
             ['Played', stats.played],
             ['Wins', stats.wins],
             ['Win %', stats.played ? Math.round((stats.wins / stats.played) * 100) : 0],
             ['Best', stats.bestStreak],
           ].map(([label, value]) => (
             <div key={label} className="rounded-2xl bg-black/25 py-3">
               <p className="font-display text-xl font-bold text-white">{value}</p>
               <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">{label}</p>
             </div>
           ))}
         </div>
 
         {!confirmReset ? (
           <button
             type="button"
             onClick={() => setConfirmReset(true)}
             className="mt-3 w-full rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20"
           >
             Reset stats
           </button>
         ) : (
           <div className="mt-3 grid grid-cols-2 gap-2">
             <button
               type="button"
               onClick={() => setConfirmReset(false)}
               className="rounded-2xl bg-white/10 py-3 text-sm font-semibold text-white"
             >
               Cancel
             </button>
             <button
               type="button"
               onClick={() => {
                 resetStats()
                 setConfirmReset(false)
               }}
               className="rounded-2xl bg-rose-600 py-3 text-sm font-semibold text-white"
             >
               Yes, reset
             </button>
           </div>
         )}
       </Section>
 
       <p className="pb-4 text-center text-xs text-slate-600">RUDO v1.0</p>
     </div>
   )
 }