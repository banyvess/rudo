/**
 * RUDO - App.jsx
 * App shell + a tiny state-based router (no extra packages).
 * Screens: home, game, settings, leaderboard, online, admin.
 * The phone/browser Back button works because every screen change
 * is pushed into the browser history.
 *
 * Auth:
 *   - Listens to Supabase sign-in / sign-out (onAuthStateChange)
 *   - Owns the Sign In modal
 *   - Passes the user down to Home (and the Admin Panel)
 *   Guests can still play everything; online play uses a hidden guest
 *   account until the player signs in.
 */
 import { useCallback, useEffect, useRef, useState } from 'react'
 import { SettingsProvider, useSettings } from './hooks/useSettings.jsx'
 import MusicPlayer from './components/MusicPlayer.jsx'
 import SignIn from './components/SignIn.jsx'
 import Home from './screens/Home.jsx'
 import Game from './screens/Game.jsx'
 import Settings from './screens/Settings.jsx'
 import Leaderboard from './screens/Leaderboard.jsx'
 import Lobby from './screens/Lobby.jsx'
 import AdminPanel from './screens/AdminPanel.jsx'
 import { isAdminUser, isRealUser, lastRoom, supabase } from './lib/online.js'
 
 const HOME_ROUTE = { name: 'home', params: {} }
 
 // Invite links look like https://your-app/?join=ABC123
 function readInviteCode() {
   const code = new URLSearchParams(window.location.search).get('join')
   return code ? code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : null
 }
 
 // A failed Google / email-link sign-in comes back as ?error_description=... (or in the #hash)
 function readAuthError() {
   const search = new URLSearchParams(window.location.search)
   const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
   const message = search.get('error_description') || hash.get('error_description')
   return message ? message.replace(/\+/g, ' ') : null
 }
 
 // Nice default player name from a Google profile or an email address
 function nameFromUser(user) {
   const meta = user?.user_metadata ?? {}
   const raw = meta.full_name || meta.name || user?.email?.split('@')[0] || ''
   return raw.trim().split(/\s+/)[0].slice(0, 16)
 }
 
 /* ------------------------------------------------------------------ */
 /*  Auth hook                                                          */
 /* ------------------------------------------------------------------ */
 
 function useAuth() {
   const [user, setUser] = useState(null)
   const [ready, setReady] = useState(!supabase)
   const [recovery, setRecovery] = useState(false)
 
   useEffect(() => {
     if (!supabase) return undefined
 
     supabase.auth.getSession().then(({ data }) => {
       setUser(data.session?.user ?? null)
       setReady(true)
     })
 
     // Keep this callback synchronous (Supabase recommends no awaits in here)
     const { data } = supabase.auth.onAuthStateChange((event, session) => {
       setUser(session?.user ?? null)
       setReady(true)
       if (event === 'PASSWORD_RECOVERY') setRecovery(true)
     })
 
     return () => data.subscription.unsubscribe()
   }, [])
 
   const clearRecovery = useCallback(() => setRecovery(false), [])
   return { user, ready, recovery, clearRecovery }
 }
 
 /* ------------------------------------------------------------------ */
 /*  Shell                                                              */
 /* ------------------------------------------------------------------ */
 
 function Shell() {
   const [route, setRoute] = useState(HOME_ROUTE)
   const [authModal, setAuthModal] = useState(null) // null | { view, error }
   const { user, ready, recovery, clearRecovery } = useAuth()
   const { settings, update } = useSettings()
   const knownAccount = useRef(undefined) // undefined = not checked yet
 
   const signedIn = isRealUser(user)
   const isAdmin = isAdminUser(user)
 
   useEffect(() => {
     const invite = readInviteCode()
     const authError = readAuthError()
 
     if (invite || authError) {
       // Clean our own params from the address bar.
       // (Successful sign-in links are left alone: Supabase reads and cleans those itself.)
       window.history.replaceState(HOME_ROUTE, '', window.location.pathname)
     } else {
       window.history.replaceState(HOME_ROUTE, '')
     }
 
     if (authError) setAuthModal({ view: 'signin', error: authError })
 
     // Invite link: open the lobby right away
     if (invite) {
       const next = { name: 'online', params: { code: invite } }
       window.history.pushState(next, '')
       setRoute(next)
     }
 
     // Sync with the browser Back / Forward buttons
     const onPop = (e) => setRoute(e.state?.name ? e.state : HOME_ROUTE)
     window.addEventListener('popstate', onPop)
     return () => window.removeEventListener('popstate', onPop)
   }, [])
 
   // Clicked a "reset password" email link -> ask for the new password
   useEffect(() => {
     if (recovery) {
       setAuthModal({ view: 'recovery', error: null })
       clearRecovery()
     }
   }, [recovery, clearRecovery])
 
   // A real account signed in (or was already signed in on page load)
   useEffect(() => {
     if (!ready) return
     const id = signedIn ? user.id : null
     const previous = knownAccount.current
     knownAccount.current = id
     if (!id || id === previous) return
 
     // Use the account's name if the player never picked one
     const name = nameFromUser(user)
     if (name && (!settings.name || settings.name === 'Player')) update({ name })
 
     // Just switched accounts (not a page reload): the guest's room is not ours any more
     if (previous !== undefined) lastRoom.set(null)
     // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [ready, signedIn, user?.id])
 
   const navigate = useCallback((name, params = {}) => {
     const next = { name, params }
     window.history.pushState(next, '')
     setRoute(next)
     window.scrollTo(0, 0)
   }, [])
 
   const goBack = useCallback(() => {
     if (window.history.state?.name && window.history.state.name !== 'home') window.history.back()
     else setRoute(HOME_ROUTE)
   }, [])
 
   const openSignIn = useCallback((view = 'signin') => setAuthModal({ view, error: null }), [])
   const closeSignIn = useCallback(() => setAuthModal(null), [])
 
   const signOut = useCallback(async () => {
     lastRoom.set(null)
     await supabase?.auth.signOut()
     window.history.replaceState(HOME_ROUTE, '')
     setRoute(HOME_ROUTE)
   }, [])
 
   let screen
   switch (route.name) {
     case 'game':
       screen = <Game config={route.params} onExit={goBack} />
       break
     case 'settings':
       screen = <Settings onBack={goBack} />
       break
     case 'leaderboard':
       screen = <Leaderboard onBack={goBack} />
       break
     case 'online':
       screen = <Lobby onBack={goBack} initialCode={route.params?.code} />
       break
     case 'admin':
       screen = ready ? <AdminPanel user={user} onBack={goBack} /> : null
       break
     default:
       screen = (
         <Home
           onNavigate={navigate}
           user={signedIn ? user : null}
           authReady={ready}
           isAdmin={isAdmin}
           onSignIn={openSignIn}
           onSignOut={signOut}
         />
       )
   }
 
   return (
     <div className="relative flex min-h-full flex-col">
       {/* key makes each screen re-mount with a fresh entrance animation */}
       <main key={`${route.name}-${route.params?.id ?? ''}`} className="safe-px flex flex-1 animate-screen-in flex-col pb-28">
         {screen}
       </main>
       <MusicPlayer />
       {authModal && (
         <SignIn key={authModal.view} initialView={authModal.view} initialError={authModal.error} onClose={closeSignIn} />
       )}
     </div>
   )
 }
 
 export default function App() {
   return (
     <SettingsProvider>
       <Shell />
     </SettingsProvider>
   )
 }