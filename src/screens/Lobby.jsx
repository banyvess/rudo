/**
 * RUDO - Lobby.jsx
 * Online play: create a room, join with a code, fill seats with friends
 * or bots, then start. Once the game starts this screen shows OnlineGame.
 *
 * Props:
 *   onBack        leave the online screen
 *   initialCode   optional room code from an invite link (?join=CODE)
 */
import { useEffect, useRef, useState } from 'react';
import ScreenHeader from '../components/ScreenHeader.jsx';
import GameChat from '../components/GameChat.jsx';
import {
  BotIcon,
  CheckIcon,
  CloseIcon,
  CrownIcon,
  GlobeIcon,
  UsersIcon,
} from '../components/Icons.jsx';
import { useSettings } from '../hooks/useSettings.jsx';
import { useRoom } from '../hooks/useOnlineGame.js';
import {
  api,
  ensureSession,
  isOnlineConfigured,
  lastRoom,
} from '../lib/online.js';
import { COLORS } from '../game/logic.js';
import { getTheme } from '../game/themes.js';
import PieceAvatar from '../components/PieceAvatar.jsx';
import { sfx } from '../game/sounds.js';
import OnlineGame from './OnlineGame.jsx';

/* ------------------------------------------------------------------ */
/*  Small UI helpers                                                   */
/* ------------------------------------------------------------------ */

function Spinner({ label }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-slate-400">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-white/15 border-t-sky-400" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

function Card({ children, className = '' }) {
  return (
    <section className={`glass rounded-3xl p-5 ${className}`}>
      {children}
    </section>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled,
  color = 'blue',
  type = 'button',
}) {
  const gradients = {
    blue: 'linear-gradient(135deg, #60a5fa, #1e7be5 55%, #1e40af)',
    red: 'linear-gradient(135deg, #ff8a65, #e53935 55%, #b91c1c)',
    green: 'linear-gradient(135deg, #6fd68a, #2e9e48 55%, #17602a)',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="w-full rounded-2xl py-3.5 font-display text-lg font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
      style={{
        background: gradients[color],
        boxShadow:
          'inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 28px -12px rgba(0,0,0,0.8)',
      }}
    >
      {children}
    </button>
  );
}

function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
      {children}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/*  Setup help (shown until .env is filled in)                         */
/* ------------------------------------------------------------------ */

function NotConfigured() {
  return (
    <Card className="mt-2">
      <h2 className="font-display text-xl font-bold text-white">
        Connect Supabase to play online
      </h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-300">
        <li>Run the RUDO SQL script in your Supabase project.</li>
        <li>
          Turn on Anonymous sign-ins in Supabase (Authentication settings).
        </li>
        <li>
          Create a <code className="rounded bg-black/40 px-1">.env</code> file
          next to <code className="rounded bg-black/40 px-1">package.json</code>{' '}
          with{' '}
          <code className="rounded bg-black/40 px-1">VITE_SUPABASE_URL</code>{' '}
          and{' '}
          <code className="rounded bg-black/40 px-1">
            VITE_SUPABASE_ANON_KEY
          </code>
          .
        </li>
        <li>Restart the dev server.</li>
      </ol>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Entry: create or join                                              */
/* ------------------------------------------------------------------ */

function EntryView({ name, busy, error, initialCode, onCreate, onJoin }) {
  const [players, setPlayers] = useState(4);
  const [code, setCode] = useState(initialCode ?? '');
  const cleanCode = code
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-slate-400">
        Playing as <span className="font-semibold text-white">{name}</span> ·
        change your name in Settings
      </p>

      <Card>
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-500/20 text-sky-300">
            <GlobeIcon className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Create a room
            </h2>
            <p className="text-xs text-slate-400">
              Get a code to share with friends
            </p>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                sfx.click();
                setPlayers(n);
              }}
              className={`rounded-2xl border py-2.5 transition ${
                players === n
                  ? 'border-white/60 bg-white/10'
                  : 'border-white/10 bg-black/20 hover:bg-white/5'
              }`}
            >
              <span className="block font-display text-xl font-bold text-white">
                {n}
              </span>
              <span className="text-[11px] text-slate-400">players</span>
            </button>
          ))}
        </div>

        <PrimaryButton onClick={() => onCreate(players)} disabled={busy}>
          {busy === 'create' ? 'Creating...' : 'Create room'}
        </PrimaryButton>
      </Card>

      <Card>
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-500/20 text-emerald-300">
            <UsersIcon className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Join a room
            </h2>
            <p className="text-xs text-slate-400">Enter the 6-character code</p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (cleanCode.length === 6) onJoin(cleanCode);
          }}
        >
          <input
            value={cleanCode}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ABC123"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-label="Room code"
            className="mb-3 w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-center font-display text-3xl font-bold tracking-[0.4em] text-white uppercase placeholder-slate-600 outline-none focus:border-emerald-300/60 focus:ring-4 focus:ring-emerald-300/15"
          />
          <PrimaryButton
            type="submit"
            color="green"
            disabled={busy || cleanCode.length !== 6}
          >
            {busy === 'join' ? 'Joining...' : 'Join room'}
          </PrimaryButton>
        </form>
      </Card>

      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Waiting room                                                       */
