/**
 * RUDO - InstallPrompt.jsx
 * A small banner that offers to install RUDO as an app.
 *
 * - Android / Chrome / Edge: uses the browser's real install prompt
 * - iPhone / iPad (Safari):  explains "Share -> Add to Home Screen"
 * - Hidden when already installed, while a popup is open, and for
 *   14 days after the player closes it. It also hides itself after 20s.
 */
 import { useEffect, useState } from 'react'
 import { CloseIcon } from './Icons.jsx'
 import { useModalOpen } from './MusicPlayer.jsx'
 
 const DISMISS_KEY = 'rudo-install-dismissed'
 const DISMISS_DAYS = 14
 const SHOW_AFTER_MS = 4000
 const AUTO_HIDE_MS = 20000
 
 const isStandalone = () =>
   window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
 
 const isIos = () =>
   /iphone|ipad|ipod/i.test(navigator.userAgent) ||
   (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
 
 function recentlyDismissed() {
   const at = Number(localStorage.getItem(DISMISS_KEY) || 0)
   return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000
 }
 
 function ShareIcon(props) {
   return (
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
       <path d="M12 3v12" />
       <path d="m7 8 5-5 5 5" />
       <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
     </svg>
   )
 }
 
 export default function InstallPrompt() {
   const [deferred, setDeferred] = useState(null) // Chrome's install event
   const [mode, setMode] = useState(null) // 'prompt' | 'ios' | null
   const [visible, setVisible] = useState(false)
   const modalOpen = useModalOpen()
 
   // Decide whether (and how) we can offer install
   useEffect(() => {
     if (isStandalone() || recentlyDismissed()) return undefined
 
     const onPrompt = (event) => {
       event.preventDefault() // keep it for our own button
       setDeferred(event)
       setMode('prompt')
     }
     const onInstalled = () => {
       setVisible(false)
       setMode(null)
     }
     window.addEventListener('beforeinstallprompt', onPrompt)
     window.addEventListener('appinstalled', onInstalled)
 
     // Safari on iPhone/iPad has no install event: show instructions instead
     const isSafari = /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent)
     if (isIos() && isSafari) setMode('ios')
 
     return () => {
       window.removeEventListener('beforeinstallprompt', onPrompt)
       window.removeEventListener('appinstalled', onInstalled)
     }
   }, [])
 
   // Show a moment after start, then hide on its own
   useEffect(() => {
     if (!mode) return undefined
     const show = setTimeout(() => setVisible(true), SHOW_AFTER_MS)
     const hide = setTimeout(() => setVisible(false), SHOW_AFTER_MS + AUTO_HIDE_MS)
     return () => {
       clearTimeout(show)
       clearTimeout(hide)
     }
   }, [mode])
 
   const dismiss = () => {
     localStorage.setItem(DISMISS_KEY, String(Date.now()))
     setVisible(false)
   }
 
   const install = async () => {
     if (!deferred) return
     deferred.prompt()
     const choice = await deferred.userChoice.catch(() => null)
     setDeferred(null)
     setVisible(false)
     if (choice?.outcome !== 'accepted') localStorage.setItem(DISMISS_KEY, String(Date.now()))
   }
 
   const shown = visible && !modalOpen && mode
 
   return (
     <div
       className={`safe-px pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center pt-[max(0.75rem,env(safe-area-inset-top))] transition-all duration-500 ${
         shown ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
       }`}
       aria-hidden={!shown}
     >
       <div
         role="status"
         className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-3xl border border-white/10 bg-night-800/95 p-3 shadow-2xl backdrop-blur-xl"
       >
         <img src="/rudo-icon.svg" alt="" className="h-12 w-12 shrink-0 rounded-2xl" />
 
         <div className="min-w-0 flex-1">
           <p className="font-display text-base leading-tight font-bold text-white">Install RUDO</p>
           {mode === 'ios' ? (
             <p className="text-xs leading-snug text-slate-300">
               Tap <ShareIcon className="inline h-4 w-4 align-text-bottom text-sky-300" /> Share, then{' '}
               <span className="font-semibold text-white">Add to Home Screen</span>
             </p>
           ) : (
             <p className="text-xs leading-snug text-slate-300">Full screen, faster, and playable offline</p>
           )}
         </div>
 
         {mode === 'prompt' && (
           <button
             type="button"
             onClick={install}
             tabIndex={shown ? 0 : -1}
             className="shrink-0 rounded-2xl bg-white px-4 py-2 text-sm font-bold text-slate-900 transition hover:bg-slate-100 active:scale-95"
           >
             Install
           </button>
         )}
 
         <button
           type="button"
           onClick={dismiss}
           tabIndex={shown ? 0 : -1}
           aria-label="Not now"
           className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
         >
           <CloseIcon className="h-5 w-5" />
         </button>
       </div>
     </div>
   )
 }