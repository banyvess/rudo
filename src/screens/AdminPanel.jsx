/**
 * RUDO - AdminPanel.jsx
 * Admin-only screen: upload .mp3 files to the Supabase Storage bucket "music"
 * and manage the `music` table (order, show/hide, delete, preview).
 *
 * Props:
 *   user     the signed-in Supabase user
 *   onBack   go back
 *
 * Security: hiding this screen is only for convenience. The real protection
 * is in the database (supabase/music.sql): only the admin's confirmed email
 * can write to the music table or the music bucket.
 */
 import { useCallback, useEffect, useRef, useState } from 'react'
 import ScreenHeader from '../components/ScreenHeader.jsx'
 import { CheckIcon, CloseIcon, MusicIcon, PauseIcon, PlayIcon, RefreshIcon } from '../components/Icons.jsx'
 import { isAdminUser, isOnlineConfigured, supabase } from '../lib/online.js'
 import { sfx } from '../game/sounds.js'
 
 const BUCKET = 'music'
 const MAX_BYTES = 20 * 1024 * 1024 // must match file_size_limit in music.sql
 
 /* ------------------------------------------------------------------ */
 /*  Helpers                                                            */
 /* ------------------------------------------------------------------ */
 
 const isMp3 = (file) => /\.mp3$/i.test(file.name) || file.type === 'audio/mpeg' || file.type === 'audio/mp3'
 
 const formatSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`)
 
 const formatTime = (sec) => {
   if (sec == null || Number.isNaN(sec)) return '--:--'
   const s = Math.round(sec)
   return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
 }
 
 // "01 - My Artist - Cool Song.mp3" -> { artist: 'My Artist', title: 'Cool Song' }
 function guessFromFileName(name) {
   const base = name
     .replace(/\.mp3$/i, '')
     .replace(/[_]+/g, ' ')
     .replace(/^\d+\s*[-.]\s*/, '')
     .trim()
   const parts = base.split(/\s+-\s+/)
   if (parts.length >= 2) return { artist: parts[0].slice(0, 100), title: parts.slice(1).join(' - ').slice(0, 100) }
   return { artist: '', title: base.slice(0, 100) || 'Untitled' }
 }
 
 // Safe storage path: 1734000000000-cool-song.mp3
 function storagePath(title) {
   const slug =
     title
       .toLowerCase()
       .normalize('NFKD')
       .replace(/[^a-z0-9]+/g, '-')
       .replace(/^-+|-+$/g, '')
       .slice(0, 50) || 'track'
   return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${slug}.mp3`
 }
 
 // Read the length of an audio file in the browser (seconds), or null
 function readDuration(file) {
   return new Promise((resolve) => {
     const url = URL.createObjectURL(file)
     const audio = new Audio()
     const done = (value) => {
       URL.revokeObjectURL(url)
       resolve(value)
     }
     audio.preload = 'metadata'
     audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) ? Math.round(audio.duration) : null)
     audio.onerror = () => done(null)
     setTimeout(() => done(null), 8000)
     audio.src = url
   })
 }
 
 function friendlyStorageError(message = '') {
   if (/row-level security|unauthorized|not authorized|403/i.test(message))
     return 'Permission denied. Run supabase/music.sql and make sure you are signed in with the admin email (confirmed).'
   if (/bucket not found/i.test(message)) return 'The "music" bucket does not exist yet. Run supabase/music.sql.'
   if (/relation .*music.* does not exist|could not find the table/i.test(message))
     return 'The music table does not exist yet. Run supabase/music.sql.'
   if (/mime type|invalid_mime_type/i.test(message)) return 'Only .mp3 files are allowed.'
   if (/too large|exceeded|payload/i.test(message)) return 'File is too large (max 20 MB).'
   if (/duplicate|already exists/i.test(message)) return 'A file with that name already exists.'
   return message || 'Something went wrong.'
 }
 
 /* ------------------------------------------------------------------ */
 /*  Small UI pieces                                                    */
 /* ------------------------------------------------------------------ */
 
 function Card({ children, className = '' }) {
   return <section className={`glass rounded-3xl p-5 ${className}`}>{children}</section>
 }
 
 function IconButton({ label, onClick, disabled, danger = false, children }) {
   return (
     <button
       type="button"
       aria-label={label}
       title={label}
       onClick={onClick}
       disabled={disabled}
       className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-slate-200 transition disabled:opacity-30 ${
         danger ? 'hover:bg-rose-500/40 hover:text-white' : 'hover:bg-white/20 hover:text-white'
       }`}
     >
       {children}
     </button>
   )
 }
 
 const ArrowUp = () => (
   <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
     <path d="M12 19V5M5 12l7-7 7 7" />
   </svg>
 )
 const ArrowDown = () => (
   <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
     <path d="M12 5v14M5 12l7 7 7-7" />
   </svg>
 )
 const TrashIcon = () => (
   <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
     <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
   </svg>
 )
 const EyeIcon = ({ off }) => (
   <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
     <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
     <circle cx="12" cy="12" r="3" />
     {off && <path d="M3 3l18 18" />}
   </svg>
 )
 const UploadIcon = ({ className = 'h-8 w-8' }) => (
   <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
     <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
   </svg>
 )
 
 /* ------------------------------------------------------------------ */
 /*  Not allowed                                                        */
 /* ------------------------------------------------------------------ */
 
 function NoAccess({ onBack }) {
   return (
     <div className="mx-auto w-full max-w-lg">
       <ScreenHeader title="Admin Panel" subtitle="Restricted" onBack={onBack} />
       <Card className="text-center">
         <h2 className="font-display text-xl font-bold text-white">Admins only</h2>
         <p className="mt-2 text-sm text-slate-400">
           {isOnlineConfigured
             ? 'Sign in with the admin account to open this screen.'
             : 'Connect Supabase first (add your keys to .env).'}
         </p>
       </Card>
     </div>
   )
 }
 
 /* ------------------------------------------------------------------ */
 /*  Admin panel                                                        */
 /* ------------------------------------------------------------------ */
 
 export default function AdminPanel({ user, onBack }) {
   const allowed = isOnlineConfigured && isAdminUser(user)
 
   const [tracks, setTracks] = useState([])
   const [loadingTracks, setLoadingTracks] = useState(true)
   const [listError, setListError] = useState(null)
   const [queue, setQueue] = useState([]) // files waiting to upload
   const [uploading, setUploading] = useState(false)
   const [dragging, setDragging] = useState(false)
   const [busyId, setBusyId] = useState(null)
   const [playingId, setPlayingId] = useState(null)
   const [confirmDelete, setConfirmDelete] = useState(null)
   const fileInput = useRef(null)
   const audioRef = useRef(null)
 
   /* ---------- Load tracks ---------- */
   const loadTracks = useCallback(async () => {
     setLoadingTracks(true)
     setListError(null)
     const { data, error } = await supabase
       .from('music')
       .select('*')
       .order('sort_order', { ascending: true })
       .order('created_at', { ascending: true })
     if (error) setListError(friendlyStorageError(error.message))
     else setTracks(data ?? [])
     setLoadingTracks(false)
   }, [])
 
   useEffect(() => {
     if (allowed) loadTracks()
   }, [allowed, loadTracks])
 
   // Stop the preview when leaving the screen
   useEffect(() => () => audioRef.current?.pause(), [])
 
   /* ---------- Pick files ---------- */
   const addFiles = async (fileList) => {
     const files = Array.from(fileList ?? [])
     if (!files.length) return
     const items = files.map((file) => {
       const guess = guessFromFileName(file.name)
       let problem = null
       if (!isMp3(file)) problem = 'Not an .mp3 file'
       else if (file.size > MAX_BYTES) problem = `Too large (${formatSize(file.size)}, max 20 MB)`
       return {
         key: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
         file,
         title: guess.title,
         artist: guess.artist,
         duration: null,
         status: problem ? 'invalid' : 'ready', // ready | uploading | done | error | invalid
         message: problem,
       }
     })
     setQueue((q) => [...q, ...items])
 
     // Read durations in the background
     items
       .filter((it) => it.status === 'ready')
       .forEach(async (it) => {
         const duration = await readDuration(it.file)
         setQueue((q) => q.map((x) => (x.key === it.key ? { ...x, duration } : x)))
       })
   }
 
   const updateItem = (key, patch) => setQueue((q) => q.map((x) => (x.key === key ? { ...x, ...patch } : x)))
   const removeItem = (key) => setQueue((q) => q.filter((x) => x.key !== key))
 
   /* ---------- Upload ---------- */
   const uploadAll = async () => {
     const pending = queue.filter((x) => x.status === 'ready' || x.status === 'error')
     if (!pending.length) return
     setUploading(true)
     let nextOrder = tracks.reduce((max, t) => Math.max(max, t.sort_order), 0) + 1
 
     for (const item of pending) {
       const title = item.title.trim().slice(0, 100)
       if (!title) {
         updateItem(item.key, { status: 'error', message: 'Add a title first' })
         continue
       }
       updateItem(item.key, { status: 'uploading', message: null })
       const path = storagePath(title)
 
       try {
         // 1. File -> Storage
         const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, item.file, {
           contentType: 'audio/mpeg',
           cacheControl: '31536000',
           upsert: false,
         })
         if (upErr) throw upErr
 
         // 2. Row -> music table
         const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path)
         const { data: row, error: rowErr } = await supabase
           .from('music')
           .insert({
             title,
             artist: item.artist.trim().slice(0, 100) || null,
             file_path: path,
             url: pub.publicUrl,
             duration_seconds: item.duration,
             sort_order: nextOrder,
           })
           .select()
           .single()
         if (rowErr) {
           // Don't leave an orphan file behind
           await supabase.storage.from(BUCKET).remove([path])
           throw rowErr
         }
 
         nextOrder += 1
         setTracks((list) => [...list, row])
         updateItem(item.key, { status: 'done' })
       } catch (err) {
         updateItem(item.key, { status: 'error', message: friendlyStorageError(err.message) })
       }
     }
 
     setUploading(false)
     sfx.home()
     // Clear finished items after a moment
     setTimeout(() => setQueue((q) => q.filter((x) => x.status !== 'done')), 1500)
   }
 
   /* ---------- Track actions ---------- */
   const togglePreview = (track) => {
     const audio = audioRef.current
     if (!audio) return
     if (playingId === track.id) {
       audio.pause()
       setPlayingId(null)
       return
     }
     audio.src = track.url
     audio.play().then(
       () => setPlayingId(track.id),
       () => setListError('Could not play this file.'),
     )
   }
 
   const toggleActive = async (track) => {
     setBusyId(track.id)
     const { data, error } = await supabase
       .from('music')
       .update({ is_active: !track.is_active })
       .eq('id', track.id)
       .select()
       .single()
     if (error) setListError(friendlyStorageError(error.message))
     else setTracks((list) => list.map((t) => (t.id === track.id ? data : t)))
     setBusyId(null)
   }
 
   const moveTrack = async (index, dir) => {
     const other = index + dir
     if (other < 0 || other >= tracks.length) return
     const reordered = [...tracks]
     ;[reordered[index], reordered[other]] = [reordered[other], reordered[index]]
     // Give everyone a clean 1, 2, 3 ... order
     const withOrder = reordered.map((t, i) => ({ ...t, sort_order: i + 1 }))
     const before = new Map(tracks.map((t) => [t.id, t.sort_order]))
     const changed = withOrder.filter((t) => before.get(t.id) !== t.sort_order)
     setTracks(withOrder)
     setBusyId(tracks[index].id)
     const results = await Promise.all(
       changed.map((t) => supabase.from('music').update({ sort_order: t.sort_order }).eq('id', t.id)),
     )
     const failed = results.find((r) => r.error)
     if (failed) {
       setListError(friendlyStorageError(failed.error.message))
       loadTracks()
     }
     setBusyId(null)
   }
 
   const deleteTrack = async (track) => {
     setConfirmDelete(null)
     setBusyId(track.id)
     if (playingId === track.id) {
       audioRef.current?.pause()
       setPlayingId(null)
     }
     const { error } = await supabase.from('music').delete().eq('id', track.id)
     if (error) {
       setListError(friendlyStorageError(error.message))
       setBusyId(null)
       return
     }
     const { error: fileErr } = await supabase.storage.from(BUCKET).remove([track.file_path])
     if (fileErr) setListError(`Track removed, but the file could not be deleted: ${friendlyStorageError(fileErr.message)}`)
     setTracks((list) => list.filter((t) => t.id !== track.id))
     setBusyId(null)
   }
 
   if (!allowed) return <NoAccess onBack={onBack} />
 
   const readyCount = queue.filter((x) => x.status === 'ready' || x.status === 'error').length
   const activeCount = tracks.filter((t) => t.is_active).length
 
   return (
     <div className="mx-auto w-full max-w-2xl space-y-4 pb-6">
       <ScreenHeader
         title="Admin Panel"
         subtitle={user.email}
         onBack={onBack}
         right={
           <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold tracking-widest text-amber-300 uppercase">
             Admin
           </span>
         }
       />
 
       {/* Stats */}
       <div className="grid grid-cols-3 gap-3">
         {[
           { label: 'Tracks', value: tracks.length },
           { label: 'Playing in app', value: activeCount },
           { label: 'Hidden', value: tracks.length - activeCount },
         ].map((s) => (
           <div key={s.label} className="glass rounded-2xl px-3 py-3 text-center">
             <p className="font-display text-2xl font-bold text-white">{s.value}</p>
             <p className="text-[11px] text-slate-400">{s.label}</p>
           </div>
         ))}
       </div>
 
       {/* Upload */}
       <Card>
         <h2 className="mb-3 font-display text-lg font-bold text-white">Upload music</h2>
 
         <button
           type="button"
           onClick={() => fileInput.current?.click()}
           onDragOver={(e) => {
             e.preventDefault()
             setDragging(true)
           }}
           onDragLeave={() => setDragging(false)}
           onDrop={(e) => {
             e.preventDefault()
             setDragging(false)
             addFiles(e.dataTransfer.files)
           }}
           className={`flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
             dragging ? 'border-sky-400 bg-sky-400/10' : 'border-white/15 bg-black/20 hover:border-white/30 hover:bg-white/5'
           }`}
         >
           <span className="text-sky-300">
             <UploadIcon />
           </span>
           <span className="font-semibold text-white">Tap to choose .mp3 files</span>
           <span className="text-xs text-slate-400">or drag them here · max 20 MB each</span>
         </button>
         <input
           ref={fileInput}
           type="file"
           accept=".mp3,audio/mpeg"
           multiple
           hidden
           onChange={(e) => {
             addFiles(e.target.files)
             e.target.value = '' // allow picking the same file again
           }}
         />
 
         {queue.length > 0 && (
           <ul className="mt-4 space-y-2">
             {queue.map((item) => (
               <li key={item.key} className="rounded-2xl bg-black/25 p-3">
                 <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
                   <MusicIcon className="h-4 w-4 shrink-0" />
                   <span className="min-w-0 flex-1 truncate">{item.file.name}</span>
                   <span>{formatSize(item.file.size)}</span>
                   <span>· {formatTime(item.duration)}</span>
                   {item.status !== 'uploading' && item.status !== 'done' && (
                     <button
                       type="button"
                       onClick={() => removeItem(item.key)}
                       aria-label="Remove from list"
                       className="grid h-6 w-6 place-items-center rounded-full bg-white/10 hover:bg-white/20"
                     >
                       <CloseIcon className="h-3 w-3" />
                     </button>
                   )}
                 </div>
 
                 {item.status === 'invalid' ? (
                   <p className="text-sm text-rose-300">{item.message}</p>
                 ) : (
                   <div className="grid gap-2 sm:grid-cols-2">
                     <input
                       value={item.title}
                       onChange={(e) => updateItem(item.key, { title: e.target.value })}
                       disabled={item.status === 'uploading' || item.status === 'done'}
                       maxLength={100}
                       placeholder="Title"
                       aria-label="Title"
                       className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-400/60 disabled:opacity-60"
                     />
                     <input
                       value={item.artist}
                       onChange={(e) => updateItem(item.key, { artist: e.target.value })}
                       disabled={item.status === 'uploading' || item.status === 'done'}
                       maxLength={100}
                       placeholder="Artist (optional)"
                       aria-label="Artist"
                       className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-400/60 disabled:opacity-60"
                     />
                   </div>
                 )}
 
                 {item.status === 'uploading' && (
                   <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                     <div className="h-full w-1/3 animate-shine rounded-full bg-sky-400" />
                   </div>
                 )}
                 {item.status === 'done' && (
                   <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-300">
                     <CheckIcon className="h-4 w-4" /> Uploaded
                   </p>
                 )}
                 {item.status === 'error' && <p className="mt-2 text-xs text-rose-300">{item.message}</p>}
               </li>
             ))}
           </ul>
         )}
 
         {queue.length > 0 && (
           <button
             type="button"
             onClick={uploadAll}
             disabled={uploading || readyCount === 0}
             className="mt-4 w-full rounded-2xl py-3.5 font-display text-lg font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
             style={{
               background: 'linear-gradient(135deg, #6fd68a, #2e9e48 55%, #17602a)',
               boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 28px -12px rgba(46,158,72,0.8)',
             }}
           >
             {uploading
               ? 'Uploading...'
               : readyCount === 0
                 ? 'Nothing to upload'
                 : `Upload ${readyCount} track${readyCount === 1 ? '' : 's'}`}
           </button>
         )}
       </Card>
 
       {/* Track list */}
       <Card>
         <div className="mb-3 flex items-center justify-between">
           <h2 className="font-display text-lg font-bold text-white">Tracks</h2>
           <IconButton label="Refresh" onClick={loadTracks} disabled={loadingTracks}>
             <RefreshIcon className={`h-4 w-4 ${loadingTracks ? 'animate-spin' : ''}`} />
           </IconButton>
         </div>
 
         {listError && (
           <p className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
             {listError}
           </p>
         )}
 
         {loadingTracks && tracks.length === 0 ? (
           <p className="py-8 text-center text-sm text-slate-400">Loading tracks...</p>
         ) : tracks.length === 0 ? (
           <p className="py-8 text-center text-sm text-slate-400">No tracks yet. Upload your first .mp3 above.</p>
         ) : (
           <ul className="space-y-2">
             {tracks.map((track, i) => {
               const busy = busyId === track.id
               const playing = playingId === track.id
               return (
                 <li
                   key={track.id}
                   className={`flex items-center gap-2 rounded-2xl bg-black/25 p-2.5 transition ${track.is_active ? '' : 'opacity-50'} ${
                     busy ? 'animate-pulse' : ''
                   }`}
                 >
                   <button
                     type="button"
                     onClick={() => togglePreview(track)}
                     aria-label={playing ? 'Pause preview' : 'Play preview'}
                     className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white transition ${
                       playing ? 'bg-sky-500' : 'bg-white/10 hover:bg-white/20'
                     }`}
                   >
                     {playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
                   </button>
 
                   <div className="min-w-0 flex-1">
                     <p className="truncate text-sm font-semibold text-white">{track.title}</p>
                     <p className="truncate text-xs text-slate-400">
                       {track.artist || 'Unknown artist'} · {formatTime(track.duration_seconds)}
                       {!track.is_active && ' · hidden'}
                     </p>
                   </div>
 
                   <div className="flex gap-1">
                     <IconButton label="Move up" onClick={() => moveTrack(i, -1)} disabled={!!busyId || i === 0}>
                       <ArrowUp />
                     </IconButton>
                     <IconButton label="Move down" onClick={() => moveTrack(i, 1)} disabled={!!busyId || i === tracks.length - 1}>
                       <ArrowDown />
                     </IconButton>
                     <IconButton
                       label={track.is_active ? 'Hide from players' : 'Show to players'}
                       onClick={() => toggleActive(track)}
                       disabled={!!busyId}
                     >
                       <EyeIcon off={!track.is_active} />
                     </IconButton>
                     <IconButton label="Delete" danger onClick={() => setConfirmDelete(track)} disabled={!!busyId}>
                       <TrashIcon />
                     </IconButton>
                   </div>
                 </li>
               )
             })}
           </ul>
         )}
       </Card>
 
       <audio ref={audioRef} onEnded={() => setPlayingId(null)} hidden />
 
       {/* Delete confirmation */}
       {confirmDelete && (
         <div className="fixed inset-0 z-50 grid place-items-center p-5" role="dialog" aria-modal="true">
           <div className="absolute inset-0 animate-fade-in bg-black/65 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
           <div className="relative w-full max-w-sm animate-pop-in rounded-[28px] border border-white/10 bg-night-800/95 p-6 shadow-2xl">
             <h2 className="font-display text-2xl font-bold text-white">Delete track?</h2>
             <p className="mt-2 text-sm text-slate-400">
               “{confirmDelete.title}” and its file will be deleted for good.
             </p>
             <div className="mt-6 grid grid-cols-2 gap-3">
               <button
                 type="button"
                 onClick={() => setConfirmDelete(null)}
                 className="rounded-2xl bg-white/10 py-3 font-semibold text-white transition hover:bg-white/15"
               >
                 Cancel
               </button>
               <button
                 type="button"
                 onClick={() => deleteTrack(confirmDelete)}
                 className="rounded-2xl bg-rose-600 py-3 font-semibold text-white transition hover:bg-rose-500"
               >
                 Delete
               </button>
             </div>
           </div>
         </div>
       )}
     </div>
   )
 }