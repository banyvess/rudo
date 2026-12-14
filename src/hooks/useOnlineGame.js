/**
 * RUDO - useOnlineGame.js
 * Online room + game sync.
 *
 *   useRoom(roomId)            live copy of a `rooms` row
 *   useOnlineGame(room, me)    the game itself
 *
 * How the online game works:
 *   - Every roll and every token move is saved as a row in `game_moves`
 *     (seq 1, 2, 3 ...). The server rolls the dice.
 *   - Every device runs the same game rules (gameReducer) on that list,
 *     so all screens show exactly the same game, with the same animations.
 *   - Bots are played by the host. If a player goes quiet for 30 seconds,
 *     the host plays for them, so a game never gets stuck. Other players
 *     take over as a backup if the host is gone too.
 */
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { api, supabase } from '../lib/online.js';
import { chooseMove } from '../game/ai.js';
import {
  createGameState,
  gameReducer,
  moveToAction,
  replayMoves,
  useGameTimers,
} from './useGame.js';

const BOT_DELAY_MS = 800;
const IDLE_TIMEOUT_MS = 30000;
const BACKUP_EXTRA_MS = 6000;
const AUTO_MOVE_DELAY_MS = 350;

/* ------------------------------------------------------------------ */
/*  Room                                                               */
/* ------------------------------------------------------------------ */

export function useRoom(roomId) {
  const [room, setRoom] = useState(null);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!roomId) return;
    try {
      const r = await api.getRoom(roomId);
      if (r) setRoom(r);
      else setError('gone');
    } catch (e) {
      setError(e.message);
    }
  }, [roomId]);

  useEffect(() => {
    setRoom(null);
    setError(null);
    if (!roomId || !supabase) return undefined;

    refresh();
    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload) => setRoom(payload.new)
      )
      .subscribe((status) => {
        // (Re)connected: fetch the latest copy in case we missed an update
        if (status === 'SUBSCRIBED') refresh();
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, refresh]);

  return { room, setRoom, error, refresh };
}

/* ------------------------------------------------------------------ */
/*  Game                                                               */
/* ------------------------------------------------------------------ */

function mergeMoves(list, incoming) {
  const bySeq = new Map(list.map((m) => [m.seq, m]));
  incoming.forEach((m) => bySeq.set(m.seq, m));
  return [...bySeq.values()].sort((a, b) => a.seq - b.seq);
}

