/**
 * RUDO - MusicPlayer.jsx
 * Background music bar fixed to the bottom of the screen.
 * - Plays the tracks uploaded in the Admin Panel (Supabase `music` table),
 *   in the order set there. New uploads / reorders / hides show up live.
 * - Falls back to placeholder tracks only when the table is empty
 *   (or Supabase is not connected).
 * - Play / Pause / Previous / Next, progress bar, animated equalizer
 * - Volume comes from Settings (musicVolume 0-100)
 * - Can be collapsed into a small floating disc
 * - Hides itself while the on-screen keyboard is open, and while a
 *   popup (chat drawer, sign-in, menus) is open - like a native app
 */
 import { useCallback, useEffect, useRef, useState } from 'react'
 import { useSettings } from '../hooks/useSettings.jsx'
 import { supabase } from '../lib/online.js'
 import { ChevronDownIcon, MusicIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, VolumeOffIcon } from './Icons.jsx'
 
 // Used only when the music table has no active tracks
 export const TRACKS = [
   {
     id: 'placeholder-1',
     title: 'Lucky Roll',
     artist: 'Placeholder track 1',
     url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
   },
   {
     id: 'placeholder-2',
     title: 'Board Walk',
     artist: 'Placeholder track 2',
     url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
   },
   {
     id: 'placeholder-3',
     title: 'Home Stretch',
     artist: 'Placeholder track 3',
     url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
   },
 ]
 
 /* ------------------------------------------------------------------ */
 /*  Keyboard detection (also used by the chat)                         */
 /* ------------------------------------------------------------------ */
 
 const isTextField = (el) =>
   !!el &&
   ((el.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit'].includes(el.type)) ||
     el.tagName === 'TEXTAREA' ||
     el.isContentEditable)
 
 export function useKeyboardOpen() {
   const [open, setOpen] = useState(false)
 
   useEffect(() => {
     const vv = window.visualViewport
     const isTouch = window.matchMedia?.('(pointer: coarse)').matches
     let maxHeight = vv ? vv.height : window.innerHeight
 
     const update = () => {
       const h = vv ? vv.height : window.innerHeight
       const focused = isTextField(document.activeElement)
       if (!focused) maxHeight = Math.max(h, window.innerHeight)
       const shrunk = h < maxHeight * 0.78
       setOpen(shrunk || (isTouch && focused))
     }
 
     vv?.addEventListener('resize', update)
     window.addEventListener('resize', update)
     document.addEventListener('focusin', update)
     const onFocusOut = () => setTimeout(update, 50)
     document.addEventListener('focusout', onFocusOut)
     update()
     return () => {
       vv?.removeEventListener('resize', update)
       window.removeEventListener('resize', update)
       document.removeEventListener('focusin', update)
       document.removeEventListener('focusout', onFocusOut)
     }
   }, [])
 
   return open
 }
 
 /* ------------------------------------------------------------------ */
 /*  Popup detection: any open dialog (chat drawer, sign-in, sheets)    */
 /* ------------------------------------------------------------------ */
 
 export function useModalOpen() {
   const [open, setOpen] = useState(false)
 
   useEffect(() => {
     let frame = 0
     const check = () => {
       frame = 0
       setOpen(!!document.querySelector('[aria-modal="true"]'))
     }
     const schedule = () => {
       if (!frame) frame = requestAnimationFrame(check)
     }
     const observer = new MutationObserver(schedule)
     observer.observe(document.body, { childList: true, subtree: true })
     check()
     return () => {
       observer.disconnect()
       if (frame) cancelAnimationFrame(frame)
     }
   }, [])
 
   return open
 }
 
 /* ------------------------------------------------------------------ */
 /*  Track list from Supabase (live)                                    */
 /* ------------------------------------------------------------------ */
 
 function useTrackList() {
   const [tracks, setTracks] = useState(null) // null = still loading
   const [source, setSource] = useState('placeholder') // 'library' | 'placeholder'
 
   const load = useCallback(async () => {
     if (!supabase) {
       setTracks(TRACKS)
       setSource('placeholder')
       return
     }
     const { data, error } = await supabase
       .from('music')
       .select('id, title, artist, url, sort_order, created_at')
       .eq('is_active', true)
       .order('sort_order', { ascending: true })
       .order('created_at', { ascending: true })
 
     if (error || !data || data.length === 0) {
       setTracks(TRACKS)
       setSource('placeholder')
     } else {
       setTracks(data.map((t) => ({ ...t, artist: t.artist || 'RUDO Music' })))
       setSource('library')
     }
   }, [])
 
   useEffect(() => {
     load()
     if (!supabase) return undefined
 
     // Any change in the music table (upload, reorder, hide, delete) -> reload the list
     let timer
     const channel = supabase
       .channel('music-tracks')
       .on('postgres_changes', { event: '*', schema: 'public', table: 'music' }, () => {
         clearTimeout(timer)
         timer = setTimeout(load, 300) // reorders send several changes at once
       })
       .subscribe((status) => {
         if (status === 'SUBSCRIBED') load()
       })
 
     return () => {
       clearTimeout(timer)
       supabase.removeChannel(channel)
     }
   }, [load])
 
   return { tracks: tracks ?? TRACKS, ready: tracks !== null, source }
 }
 
 /* ------------------------------------------------------------------ */
 /*  Player                                                             */
 /* ------------------------------------------------------------------ */
 
 function Equalizer({ playing }) {
   return (
     <div className="flex h-4 items-end gap-[3px]" aria-hidden="true">
       {[0, 1, 2, 3].map((i) => (
         <span
           key={i}
           className={`w-[3px] origin-bottom rounded-full bg-linear-to-t from-amber-400 to-rose-400 ${playing ? 'animate-eq' : ''}`}
           style={{ height: '100%', animationDelay: `${i * 0.15}s`, transform: playing ? undefined : 'scaleY(0.3)' }}
         />
       ))}
     </div>
   )
 }
 
 export default function MusicPlayer({ hidden = false }) {
   const { settings } = useSettings()
   const { tracks, ready, source } = useTrackList()
   const audioRef = useRef(null)
   const wantPlay = useRef(false)
 
   const [currentId, setCurrentId] = useState(null)
   const [playing, setPlaying] = useState(false)
   const [loading, setLoading] = useState(false)
   const [error, setError] = useState(false)
   const [progress, setProgress] = useState(0)
   const [collapsed, setCollapsed] = useState(false)
   const keyboardOpen = useKeyboardOpen()
   const modalOpen = useModalOpen()
 
   // Keep playing the same song when the list changes (e.g. a reorder)
   const foundIndex = tracks.findIndex((t) => t.id === currentId)
   const index = foundIndex === -1 ? 0 : foundIndex
   const track = tracks[index]
   const muted = settings.musicVolume === 0
 
   // Volume from settings
   useEffect(() => {
     if (audioRef.current) audioRef.current.volume = settings.musicVolume / 100
   }, [settings.musicVolume])
 
   // When the song changes, keep playing if we were playing
   useEffect(() => {
     setProgress(0)
     setError(false)
     if (wantPlay.current) startPlayback()
     // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [track?.url])
 
   function startPlayback() {
     const a = audioRef.current
     if (!a) return
     a.volume = settings.musicVolume / 100
     setLoading(true)
     a.play()
       .then(() => setError(false))
       .catch(() => {
         setError(true)
         setPlaying(false)
         wantPlay.current = false
       })
       .finally(() => setLoading(false))
   }
 
   function toggle() {
     const a = audioRef.current
     if (!a) return
     if (a.paused) {
       wantPlay.current = true
       startPlayback()
     } else {
       wantPlay.current = false
       a.pause()
     }
   }
 
   const goTo = (i) => {
     const t = tracks[(i + tracks.length) % tracks.length]
     if (!t) return
     if (t.id === track?.id) {
       // Only one song: restart it
       const a = audioRef.current
       if (a) {
         a.currentTime = 0
         if (wantPlay.current) startPlayback()
       }
       return
     }
     setCurrentId(t.id)
   }
 
   const next = () => goTo(index + 1)
   const prev = () => {
     const a = audioRef.current
     // Like real players: restart the song if we're more than 3s in
     if (a && a.currentTime > 3) {
       a.currentTime = 0
       return
     }
     goTo(index - 1)
   }
 
   const isHidden = hidden || keyboardOpen || modalOpen
   if (!track) return null
 
   const subtitle = error
     ? "Couldn't load this track"
     : muted
       ? 'Muted in Settings'
       : loading
         ? 'Loading...'
         : !ready
           ? 'Loading music...'
           : track.artist
 
   return (
     <>
       <audio
         ref={audioRef}
         src={track.url}
         preload="none"
         onPlay={() => setPlaying(true)}
         onPause={() => setPlaying(false)}
         onWaiting={() => setLoading(true)}
         onPlaying={() => setLoading(false)}
         onEnded={next}
         onError={() => {
           if (wantPlay.current) setError(true)
         }}
         onTimeUpdate={(e) => {
           const a = e.currentTarget
           if (a.duration) setProgress(a.currentTime / a.duration)
         }}
       />
 
       {/* Collapsed: floating disc */}
       {collapsed && (
         <button
           type="button"
           onClick={() => setCollapsed(false)}
           aria-label="Open music player"
           className={`safe-pb fixed right-4 bottom-4 z-40 transition-all duration-300 ${
             isHidden ? 'pointer-events-none translate-y-24 opacity-0' : 'opacity-100'
           }`}
         >
           <span
             className={`grid h-14 w-14 place-items-center rounded-full shadow-2xl ring-2 ring-white/20 ${playing ? 'animate-spin-slow' : ''}`}
             style={{
               background:
                 'radial-gradient(circle, #0f172a 0 18%, #f59e0b 19% 26%, #111827 27% 100%), conic-gradient(from 0deg, #1f2937, #0b1020, #1f2937)',
             }}
           >
             <MusicIcon className="h-4 w-4 text-white/80" />
           </span>
         </button>
       )}
 
       {/* Full bar */}
       {!collapsed && (
         <div
           className={`safe-pb safe-px fixed inset-x-0 bottom-0 z-40 transition-all duration-300 ${
             isHidden ? 'pointer-events-none translate-y-full opacity-0' : 'translate-y-0 opacity-100'
           }`}
           aria-hidden={isHidden}
         >
           <div
             className="mx-auto flex max-w-md items-center gap-3 overflow-hidden rounded-2xl border border-white/10 px-3 py-2.5 shadow-[0_-10px_40px_-10px_rgba(0,0,0,0.7)]"
             style={{
               background: 'linear-gradient(160deg, rgba(30,38,71,0.92), rgba(11,16,32,0.94))',
               backdropFilter: 'blur(16px)',
               WebkitBackdropFilter: 'blur(16px)',
             }}
           >
             {/* Cover */}
             <div className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-linear-to-br from-rose-500 via-amber-400 to-emerald-400 shadow-lg">
               <MusicIcon className="h-5 w-5 text-white drop-shadow" />
               {source === 'library' && tracks.length > 1 && (
                 <span className="absolute right-0.5 bottom-0.5 rounded-md bg-black/50 px-1 text-[9px] leading-tight font-bold text-white">
                   {index + 1}/{tracks.length}
                 </span>
               )}
             </div>
 
             {/* Title + progress */}
             <div className="min-w-0 flex-1">
               <div className="flex items-center gap-2">
                 <p className="truncate text-sm font-semibold text-white">{track.title}</p>
                 <Equalizer playing={playing && !muted} />
               </div>
               <p className="truncate text-[11px] text-slate-400">{subtitle}</p>
               <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                 <div
                   className="h-full rounded-full bg-linear-to-r from-amber-400 to-rose-400 transition-[width] duration-300"
                   style={{ width: `${progress * 100}%` }}
                 />
               </div>
             </div>
 
             {/* Controls */}
             <div className="flex shrink-0 items-center gap-1">
               <button
                 type="button"
                 onClick={prev}
                 aria-label="Previous track"
                 className="grid h-9 w-9 place-items-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-90"
               >
                 <PrevIcon className="h-4 w-4" />
               </button>
               <button
                 type="button"
                 onClick={toggle}
                 aria-label={playing ? 'Pause music' : 'Play music'}
                 className="grid h-11 w-11 place-items-center rounded-full bg-white text-slate-900 shadow-lg transition hover:scale-105 active:scale-90"
               >
                 {muted ? (
                   <VolumeOffIcon className="h-5 w-5" />
                 ) : playing ? (
                   <PauseIcon className="h-5 w-5" />
                 ) : (
                   <PlayIcon className="ml-0.5 h-5 w-5" />
                 )}
               </button>
               <button
                 type="button"
                 onClick={next}
                 aria-label="Next track"
                 className="grid h-9 w-9 place-items-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-90"
               >
                 <NextIcon className="h-4 w-4" />
               </button>
               <button
                 type="button"
                 onClick={() => setCollapsed(true)}
                 aria-label="Minimize music player"
                 className="grid h-8 w-7 place-items-center rounded-full text-slate-500 transition hover:text-white"
               >
                 <ChevronDownIcon className="h-4 w-4" />
               </button>
             </div>
           </div>
         </div>
       )}
     </>
   )
 }