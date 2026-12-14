/**
 * RUDO - GameChat.jsx
 * Room chat: a floating chat button (with unread badge) + a side drawer.
 *
 * Props:
 *   roomId   room uuid
 *   userId   my user id (to style my own messages)
 *   name     my display name
 *   color    my seat color ('red' ...), used for my bubbles
 *
 * Mobile keyboard handling:
 *   The drawer sizes itself to the *visible* part of the screen
 *   (window.visualViewport), so the input stays right above the keyboard
 *   on both Android and iPhone. The music bar hides itself while typing.
 */
import { useEffect, useRef, useState } from 'react';
import { api, supabase } from '../lib/online.js';
import { COLORS } from '../game/logic.js';
import { sfx } from '../game/sounds.js';
import { CloseIcon } from './Icons.jsx';
import { useKeyboardOpen } from './MusicPlayer.jsx';

const QUICK = ['👍', '😂', '😮', '🔥', 'GG!', 'Nice move!'];
const SEND_COOLDOWN_MS = 700;

function ChatBubbleIcon({ className = 'h-6 w-6' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z" />
    </svg>
  );
}

function SendIcon({ className = 'h-5 w-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" />
    </svg>
  );
}

// Height + offset of the visible screen area (shrinks when the keyboard opens)
function useVisualViewport() {
  const get = () => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    return vv
      ? { height: vv.height, top: vv.offsetTop }
      : { height: window.innerHeight, top: 0 };
  };
  const [box, setBox] = useState(get);
  useEffect(() => {
    const vv = window.visualViewport;
    const update = () => setBox(get());
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    return () => {
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return box;
}

const timeOf = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function GameChat({ roomId, userId, name, color = 'red' }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const openRef = useRef(open);
  const lastSent = useRef(0);
  const viewport = useVisualViewport();
  const keyboardOpen = useKeyboardOpen();

  openRef.current = open;

  /* ---------- Load + live updates ---------- */
  useEffect(() => {
    if (!roomId || !supabase) return undefined;
    let active = true;
    const add = (incoming) =>
      setMessages((list) => {
        const ids = new Set(list.map((m) => m.id));
        const fresh = incoming.filter((m) => !ids.has(m.id));
        return fresh.length ? [...list, ...fresh].slice(-100) : list;
      });

    api
      .getMessages(roomId)
      .then((list) => active && add(list))
      .catch(() => {});

    const channel = supabase
      .channel(`chat-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          add([payload.new]);
          if (payload.new.user_id !== userId) {
            if (!openRef.current) setUnread((n) => n + 1);
            sfx.click();
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [roomId, userId]);

  /* ---------- Auto-scroll + clear unread ---------- */
  useEffect(() => {
    if (!open) return;
    setUnread(0);
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, messages.length, viewport.height]);

  // Lock page scroll behind the drawer
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  async function send(body) {
    const clean = body.trim();
    if (!clean || sending) return;
    const now = Date.now();
    if (now - lastSent.current < SEND_COOLDOWN_MS) return;
    lastSent.current = now;
    setSending(true);
    setError(null);
    try {
      const msg = await api.sendMessage(roomId, name, color, clean);
      setMessages((list) =>
        list.some((m) => m.id === msg.id) ? list : [...list, msg]
      );
      setText('');
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={unread ? `Open chat, ${unread} unread` : 'Open chat'}
          className={`fixed right-4 bottom-28 z-40 grid h-14 w-14 place-items-center rounded-full bg-linear-to-br from-sky-400 to-indigo-600 text-white shadow-[0_10px_30px_-6px_rgba(56,189,248,0.7)] ring-2 ring-white/20 transition hover:scale-105 active:scale-95 ${
            keyboardOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <ChatBubbleIcon />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 grid h-6 min-w-6 animate-pop-in place-items-center rounded-full bg-rose-500 px-1.5 text-xs font-bold ring-2 ring-night-950">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      )}

      {/* Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label="Room chat"
        >
          <div
            className="absolute inset-0 animate-fade-in bg-black/50 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />

          <aside
            className="absolute right-0 flex w-full max-w-sm flex-col border-l border-white/10 bg-night-900/97 shadow-2xl"
            style={{
              top: viewport.top,
              height: viewport.height,
              animation: 'fade-in 200ms ease both',
            }}
          >
            {/* Header */}
            <header
              className="flex items-center gap-3 border-b border-white/10 px-4 py-3"
              style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-linear-to-br from-sky-400 to-indigo-600 text-white">
                <ChatBubbleIcon className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <h2 className="font-display text-lg leading-tight font-bold text-white">
                  Room chat
                </h2>
                <p className="text-[11px] text-slate-400">
                  Be nice. Messages are visible to this room only.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-slate-300 hover:text-white"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </header>

            {/* Messages */}
            <div
              ref={listRef}
              className="flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 py-3"
            >
              {messages.length === 0 && (
                <p className="mt-10 text-center text-sm text-slate-500">
                  No messages yet. Say hi! 👋
                </p>
              )}
              {messages.map((m) => {
                const mine = m.user_id === userId;
                const c = COLORS[m.color] ?? COLORS.blue;
                return (
                  <div
                    key={m.id}
                    className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] ${
                        mine ? 'items-end' : 'items-start'
                      } flex flex-col`}
                    >
                      {!mine && (
                        <span
                          className="mb-0.5 ml-2 text-[11px] font-semibold"
                          style={{ color: c.light }}
                        >
                          {m.name}
                        </span>
                      )}
                      <div
                        className={`rounded-2xl px-3 py-2 text-sm break-words text-white ${
                          mine ? 'rounded-br-md' : 'rounded-bl-md'
                        }`}
                        style={{
                          background: mine
                            ? `linear-gradient(135deg, ${c.base}, ${c.dark})`
                            : 'rgba(255,255,255,0.08)',
                          border: mine
                            ? 'none'
                            : '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        {m.body}
                      </div>
                      <span className="mx-2 mt-0.5 text-[10px] text-slate-500">
                        {timeOf(m.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick replies */}
            <div className="flex gap-1.5 overflow-x-auto px-3 pb-2">
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => send(q)}
                  className="shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-200 transition hover:bg-white/10 active:scale-95"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              className="flex items-center gap-2 border-t border-white/10 px-3 pt-2"
              style={{
                paddingBottom: keyboardOpen
                  ? '0.5rem'
                  : 'max(0.75rem, env(safe-area-inset-bottom))',
              }}
              onSubmit={(e) => {
                e.preventDefault();
                send(text);
                inputRef.current?.focus();
              }}
            >
              <input
                ref={inputRef}
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={300}
                placeholder="Type a message..."
                enterKeyHint="send"
                autoComplete="off"
                className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-base text-white placeholder-slate-500 outline-none focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/15"
              />
              <button
                type="submit"
                disabled={!text.trim() || sending}
                aria-label="Send"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-sky-400 to-indigo-600 text-white transition active:scale-90 disabled:opacity-40"
              >
                <SendIcon />
              </button>
            </form>
            {error && (
              <p className="px-4 pb-2 text-xs text-rose-300">{error}</p>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
