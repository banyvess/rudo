/**
 * RUDO - OnlineGame.jsx
 * The board during an online match. Rendered by Lobby.jsx once the room
 * status is 'playing' or 'finished'.
 *
 * Props:
 *   room     live `rooms` row
 *   userId   my user id
 *   onLeave  leave the room
 */
 import { useEffect, useRef, useState } from 'react'
 import Board from '../components/Board.jsx'
 import Dice from '../components/Dice.jsx'
 import GameChat from '../components/GameChat.jsx'
 import ScreenHeader from '../components/ScreenHeader.jsx'
 import { BotIcon, CrownIcon, RefreshIcon } from '../components/Icons.jsx'
 import useOnlineGame from '../hooks/useOnlineGame.js'
 import { useSettings } from '../hooks/useSettings.jsx'
 import { api } from '../lib/online.js'
 import { COLORS, HOME_STEP, ordinal } from '../game/logic.js'
 import { getTheme } from '../game/themes.js'
 import PieceAvatar from '../components/PieceAvatar.jsx'
 import { sfx, vibrate } from '../game/sounds.js'
 
 function PlayerChip({ seat, active, home, rank, isMe, theme, idleDelay }) {
   const c = COLORS[seat.color]
   return (
     <div
       className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1.5 pt-2 pb-1.5 transition-all duration-300 ${
         active ? 'scale-[1.04]' : 'opacity-70'
       }`}
       style={{
         background: active
           ? `linear-gradient(160deg, ${c.base}66, ${c.dark}40)`
           : 'linear-gradient(160deg, rgba(255,255,255,0.07), rgba(255,255,255,0.02))',
         boxShadow: active ? `0 0 0 2px ${c.light}, 0 8px 24px -8px ${c.base}` : 'inset 0 0 0 1px rgba(255,255,255,0.08)',
       }}
     >
       {/* the theme's real piece, with a bot icon or the player's initial */}
       <PieceAvatar
         color={seat.color}
         theme={theme}
         size="h-8 w-8"
         active={active}
         idleDelay={idleDelay}
         badge={seat.bot ? <BotIcon className="h-2.5 w-2.5" /> : (seat.name || '?').charAt(0).toUpperCase()}
       />
       <span className="w-full truncate text-center text-xs font-semibold text-white">
         {isMe ? 'You' : seat.name || 'Player'}
       </span>
       <span className="text-[10px] leading-none font-medium text-slate-300">{rank ? ordinal(rank) : `${home}/4 home`}</span>
       {rank === 1 && <CrownIcon className="absolute -top-2 -right-1 h-5 w-5 text-amber-300 drop-shadow" />}
     </div>
   )
 }
 
 function Modal({ children }) {
   return (
     <div className="fixed inset-0 z-50 grid place-items-center p-5" role="dialog" aria-modal="true">
       <div className="absolute inset-0 animate-fade-in bg-black/65 backdrop-blur-sm" />
       <div className="relative w-full max-w-sm animate-pop-in rounded-[28px] border border-white/10 bg-night-800/95 p-6 shadow-2xl">
         {children}
       </div>
     </div>
   )
 }
 
 export default function OnlineGame({ room, userId, onLeave }) {
   const { settings, recordGame } = useSettings()
   const game = useOnlineGame(room, userId)
   const [confirmLeave, setConfirmLeave] = useState(false)
   const [restarting, setRestarting] = useState(false)
   const [restartError, setRestartError] = useState(null)
 
   const theme = getTheme(settings.theme)
   const pieceName = (color) => theme.pieces[color]?.name || COLORS[color].name
 
   const seatOf = (color) => room.seats.find((s) => s.color === color)
   const nameOf = (color) => {
     const s = seatOf(color)
     if (!s) return pieceName(color)
     if (s.user_id === userId) return 'You'
     return s.name || pieceName(color)
   }
 
   // Replace color names in engine messages with player names
   const message = game.message.replace(/\b(Red|Green|Yellow|Blue)\b/g, (word) => {
     const color = room.seats.find((s) => COLORS[s.color].name === word)?.color
     return color ? nameOf(color) : word
   })
 
   /* ---------- Sounds (skipped when the game is rebuilt from the server) ---------- */
   const prev = useRef({ pieces: game.pieces, rollId: game.rollId, sync: game.syncCount })
   useEffect(() => {
     const before = prev.current
     prev.current = { pieces: game.pieces, rollId: game.rollId, sync: game.syncCount }
     if (before.sync !== game.syncCount || game.loading) return
 
     if (game.rollId !== before.rollId) sfx.roll()
     if (before.pieces === game.pieces) return
 
     let captured = false
     let home = false
     let moved = false
     Object.keys(game.pieces).forEach((color) =>
       game.pieces[color].forEach((s, i) => {
         if (s === before.pieces[color]?.[i]) return
         if (s === -1) captured = true
         else {
           moved = true
           if (s === HOME_STEP) home = true
         }
       }),
     )
     if (captured) {
       sfx.capture()
       vibrate([60, 40, 120], settings.vibration)
     } else if (home) sfx.home()
     else if (moved) sfx.step()
   }, [game.pieces, game.rollId, game.syncCount, game.loading, settings.vibration])
 
   // "Your turn" buzz
   useEffect(() => {
     if (game.canRoll) vibrate(30, settings.vibration)
   }, [game.canRoll, settings.vibration])
 
   /* ---------- Stats (once per game) ---------- */
   const recorded = useRef(false)
   useEffect(() => {
     if (!game.isOver || recorded.current || !game.mySeat) return
     recorded.current = true
     sfx.win()
     recordGame(game.winner === game.mySeat.color)
   }, [game.isOver, game.winner, game.mySeat, recordGame])
 
   const current = COLORS[game.currentColor]
   const rankOf = (color) => (game.finished.includes(color) ? game.finished.indexOf(color) + 1 : null)
   const myColor = game.mySeat?.color ?? 'blue'
 
   let hint = ' '
   if (game.isOver) hint = 'Game over'
   else if (game.loading) hint = 'Syncing game...'
   else if (game.canRoll) hint = 'Your turn! Tap the dice'
   else if (game.canMove) hint = 'Tap a glowing token'
   else if (game.currentSeat?.bot) hint = `${nameOf(game.currentColor)} (bot) is playing...`
   else if (!game.isMyTurn) hint = `Waiting for ${nameOf(game.currentColor)}...`
 
   const playAgain = async () => {
     setRestarting(true)
     setRestartError(null)
     try {
       await api.startGame(room.id)
     } catch (e) {
       setRestartError(e.message)
     } finally {
       setRestarting(false)
     }
   }
 
   return (
     <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
       <ScreenHeader
         title="Online match"
         subtitle={`Room ${room.code}${game.isHost ? ' · You are host' : ''}`}
         onBack={() => (game.isOver ? onLeave() : setConfirmLeave(true))}
       />
 
       <div className="mb-4 flex gap-2">
         {room.seats.map((seat, i) => (
           <PlayerChip
             key={seat.color}
             seat={seat}
             theme={theme}
             idleDelay={i * 0.6}
             isMe={seat.user_id === userId}
             active={!game.isOver && seat.color === game.currentColor}
             home={game.pieces[seat.color].filter((s) => s === HOME_STEP).length}
             rank={rankOf(seat.color)}
           />
         ))}
       </div>
 
       <div className="flex justify-center">
         <Board
           pieces={game.pieces}
           players={game.players}
           currentColor={game.isOver ? null : game.currentColor}
           movable={game.canMove ? game.movable : []}
           onPieceClick={game.move}
           theme={settings.theme}
           width="min(94vw, 56vh, 600px)"
         />
       </div>
 
       <div className="mt-4 flex items-center justify-between gap-4 px-1">
         <div className="min-w-0 flex-1" aria-live="polite">
           <p className="font-display text-2xl leading-tight font-bold" style={{ color: current.light }}>
             {nameOf(game.currentColor)}
           </p>
           <p className="text-sm leading-snug text-slate-300">{message}</p>
           <p className={`mt-0.5 text-xs ${game.canRoll || game.canMove ? 'font-semibold text-amber-300' : 'text-slate-500'}`}>
             {hint}
           </p>
           {game.error && <p className="mt-1 text-xs text-rose-300">{game.error}</p>}
         </div>
         <Dice
           value={game.dice}
           rollId={game.rollId}
           color={game.currentColor}
           disabled={!game.canRoll}
           onRoll={game.roll}
           size={60}
         />
       </div>
 
       <GameChat roomId={room.id} userId={userId} name={settings.name} color={myColor} />
 
       {confirmLeave && (
         <Modal>
           <h2 className="font-display text-2xl font-bold text-white">Leave the match?</h2>
           <p className="mt-2 text-sm text-slate-400">A bot will take over your tokens so the others can finish.</p>
           <div className="mt-6 grid grid-cols-2 gap-3">
             <button
               type="button"
               onClick={() => setConfirmLeave(false)}
               className="rounded-2xl bg-white/10 py-3 font-semibold text-white transition hover:bg-white/15"
             >
               Stay
             </button>
             <button
               type="button"
               onClick={onLeave}
               className="rounded-2xl bg-rose-600 py-3 font-semibold text-white transition hover:bg-rose-500"
             >
               Leave
             </button>
           </div>
         </Modal>
       )}
 
       {game.isOver && (
         <Modal>
           <div className="text-center">
             <div
               className="mx-auto grid h-20 w-20 place-items-center rounded-full"
               style={{
                 background: `radial-gradient(circle at 35% 30%, ${COLORS[game.winner].light}, ${COLORS[game.winner].base} 60%, ${COLORS[game.winner].dark})`,
                 boxShadow: `0 0 50px ${COLORS[game.winner].base}`,
               }}
             >
               <CrownIcon className="h-10 w-10 text-white drop-shadow" />
             </div>
             <h2 className="mt-4 font-display text-3xl font-bold text-white">
               {game.mySeat && game.winner === game.mySeat.color ? 'You win!' : `${nameOf(game.winner)} wins`}
             </h2>
           </div>
 
           <ol className="mt-5 space-y-2">
             {game.finished.map((color, i) => (
               <li key={color} className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2">
                 <span className="w-8 text-sm font-bold text-slate-400">{ordinal(i + 1)}</span>
                 <span className="h-4 w-4 rounded-full" style={{ background: COLORS[color].base }} />
                 <span className="flex-1 truncate font-semibold text-white">{nameOf(color)}</span>
                 {i === 0 && <CrownIcon className="h-5 w-5 text-amber-300" />}
               </li>
             ))}
           </ol>
 
           <div className="mt-6 grid grid-cols-2 gap-3">
             <button
               type="button"
               onClick={onLeave}
               className="rounded-2xl bg-white/10 py-3 font-semibold text-white transition hover:bg-white/15"
             >
               Leave room
             </button>
             {game.isHost ? (
               <button
                 type="button"
                 onClick={playAgain}
                 disabled={restarting}
                 className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 font-semibold text-slate-900 transition hover:bg-slate-100 disabled:opacity-60"
               >
                 <RefreshIcon className="h-5 w-5" />
                 {restarting ? 'Starting...' : 'Play again'}
               </button>
             ) : (
               <div className="grid place-items-center rounded-2xl bg-white/5 px-2 text-center text-xs text-slate-400">
                 Waiting for the host to start a new game
               </div>
             )}
           </div>
           {restartError && <p className="mt-3 text-center text-xs text-rose-300">{restartError}</p>}
         </Modal>
       )}
     </div>
   )
 }