# 🎵 Kpop Dance Battle - Version History

## v1.0.6 (2025-10-17) - CURRENT VERSION ✅

### 🐛 Bug Fix
**Fixed Rhythm Game Background** - Stage background now loads correctly

The stage background image wasn't loading because the CSS path was incorrect:
- ❌ Before: `url('./assets/mockups/rhythm/stage.png')` 
- ✅ After: `url('./mockups/rhythm/stage.png')`

### Why The Fix Works
- CSS file location: `dist/assets/index-*.css`
- Mockups folder location: `dist/assets/mockups/`
- Relative path from CSS to mockups: `./mockups/` ✅

The build process copies `assets/mockups/` to `dist/assets/mockups/`, so the CSS needs to reference it without the extra `assets/` prefix.

### File Changed
- `src/styles/rhythm-gameplay-screen.css` (line 50)

---

## v1.0.5 (2025-10-17)

### ✨ New Feature
**Save Data Reset Utility** - Clear old localStorage with URL parameter

Added functionality to clear cached game data by appending `?reset` or `?cleardata` to the game URL. This is useful when:
- Testing new versions on Vibeforge
- Old save data has locked songs
- localStorage from previous versions causes issues

### How To Use
1. Go to: `https://getreel.onelink.me/9d7T/MmpcDVI78avVj4WTggIB?reset`
2. The game will clear all save data and reload
3. Both songs will be unlocked with fresh game state

### Technical Details
- Checks for `?reset` or `?cleardata` URL parameters on startup
- Clears both localStorage and sessionStorage
- Automatically reloads without the parameter
- File modified: `src/entry/main.ts` (lines 70-84)

---

## v1.0.4 (2025-10-17)

### 🐛 CRITICAL BUG FIX
**Root Cause Identified and Fixed** - CSS/JS files weren't loading at all!

The previous versions fixed asset paths within CSS/TypeScript, but the **index.html** was still using absolute paths for the CSS and JS bundles themselves:
- ❌ `<script src="/assets/index-*.js">` 
- ❌ `<link href="/assets/index-*.css">`

### The Solution
Created `vite.config.ts` with `base: './'` to force Vite to use relative paths:
- ✅ `<script src="./assets/index-*.js">`
- ✅ `<link href="./assets/index-*.css">`

### Files Changed
- **NEW**: `vite.config.ts` - Vite configuration with relative base path
- `dist/index.html` - Now uses `./assets/` instead of `/assets/`
- Build size: 137.18 MB (slightly larger due to sourcemaps)

### Why Previous Versions Failed
v1.0.1-1.0.3 fixed the assets **inside** CSS/JS files, but the HTML couldn't even load the CSS/JS files in the first place because they used absolute paths!

---

## v1.0.3 (2025-10-17)

### 🐛 Bug Fixes
**Asset Path Fix v3** - FINAL FIX using working game_logo.png pattern
- Applied the same path pattern as the working `game_logo.png` 
- All CSS `url()` references now use `./` prefix: `url('./backgrounds/...')`
- All TypeScript image sources now use `./` prefix: `src="./assets/..."`
- Matches the pattern that works for game logo: `<img src="./game_logo.png">`

### Why This Works
The `./` prefix tells the browser to resolve paths from the document root, not relative to the CSS file location in `dist/assets/`. This matches how Vibeforge's CDN serves assets.

### Files Fixed
**CSS Files:**
- `rhythm-gameplay-screen.css` → `url('./assets/mockups/rhythm/stage.png')`
- `memories-screen.css` → `url('./backgrounds/hq_background.webp')`
- `recall-screen.css` → `url('./backgrounds/hq_background.webp')`
- `dm-screens.css` → `url('./backgrounds/hq_background.webp')`
- `raid-confirmation.css` → `url('./backgrounds/raid_confirmation_background.png')`

**TypeScript Files:**
- `RhythmGameplayScreen.ts` → `src="./assets/mockups/rhythm/zephyr_chibi.png"`
- `RhythmGameplayScreen.ts` → `src="./assets/mockups/rhythm/player_chibi.png"`

---

## v1.0.2 (2025-10-17)

### 🐛 Bug Fixes
**Asset Path Fix v2** - Attempted simple relative paths
- Changed CSS paths to: `url('backgrounds/...')` (no prefixes)
- Did not work on Vibeforge CDN

---

## v1.0.1 (2025-10-17)

### 🐛 Bug Fixes
**Asset Path Fix v1** - Initial attempt with ../ 
- Changed CSS paths to: `url('../backgrounds/...')`
- Did not work on Vibeforge CDN

---

## v1.0.0 (2025-10-17) - Initial Release

### 🎮 Features
✅ 2 complete songs with full-length charts  
✅ 8 difficulty levels across both songs  
✅ 5-lane rhythm gameplay with DFJK+SPACE controls  
✅ Combo system with visual feedback  
✅ Results screen with grade and stats  
✅ Chart editor UI (functionality pending)  
✅ Memory collection system (42 artworks)  
✅ Song selection screen with difficulty preview  
✅ 3D perspective note highway  
✅ Cyberpunk neon visual theme  

### 🎵 Songs
**One Shot** (2:47, 128 BPM)
- EASY: 110 notes
- NORMAL: 220 notes
- HARD: 390 notes
- EXPERT: 550 notes

**Edge of Limit** (2:11, 135 BPM)
- EASY: 90 notes
- NORMAL: 180 notes
- HARD: 330 notes
- EXPERT: 470 notes

### 🔧 Technical
✅ Venus SDK integration  
✅ TypeScript codebase  
✅ Responsive design  
✅ Mobile-friendly controls  
✅ Optimized asset loading  

### 🐛 Bug Fixes (Pre-release)
✅ Corrected song durations to match actual MP3 files  
✅ Fixed chart timing (converted "time" to "timing")  
✅ Fixed end-game detection  
✅ Fixed key bindings (D, F, J, K, SPACE order)  
✅ Fixed combo tracking with pulse animation  
✅ Added localStorage clear utility for testing  

---

## 🔗 Game Links

**Play Now**: https://getreel.onelink.me/9d7T/MmpcDVI78avVj4WTggIB  
**Game ID**: `e597426e-cac9-4095-b123-e63ef0c18c1d`  
**Status**: ✅ PUBLISHED on Venus

---

## 📋 Update Instructions

To update the game:
```bash
# Make changes, rebuild
npm run build:full

# Submit update from root directory
vf submit --update-type [patch|minor|major] --path dist --changelog "Your changes"
```

Version types:
- **patch** (1.0.x): Bug fixes
- **minor** (1.x.0): New features
- **major** (x.0.0): Breaking changes

