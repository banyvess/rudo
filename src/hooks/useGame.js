/**
 * RUDO - useGame.js
 * Holds the whole game state and runs the turn flow:
 *
 *   roll  ->  rolling  ->  move  ->  animating  ->  (roll again | next player)
 *                     \->  pass  ->  next player
 *
 * phase values:
 *   'roll'      waiting for the current player to roll
 *   'rolling'   dice animation is playing
 *   'move'      waiting for the player to pick a token
 *   'animating' a token is hopping square by square
 *   'pass'      no legal move, turn passes shortly
 *   'over'      game finished
 *
 * The reducer is exported so online play (useOnlineGame.js) can run the
 * exact same rules on every device from a shared list of moves.
 */
 import { useCallback, useEffect, useReducer } from 'react'
 import {
   COLORS,
   PLAYER_COLORS,
   HOME_STEP,
   createInitialPieces,
   getMovablePieces,
   getMovePath,
   getNextTurn,
   hasWon,
   ordinal,
   resolveLanding,
   rollDie,
 } from '../game/logic.js'
 
 export const ROLL_ANIMATION_MS = 850
 export const STEP_MS = 150
 export const PASS_DELAY_MS = 1100
 export const AUTO_MOVE_DELAY_MS = 350
 
 const nameOf = (color) => COLORS[color].name
 
 export function createGameState(players) {
   return {
     players,
     turn: 0,
     pieces: createInitialPieces(players),
     dice: null,
     rollId: 0,
     sixes: 0,
     phase: 'roll',
     movable: [],
     moving: null,
     finished: [],
     winner: null,
     lastMove: null,
     message: `${nameOf(players[0])} goes first. Roll the dice!`,
   }
 }
 
 function finishMove(state) {
   const { color, index, from } = state.moving
   const { pieces, captured } = resolveLanding(state.pieces, color, index)
   const to = pieces[color][index]
   const reachedHome = to === HOME_STEP
   const name = nameOf(color)
   const notes = []
 
   if (captured.length) {
     const victims = [...new Set(captured.map((c) => nameOf(c.color)))].join(' & ')
     notes.push(`${name} captured ${victims}!`)
   }
   if (reachedHome) notes.push(`${name} got a token home!`)
 
   let finished = state.finished
   const won = hasWon(pieces[color])
   if (won) {
     finished = [...finished, color]
     notes.push(`${name} finished ${ordinal(finished.length)}!`)
   }
 
   const base = {
     ...state,
     pieces,
     moving: null,
     movable: [],
     finished,
     winner: finished[0] ?? null,
     lastMove: { color, index, from, to },
   }
 
   // Game over when only one (or zero) players are still playing
   const remaining = state.players.filter((p) => !finished.includes(p))
   if (remaining.length <= 1) {
     const finalOrder = [...finished, ...remaining]
     return {
       ...base,
       finished: finalOrder,
       winner: finalOrder[0],
       phase: 'over',
       message: `${nameOf(finalOrder[0])} wins the game!`,
     }
   }
 
   // Bonus turn for a 6, a capture or bringing a token home
   const extraTurn = !won && (state.dice === 6 || captured.length > 0 || reachedHome)
   if (extraTurn) {
     return {
       ...base,
       phase: 'roll',
       sixes: state.dice === 6 ? state.sixes : 0,
       message: `${notes.join(' ')} ${name} rolls again.`.trim(),
     }
   }
 
   const turn = getNextTurn(state.players, state.turn, finished)
   return {
     ...base,
     phase: 'roll',
     turn,
     sixes: 0,
     message: `${notes.join(' ')} ${nameOf(state.players[turn])}'s turn.`.trim(),
   }
 }
 
 export function gameReducer(state, action) {
   switch (action.type) {
     case 'RESET':
       return createGameState(action.players ?? state.players)
 
     case 'LOAD':
       return action.state
 
     case 'ROLL_START': {
       if (state.phase !== 'roll') return state
       return {
         ...state,
         phase: 'rolling',
         dice: action.value,
         rollId: state.rollId + 1,
         movable: [],
         message: `${nameOf(state.players[state.turn])} is rolling...`,
       }
     }
 
     case 'ROLL_END': {
       if (state.phase !== 'rolling') return state
       const color = state.players[state.turn]
       const name = nameOf(color)
       const sixes = state.dice === 6 ? state.sixes + 1 : 0
 
       if (sixes === 3) {
         return { ...state, sixes: 0, phase: 'pass', message: `Three 6s in a row! ${name} loses the turn.` }
       }
 
       const movable = getMovablePieces(state.pieces[color], state.dice)
       if (movable.length === 0) {
         return { ...state, sixes, phase: 'pass', message: `${name} rolled a ${state.dice}. No moves.` }
       }
       return { ...state, sixes, phase: 'move', movable, message: `${name} rolled a ${state.dice}. Pick a token.` }
     }
 
     case 'MOVE': {
       if (state.phase !== 'move' || !state.movable.includes(action.index)) return state
       const color = state.players[state.turn]
       const from = state.pieces[color][action.index]
       return {
         ...state,
         phase: 'animating',
         movable: [],
         moving: { color, index: action.index, from, path: getMovePath(from, state.dice), step: 0 },
       }
     }
 
     case 'STEP': {
       if (state.phase !== 'animating' || !state.moving) return state
       const { color, index, path, step } = state.moving
       if (step < path.length) {
         return {
           ...state,
           pieces: {
             ...state.pieces,
             [color]: state.pieces[color].map((s, i) => (i === index ? path[step] : s)),
           },
           moving: { ...state.moving, step: step + 1 },
         }
       }
       return finishMove(state)
     }
 
     case 'NEXT_TURN': {
       if (state.phase !== 'pass') return state
       const turn = getNextTurn(state.players, state.turn, state.finished)
       return { ...state, phase: 'roll', turn, sixes: 0, movable: [], message: `${nameOf(state.players[turn])}'s turn.` }
     }
 
     default:
       return state
   }
 }
 
 /**
  * Run all timer-driven steps instantly until the game waits for a player.
  * (Used to rebuild an online game from its list of moves.)
  */
 export function settle(state) {
   let s = state
   for (let guard = 0; guard < 1000; guard++) {
     if (s.phase === 'rolling') s = gameReducer(s, { type: 'ROLL_END' })
     else if (s.phase === 'animating') s = gameReducer(s, { type: 'STEP' })
     else if (s.phase === 'pass') s = gameReducer(s, { type: 'NEXT_TURN' })
     else break
   }
   return s
 }
 
 // Turn a stored move ({ kind: 'roll' | 'move', value }) into a reducer action
 export function moveToAction(move) {
   return move.kind === 'roll' ? { type: 'ROLL_START', value: move.value } : { type: 'MOVE', index: move.value }
 }
 
 // Rebuild the full game state from a list of moves, without animations
 export function replayMoves(players, moves) {
   let s = createGameState(players)
   moves.forEach((m) => {
     s = gameReducer(settle(s), moveToAction(m))
   })
   return settle(s)
 }
 
 /**
  * Drives the timers of the turn flow (dice animation, token hops, passing).
  * autoMove: move automatically when every choice is the same token spot.
  */
 export function useGameTimers(state, dispatch, autoMove) {
   const currentColor = state.players[state.turn]
   useEffect(() => {
     let timer
     if (state.phase === 'rolling') {
       timer = setTimeout(() => dispatch({ type: 'ROLL_END' }), ROLL_ANIMATION_MS)
     } else if (state.phase === 'pass') {
       timer = setTimeout(() => dispatch({ type: 'NEXT_TURN' }), PASS_DELAY_MS)
     } else if (state.phase === 'animating') {
       timer = setTimeout(() => dispatch({ type: 'STEP' }), STEP_MS)
     } else if (state.phase === 'move' && autoMove) {
       // If every movable token is on the same spot, the choice doesn't matter
       const spots = new Set(state.movable.map((i) => state.pieces[currentColor][i]))
       if (spots.size === 1) {
         const index = state.movable[0]
         timer = setTimeout(() => dispatch({ type: 'MOVE', index }), AUTO_MOVE_DELAY_MS)
       }
     }
     return () => clearTimeout(timer)
   }, [state, dispatch, autoMove, currentColor])
 }
 
 /**
  * Local game (offline / vs computer).
  * @param {string[]} players  colors taking part, in turn order (default: all 4)
  * @param {object}   options  { autoMove: true } moves automatically when there is only one real choice
  */
 export default function useGame(players = PLAYER_COLORS, options = {}) {
   const { autoMove = true } = options
   const [state, dispatch] = useReducer(gameReducer, players, createGameState)
   const currentColor = state.players[state.turn]
 
   useGameTimers(state, dispatch, autoMove)
 
   const roll = useCallback((value) => {
     dispatch({ type: 'ROLL_START', value: value ?? rollDie() })
   }, [])
 
   const move = useCallback((index) => {
     dispatch({ type: 'MOVE', index })
   }, [])
 
   const reset = useCallback((newPlayers) => {
     dispatch({ type: 'RESET', players: newPlayers })
   }, [])
 
   return {
     ...state,
     currentColor,
     canRoll: state.phase === 'roll',
     isOver: state.phase === 'over',
     roll,
     move,
     reset,
   }
 }