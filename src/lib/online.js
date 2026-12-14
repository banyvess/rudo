/**
 * RUDO - online.js
 * Supabase client + every call the online mode makes.
 *
 * Needs two values in a `.env` file at the project root:
 *   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
 *   VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
 */
 import { createClient } from '@supabase/supabase-js'

 const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
 const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
 
 export const isOnlineConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY)
 export const supabase = isOnlineConfigured ? createClient(SUPABASE_URL, SUPABASE_KEY) : null
 
 const LAST_ROOM_KEY = 'rudo-last-room'
 
 // The only account that can open the Admin Panel.
 // (The database checks this too - see supabase/music.sql.)
 export const ADMIN_EMAIL = 'banyvess@gmail.com'
 
 export function isAdminUser(user) {
   return Boolean(
     user &&
       !user.is_anonymous &&
       user.email?.toLowerCase() === ADMIN_EMAIL &&
       (user.email_confirmed_at || user.confirmed_at),
   )
 }
 
 // A "real" account = signed in with email or Google (not an anonymous guest)
 export const isRealUser = (user) => Boolean(user && !user.is_anonymous)
 
 /* ------------------------------------------------------------------ */
 /*  Sign-in (anonymous: no email or password needed)                   */
 /* ------------------------------------------------------------------ */
 
 let sessionPromise = null
 
 // Forget the cached user whenever someone signs in or out
 supabase?.auth.onAuthStateChange((event) => {
   if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') sessionPromise = null
 })
 
 export function ensureSession() {
   if (!supabase) return Promise.reject(new Error('Online play is not set up yet.'))
   if (!sessionPromise) {
     sessionPromise = (async () => {
       const { data } = await supabase.auth.getSession()
       if (data.session?.user) return data.session.user
       const { data: signed, error } = await supabase.auth.signInAnonymously()
       if (error) throw new Error(friendlyError(error.message))
       return signed.user
     })().catch((err) => {
       sessionPromise = null // allow a retry
       throw err
     })
   }
   return sessionPromise
 }
 
 /* ------------------------------------------------------------------ */
 /*  Errors                                                             */
 /* ------------------------------------------------------------------ */
 
 const ERRORS = {
   room_not_found: 'No room with that code.',
   room_full: 'That room is full.',
   game_already_started: 'That game has already started.',
   seats_not_full: 'Fill every seat with a player or a bot first.',
   only_host: 'Only the host can do that.',
   seat_taken: 'That seat is already taken.',
   not_in_room: "You're not in this room any more.",
   game_not_running: 'This game is not running.',
   out_of_sync: 'out_of_sync',
   bad_move: 'That move is not allowed.',
   bad_player_count: 'Pick 2 to 4 players.',
   not_signed_in: 'Could not sign in. Please try again.',
 }
 
 export function friendlyError(message = '') {
   const key = Object.keys(ERRORS).find((k) => message.includes(k))
   if (key) return ERRORS[key]
   if (/anonymous/i.test(message)) return 'Enable "Anonymous sign-ins" in your Supabase project (Authentication settings).'
   if (/fetch|network/i.test(message)) return 'Network problem. Check your connection.'
   return message || 'Something went wrong.'
 }
 
 async function rpc(fn, args) {
   await ensureSession()
   const { data, error } = await supabase.rpc(fn, args)
   if (error) throw new Error(friendlyError(error.message))
   return data
 }
 
 /* ------------------------------------------------------------------ */
 /*  API                                                                */
 /* ------------------------------------------------------------------ */
 
 export const api = {
   createRoom: (name, players) => rpc('create_room', { p_name: name, p_players: players }),
   joinRoom: (code, name) => rpc('join_room', { p_code: code, p_name: name }),
   leaveRoom: (roomId) => rpc('leave_room', { p_room: roomId }),
   setBot: (roomId, color, bot) => rpc('set_seat_bot', { p_room: roomId, p_color: color, p_bot: bot }),
   startGame: (roomId) => rpc('start_game', { p_room: roomId }),
   finishGame: (roomId) => rpc('finish_game', { p_room: roomId }),
   playMove: (roomId, round, seq, kind, index = 0) =>
     rpc('play_move', { p_room: roomId, p_round: round, p_seq: seq, p_kind: kind, p_index: index }),
 
   async getRoom(roomId) {
     await ensureSession()
     const { data, error } = await supabase.from('rooms').select('*').eq('id', roomId).maybeSingle()
     if (error) throw new Error(friendlyError(error.message))
     return data
   },
 
   async getMoves(roomId, round) {
     await ensureSession()
     const { data, error } = await supabase
       .from('game_moves')
       .select('*')
       .eq('room_id', roomId)
       .eq('round', round)
       .order('seq', { ascending: true })
     if (error) throw new Error(friendlyError(error.message))
     return data ?? []
   },
 
   async getMessages(roomId) {
     await ensureSession()
     const { data, error } = await supabase
       .from('messages')
       .select('*')
       .eq('room_id', roomId)
       .order('created_at', { ascending: false })
       .limit(50)
     if (error) throw new Error(friendlyError(error.message))
     return (data ?? []).reverse()
   },
 
   async sendMessage(roomId, name, color, body) {
     await ensureSession()
     const { data, error } = await supabase
       .from('messages')
       .insert({ room_id: roomId, name: name.slice(0, 16) || 'Player', color, body: body.slice(0, 300) })
       .select()
       .single()
     if (error) throw new Error(friendlyError(error.message))
     return data
   },
 }
 
 /* ------------------------------------------------------------------ */
 /*  Remember the last room so a page refresh can rejoin it             */
 /* ------------------------------------------------------------------ */
 
 export const lastRoom = {
   get: () => {
     try {
       return localStorage.getItem(LAST_ROOM_KEY)
     } catch {
       return null
     }
   },
   set: (id) => {
     try {
       if (id) localStorage.setItem(LAST_ROOM_KEY, id)
       else localStorage.removeItem(LAST_ROOM_KEY)
     } catch {
       /* ignore */
     }
   },
 }