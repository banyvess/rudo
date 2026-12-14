/**
 * RUDO - Home.jsx
 * Start screen: logo, main menu and the "new game" setup sheet.
 * The setup sheet shows each seat with the current theme's piece
 * (walking figures in "Living Elements") and its name ("Soldier player").
 *
 * Props:
 *   onNavigate(screenName, params)
 *   user        signed-in Supabase user, or null for guests
 *   authReady   false while the sign-in state is still loading
 *   isAdmin     true for the admin account (shows the Admin Panel button)
 *   onSignIn()  open the Sign In modal
 *   onSignOut() sign out
 */
 import { useState } from 'react'
 import { useSettings } from '../hooks/useSettings.jsx'
 import { COLORS } from '../game/logic.js'
 import { getTheme } from '../game/themes.js'
 import { Token } from '../components/Board.jsx'
 import { sfx } from '../game/sounds.js'
 import {
   BotIcon,
   ChevronDownIcon,
   CloseIcon,
   CrownIcon,
   FlameIcon,
   GearIcon,
   GlobeIcon,
   MusicIcon,
   TrophyIcon,
   UserIcon,
   UsersIcon,
 } from '../components/Icons.jsx'
 
 // Seats used for 2, 3 and 4 players (always in clockwise turn order)
 export const SEAT_LAYOUTS = {
   2: ['red', 'yellow'],
   3: ['red', 'green', 'yellow'],
   4: ['red', 'green', 'yellow', 'blue'],
 }
 
 // Names shown for computer players
 export const BOT_NAMES = { red: 'Ruby', green: 'Nova', yellow: 'Bolt', blue: 'Pixel' }
 
 /* ------------------------------------------------------------------ */
 /*  Logo                                                               */
 /* ------------------------------------------------------------------ */
 
 const LETTERS = [
   { ch: 'R', color: 'red' },
   { ch: 'U', color: 'green' },
   { ch: 'D', color: 'yellow' },
   { ch: 'O', color: 'blue' },
 ]
 
 function Logo() {
   return (
     <div className="flex flex-col items-center">
       {/* Emblem */}
       <div className="relative mb-5 animate-pop-in">
         <div className="absolute -inset-6 rounded-full bg-white/10 blur-2xl" />
         <div className="relative grid h-24 w-24 rotate-45 grid-cols-2 grid-rows-2 overflow-hidden rounded-[28%] shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)] ring-4 ring-white/15">
           {['red', 'green', 'blue', 'yellow'].map((c) => (
             <span
               key={c}
               style={{ background: `linear-gradient(135deg, ${COLORS[c].light}, ${COLORS[c].base} 60%, ${COLORS[c].dark})` }}
             />
           ))}
           <span
             className="absolute top-1/2 left-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full"
             style={{
               background: 'radial-gradient(circle at 35% 30%, #ffffff, #e2e8f0 60%, #94a3b8)',
               boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
             }}
           />
         </div>
       </div>
 
       {/* Word mark */}
       <h1 className="flex gap-1 font-display text-7xl leading-none font-bold tracking-wide">
         {LETTERS.map((l, i) => (
           <span
             key={l.ch}
             className="inline-block animate-pop-in"
             style={{
               animationDelay: `${120 + i * 80}ms`,
               color: COLORS[l.color].light,
               textShadow: `0 4px 0 ${COLORS[l.color].dark}, 0 10px 24px rgba(0,0,0,0.55)`,
             }}
           >
             {l.ch}
           </span>
         ))}
       </h1>
       <p className="mt-3 text-xs font-semibold tracking-[0.4em] text-slate-400 uppercase">The classic Ludo game</p>
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Decorative floating tokens                                         */
 /* ------------------------------------------------------------------ */
 
 function FloatingTokens() {
   const items = [
     { color: 'red', top: '8%', left: '6%', size: 34, delay: '0s' },
     { color: 'green', top: '14%', left: '84%', size: 26, delay: '1.2s' },
     { color: 'yellow', top: '58%', left: '90%', size: 30, delay: '0.6s' },
     { color: 'blue', top: '66%', left: '3%', size: 24, delay: '1.8s' },
   ]
   return (
     <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
       {items.map((t) => {
         const c = COLORS[t.color]
         return (
           <span
             key={t.color}
             className="absolute animate-float rounded-full opacity-70"
             style={{
               top: t.top,
               left: t.left,
               width: t.size,
               height: t.size,
               animationDelay: t.delay,
               background: `radial-gradient(circle at 35% 30%, #fff, ${c.light} 22%, ${c.base} 60%, ${c.dark})`,
               boxShadow: `0 10px 30px ${c.base}66`,
               border: '2px solid rgba(255,255,255,0.8)',
             }}
           />
         )
       })}
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Buttons                                                            */
 /* ------------------------------------------------------------------ */
 
 function BigButton({ icon, title, subtitle, gradient, glow, onClick, shine = false }) {
   return (
     <button
       type="button"
       onClick={() => {
         sfx.click()
         onClick()
       }}
       className="group relative flex w-full items-center gap-4 overflow-hidden rounded-3xl px-5 py-4 text-left transition duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
       style={{
         background: gradient,
         boxShadow: `0 14px 30px -10px ${glow}, inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -3px 0 rgba(0,0,0,0.2)`,
       }}
     >
       {shine && (
         <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-shine bg-linear-to-r from-transparent via-white/35 to-transparent" />
       )}
       <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20 text-white shadow-inner ring-1 ring-white/30">
         {icon}
       </span>
       <span className="min-w-0 flex-1">
         <span className="block font-display text-xl leading-tight font-bold text-white drop-shadow">{title}</span>
         <span className="block truncate text-xs font-medium text-white/80">{subtitle}</span>
       </span>
     </button>
   )
 }
 
 function TileButton({ icon, title, accent, onClick }) {
   return (
     <button
       type="button"
       onClick={() => {
         sfx.click()
         onClick()
       }}
       className="glass flex flex-col items-center gap-2 rounded-3xl px-3 py-4 transition duration-200 hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.97]"
     >
       <span className="grid h-11 w-11 place-items-center rounded-2xl" style={{ background: `${accent}26`, color: accent }}>
         {icon}
       </span>
       <span className="font-display text-base font-semibold text-white">{title}</span>
     </button>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  New game setup sheet                                               */
 /* ------------------------------------------------------------------ */
 
 function Segmented({ options, value, onChange }) {
   return (
     <div className="grid gap-1 rounded-2xl bg-black/30 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
       {options.map((o) => (
         <button
           key={o.value}
           type="button"
           onClick={() => {
             sfx.click()
             onChange(o.value)
           }}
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
 
 function SetupSheet({ initialMode, onClose, onStart }) {
   const { settings, update } = useSettings()
   const [mode, setMode] = useState(initialMode) // 'ai' | 'local'
   const [count, setCount] = useState(2)
   const seats = SEAT_LAYOUTS[count]
   const theme = getTheme(settings.theme)
 
   return (
     <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
       <div className="absolute inset-0 animate-fade-in bg-black/60 backdrop-blur-sm" onClick={onClose} />
 
       <div className="safe-pb relative w-full max-w-md animate-sheet-up rounded-t-[32px] border border-white/10 bg-night-800/95 px-5 pt-3 shadow-2xl sm:rounded-[32px] sm:pb-5">
         <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" />
 
         <div className="mb-4 flex items-center justify-between">
           <h2 className="font-display text-2xl font-bold text-white">New game</h2>
           <button
             type="button"
             onClick={onClose}
             aria-label="Close"
             className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-slate-300 hover:text-white"
           >
             <CloseIcon className="h-4 w-4" />
           </button>
         </div>
 
         <label className="mb-2 block text-xs font-semibold tracking-widest text-slate-400 uppercase">Mode</label>
         <Segmented
           value={mode}
           onChange={setMode}
           options={[
             { value: 'ai', label: 'vs Computer' },
             { value: 'local', label: 'Pass & Play' },
           ]}
         />
 
         <label className="mt-5 mb-2 block text-xs font-semibold tracking-widest text-slate-400 uppercase">Players</label>
         <div className="grid grid-cols-3 gap-2">
           {[2, 3, 4].map((n) => (
             <button
               key={n}
               type="button"
               onClick={() => {
                 sfx.click()
                 setCount(n)
               }}
               className={`flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 transition ${
                 count === n ? 'border-white/60 bg-white/10' : 'border-white/10 bg-black/20 hover:bg-white/5'
               }`}
             >
               <span className="font-display text-2xl font-bold text-white">{n}</span>
               <span className="flex gap-1">
                 {SEAT_LAYOUTS[n].map((c) => (
                   <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[c].base }} />
                 ))}
               </span>
             </button>
           ))}
         </div>
 
         {/* Seat preview */}
         <div className="mt-4 space-y-1.5">
           {seats.map((c, i) => {
             const isBot = mode === 'ai' && i > 0
             const piece = theme.pieces[c].name
             const label = mode === 'ai' ? (i === 0 ? settings.name || 'You' : BOT_NAMES[c]) : `${piece} player`
             return (
               <div key={c} className="flex items-center gap-3 rounded-xl bg-black/20 px-3 py-2">
                 {/* the theme's real piece (a little walking figure in Living Elements) */}
                 <span className="@container relative h-7 w-7 shrink-0">
                   <Token color={c} theme={theme} idleDelay={i * 0.6} />
                 </span>
                 <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">
                   {label}
                   {mode === 'ai' && <span className="ml-1.5 text-xs font-normal text-slate-400">{piece}</span>}
                 </span>
                 <span className="flex items-center gap-1 text-xs text-slate-400">
                   {isBot ? <BotIcon className="h-4 w-4" /> : <UsersIcon className="h-4 w-4" />}
                   {isBot ? 'Computer' : 'Human'}
                 </span>
               </div>
             )
           })}
         </div>
 
         {mode === 'ai' && (
           <>
             <label className="mt-5 mb-2 block text-xs font-semibold tracking-widest text-slate-400 uppercase">
               Difficulty
             </label>
             <Segmented
               value={settings.aiLevel}
               onChange={(v) => update({ aiLevel: v })}
               options={[
                 { value: 'easy', label: 'Easy' },
                 { value: 'normal', label: 'Normal' },
                 { value: 'hard', label: 'Hard' },
               ]}
             />
           </>
         )}
 
         <button
           type="button"
           onClick={() => {
             sfx.click()
             onStart({
               mode,
               players: seats,
               bots: mode === 'ai' ? seats.slice(1) : [],
               difficulty: settings.aiLevel,
               id: Date.now(),
             })
           }}
           className="mt-6 mb-2 w-full rounded-2xl py-4 font-display text-xl font-bold text-white transition active:scale-[0.98]"
           style={{
             background: 'linear-gradient(135deg, #ff7a6e, #e53935 55%, #b91c1c)',
             boxShadow: '0 14px 30px -10px rgba(229,57,53,0.8), inset 0 1px 0 rgba(255,255,255,0.35)',
           }}
         >
           Start game
         </button>
       </div>
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Account                                                            */
 /* ------------------------------------------------------------------ */
 
 function Avatar({ user, name, size = 'h-8 w-8' }) {
   const [broken, setBroken] = useState(false)
   const photo = user?.user_metadata?.avatar_url || user?.user_metadata?.picture
   const initial = (name || 'P').trim().charAt(0).toUpperCase() || 'P'
   if (photo && !broken) {
     return (
       <img
         src={photo}
         alt=""
         referrerPolicy="no-referrer"
         onError={() => setBroken(true)}
         className={`${size} shrink-0 rounded-full object-cover ring-2 ring-white/30`}
       />
     )
   }
   return (
     <span
       className={`${size} grid shrink-0 place-items-center rounded-full bg-linear-to-br from-amber-300 to-rose-500 font-display text-sm font-bold text-white`}
     >
       {initial}
     </span>
   )
 }
 
 function AccountMenu({ user, name, isAdmin, onClose, onNavigate, onSignOut }) {
   const [signingOut, setSigningOut] = useState(false)
   return (
     <>
       <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
       <div
         role="menu"
         className="absolute top-full left-0 z-50 mt-2 w-72 animate-pop-in rounded-3xl border border-white/10 bg-night-800/95 p-2 shadow-2xl backdrop-blur"
       >
         <div className="flex items-center gap-3 px-3 py-3">
           <Avatar user={user} name={name} size="h-11 w-11" />
           <div className="min-w-0 flex-1">
             <p className="truncate font-semibold text-white">{name}</p>
             <p className="truncate text-xs text-slate-400">{user.email}</p>
           </div>
         </div>
         {isAdmin && (
           <p className="mx-3 mb-2 inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold tracking-widest text-amber-300 uppercase">
             <CrownIcon className="h-3.5 w-3.5" /> Admin
           </p>
         )}
         <div className="h-px bg-white/10" />
         <button
           type="button"
           role="menuitem"
           onClick={() => {
             onClose()
             onNavigate('settings')
           }}
           className="mt-1 flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm text-slate-200 hover:bg-white/10"
         >
           <GearIcon className="h-4 w-4" /> Settings
         </button>
         <button
           type="button"
           role="menuitem"
           disabled={signingOut}
           onClick={async () => {
             sfx.click()
             setSigningOut(true)
             await onSignOut()
             onClose()
           }}
           className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-rose-300 hover:bg-rose-500/15 disabled:opacity-50"
         >
           <CloseIcon className="h-4 w-4" /> {signingOut ? 'Signing out...' : 'Sign out'}
         </button>
       </div>
     </>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Home screen                                                        */
 /* ------------------------------------------------------------------ */
 
 export default function Home({ onNavigate, user = null, authReady = true, isAdmin = false, onSignIn, onSignOut }) {
   const { settings } = useSettings()
   const [sheet, setSheet] = useState(null) // null | 'ai' | 'local'
   const [menuOpen, setMenuOpen] = useState(false)
   const { stats } = settings
   const name = settings.name || 'Player'
 
   return (
     <div className="relative mx-auto flex min-h-full w-full max-w-md flex-1 flex-col">
       <FloatingTokens />
 
       {/* Top bar: profile / sign in + quick stats */}
       <div className="relative z-10 flex items-center justify-between gap-2 py-4">
         {user ? (
           <div className="relative min-w-0">
             <button
               type="button"
               onClick={() => {
                 sfx.click()
                 setMenuOpen((v) => !v)
               }}
               aria-haspopup="menu"
               aria-expanded={menuOpen}
               className="glass flex max-w-full items-center gap-2.5 rounded-full py-1.5 pr-3 pl-1.5 text-left transition hover:bg-white/10"
             >
               <Avatar user={user} name={name} />
               <span className="min-w-0">
                 <span className="block max-w-[10rem] truncate text-sm leading-tight font-semibold text-white">{name}</span>
                 <span className="block max-w-[10rem] truncate text-[11px] leading-tight text-slate-400">{user.email}</span>
               </span>
               <ChevronDownIcon className={`h-4 w-4 shrink-0 text-slate-400 transition ${menuOpen ? 'rotate-180' : ''}`} />
             </button>
             {menuOpen && (
               <AccountMenu
                 user={user}
                 name={name}
                 isAdmin={isAdmin}
                 onClose={() => setMenuOpen(false)}
                 onNavigate={onNavigate}
                 onSignOut={onSignOut}
               />
             )}
           </div>
         ) : (
           <button
             type="button"
             onClick={() => {
               sfx.click()
               onSignIn?.()
             }}
             disabled={!authReady}
             className="flex items-center gap-2 rounded-full bg-white py-2 pr-4 pl-2 text-sm font-bold text-slate-900 shadow-[0_8px_24px_-8px_rgba(255,255,255,0.5)] transition hover:bg-slate-100 active:scale-95 disabled:opacity-50"
           >
             <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-900 text-white">
               <UserIcon className="h-4 w-4" />
             </span>
             {authReady ? 'Sign In' : '...'}
           </button>
         )}
 
         <div className="flex shrink-0 items-center gap-2">
           <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-amber-300">
             <TrophyIcon className="h-4 w-4" />
             {stats.wins}
           </span>
           {stats.streak > 1 && (
             <span className="glass flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-orange-400">
               <FlameIcon className="h-4 w-4" />
               {stats.streak}
             </span>
           )}
         </div>
       </div>
 
       {/* Logo */}
       <div className="relative flex flex-1 flex-col items-center justify-center py-8">
         <Logo />
         {!user && authReady && (
           <p className="mt-4 text-center text-xs text-slate-500">
             Playing as a guest ·{' '}
             <button type="button" onClick={() => onSignIn?.()} className="font-semibold text-slate-300 hover:text-white">
               sign in
             </button>{' '}
             to keep your profile
           </p>
         )}
       </div>
 
       {/* Menu */}
       <nav className="relative flex flex-col gap-3 pb-4">
         <BigButton
           shine
           icon={<BotIcon className="h-6 w-6" />}
           title="Play vs AI"
           subtitle="Challenge 1 to 3 computer opponents"
           gradient="linear-gradient(135deg, #ff8a65 0%, #e53935 55%, #b91c1c 100%)"
           glow="rgba(229,57,53,0.75)"
           onClick={() => setSheet('ai')}
         />
         <BigButton
           icon={<GlobeIcon className="h-6 w-6" />}
           title="Play Online"
           subtitle="Create a room and play with friends"
           gradient="linear-gradient(135deg, #60a5fa 0%, #1e7be5 55%, #1e40af 100%)"
           glow="rgba(30,123,229,0.75)"
           onClick={() => onNavigate('online')}
         />
 
         <div className="grid grid-cols-2 gap-3">
           <TileButton
             icon={<TrophyIcon className="h-6 w-6" />}
             title="Top 100"
             accent="#fbbf24"
             onClick={() => onNavigate('leaderboard')}
           />
           <TileButton
             icon={<GearIcon className="h-6 w-6" />}
             title="Settings"
             accent="#a5b4fc"
             onClick={() => onNavigate('settings')}
           />
         </div>
 
         {isAdmin && (
           <button
             type="button"
             onClick={() => {
               sfx.click()
               onNavigate('admin')
             }}
             className="flex w-full items-center gap-3 rounded-3xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-left transition hover:bg-amber-400/15 active:scale-[0.98]"
           >
             <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-400/20 text-amber-300">
               <CrownIcon className="h-5 w-5" />
             </span>
             <span className="min-w-0 flex-1">
               <span className="block font-display text-base font-semibold text-white">Admin Panel</span>
               <span className="block truncate text-xs text-amber-200/70">Upload and manage music</span>
             </span>
             <MusicIcon className="h-5 w-5 text-amber-300" />
           </button>
         )}
 
         <button
           type="button"
           onClick={() => {
             sfx.click()
             setSheet('local')
           }}
           className="mx-auto mt-1 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-slate-400 transition hover:text-white"
         >
           <UsersIcon className="h-4 w-4" />
           Pass &amp; Play on one device
         </button>
       </nav>
 
       {sheet && (
         <SetupSheet
           initialMode={sheet}
           onClose={() => setSheet(null)}
           onStart={(config) => {
             setSheet(null)
             onNavigate('game', config)
           }}
         />
       )}
     </div>
   )
 }