/* ------------------------------------------------------------------ */

function WaitingRoom({ room, userId, onLeave }) {
  const { settings } = useSettings();
  const theme = getTheme(settings.theme);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const isHost = room.host_id === userId;
  const filled = room.seats.every((s) => s.user_id || s.bot);
  const humans = room.seats.filter((s) => s.user_id).length;

  const run = async (key, fn) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?join=${room.code}`;
    const text = `Join my RUDO game! Room code: ${room.code}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'RUDO', text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* user cancelled share */
    }
  };

  return (
    <div className="space-y-4">
      {/* Code */}
      <Card className="text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-slate-400 uppercase">
          Room code
        </p>
        <div className="my-3 flex justify-center gap-1.5">
          {room.code.split('').map((ch, i) => (
            <span
              key={i}
              className="grid h-12 w-10 animate-pop-in place-items-center rounded-xl bg-black/40 font-display text-3xl font-bold text-white ring-1 ring-white/15"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              {ch}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={share}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/15"
        >
          {copied ? (
            <CheckIcon className="h-4 w-4 text-emerald-300" />
          ) : (
            <UsersIcon className="h-4 w-4" />
          )}
          {copied ? 'Invite copied!' : 'Invite friends'}
        </button>
      </Card>

      {/* Seats */}
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Players</h2>
          <span className="text-xs text-slate-400">
            {room.seats.filter((s) => s.user_id || s.bot).length}/
            {room.seats.length} ready
          </span>
        </div>

        <ul className="space-y-2">
          {room.seats.map((seat, i) => {
            const c = COLORS[seat.color];
            const piece = theme.pieces[seat.color]?.name || c.name;
            const isMe = seat.user_id === userId;
            const empty = !seat.user_id && !seat.bot;
            return (
              <li
                key={seat.color}
                className="flex items-center gap-3 rounded-2xl bg-black/25 px-3 py-2.5"
              >
                {/* the theme's real piece (walking figure in Living Elements) */}
                <PieceAvatar
                  color={seat.color}
                  theme={theme}
                  size="h-10 w-10"
                  dim={empty}
                  idleDelay={i * 0.6}
                  badge={
                    seat.bot ? (
                      <BotIcon className="h-2.5 w-2.5" />
                    ) : seat.name ? (
                      seat.name.charAt(0).toUpperCase()
                    ) : null
                  }
                />

                <div className="min-w-0 flex-1">
                  <p
                    className={`flex items-center gap-1.5 truncate font-semibold ${
                      empty ? 'text-slate-500' : 'text-white'
                    }`}
                  >
                    {empty ? 'Waiting for player' : seat.name}
                    {isMe && (
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] text-white">
                        YOU
                      </span>
                    )}
                    {seat.user_id && seat.user_id === room.host_id && (
                      <CrownIcon className="h-4 w-4 text-amber-300" />
                    )}
                  </p>
                  <p className="text-xs" style={{ color: c.light }}>
                    {piece}
                    {seat.bot ? ' · Bot' : ''}
                    {empty && (
                      <span className="ml-1 inline-block animate-pulse text-slate-500">
                        ...
                      </span>
                    )}
                  </p>
                </div>

                {isHost && empty && (
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() =>
                      run(`bot-${seat.color}`, () =>
                        api.setBot(room.id, seat.color, true)
                      )
                    }
                    className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
                  >
                    <BotIcon className="h-4 w-4" /> Add bot
                  </button>
                )}
                {isHost && seat.bot && (
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() =>
                      run(`bot-${seat.color}`, () =>
                        api.setBot(room.id, seat.color, false)
                      )
                    }
                    aria-label={`Remove ${seat.name}`}
                    className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-slate-300 transition hover:bg-rose-500/30 hover:text-white disabled:opacity-50"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {isHost ? (
        <div>
          <PrimaryButton
            color="red"
            disabled={!filled || !!busy}
            onClick={() => run('start', () => api.startGame(room.id))}
          >
            {busy === 'start'
              ? 'Starting...'
              : filled
              ? 'Start game'
              : 'Fill all seats to start'}
          </PrimaryButton>
          {humans === 1 && filled && (
            <p className="mt-2 text-center text-xs text-slate-500">
              Tip: share the code so friends can take a seat.
            </p>
          )}
        </div>
      ) : (
        <p className="glass rounded-2xl px-4 py-3 text-center text-sm text-slate-300">
          Waiting for the host to start the game
          <span className="animate-pulse">...</span>
        </p>
      )}

      <button
        type="button"
        onClick={onLeave}
        className="w-full rounded-2xl border border-white/10 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
      >
        {isHost ? 'Close room' : 'Leave room'}
      </button>

      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Lobby screen                                                       */
/* ------------------------------------------------------------------ */

export default function Lobby({ onBack, initialCode }) {
  const { settings } = useSettings();
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const { room, error: roomError } = useRoom(user ? roomId : null);
  const autoJoined = useRef(false);

  const name = settings.name || 'Player';

  const openRoom = (id) => {
    lastRoom.set(id);
    setRoomId(id);
  };

  const clearRoom = () => {
    lastRoom.set(null);
    setRoomId(null);
  };

  /* ---------- Sign in, then resume the last room ---------- */
  const connect = () => {
    setAuthError(null);
    ensureSession()
      .then((u) => {
        setUser(u);
        const saved = lastRoom.get();
        if (saved && !initialCode) setRoomId(saved);
      })
      .catch((e) => setAuthError(e.message));
  };

  useEffect(() => {
    if (isOnlineConfigured) connect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Forget rooms that are gone or that we are no longer part of
  useEffect(() => {
    if (roomError) clearRoom();
    else if (room && user && !room.player_ids.includes(user.id)) clearRoom();
  }, [room, roomError, user]);

  const create = async (players) => {
    setBusy('create');
    setError(null);
    try {
      const r = await api.createRoom(name, players);
      openRoom(r.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const join = async (code) => {
    setBusy('join');
    setError(null);
    try {
      const r = await api.joinRoom(code, name);
      openRoom(r.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  // Invite link: join automatically once signed in
  useEffect(() => {
    if (user && initialCode && !autoJoined.current && !roomId) {
      autoJoined.current = true;
      join(initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, initialCode, roomId]);

  const leave = async () => {
    const id = roomId;
    clearRoom();
    if (id) api.leaveRoom(id).catch(() => {});
  };

  /* ---------- Render ---------- */
  if (
    room &&
    user &&
    (room.status === 'playing' || room.status === 'finished')
  ) {
    return (
      <OnlineGame
        key={`${room.id}-${room.round}`}
        room={room}
        userId={user.id}
        onLeave={leave}
      />
    );
  }

  let body;
  if (!isOnlineConfigured) body = <NotConfigured />;
  else if (authError)
    body = (
      <Card className="text-center">
        <p className="text-sm text-rose-200">{authError}</p>
        <div className="mt-4">
          <PrimaryButton onClick={connect}>Try again</PrimaryButton>
        </div>
      </Card>
    );
  else if (!user) body = <Spinner label="Connecting..." />;
  else if (roomId && !room) body = <Spinner label="Opening room..." />;
  else if (room?.status === 'closed')
    body = (
      <Card className="text-center">
        <h2 className="font-display text-xl font-bold text-white">
          This room was closed
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          The host left before the game started.
        </p>
        <div className="mt-4">
          <PrimaryButton onClick={clearRoom}>Back to lobby</PrimaryButton>
        </div>
      </Card>
    );
  else if (room)
    body = <WaitingRoom room={room} userId={user.id} onLeave={leave} />;
  else
    body = (
      <EntryView
        name={name}
        busy={busy}
        error={error}
        initialCode={initialCode}
        onCreate={create}
        onJoin={join}
      />
    );

  const mySeat = room?.seats.find((s) => s.user_id === user?.id);

  return (
    <div className={`mx-auto w-full max-w-lg ${room ? 'pb-20' : ''}`}>
      <ScreenHeader
        title={
          room && room.status === 'waiting' ? 'Waiting room' : 'Play Online'
        }
        subtitle={
          room && room.status === 'waiting'
            ? `Room ${room.code}`
            : 'Rooms, friends & chat'
        }
        onBack={onBack}
      />
      {body}
      {room && user && room.status === 'waiting' && (
        <GameChat
          roomId={room.id}
          userId={user.id}
          name={name}
          color={mySeat?.color ?? 'blue'}
        />
      )}
    </div>
  );
}
