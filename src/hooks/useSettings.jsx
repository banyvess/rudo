/**
 * RUDO - useSettings.jsx
 * App-wide settings + local stats, saved to localStorage.
 *
 * Usage:
 *   const { settings, update, recordGame, resetStats } = useSettings()
 *   update({ sound: false })
 *
 * The chosen board theme also recolors the players everywhere in the app
 * (chips, dice glow, chat bubbles, results) - see game/themes.js.
 */
 import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
 import { setSoundEnabled } from '../game/sounds.js'
 import { DEFAULT_THEME_ID, applyThemeColors, normalizeThemeId } from '../game/themes.js'
 
 const STORAGE_KEY = 'rudo-settings-v1'
 
 export const DEFAULT_SETTINGS = {
   name: 'Player',
   sound: true,
   vibration: true,
   musicVolume: 40, // 0 - 100
   theme: DEFAULT_THEME_ID, // see game/themes.js ("living-elements")
   themeChosen: false, // true once the player picks a theme in Settings
   aiLevel: 'normal', // easy | normal | hard
   stats: { played: 0, wins: 0, streak: 0, bestStreak: 0 },
 }
 
 function loadSettings() {
   try {
     const raw = localStorage.getItem(STORAGE_KEY)
     if (!raw) return DEFAULT_SETTINGS
     const saved = JSON.parse(raw)
     return {
       ...DEFAULT_SETTINGS,
       ...saved,
       // Players who never picked a theme get the new default (Living Elements).
       // Old ids (classic / neon / wood) still work.
       theme: saved.themeChosen ? normalizeThemeId(saved.theme) : DEFAULT_THEME_ID,
       stats: { ...DEFAULT_SETTINGS.stats, ...saved.stats },
     }
   } catch {
     return DEFAULT_SETTINGS
   }
 }
 
 const SettingsContext = createContext(null)
 
 export function SettingsProvider({ children }) {
   const [settings, setSettings] = useState(loadSettings)
 
   // Apply the theme's player colors before anything renders with them
   // (cheap and safe to run on every render)
   applyThemeColors(settings.theme)
 
   useEffect(() => {
     try {
       localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
     } catch {
       /* storage might be blocked - ignore */
     }
     setSoundEnabled(settings.sound)
   }, [settings])
 
   const update = useCallback((patch) => {
     setSettings((s) => ({ ...s, ...patch }))
   }, [])
 
   const recordGame = useCallback((won) => {
     setSettings((s) => {
       const st = s.stats
       const streak = won ? st.streak + 1 : 0
       return {
         ...s,
         stats: {
           played: st.played + 1,
           wins: st.wins + (won ? 1 : 0),
           streak,
           bestStreak: Math.max(st.bestStreak, streak),
         },
       }
     })
   }, [])
 
   const resetStats = useCallback(() => {
     setSettings((s) => ({ ...s, stats: { ...DEFAULT_SETTINGS.stats } }))
   }, [])
 
   const value = useMemo(
     () => ({ settings, update, recordGame, resetStats }),
     [settings, update, recordGame, resetStats],
   )
 
   return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
 }
 
 export function useSettings() {
   const ctx = useContext(SettingsContext)
   if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>')
   return ctx
 }