/**
 * RUDO - Game.jsx
 * The in-game screen: player bar, board, dice, bots, sounds and results.
 *
 * Props:
 *   config  { mode: 'ai' | 'local', players: ['red', ...], bots: ['green', ...], difficulty }
 *   onExit  go back to the previous screen
 */
 import { useEffect, useRef, useState } from 'react'
 import Board from '../components/Board.jsx'
 import Dice from '../components/Dice.jsx'
 import ScreenHeader from '../components/ScreenHeader.jsx'
 import { BotIcon, CrownIcon, HomeIcon, RefreshIcon, VolumeIcon, VolumeOffIcon } from '../components/Icons.jsx'
 import useGame from '../hooks/useGame.js'
 import { useSettings } from '../hooks/useSettings.jsx'
 import { chooseMove } from '../game/ai.js'
 import { COLORS, HOME_STEP, ordinal } from '../game/logic.js'
 import { sfx, vibrate } from '../game/sounds.js'
 import { BOT_NAMES } from './Home.jsx'
 import { getTheme } from '../game/themes.js'
 import PieceAvatar from '../components/PieceAvatar.jsx'
 
 const BOT_ROLL_DELAY_MS = 750
 const BOT_MOVE_DELAY_MS = 550
 
 /* ------------------------------------------------------------------ */
 /*  Player chip                                                        */
 /* ------------------------------------------------------------------ */
 
 function PlayerChip({ color, name, isBot, active, home, rank, theme, idleDelay }) {
   const c = COLORS[color]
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
       {/* the theme's real piece (walking figure in Living Elements) */}
       <PieceAvatar
         color={color}
         theme={theme}
         size="h-8 w-8"
         active={active}
         idleDelay={idleDelay}
         badge={isBot ? <BotIcon className="h-2.5 w-2.5" /> : null}
       />
       <span className="w-full truncate text-center text-xs font-semibold text-white">{name}</span>
       <span className="text-[10px] leading-none font-medium text-slate-300">{rank ? ordinal(rank) : `${home}/4 home`}</span>
       {rank === 1 && <CrownIcon className="absolute -top-2 -right-1 h-5 w-5 text-amber-300 drop-shadow" />}
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Modals                                                             */
 /* ------------------------------------------------------------------ */
 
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
 
 /* ------------------------------------------------------------------ */
 /*  Game screen                                                        */
 /* ------------------------------------------------------------------ */
 
 export default function Game({ config, onExit }) {
   const { settings, update, recordGame } = useSettings()
   const { mode = 'local', players, bots = [], difficulty = 'normal' } = config
   const game = useGame(players)
   const [confirmLeave, setConfirmLeave] = useState(false)
 
   const nameOf = (color) => {
     if (mode === 'ai') return color === players[0] ? settings.name || 'You' : BOT_NAMES[color]
     // Pass & Play: use the theme's piece names ("Gold", "Cyan", ...)
     return getTheme(settings.theme)?.pieces[color]?.name || COLORS[color].name
   }
 
   // The game engine talks in color names ("Green rolled a 6").
   // Swap them for the player names shown on screen ("Nova rolled a 6").
   const message = game.message.replace(/\b(Red|Green|Yellow|Blue)\b/g, (word) => {
     const color = players.find((c) => COLORS[c].name === word)
     return color ? nameOf(color) : word
   })
 
   const isBot = (color) => bots.includes(color)
   const botTurn = !game.isOver && isBot(game.currentColor)
   const humanColor = mode === 'ai' ? players[0] : null
 
   /* ---------- Computer players ---------- */
   useEffect(() => {
     if (!botTurn) return undefined
     let timer
     if (game.phase === 'roll') {
       timer = setTimeout(() => game.roll(), BOT_ROLL_DELAY_MS)
     } else if (game.phase === 'move') {
       const index = chooseMove(game.pieces, game.currentColor, game.dice, game.movable, difficulty)
       timer = setTimeout(() => game.move(index), BOT_MOVE_DELAY_MS)
     }
     return () => clearTimeout(timer)
     // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [botTurn, game.phase, game.turn, game.rollId])
 
   /* ---------- Sounds & vibration ---------- */
   useEffect(() => {
     if (game.rollId > 0) sfx.roll()
   }, [game.rollId])
 
   const prevPieces = useRef(game.pieces)
   useEffect(() => {
     const before = prevPieces.current
     const after = game.pieces
     prevPieces.current = after
     if (before === after || game.rollId === 0) return
 
     let captured = false
     let stepped = false
     let reachedHome = false
     Object.keys(after).forEach((color) => {
       after[color].forEach((steps, i) => {
         if (steps === before[color][i]) return
         if (steps === -1 && before[color][i] >= 0) captured = true
         else {
           stepped = true
           if (steps === HOME_STEP) reachedHome = true
         }
       })
     })
     if (captured) {
       sfx.capture()
       vibrate([60, 40, 120], settings.vibration)
     } else if (reachedHome) {
       sfx.home()
     } else if (stepped) {
       sfx.step()
     }
   }, [game.pieces, game.rollId, settings.vibration])
 
   /* ---------- Game over: sound + stats ---------- */
   const recorded = useRef(false)
   useEffect(() => {
     if (!game.isOver) {
       recorded.current = false
       return
     }
     if (recorded.current) return
     recorded.current = true
     sfx.win()
     vibrate([100, 60, 100, 60, 200], settings.vibration)
     if (mode === 'ai') recordGame(game.winner === humanColor)
   }, [game.isOver, game.winner, mode, humanColor, recordGame, settings.vibration])
 
   /* ---------- UI helpers ---------- */
   const current = COLORS[game.currentColor]
   const started = game.rollId > 0
   const rankOf = (color) => (game.finished.includes(color) ? game.finished.indexOf(color) + 1 : null)
 
   const handleBack = () => {
     if (!started || game.isOver) onExit()
     else setConfirmLeave(true)
   }
 
   let hint = ' '
   if (botTurn) hint = `${nameOf(game.currentColor)} is thinking...`
   else if (game.canRoll) hint = 'Tap the dice to roll'
   else if (game.phase === 'move') hint = 'Tap a glowing token'
 
   const won = mode === 'ai' && game.winner === humanColor
 
   return (
     <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
       <ScreenHeader
         title={mode === 'ai' ? 'vs Computer' : 'Pass & Play'}
         subtitle={mode === 'ai' ? `${difficulty[0].toUpperCase()}${difficulty.slice(1)} difficulty` : `${players.length} players`}
         onBack={handleBack}
         right={
           <button
             type="button"
             onClick={() => update({ sound: !settings.sound })}
             aria-label={settings.sound ? 'Mute sound effects' : 'Unmute sound effects'}
             className="glass grid h-11 w-11 place-items-center rounded-2xl text-white transition hover:bg-white/10 active:scale-90"
           >
             {settings.sound ? <VolumeIcon className="h-5 w-5" /> : <VolumeOffIcon className="h-5 w-5" />}
           </button>
         }
       />
 
       {/* Players */}
       <div className="mb-4 flex gap-2">
         {players.map((color, i) => (
           <PlayerChip
             key={color}
             color={color}
             name={nameOf(color)}
             isBot={isBot(color)}
             active={!game.isOver && color === game.currentColor}
             home={game.pieces[color].filter((s) => s === HOME_STEP).length}
             rank={rankOf(color)}
             theme={settings.theme}
             idleDelay={i * 0.6}
           />
         ))}
       </div>
 
       {/* Board */}
       <div className="flex justify-center">
         <Board
           pieces={game.pieces}
           players={game.players}
           currentColor={game.isOver ? null : game.currentColor}
           movable={game.phase === 'move' && !botTurn ? game.movable : []}
           onPieceClick={game.move}
           theme={settings.theme}
           width="min(94vw, 56vh, 600px)"
         />
       </div>
 
       {/* Controls */}
       <div className="mt-4 flex items-center justify-between gap-4 px-1">
         <div className="min-w-0 flex-1" aria-live="polite">
           <p className="font-display text-2xl leading-tight font-bold" style={{ color: current.light }}>
             {nameOf(game.currentColor)}
           </p>
           <p className="text-sm leading-snug text-slate-300">{message}</p>
           <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
         </div>
         <Dice
           value={game.dice}
           rollId={game.rollId}
           color={game.currentColor}
           disabled={!game.canRoll || botTurn}
           onRoll={() => game.roll()}
           size={60}
         />
       </div>
 
       {/* Leave confirmation */}
       {confirmLeave && (
         <Modal>
           <h2 className="font-display text-2xl font-bold text-white">Leave this game?</h2>
           <p className="mt-2 text-sm text-slate-400">Your progress in this match will be lost.</p>
           <div className="mt-6 grid grid-cols-2 gap-3">
             <button
               type="button"
               onClick={() => setConfirmLeave(false)}
               className="rounded-2xl bg-white/10 py-3 font-semibold text-white transition hover:bg-white/15"
             >
               Keep playing
             </button>
             <button
               type="button"
               onClick={onExit}
               className="rounded-2xl bg-rose-600 py-3 font-semibold text-white transition hover:bg-rose-500"
             >
               Leave
             </button>
           </div>
         </Modal>
       )}
 
       {/* Results */}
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
               {mode === 'ai' ? (won ? 'You win!' : `${nameOf(game.winner)} wins`) : `${nameOf(game.winner)} wins!`}
             </h2>
             {mode === 'ai' && (
               <p className="mt-1 text-sm text-slate-400">{won ? 'Brilliant play. Your win was saved.' : 'So close. Try again?'}</p>
             )}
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
               onClick={onExit}
               className="flex items-center justify-center gap-2 rounded-2xl bg-white/10 py-3 font-semibold text-white transition hover:bg-white/15"
             >
               <HomeIcon className="h-5 w-5" />
               Home
             </button>
             <button
               type="button"
               onClick={() => game.reset()}
               className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 font-semibold text-slate-900 transition hover:bg-slate-100"
             >
               <RefreshIcon className="h-5 w-5" />
               Play again
             </button>
           </div>
         </Modal>
       )}
     </div>
   )
 }