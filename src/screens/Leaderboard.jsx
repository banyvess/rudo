/**
 * RUDO - Leaderboard.jsx
 * "Top 100" screen.
 *
 * Global tab: the real Top 100 from Supabase (supabase/rules.sql).
 *   Wins are recorded by the SERVER when an online game with 2+ signed-in
 *   players ends, so nobody can fake their score.
 * My record tab: your online rank (when signed in) + your games vs the computer.
 */
 import { useCallback, useEffect, useState } from 'react'
 import ScreenHeader from '../components/ScreenHeader.jsx'
 import { CrownIcon, FlameIcon, RefreshIcon, TrophyIcon } from '../components/Icons.jsx'
 import { useSettings } from '../hooks/useSettings.jsx'
 import { COLORS, PLAYER_COLORS } from '../game/logic.js'
 import { isOnlineConfigured, isRealUser, supabase } from '../lib/online.js'
 
 /* ------------------------------------------------------------------ */
 /*  Data                                                               */
 /* ------------------------------------------------------------------ */
 
 // Same name -> same avatar colour, every time
 function colorFor(name = '') {
   let h = 0
   for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
   return PLAYER_COLORS[h % PLAYER_COLORS.length]
 }
 
 const winRateOf = (p) => (p.played ? Math.round((p.wins / p.played) * 100) : 0)
 
 function useLeaderboard() {
   const [state, setState] = useState({ status: isOnlineConfigured ? 'loading' : 'offline', rows: [], me: null, signedIn: false })
 
   const load = useCallback(async () => {
     if (!supabase) return
     setState((s) => ({ ...s, status: 'loading' }))
     try {
       const { data: sessionData } = await supabase.auth.getSession()
       const user = sessionData.session?.user ?? null
       const signedIn = isRealUser(user)
 
       const [board, mine] = await Promise.all([
         supabase.rpc('leaderboard'),
         signedIn ? supabase.rpc('my_rank') : Promise.resolve({ data: null, error: null }),
       ])
       if (board.error) throw board.error
       if (mine.error) throw mine.error
 
       const rows = (board.data ?? []).map((r) => ({ ...r, color: colorFor(r.name) }))
       const me = Array.isArray(mine.data) ? mine.data[0] ?? null : mine.data
       setState({ status: 'ready', rows, me, signedIn })
     } catch (err) {
       console.warn('[RUDO] leaderboard:', err?.message ?? err)
       setState((s) => ({ ...s, status: 'error' }))
     }
   }, [])
 
   useEffect(() => {
     load()
   }, [load])
 
   return { ...state, reload: load }
 }
 
 /* ------------------------------------------------------------------ */
 /*  UI pieces                                                          */
 /* ------------------------------------------------------------------ */
 
 const MEDALS = [
   { bg: 'linear-gradient(135deg, #fde68a, #f59e0b)', height: 'h-28' },
   { bg: 'linear-gradient(135deg, #f1f5f9, #94a3b8)', height: 'h-20' },
   { bg: 'linear-gradient(135deg, #fed7aa, #c2410c)', height: 'h-16' },
 ]
 
 function Avatar({ name, color, size = 'h-10 w-10', className = '' }) {
   const c = COLORS[color]
   return (
     <span
       className={`grid shrink-0 place-items-center rounded-full font-display font-bold text-white ${size} ${className}`}
       style={{ background: `radial-gradient(circle at 35% 30%, ${c.light}, ${c.base} 60%, ${c.dark})` }}
     >
       {(name || '?').charAt(0).toUpperCase()}
     </span>
   )
 }
 
 function Podium({ top3 }) {
   // Display order: 2nd, 1st, 3rd (empty spots stay empty)
   const order = [1, 0, 2]
   return (
     <div className="mb-5 grid grid-cols-3 items-end gap-2">
       {order.map((i) => {
         const p = top3[i]
         const m = MEDALS[i]
         if (!p) return <div key={`empty-${i}`} />
         return (
           <div key={`${p.rank}-${p.name}`} className="flex animate-pop-in flex-col items-center" style={{ animationDelay: `${i * 90}ms` }}>
             {i === 0 && <CrownIcon className="mb-1 h-7 w-7 text-amber-300 drop-shadow" />}
             <Avatar
               name={p.name}
               color={p.color}
               size={i === 0 ? 'h-16 w-16 text-2xl' : 'h-12 w-12 text-lg'}
               className={`ring-4 ${p.is_me ? 'ring-amber-300' : 'ring-white/20'}`}
             />
             <p className="mt-2 w-full truncate text-center text-xs font-semibold text-white">
               {p.name}
               {p.is_me && <span className="text-amber-300"> (you)</span>}
             </p>
             <p className="text-[11px] text-slate-400">{p.wins.toLocaleString()} wins</p>
             <div
               className={`mt-2 grid w-full place-items-center rounded-t-2xl font-display text-2xl font-bold text-slate-900 ${m.height}`}
               style={{ background: m.bg, boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.5)' }}
             >
               {i + 1}
             </div>
           </div>
         )
       })}
     </div>
   )
 }
 
 function Row({ p }) {
   return (
     <li
       className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${
         p.is_me ? 'border border-amber-300/50 bg-amber-300/10' : 'glass'
       }`}
     >
       <span className="w-7 text-center font-display text-sm font-bold text-slate-400">{p.rank}</span>
       <Avatar name={p.name} color={p.color} size="h-9 w-9 text-sm" />
       <div className="min-w-0 flex-1">
         <p className="truncate text-sm font-semibold text-white">
           {p.name}
           {p.is_me && <span className="text-amber-300"> (you)</span>}
         </p>
         <p className="text-[11px] text-slate-400">
           {winRateOf(p)}% win rate · {p.played.toLocaleString()} played
         </p>
       </div>
       <span className="font-display text-base font-bold text-amber-300">{p.wins.toLocaleString()}</span>
     </li>
   )
 }
 
 function Notice({ tone = 'sky', children }) {
   const tones = {
     sky: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
     rose: 'border-rose-400/30 bg-rose-400/10 text-rose-200',
     amber: 'border-amber-300/30 bg-amber-300/10 text-amber-100',
   }
   return <div className={`mb-4 rounded-2xl border px-4 py-2.5 text-xs leading-relaxed ${tones[tone]}`}>{children}</div>
 }
 
 function StatGrid({ items }) {
   return (
     <div className="mt-5 grid grid-cols-2 gap-3">
       {items.map(([label, value, color]) => (
         <div key={label} className="rounded-2xl bg-black/25 p-4">
           <p className={`font-display text-3xl font-bold ${color}`}>{value}</p>
           <p className="text-xs font-medium text-slate-400">{label}</p>
         </div>
       ))}
     </div>
   )
 }
 
 function GlobalTab({ board }) {
   const { status, rows, signedIn, reload } = board
 
   if (status === 'offline') {
     return <Notice>Online play is not set up yet, so there is no global ranking. Your games vs the computer are in "My record".</Notice>
   }
 
   if (status === 'loading' && rows.length === 0) {
     return (
       <div className="space-y-1.5">
         {Array.from({ length: 8 }, (_, i) => (
           <div key={i} className="glass h-14 animate-pulse rounded-2xl" style={{ animationDelay: `${i * 80}ms` }} />
         ))}
       </div>
     )
   }
 
   if (status === 'error') {
     return (
       <div className="glass rounded-3xl p-6 text-center">
         <p className="text-sm text-slate-300">Couldn't load the Top 100. Check your connection.</p>
         <button
           type="button"
           onClick={reload}
           className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900"
         >
           <RefreshIcon className="h-4 w-4" /> Try again
         </button>
       </div>
     )
   }
 
   return (
     <>
       {!signedIn && (
         <Notice tone="amber">
           <span className="font-bold">Want to be on this list?</span> Sign in from the Home screen, then win online games
           against other signed-in players.
         </Notice>
       )}
 
       {rows.length === 0 ? (
         <div className="glass animate-pop-in rounded-3xl p-8 text-center">
           <TrophyIcon className="mx-auto h-12 w-12 text-amber-300/70" />
           <p className="mt-3 font-display text-xl font-bold text-white">No champions yet</p>
           <p className="mt-1 text-sm text-slate-400">Win an online game with friends to take the first spot!</p>
         </div>
       ) : (
         <>
           <Podium top3={rows.slice(0, 3)} />
           <ol className="space-y-1.5">
             {rows.slice(3).map((p) => (
               <Row key={`${p.rank}-${p.name}`} p={p} />
             ))}
           </ol>
         </>
       )}
 
       <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-500">
         Counts online games with 2+ signed-in players. Leaving a game early counts as a loss.
       </p>
     </>
   )
 }
 
 function MyRecordTab({ board, settings }) {
   const { stats } = settings
   const { me, signedIn, status } = board
   const localRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0
 
   return (
     <div className="space-y-4">
       {/* Online */}
       {isOnlineConfigured && (
         <div className="glass animate-pop-in rounded-3xl p-5">
           <div className="flex items-center justify-between gap-3">
             <div>
               <p className="font-display text-xl font-bold text-white">Online ranking</p>
               <p className="text-sm text-slate-400">Games against real players</p>
             </div>
             {me && me.played > 0 && (
               <span className="rounded-2xl bg-amber-300 px-3 py-1.5 font-display text-lg font-bold text-slate-900">
                 #{me.rank}
               </span>
             )}
           </div>
 
           {!signedIn ? (
             <p className="mt-4 rounded-2xl bg-black/25 p-4 text-sm text-slate-300">
               Sign in from the Home screen to get a place in the Top 100.
             </p>
           ) : status === 'loading' && !me ? (
             <div className="mt-5 h-24 animate-pulse rounded-2xl bg-black/25" />
           ) : !me || me.played === 0 ? (
             <p className="mt-4 rounded-2xl bg-black/25 p-4 text-sm text-slate-300">
               No ranked games yet. Play online with another signed-in player to get ranked.
             </p>
           ) : (
             <>
               <StatGrid
                 items={[
                   ['Games played', me.played, 'text-white'],
                   ['Wins', me.wins, 'text-amber-300'],
                   ['Win rate', `${winRateOf(me)}%`, 'text-emerald-300'],
                   ['Best streak', me.best_streak, 'text-orange-300'],
                 ]}
               />
               {me.streak > 0 && (
                 <p className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-orange-300">
                   <FlameIcon className="h-5 w-5" /> {me.streak} online win streak!
                 </p>
               )}
             </>
           )}
         </div>
       )}
 
       {/* Vs computer (this device) */}
       <div className="glass animate-pop-in rounded-3xl p-5" style={{ animationDelay: '80ms' }}>
         <div className="flex items-center gap-4">
           <Avatar name={settings.name || 'P'} color="red" size="h-14 w-14 text-xl" className="ring-4 ring-white/20" />
           <div className="min-w-0">
             <p className="truncate font-display text-xl font-bold text-white">{settings.name || 'Player'}</p>
             <p className="text-sm text-slate-400">Games vs the computer (this device)</p>
           </div>
         </div>
 
         <StatGrid
           items={[
             ['Games played', stats.played, 'text-white'],
             ['Wins', stats.wins, 'text-amber-300'],
             ['Win rate', `${localRate}%`, 'text-emerald-300'],
             ['Best streak', stats.bestStreak, 'text-orange-300'],
           ]}
         />
 
         {stats.streak > 0 && (
           <p className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-orange-300">
             <FlameIcon className="h-5 w-5" /> {stats.streak} win streak. Keep it going!
           </p>
         )}
       </div>
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Screen                                                             */
 /* ------------------------------------------------------------------ */
 
 export default function Leaderboard({ onBack }) {
   const { settings } = useSettings()
   const [tab, setTab] = useState('global')
   const board = useLeaderboard()
 
   return (
     <div className="mx-auto w-full max-w-lg">
       <ScreenHeader
         title="Top 100"
         subtitle="Best RUDO players"
         onBack={onBack}
         right={<TrophyIcon className="h-7 w-7 text-amber-300" />}
       />
 
       {/* Tabs */}
       <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-black/30 p-1">
         {[
           ['global', 'Global'],
           ['me', 'My record'],
         ].map(([id, label]) => (
           <button
             key={id}
             type="button"
             onClick={() => setTab(id)}
             className={`rounded-xl py-2 text-sm font-semibold transition ${
               tab === id ? 'bg-white text-slate-900 shadow' : 'text-slate-300 hover:text-white'
             }`}
           >
             {label}
           </button>
         ))}
       </div>
 
       {tab === 'global' ? <GlobalTab board={board} /> : <MyRecordTab board={board} settings={settings} />}
     </div>
   )
 }