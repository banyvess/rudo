/**
 * RUDO - SignIn.jsx
 * Sign-in modal: Google, or email + password.
 *
 * Props:
 *   initialView   'signin' | 'signup' | 'recovery'  (recovery = set a new password
 *                 after clicking the "reset password" email link)
 *   initialError  optional message to show (e.g. a failed Google sign-in)
 *   onClose()     close the modal
 *
 * Views: signin, signup, forgot (send reset email), recovery (new password)
 */
 import { useEffect, useRef, useState } from 'react'
 import { isOnlineConfigured, supabase } from '../lib/online.js'
 import { sfx } from '../game/sounds.js'
 import { CloseIcon, UserIcon } from './Icons.jsx'
 
 const TITLES = {
   signin: { title: 'Welcome back', subtitle: 'Sign in to keep your profile on every device' },
   signup: { title: 'Create account', subtitle: 'Save your name and stats with an account' },
   forgot: { title: 'Reset password', subtitle: "We'll email you a link to set a new password" },
   recovery: { title: 'New password', subtitle: 'Choose a new password for your account' },
 }
 
 // Page the auth emails / Google send the player back to
 const redirectUrl = () => `${window.location.origin}${window.location.pathname}`
 
 function friendlyAuthError(message = '') {
   if (/invalid login credentials/i.test(message)) return 'Wrong email or password.'
   if (/email not confirmed/i.test(message)) return 'Please confirm your email first (check your inbox).'
   if (/already registered|already been registered/i.test(message)) return 'That email already has an account. Sign in instead.'
   if (/password should be at least|weak password/i.test(message)) return 'Password is too short (at least 6 characters).'
   if (/provider is not enabled|unsupported provider/i.test(message)) return 'Google sign-in is not enabled in Supabase yet.'
   if (/rate limit|too many/i.test(message)) return 'Too many tries. Please wait a minute and try again.'
   if (/fetch|network/i.test(message)) return 'Network problem. Check your connection.'
   return message || 'Something went wrong.'
 }
 
 function GoogleLogo() {
   return (
     <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
       <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
       <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
       <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
       <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
     </svg>
   )
 }
 
 function Field({ label, ...props }) {
   return (
     <label className="block">
       <span className="mb-1.5 block text-xs font-semibold tracking-widest text-slate-400 uppercase">{label}</span>
       <input
         {...props}
         className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-base text-white placeholder-slate-500 outline-none focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/15"
       />
     </label>
   )
 }
 
 export default function SignIn({ initialView = 'signin', initialError = null, onClose }) {
   const [view, setView] = useState(initialView)
   const [email, setEmail] = useState('')
   const [password, setPassword] = useState('')
   const [showPassword, setShowPassword] = useState(false)
   const [busy, setBusy] = useState(null) // null | 'email' | 'google'
   const [error, setError] = useState(initialError)
   const [notice, setNotice] = useState(null)
   const emailRef = useRef(null)
 
   // Close with the Escape key
   useEffect(() => {
     const onKey = (e) => e.key === 'Escape' && onClose()
     window.addEventListener('keydown', onKey)
     return () => window.removeEventListener('keydown', onKey)
   }, [onClose])
 
   const switchView = (next) => {
     sfx.click()
     setView(next)
     setError(null)
     setNotice(null)
     setPassword('')
     setTimeout(() => emailRef.current?.focus(), 0)
   }
 
   const signInWithGoogle = async () => {
     setBusy('google')
     setError(null)
     const { error: err } = await supabase.auth.signInWithOAuth({
       provider: 'google',
       options: { redirectTo: redirectUrl() },
     })
     // On success the browser leaves the page for Google, so we only get here on errors
     if (err) {
       setError(friendlyAuthError(err.message))
       setBusy(null)
     }
   }
 
   const submit = async (e) => {
     e.preventDefault()
     setBusy('email')
     setError(null)
     setNotice(null)
     try {
       const cleanEmail = email.trim().toLowerCase()
 
       if (view === 'signin') {
         const { error: err } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
         if (err) throw err
         sfx.home()
         onClose()
       } else if (view === 'signup') {
         const { data, error: err } = await supabase.auth.signUp({
           email: cleanEmail,
           password,
           options: { emailRedirectTo: redirectUrl() },
         })
         if (err) throw err
         if (data.user && data.user.identities?.length === 0) {
           // Supabase hides whether an email exists; an empty identities list means it does
           throw new Error('already registered')
         }
         if (data.session) {
           sfx.home()
           onClose()
         } else {
           setNotice(`Almost done! We sent a confirmation link to ${cleanEmail}. Open it, then sign in.`)
           setView('signin')
           setPassword('')
         }
       } else if (view === 'forgot') {
         const { error: err } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: redirectUrl() })
         if (err) throw err
         setNotice(`If ${cleanEmail} has an account, a reset link is on its way.`)
       } else if (view === 'recovery') {
         const { error: err } = await supabase.auth.updateUser({ password })
         if (err) throw err
         sfx.home()
         setNotice('Password updated! You are signed in.')
         setTimeout(onClose, 1200)
       }
     } catch (err) {
       setError(friendlyAuthError(err.message))
     } finally {
       setBusy(null)
     }
   }
 
   const { title, subtitle } = TITLES[view]
   const needsEmail = view !== 'recovery'
   const needsPassword = view !== 'forgot'
   const buttonLabel = {
     signin: 'Sign in',
     signup: 'Create account',
     forgot: 'Send reset link',
     recovery: 'Save new password',
   }[view]
 
   return (
     <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
       <div className="absolute inset-0 animate-fade-in bg-black/65 backdrop-blur-sm" onClick={onClose} />
 
       <div className="safe-pb relative max-h-[100dvh] w-full max-w-md animate-sheet-up overflow-y-auto rounded-t-[32px] border border-white/10 bg-night-800/95 px-5 pt-3 shadow-2xl sm:rounded-[32px] sm:pb-6">
         <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" />
 
         {/* Header */}
         <div className="mb-5 flex items-start gap-3">
           <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-amber-300 to-rose-500 text-white shadow-lg">
             <UserIcon className="h-6 w-6" />
           </span>
           <div className="min-w-0 flex-1">
             <h2 className="font-display text-2xl leading-tight font-bold text-white">{title}</h2>
             <p className="text-sm text-slate-400">{subtitle}</p>
           </div>
           <button
             type="button"
             onClick={onClose}
             aria-label="Close"
             className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-slate-300 hover:text-white"
           >
             <CloseIcon className="h-4 w-4" />
           </button>
         </div>
 
         {!isOnlineConfigured ? (
           <p className="mb-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
             Accounts need Supabase. Add your keys to the <code className="rounded bg-black/40 px-1">.env</code> file and
             restart the dev server.
           </p>
         ) : (
           <>
             {/* Google */}
             {(view === 'signin' || view === 'signup') && (
               <>
                 <button
                   type="button"
                   onClick={signInWithGoogle}
                   disabled={!!busy}
                   className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white py-3.5 font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-60"
                 >
                   <GoogleLogo />
                   {busy === 'google' ? 'Opening Google...' : 'Continue with Google'}
                 </button>
 
                 <div className="my-5 flex items-center gap-3 text-xs font-semibold tracking-widest text-slate-500 uppercase">
                   <span className="h-px flex-1 bg-white/10" />
                   or with email
                   <span className="h-px flex-1 bg-white/10" />
                 </div>
               </>
             )}
 
             {/* Email form */}
             <form onSubmit={submit} className="space-y-3">
               {needsEmail && (
                 <Field
                   ref={emailRef}
                   label="Email"
                   type="email"
                   value={email}
                   onChange={(e) => setEmail(e.target.value)}
                   placeholder="you@example.com"
                   autoComplete="email"
                   autoFocus
                   required
                 />
               )}
 
               {needsPassword && (
                 <div className="relative">
                   <Field
                     label={view === 'recovery' ? 'New password' : 'Password'}
                     type={showPassword ? 'text' : 'password'}
                     value={password}
                     onChange={(e) => setPassword(e.target.value)}
                     placeholder={view === 'signin' ? 'Your password' : 'At least 6 characters'}
                     autoComplete={view === 'signin' ? 'current-password' : 'new-password'}
                     autoFocus={view === 'recovery'}
                     minLength={6}
                     required
                   />
                   <button
                     type="button"
                     onClick={() => setShowPassword((v) => !v)}
                     className="absolute right-3 bottom-2.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 hover:text-white"
                   >
                     {showPassword ? 'Hide' : 'Show'}
                   </button>
                 </div>
               )}
 
               {view === 'signin' && (
                 <div className="text-right">
                   <button
                     type="button"
                     onClick={() => switchView('forgot')}
                     className="text-xs font-semibold text-sky-300 hover:text-sky-200"
                   >
                     Forgot password?
                   </button>
                 </div>
               )}
 
               {error && (
                 <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{error}</p>
               )}
               {notice && (
                 <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-100">
                   {notice}
                 </p>
               )}
 
               <button
                 type="submit"
                 disabled={!!busy}
                 className="w-full rounded-2xl py-3.5 font-display text-lg font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
                 style={{
                   background: 'linear-gradient(135deg, #60a5fa, #1e7be5 55%, #1e40af)',
                   boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 28px -12px rgba(30,123,229,0.8)',
                 }}
               >
                 {busy === 'email' ? 'Please wait...' : buttonLabel}
               </button>
             </form>
 
             {/* Switch view */}
             <p className="mt-5 mb-2 text-center text-sm text-slate-400">
               {view === 'signin' && (
                 <>
                   New here?{' '}
                   <button type="button" onClick={() => switchView('signup')} className="font-semibold text-white hover:underline">
                     Create an account
                   </button>
                 </>
               )}
               {view === 'signup' && (
                 <>
                   Already have an account?{' '}
                   <button type="button" onClick={() => switchView('signin')} className="font-semibold text-white hover:underline">
                     Sign in
                   </button>
                 </>
               )}
               {view === 'forgot' && (
                 <button type="button" onClick={() => switchView('signin')} className="font-semibold text-white hover:underline">
                   Back to sign in
                 </button>
               )}
             </p>
           </>
         )}
 
         <p className="mb-2 text-center text-[11px] text-slate-500">
           You can still play as a guest without an account.
         </p>
       </div>
     </div>
   )
 }