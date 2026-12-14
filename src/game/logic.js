/**
 * RUDO - logic.js
 * Pure game rules and board geometry. No React in here.
 *
 * GRID: 15x15, coordinates are [row, col], 0-indexed, top-left = [0, 0].
 *
 * PIECE PROGRESS ("steps"): every token is stored as a single number.
 *   -1        -> sitting in its home base (yard)
 *    0 .. 50  -> on the shared main track (0 = its own start square)
 *   51 .. 55  -> inside its own colored home column
 *   56        -> finished (reached the center)
 */

/* ------------------------------------------------------------------ */
/*  Colors & players                                                   */
/* ------------------------------------------------------------------ */

export const COLORS = {
  red: { name: 'Red', base: '#e53935', light: '#ff7a6e', dark: '#9b1c19', soft: '#fde4e2' },
  green: { name: 'Green', base: '#2e9e48', light: '#6fd68a', dark: '#17602a', soft: '#dcf5e2' },
  yellow: { name: 'Yellow', base: '#f9b803', light: '#ffe27a', dark: '#a87800', soft: '#fff5cf' },
  blue: { name: 'Blue', base: '#1e7be5', light: '#73b4ff', dark: '#0d4597', soft: '#dcebff' },
}

// Turn order is clockwise around the board
export const PLAYER_COLORS = ['red', 'green', 'yellow', 'blue']

/* ------------------------------------------------------------------ */
/*  Step constants                                                     */
/* ------------------------------------------------------------------ */

export const BASE_STEP = -1
export const LAST_TRACK_STEP = 50
export const FIRST_HOME_STEP = 51
export const HOME_STEP = 56
export const TRACK_LENGTH = 52
export const TOKENS_PER_PLAYER = 4

/* ------------------------------------------------------------------ */
/*  Board geometry                                                     */
/* ------------------------------------------------------------------ */

// The 52 shared track squares, clockwise, starting at Red's start square.
export const MAIN_TRACK = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
]

// Index in MAIN_TRACK where each color enters the board
export const START_INDEX = { red: 0, green: 13, yellow: 26, blue: 39 }

// Safe squares: the 4 start squares + the 4 star squares
export const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47])

// Each color's private home column (steps 51..55), in walking order
export const HOME_COLUMNS = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
}

// Top-left cell of each 6x6 home base
export const BASE_ORIGIN = { red: [0, 0], green: [0, 9], yellow: [9, 9], blue: [9, 0] }

// Centers of the 4 yard slots inside a base, in cell units from the base origin
export const BASE_SLOTS = [
  [2, 2],
  [2, 4],
  [4, 2],
  [4, 4],
]

// Where finished tokens rest inside the center triangles (continuous coords)
const FINISH_SPOTS = {
  red: { row: 7.5, col: 6.45, axis: 'row' },
  green: { row: 6.45, col: 7.5, axis: 'col' },
  yellow: { row: 7.5, col: 8.55, axis: 'row' },
  blue: { row: 8.55, col: 7.5, axis: 'col' },
}
const FINISH_OFFSETS = [-0.6, -0.2, 0.2, 0.6]

/* ------------------------------------------------------------------ */
/*  Geometry helpers                                                   */
/* ------------------------------------------------------------------ */

// Absolute MAIN_TRACK index for a token on the shared track
export function getTrackIndex(color, steps) {
  if (steps < 0 || steps > LAST_TRACK_STEP) return null
  return (START_INDEX[color] + steps) % TRACK_LENGTH
}

// Grid cell [row, col] for a token, or null when in base / finished
export function getCell(color, steps) {
  if (steps >= 0 && steps <= LAST_TRACK_STEP) return MAIN_TRACK[getTrackIndex(color, steps)]
  if (steps >= FIRST_HOME_STEP && steps < HOME_STEP) return HOME_COLUMNS[color][steps - FIRST_HOME_STEP]
  return null
}