export default function useOnlineGame(room, userId) {
  const roomId = room.id;
  const round = room.round;
  const players = room.seats.map((s) => s.color);

  const [state, dispatch] = useReducer(gameReducer, players, createGameState);
  const [moves, setMoves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [syncCount, setSyncCount] = useState(0); // +1 every time the game is rebuilt from the server
  const applied = useRef(0);

  // Timers (dice spin, hops, passing) - never auto-move locally online
  useGameTimers(state, dispatch, false);

  /* ---------- Load + catch up (instantly, without animations) ---------- */
  const resync = useCallback(async () => {
    try {
      const all = await api.getMoves(roomId, round);
      dispatch({ type: 'LOAD', state: replayMoves(players, all) });
      applied.current = all.length;
      setMoves(all);
      setSyncCount((n) => n + 1);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, round]);

  useEffect(() => {
    resync();
    const channel = supabase
      .channel(`moves-${roomId}-${round}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'game_moves',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.new.round === round)
            setMoves((list) => mergeMoves(list, [payload.new]));
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          // Fill any gap from while we were disconnected
          api
            .getMoves(roomId, round)
            .then((all) => setMoves((list) => mergeMoves(list, all)))
            .catch(() => {});
        }
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, round, resync]);

  /* ---------- Feed new moves into the local game, one at a time ---------- */
  useEffect(() => {
    if (loading) return;
    const next = moves[applied.current];
    if (!next) return;
    if (next.seq !== applied.current + 1) {
      resync(); // gap in the list - rebuild from the server
      return;
    }
    const expected = next.kind === 'roll' ? 'roll' : 'move';
    if (state.phase === expected) {
      applied.current += 1;
      dispatch(moveToAction(next));
    } else if (state.phase === 'roll' || state.phase === 'move') {
      resync(); // should never happen; rebuild to be safe
    }
    // otherwise: wait until the current animation finishes
  }, [moves, state.phase, loading, resync]);

  /* ---------- Who is playing now? ---------- */
  const currentColor = state.players[state.turn];
  const currentSeat = room.seats.find((s) => s.color === currentColor);
  const mySeat = room.seats.find((s) => s.user_id === userId) ?? null;
  const isHost = room.host_id === userId;
  const caughtUp = !loading && applied.current === moves.length;
  const waitingForInput = state.phase === 'roll' || state.phase === 'move';
  const canAct =
    caughtUp && waitingForInput && !submitting && room.status === 'playing';
  const isMyTurn = !!currentSeat && currentSeat.user_id === userId;

  const submit = useCallback(
    async (kind, index = 0) => {
      setSubmitting(true);
      try {
        const row = await api.playMove(
          roomId,
          round,
          applied.current + 1,
          kind,
          index
        );
        if (row) setMoves((list) => mergeMoves(list, [row]));
      } catch (e) {
        if (e.message === 'out_of_sync') resync();
        else setError(e.message);
      } finally {
        setSubmitting(false);
      }
    },
    [roomId, round, resync]
  );

  const roll = useCallback(() => {
    if (isMyTurn && canAct && state.phase === 'roll') submit('roll');
  }, [isMyTurn, canAct, state.phase, submit]);

  const move = useCallback(
    (index) => {
      if (
        isMyTurn &&
        canAct &&
        state.phase === 'move' &&
        state.movable.includes(index)
      )
        submit('move', index);
    },
    [isMyTurn, canAct, state.phase, state.movable, submit]
  );

  /* ---------- Bots, auto-moves and idle players ---------- */
  useEffect(() => {
    if (!canAct || !currentSeat) return undefined;

    let delay = null;
    let smart = true; // use the AI to pick the token
    if (currentSeat.bot || !currentSeat.user_id) {
      delay = isHost ? BOT_DELAY_MS : BOT_DELAY_MS + BACKUP_EXTRA_MS;
    } else if (currentSeat.user_id === userId) {
      // My own turn: only auto-move when every choice is the same
      if (state.phase === 'move') {
        const spots = new Set(
          state.movable.map((i) => state.pieces[currentColor][i])
        );
        if (spots.size === 1) {
          delay = AUTO_MOVE_DELAY_MS;
          smart = false;
        }
      }
    } else {
      // Someone else's turn: take over if they go quiet
      delay = isHost ? IDLE_TIMEOUT_MS : IDLE_TIMEOUT_MS + BACKUP_EXTRA_MS;
    }
    if (delay === null) return undefined;

    const timer = setTimeout(() => {
      if (state.phase === 'roll') submit('roll');
      else {
        const index = smart
          ? chooseMove(
              state.pieces,
              currentColor,
              state.dice,
              state.movable,
              'normal'
            )
          : state.movable[0];
        submit('move', index);
      }
    }, delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    canAct,
    state.phase,
    state.turn,
    state.rollId,
    moves.length,
    isHost,
    currentSeat?.user_id,
    currentSeat?.bot,
  ]);

  /* ---------- Game over ---------- */
  useEffect(() => {
    if (state.phase === 'over' && room.status === 'playing')
      api.finishGame(roomId).catch(() => {});
  }, [state.phase, room.status, roomId]);

  return {
    ...state,
    currentColor,
    currentSeat,
    mySeat,
    isHost,
    isMyTurn,
    canRoll: isMyTurn && canAct && state.phase === 'roll',
    canMove: isMyTurn && canAct && state.phase === 'move',
    isOver: state.phase === 'over',
    loading,
    error,
    syncCount,
    roll,
    move,
  };
}
