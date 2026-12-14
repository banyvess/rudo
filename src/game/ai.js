/**
 * RUDO - ai.js
 * Picks a move for a computer player.
 *
 * Every legal move gets a score:
 *   + capture an opponent, bring a token home, leave the base,
 *     enter the home column, land on a safe square, make progress
 *   - land where an opponent can hit you next turn
 *   + escape from a square where you are in danger
 *
 * Difficulty:
 *   easy   -> mostly random moves
 *   normal -> best move, with an occasional random one
 *   hard   -> always the best move
 */
import {
  BASE_STEP,
  LAST_TRACK_STEP,
  TRACK_LENGTH,
  applyMove,
  getTrackIndex,
  isSafeTrackIndex,
} from './logic.js';

// How many opponent tokens could land on `trackIndex` with a single roll
function threatsAt(pieces, color, trackIndex) {
  if (trackIndex === null || isSafeTrackIndex(trackIndex)) return 0;
  let threats = 0;
  Object.entries(pieces).forEach(([other, arr]) => {
    if (other === color) return;
    arr.forEach((steps) => {
      if (steps < 0 || steps > LAST_TRACK_STEP) return;
      const from = getTrackIndex(other, steps);
      const dist = (trackIndex - from + TRACK_LENGTH) % TRACK_LENGTH;
      if (dist >= 1 && dist <= 6 && steps + dist <= LAST_TRACK_STEP) threats++;
    });
  });
  return threats;
}

export function scoreMove(pieces, color, index, dice) {
  const result = applyMove(pieces, color, index, dice);
  const { from, to, captured, reachedHome } = result;
  let score = 0;

  if (captured.length) {
    score += 120;
    captured.forEach((c) => {
      score += pieces[c.color][c.index] * 1.5; // hurting an advanced token is better
    });
  }
  if (reachedHome) score += 90;
  if (from === BASE_STEP) score += 70;
  if (from <= LAST_TRACK_STEP && to > LAST_TRACK_STEP && !reachedHome)
    score += 50;

  const toIndex = getTrackIndex(color, to);
  const fromIndex = from >= 0 ? getTrackIndex(color, from) : null;
  if (toIndex !== null && isSafeTrackIndex(toIndex)) score += 25;

  const dangerBefore =
    fromIndex !== null ? threatsAt(pieces, color, fromIndex) : 0;
  const dangerAfter =
    toIndex !== null ? threatsAt(result.pieces, color, toIndex) : 0;
  score -= dangerAfter * 45;
  score += dangerBefore * (dangerAfter === 0 ? 35 : 10);

  score += to * 0.6; // general progress
  return score;
}

export function chooseMove(pieces, color, dice, movable, level = 'normal') {
  if (!movable || movable.length === 0) return null;
  const random = () => movable[Math.floor(Math.random() * movable.length)];

  if (level === 'easy' && Math.random() < 0.7) return random();
  if (level === 'normal' && Math.random() < 0.15) return random();

  let best = movable[0];
  let bestScore = -Infinity;
  movable.forEach((index) => {
    const s = scoreMove(pieces, color, index, dice) + Math.random() * 0.5; // tiny tie-breaker
    if (s > bestScore) {
      bestScore = s;
      best = index;
    }
  });
  return best;
}