// Visual center of a token in continuous grid units (row/col can be fractional)
export function getTokenPosition(color, index, steps) {
  if (steps === BASE_STEP) {
    const [br, bc] = BASE_ORIGIN[color]
    const [sr, sc] = BASE_SLOTS[index]
    return { row: br + sr, col: bc + sc }
  }
  if (steps === HOME_STEP) {
    const spot = FINISH_SPOTS[color]
    const off = FINISH_OFFSETS[index]
    return spot.axis === 'row'
      ? { row: spot.row + off, col: spot.col }
      : { row: spot.row, col: spot.col + off }
  }
  const [r, c] = getCell(color, steps)
  return { row: r + 0.5, col: c + 0.5 }
}

export function isSafeTrackIndex(trackIndex) {
  return SAFE_INDICES.has(trackIndex)
}

/* ------------------------------------------------------------------ */
/*  Rules                                                              */
/* ------------------------------------------------------------------ */

export function rollDie() {
  return Math.floor(Math.random() * 6) + 1
}

export function createInitialPieces(players) {
  const pieces = {}
  players.forEach((color) => {
    pieces[color] = Array(TOKENS_PER_PLAYER).fill(BASE_STEP)
  })
  return pieces
}

// Can a single token at `steps` move with this dice value?
export function canMove(steps, dice) {
  if (steps === BASE_STEP) return dice === 6 // need a 6 to leave the base
  if (steps === HOME_STEP) return false // already finished
  return steps + dice <= HOME_STEP // must land exactly on home, no overshoot
}

// Indexes of this player's tokens that can move
export function getMovablePieces(colorPieces, dice) {
  const result = []
  colorPieces.forEach((steps, i) => {
    if (canMove(steps, dice)) result.push(i)
  })
  return result
}

// Where a token ends up after a move
export function getTargetSteps(steps, dice) {
  if (steps === BASE_STEP) return 0
  return steps + dice
}

// Every intermediate step for the hop animation, e.g. 3 -> 6 = [4, 5, 6]
export function getMovePath(steps, dice) {
  if (steps === BASE_STEP) return [0]
  const path = []
  for (let s = steps + 1; s <= steps + dice; s++) path.push(s)
  return path
}

/**
 * After a token lands, capture any opponent tokens on the same square.
 * Returns new pieces and the list of captured tokens.
 */
export function resolveLanding(pieces, color, index) {
  const steps = pieces[color][index]
  const trackIndex = getTrackIndex(color, steps)
  const captured = []

  // Home column / finished / safe squares never capture
  if (trackIndex === null || isSafeTrackIndex(trackIndex)) return { pieces, captured }

  const next = { ...pieces }
  Object.keys(pieces).forEach((other) => {
    if (other === color) return
    let changed = false
    const arr = pieces[other].map((s, i) => {
      if (getTrackIndex(other, s) === trackIndex) {
        captured.push({ color: other, index: i })
        changed = true
        return BASE_STEP
      }
      return s
    })
    if (changed) next[other] = arr
  })
  return { pieces: captured.length ? next : pieces, captured }
}

/**
 * Apply a full move in one go (used by the AI to look ahead).
 * Returns { pieces, captured, reachedHome, from, to }.
 */
export function applyMove(pieces, color, index, dice) {
  const from = pieces[color][index]
  const to = getTargetSteps(from, dice)
  const moved = {
    ...pieces,
    [color]: pieces[color].map((s, i) => (i === index ? to : s)),
  }
  const { pieces: after, captured } = resolveLanding(moved, color, index)
  return { pieces: after, captured, reachedHome: to === HOME_STEP, from, to }
}

export function hasWon(colorPieces) {
  return colorPieces.every((s) => s === HOME_STEP)
}

// Next player index that has not finished yet
export function getNextTurn(players, turn, finished) {
  for (let i = 1; i <= players.length; i++) {
    const idx = (turn + i) % players.length
    if (!finished.includes(players[idx])) return idx
  }
  return turn
}

export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th'][n - 1] ?? `${n}th`
}