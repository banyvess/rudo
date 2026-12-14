/**
 * RUDO - themes.js
 * The 12 board themes. Each theme changes the board, the frame,
 * the 4 piece colors and the dice.
 *
 * "Living Elements" (theme 12, the default, listed first) is special: its pieces are
 * walking mini figures (components/CharacterToken.jsx) and its board is
 * animated (water ripples, gold shimmer). Optional keys it uses:
 *   character  true -> draw figures instead of round tokens
 *   liquid     animated water in the home trays + home columns
 *   shimmer    light sweeping over the gold parts
 *   safeTile   background for the star (safe) squares
 *   slotRaised home-tray spots look like raised stepping stones
 *
 * Piece colors are stored per seat color key (red / green / yellow / blue),
 * because the game rules use those keys. In a 2-player game the seats are
 * red + yellow, so those two hold each theme's "vs" pair
 * (e.g. Gold vs Silver).
 *
 * Every color must be a 6-digit hex (#rrggbb) - some effects add alpha to it.
 *
 * Token finishes:  gloss | metal | glass | matte | wood | pixel
 * Dice extras:     texture (CSS background layer), metalOne (gold "1" pip)
 */
 import { COLORS } from './logic.js'

 const wood = (light, mid, dark) =>
   [
     'repeating-linear-gradient(93deg, rgba(0,0,0,0.13) 0 2px, transparent 2px 9px)',
     'repeating-linear-gradient(87deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 14px)',
     'repeating-linear-gradient(91deg, rgba(0,0,0,0.08) 0 6px, transparent 6px 31px)',
     `linear-gradient(135deg, ${light} 0%, ${mid} 40%, ${dark} 70%, ${mid} 100%)`,
   ].join(', ')
 
 const noise = (alpha = 0.06) =>
   `radial-gradient(rgba(255,255,255,${alpha}) 1px, transparent 1.2px) 0 0 / 5px 5px, radial-gradient(rgba(0,0,0,${alpha}) 1px, transparent 1.2px) 2px 3px / 6px 6px`
 
 export const THEMES = [
   /* 12 · Living Elements (the default, listed first) --------------- */
   {
     id: 'living-elements',
     name: 'Living Elements',
     tagline: 'Wood, gold, water & sand · walking heroes',
     frame: wood('#8b4a22', '#5a2610', '#2b1006'),
     trim: 'linear-gradient(145deg, #fff3b8 0%, #e2b23f 28%, #8f6512 52%, #f7d77a 76%, #b8862a 100%)',
     surface: '#e6cd9c',
     track: [
       noise(0.07),
       'repeating-linear-gradient(12deg, rgba(150,100,40,0.07) 0 2px, transparent 2px 7px)',
       'linear-gradient(160deg, #f8e9c9 0%, #e9d1a0 60%, #dcbd85 100%)',
     ].join(', '),
     line: 'rgba(120,78,30,0.38)',
     yard: [
       'radial-gradient(ellipse at 30% 20%, rgba(190,255,250,0.45) 0%, rgba(190,255,250,0) 45%)',
       'radial-gradient(circle at 50% 55%, #2aa6b3 0%, #157a92 45%, #0b4c6a 80%, #072f47 100%)',
     ].join(', '),
     slot: 'radial-gradient(circle at 38% 30%, #fbf0d6 0%, #dcc290 55%, #a5875a 100%)',
     slotRaised: true,
     baseTexture: noise(0.05),
     safeTile: [
       'radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 45%)',
       'linear-gradient(135deg, #fff3b0 0%, #e8b93a 35%, #a87410 62%, #f7d77a 85%, #c99526 100%)',
     ].join(', '),
     star: { fill: '#6b2a0e', stroke: '#fff1c2' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #fff3b0, #e2b23f 45%, #8f6512)', icon: '#5a2610' },
     finish: 'gloss',
     character: true,
     liquid: true,
     shimmer: true,
     pieces: {
       red: { name: 'Soldier', light: '#ff8a7a', base: '#d63a2f', dark: '#7d1a14' },
       green: { name: 'Police', light: '#7fe0a0', base: '#2f9e55', dark: '#16602f' },
       yellow: { name: 'Kung Fu', light: '#ffe17a', base: '#f2b705', dark: '#9a6a00' },
       blue: { name: 'Ninja', light: '#7fb6ff', base: '#2a6fdb', dark: '#123c80' },
     },
     dice: {
       face: 'linear-gradient(145deg, #fdf6e6, #ead6ad)',
       texture: noise(0.05),
       core: '#d9c08e',
       pip: '#5a2410',
       one: '#d4a017',
       metalOne: true,
     },
   },
 
   /* 1 ---------------------------------------------------------------- */
   {
     id: 'classic-gold',
     name: 'Classic Gold',
     tagline: 'Mahogany board · gold vs silver',
     frame: wood('#7a2a1c', '#4a120b', '#2a0906'),
     trim: 'linear-gradient(145deg, #fff0b3 0%, #d9aa3c 30%, #8a6410 55%, #f5d47a 80%, #b8892a 100%)',
     surface: '#f6eedc',
     track: 'linear-gradient(160deg, #fffaf0 0%, #efe3c8 100%)',
     line: 'rgba(90,50,20,0.28)',
     yard: 'linear-gradient(160deg, #fffaf0 0%, #eadcbc 100%)',
     slot: '#e9dcbd',
     star: { fill: '#d9b45a', stroke: '#8a6410' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #4a120b, #2a0906)', icon: '#f5d47a' },
     finish: 'metal',
     pieces: {
       red: { name: 'Gold', light: '#fff1a8', base: '#e0b23a', dark: '#7a560c' },
       green: { name: 'Bronze', light: '#f3c39a', base: '#b8743d', dark: '#5e3312' },
       yellow: { name: 'Silver', light: '#ffffff', base: '#c4cbd4', dark: '#5c6470' },
       blue: { name: 'Rose Gold', light: '#ffd9cf', base: '#d9967f', dark: '#7a4232' },
     },
     dice: { face: 'linear-gradient(145deg, #fffdf6, #efe4cc)', core: '#e2d4b2', pip: '#3b1a0a', one: '#c9961f' },
   },
 
   /* 2 ---------------------------------------------------------------- */
   {
     id: 'neon-cyberpunk',
     name: 'Neon Cyberpunk',
     tagline: 'Dark grid · glowing pink vs cyan',
     frame: 'linear-gradient(145deg, #1c1236 0%, #07050f 50%, #160c2c 100%)',
     frameGlow: '0 0 0 1px rgba(0,240,255,0.55), 0 0 30px rgba(0,240,255,0.35), 0 0 70px -10px rgba(255,46,196,0.55)',
     trim: 'linear-gradient(145deg, #00e5ff 0%, #ff2ec4 50%, #00e5ff 100%)',
     surface:
       'linear-gradient(rgba(255,46,196,0.10) 1px, transparent 1px) 0 0 / 6.6667% 6.6667%, linear-gradient(90deg, rgba(0,229,255,0.10) 1px, transparent 1px) 0 0 / 6.6667% 6.6667%, #07070f',
     track: 'linear-gradient(160deg, rgba(22,18,48,0.92) 0%, rgba(8,8,20,0.92) 100%)',
     line: 'rgba(0,229,255,0.45)',
     yard: 'linear-gradient(160deg, #120f2a 0%, #07070f 100%)',
     slot: '#0d0b20',
     star: { fill: '#00e5ff', stroke: '#a6fbff' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #2a1a4a, #07050f)', icon: '#ff2ec4' },
     glow: true,
     dark: true,
     finish: 'glass',
     pieces: {
       red: { name: 'Pink', light: '#ff8ad8', base: '#ff2ec4', dark: '#8a0068' },
       green: { name: 'Lime', light: '#d4ff8a', base: '#8cff2e', dark: '#3f8a00' },
       yellow: { name: 'Cyan', light: '#a6fbff', base: '#00e5ff', dark: '#007a8a' },
       blue: { name: 'Violet', light: '#c9a6ff', base: '#8b3dff', dark: '#3d108a' },
     },
     dice: { face: 'linear-gradient(145deg, #24204a, #0c0a1e)', core: '#141030', pip: '#00e5ff', one: '#ff2ec4', glow: true },
   },
 
   /* 3 ---------------------------------------------------------------- */
   {
     id: 'midnight-velvet',
     name: 'Midnight Velvet',
     tagline: 'Navy & plum · matte white vs obsidian',
     frame: `${noise(0.04)}, linear-gradient(145deg, #2b2160 0%, #120d33 50%, #241a52 100%)`,
     trim: 'linear-gradient(145deg, #c9c3e8 0%, #6e66a3 50%, #c9c3e8 100%)',
     surface: `${noise(0.05)}, linear-gradient(160deg, #2a2366 0%, #1a1545 100%)`,
     track: 'linear-gradient(160deg, #3a3380 0%, #262060 100%)',
     line: 'rgba(255,255,255,0.12)',
     yard: `${noise(0.05)}, linear-gradient(160deg, #4b4398 0%, #332b72 100%)`,
     slot: '#2a2466',
     star: { fill: '#b8b0ff', stroke: '#e6e2ff' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #3a3380, #120d33)', icon: '#e6e2ff' },
     dark: true,
     finish: 'matte',
     pieces: {
       red: { name: 'Pearl', light: '#ffffff', base: '#e8e6f0', dark: '#8d8aa3' },
       green: { name: 'Amethyst', light: '#d6b8ff', base: '#8e5bd8', dark: '#45227a' },
       yellow: { name: 'Obsidian', light: '#6a6880', base: '#1e1c2a', dark: '#050409' },
       blue: { name: 'Sapphire', light: '#9ec5ff', base: '#3a6fd8', dark: '#16357a' },
     },
     dice: { face: 'linear-gradient(145deg, #ffffff, #e3e0ef)', core: '#cfcbe0', pip: '#1e1c2a', one: '#8e5bd8' },
   },
 
   /* 4 ---------------------------------------------------------------- */
   {
     id: 'emerald-casino',
     name: 'Emerald Casino',
     tagline: 'Green felt · glossy red vs white',
     frame: wood('#5a3418', '#2e180a', '#1a0d05'),
     trim: 'linear-gradient(145deg, #fff0b3 0%, #c9962a 40%, #7a560c 60%, #f5d47a 100%)',
     surface: `${noise(0.06)}, radial-gradient(ellipse at 50% 40%, #1f8a4c 0%, #0d5a2e 70%, #073d1e 100%)`,
     track: `${noise(0.05)}, linear-gradient(160deg, #1f9356 0%, #136b3c 100%)`,
     line: 'rgba(255,224,140,0.45)',
     yard: `${noise(0.06)}, linear-gradient(160deg, #1a7a45 0%, #0c4f29 100%)`,
     slot: '#0b4425',
     star: { fill: '#f5d47a', stroke: '#8a6410' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #1f8a4c, #073d1e)', icon: '#f5d47a' },
     dark: true,
     finish: 'gloss',
     pieces: {
       red: { name: 'Red', light: '#ff8a8a', base: '#d0161e', dark: '#6e0408' },
       green: { name: 'Black', light: '#6b6b6b', base: '#222222', dark: '#000000' },
       yellow: { name: 'White', light: '#ffffff', base: '#f1ede4', dark: '#9a948a' },
       blue: { name: 'Royal', light: '#8fb4ff', base: '#1f4fd0', dark: '#0b246e' },
     },
     dice: { face: 'linear-gradient(145deg, #e8222c, #a00c14)', core: '#8a0a10', pip: '#ffffff', one: '#ffffff' },
   },
 
   /* 5 ---------------------------------------------------------------- */
   {
     id: 'ice-fire',
     name: 'Ice & Fire',
     tagline: 'Frozen board · fire-orange vs ice-blue',
     frame: 'linear-gradient(145deg, #e8f6ff 0%, #8fc3e6 35%, #4a86b3 60%, #cfeaff 100%)',
     trim: 'linear-gradient(145deg, #ffffff 0%, #a6dcff 50%, #ffffff 100%)',
     surface: 'radial-gradient(circle at 20% 15%, rgba(255,255,255,0.7), transparent 40%), linear-gradient(160deg, #e6f5ff 0%, #b8dcf5 100%)',
     track: 'linear-gradient(160deg, #f7fcff 0%, #d6ecfa 100%)',
     line: 'rgba(40,110,170,0.28)',
     yard: 'linear-gradient(160deg, #ffffff 0%, #d6ecfa 100%)',
     slot: '#cde6f7',
     star: { fill: '#8fd0ff', stroke: '#2f7fb8' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #ffffff, #8fc3e6)', icon: '#ff6a1a' },
     finish: 'glass',
     pieces: {
       red: { name: 'Fire', light: '#ffd27a', base: '#ff6a1a', dark: '#a32a00' },
       green: { name: 'Ember', light: '#ff9a7a', base: '#e0261a', dark: '#7a0c05' },
       yellow: { name: 'Ice', light: '#ffffff', base: '#7fd4ff', dark: '#1f7fb8' },
       blue: { name: 'Glacier', light: '#c8fff4', base: '#3fd6c2', dark: '#0f7a6e' },
     },
     dice: { face: 'linear-gradient(145deg, #ffffff, #d6ecfa)', core: '#b8dcf5', pip: '#1f5f8a', one: '#ff6a1a' },
   },
 
   /* 6 ---------------------------------------------------------------- */
   {
     id: 'retro-arcade',
     name: 'Retro Arcade',
     tagline: '8-bit · bright primary colors',
     frame: 'repeating-linear-gradient(45deg, #1d1d1d 0 6px, #121212 6px 12px)',
     trim: 'linear-gradient(#ffd400, #ffd400)',
     surface: '#000000',
     track: '#f8f8f8',
     line: 'rgba(0,0,0,0.9)',
     yard: '#000000',
     slot: '#1a1a1a',
     star: { fill: '#ffd400', stroke: '#000000' },
     emblem: { bg: 'linear-gradient(#000000, #000000)', icon: '#ffd400' },
     pixel: true,
     finish: 'pixel',
     pieces: {
       red: { name: 'Red', light: '#ff6b6b', base: '#ff1a1a', dark: '#a80000' },
       green: { name: 'Green', light: '#7aff8a', base: '#00d43a', dark: '#008a22' },
       yellow: { name: 'Yellow', light: '#fff27a', base: '#ffd400', dark: '#b38f00' },
       blue: { name: 'Blue', light: '#7aa8ff', base: '#1a5cff', dark: '#002fa8' },
     },
     dice: { face: 'linear-gradient(#ffffff, #ffffff)', core: '#d4d4d4', pip: '#000000', one: '#ff1a1a', square: true },
   },
 
   /* 7 ---------------------------------------------------------------- */
   {
     id: 'royal-marble',
     name: 'Royal Marble',
     tagline: 'White & gold marble · royal blue vs crimson',
     frame: 'linear-gradient(145deg, #fff2b0 0%, #d4a937 28%, #8a6410 52%, #f2d27a 78%, #b8892a 100%)',
     trim: 'linear-gradient(145deg, #ffffff 0%, #e8e2d6 50%, #ffffff 100%)',
     surface:
       'linear-gradient(115deg, transparent 40%, rgba(150,130,100,0.20) 41%, transparent 43%), linear-gradient(35deg, transparent 62%, rgba(140,130,120,0.16) 63%, transparent 65.5%), linear-gradient(160deg, #ffffff 0%, #ece7df 100%)',
     track:
       'linear-gradient(125deg, transparent 45%, rgba(160,140,110,0.12) 47%, transparent 50%), linear-gradient(160deg, #ffffff 0%, #f1ede6 100%)',
     line: 'rgba(190,150,60,0.55)',
     yard:
       'linear-gradient(120deg, transparent 30%, rgba(150,130,100,0.18) 31%, transparent 33%), linear-gradient(60deg, transparent 55%, rgba(150,130,100,0.12) 56%, transparent 58%), linear-gradient(160deg, #ffffff 0%, #eee9e1 100%)',
     slot: '#ebe5da',
     star: { fill: '#e0b23a', stroke: '#8a6410' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #ffffff, #e2dccf)', icon: '#d4a937' },
     finish: 'gloss',
     pieces: {
       red: { name: 'Crimson', light: '#ff7a8a', base: '#b0102a', dark: '#5a0010' },
       green: { name: 'Emerald', light: '#8affc8', base: '#10a060', dark: '#055a33' },
       yellow: { name: 'Royal Blue', light: '#8fa8ff', base: '#1f3fb8', dark: '#0a1a5e' },
       blue: { name: 'Amethyst', light: '#e0b0ff', base: '#7a2fb8', dark: '#3d0f66' },
     },
     dice: { face: 'linear-gradient(145deg, #ffffff, #ece7df)', core: '#d9d2c4', pip: '#2a2a2a', one: '#b0102a' },
   },
 
   /* 8 ---------------------------------------------------------------- */
   {
     id: 'desert-sand',
     name: 'Desert Sand',
     tagline: 'Sandstone · terracotta vs turquoise',
     frame: `${noise(0.08)}, linear-gradient(145deg, #d4955a 0%, #8a5528 50%, #b97a45 100%)`,
     trim: 'linear-gradient(145deg, #f3dfb7 0%, #c49a5e 50%, #f3dfb7 100%)',
     surface: `${noise(0.07)}, linear-gradient(160deg, #efd6a8 0%, #ddbb85 100%)`,
     track: `${noise(0.06)}, linear-gradient(160deg, #f6e4c2 0%, #e6c896 100%)`,
     line: 'rgba(120,70,30,0.32)',
     yard: `${noise(0.06)}, linear-gradient(160deg, #f6e4c2 0%, #e2c290 100%)`,
     slot: '#dcbd8a',
     star: { fill: '#c4562a', stroke: '#6e2a10' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #f6e4c2, #c49a5e)', icon: '#1fb5a8' },
     finish: 'gloss',
     pieces: {
       red: { name: 'Terracotta', light: '#f0a07a', base: '#c4562a', dark: '#6e2a10' },
       green: { name: 'Sage', light: '#d6e3a8', base: '#8fa356', dark: '#4a5a24' },
       yellow: { name: 'Turquoise', light: '#9ff3ea', base: '#1fb5a8', dark: '#0a6159' },
       blue: { name: 'Lapis', light: '#8fb0e8', base: '#2f5aa8', dark: '#14295e' },
     },
     dice: { face: 'linear-gradient(145deg, #fbf1dc, #ead3a6)', core: '#d9bd8a', pip: '#5a2a10', one: '#1fb5a8' },
   },
 
   /* 9 ---------------------------------------------------------------- */
   {
     id: 'forest-wood',
     name: 'Forest Wood',
     tagline: 'Raw oak · moss green vs birch',
     frame: wood('#8a5a2b', '#5a3714', '#3a220a'),
     trim: 'linear-gradient(145deg, #e9cf9f 0%, #a8743a 50%, #e9cf9f 100%)',
     surface:
       'repeating-linear-gradient(90deg, rgba(120,80,40,0.07) 0 2px, transparent 2px 7px), linear-gradient(160deg, #e9cf9f 0%, #d6b47a 100%)',
     track:
       'repeating-linear-gradient(90deg, rgba(120,80,40,0.06) 0 2px, transparent 2px 8px), linear-gradient(160deg, #f6e8cc 0%, #e8d1a4 100%)',
     line: 'rgba(90,60,20,0.38)',
     yard:
       'repeating-linear-gradient(100deg, rgba(120,80,40,0.06) 0 2px, transparent 2px 8px), linear-gradient(160deg, #f8ecd4 0%, #e6cc9a 100%)',
     slot: '#dcc192',
     baseTexture: 'repeating-linear-gradient(95deg, rgba(0,0,0,0.08) 0 2px, transparent 2px 10px)',
     star: { fill: '#a8743a', stroke: '#5a3714' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #8a5a2b, #3a220a)', icon: '#b6d97a' },
     finish: 'wood',
     pieces: {
       red: { name: 'Moss', light: '#b6d97a', base: '#5f8a2a', dark: '#2e4a10' },
       green: { name: 'Acorn', light: '#d9a06b', base: '#8a5426', dark: '#4a2a0e' },
       yellow: { name: 'Birch', light: '#ffffff', base: '#efe6d2', dark: '#a8987a' },
       blue: { name: 'Lake', light: '#a8c8d9', base: '#4f7f99', dark: '#244252' },
     },
     dice: { face: 'linear-gradient(145deg, #f3dfb7, #dcbd8a)', core: '#c9a66b', pip: '#3d220d', one: '#5f8a2a' },
   },
 
   /* 10 --------------------------------------------------------------- */
   {
     id: 'space-galaxy',
     name: 'Space Galaxy',
     tagline: 'Starry night · purple vs yellow',
     frame: 'linear-gradient(145deg, #2e1d52 0%, #0a0618 50%, #1e1240 100%)',
     frameGlow: '0 0 0 1px rgba(170,120,255,0.4), 0 0 50px -6px rgba(160,60,255,0.55)',
     trim: 'linear-gradient(145deg, #c9a6ff 0%, #4a2a8a 50%, #ffd21f 100%)',
     surface: [
       'radial-gradient(1px 1px at 12% 18%, #ffffff, transparent)',
       'radial-gradient(1px 1px at 72% 12%, #ffffff, transparent)',
       'radial-gradient(1.5px 1.5px at 40% 64%, #fff6a8, transparent)',
       'radial-gradient(1px 1px at 86% 76%, #ffffff, transparent)',
       'radial-gradient(1px 1px at 26% 88%, #c9e4ff, transparent)',
       'radial-gradient(1px 1px at 58% 36%, #ffffff, transparent)',
       'radial-gradient(ellipse at 28% 22%, rgba(160,60,255,0.45), transparent 55%)',
       'radial-gradient(ellipse at 78% 82%, rgba(40,120,255,0.35), transparent 55%)',
       '#05040f',
     ].join(', '),
     track: 'linear-gradient(160deg, rgba(36,28,84,0.78) 0%, rgba(14,10,38,0.78) 100%)',
     line: 'rgba(190,160,255,0.30)',
     yard:
       'radial-gradient(1px 1px at 30% 30%, #ffffff, transparent), radial-gradient(1px 1px at 70% 60%, #ffffff, transparent), radial-gradient(ellipse at 50% 40%, #241a52, #0a0618)',
     slot: '#160f36',
     star: { fill: '#ffd21f', stroke: '#fff6a8' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #3d2a7a, #0a0618)', icon: '#ffd21f' },
     glow: true,
     dark: true,
     finish: 'glass',
     pieces: {
       red: { name: 'Nebula', light: '#e0a8ff', base: '#a03cff', dark: '#4a0e8a' },
       green: { name: 'Aurora', light: '#a8ffd6', base: '#22e39a', dark: '#0a7a50' },
       yellow: { name: 'Star', light: '#fff6a8', base: '#ffd21f', dark: '#a37f00' },
       blue: { name: 'Comet', light: '#a8d8ff', base: '#2f9bff', dark: '#0a4a8a' },
     },
     dice: { face: 'linear-gradient(145deg, #2e2260, #120c2c)', core: '#1a1240', pip: '#ffd21f', one: '#a03cff', glow: true },
   },
 
   /* 11 --------------------------------------------------------------- */
   {
     id: 'monochrome',
     name: 'Classic Monochrome',
     tagline: 'Black & white · chess-club minimal',
     frame: 'linear-gradient(145deg, #2c2c2c 0%, #0b0b0b 50%, #1f1f1f 100%)',
     trim: 'linear-gradient(145deg, #f2f2f2 0%, #9a9a9a 50%, #f2f2f2 100%)',
     surface: '#ffffff',
     track: '#ffffff',
     line: 'rgba(0,0,0,0.85)',
     yard: '#ffffff',
     slot: '#efefef',
     star: { fill: '#1a1a1a', stroke: '#1a1a1a' },
     emblem: { bg: 'radial-gradient(circle at 35% 30%, #3a3a3a, #000000)', icon: '#ffffff' },
     finish: 'gloss',
     pieces: {
       red: { name: 'White', light: '#ffffff', base: '#f2f2f2', dark: '#8a8a8a' },
       green: { name: 'Silver', light: '#ffffff', base: '#bdbdbd', dark: '#5e5e5e' },
       yellow: { name: 'Black', light: '#6a6a6a', base: '#1a1a1a', dark: '#000000' },
       blue: { name: 'Graphite', light: '#9a9a9a', base: '#4a4a4a', dark: '#1a1a1a' },
     },
     dice: { face: 'linear-gradient(145deg, #ffffff, #e6e6e6)', core: '#cfcfcf', pip: '#111111', one: '#111111' },
   },
 ]
 
 export const THEME_MAP = Object.fromEntries(THEMES.map((t) => [t.id, t]))
 export const DEFAULT_THEME_ID = 'living-elements'
 
 // Theme ids saved by older versions of the app
 const LEGACY = { classic: 'classic-gold', neon: 'neon-cyberpunk', wood: 'forest-wood' }
 
 export function normalizeThemeId(id) {
   if (THEME_MAP[id]) return id
   return LEGACY[id] ?? DEFAULT_THEME_ID
 }
 
 export function getTheme(id) {
   return THEME_MAP[normalizeThemeId(id)]
 }
 
 /**
  * Make the rest of the app (player chips, dice glow, chat bubbles, results)
  * use the theme's piece colors. Rule names ("Red", "Green", ...) stay the same.
  */
 export function applyThemeColors(id) {
   const theme = getTheme(id)
   Object.entries(theme.pieces).forEach(([key, p]) => {
     COLORS[key].light = p.light
     COLORS[key].base = p.base
     COLORS[key].dark = p.dark
     COLORS[key].soft = p.light
   })
   return theme
 }