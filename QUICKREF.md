# 🎵 Kpop Dance Battle - Quick Reference

## 🎮 **GAME IS LIVE!**

**OneLink URL**: https://getreel.onelink.me/9d7T/MmpcDVI78avVj4WTggIB  
**Game ID**: `e597426e-cac9-4095-b123-e63ef0c18c1d`  
**Status**: ✅ PUBLISHED on Venus

---

## 🎯 Controls

| Key | Lane | Action |
|-----|------|--------|
| **D** | Left (1) | Hit left notes |
| **F** | Left-Center (2) | Hit left-center notes |
| **J** | Center (3) | Hit center notes |
| **K** | Right-Center (4) | Hit right-center notes |
| **SPACE** | Right (5) | Hit right notes |
| **ESC** | - | Pause game |

---

## 📊 Timing Windows

| Judgment | Window | Points | Combo |
|----------|--------|--------|-------|
| **PERFECT** | ±50ms | 100 | +1 |
| **GREAT** | ±100ms | 75 | +1 |
| **GOOD** | ±150ms | 50 | +1 |
| **MISS** | >150ms | 0 | Reset |

---

## 🎵 Song List

### One Shot (2:47, 128 BPM)
- EASY: 110 notes
- NORMAL: 220 notes
- HARD: 390 notes
- EXPERT: 550 notes

### Edge of Limit (2:11, 135 BPM)
- EASY: 90 notes
- NORMAL: 180 notes
- HARD: 330 notes
- EXPERT: 470 notes

---

## 🏆 Grading System

| Grade | Accuracy Required |
|-------|------------------|
| **S** | ≥95% |
| **A** | ≥90% |
| **B** | ≥80% |
| **C** | ≥70% |
| **F** | <70% |

---

## 🛠️ Development Commands

```bash
# Local dev server
npm run dev

# Full production build
npm run build:full

# Check game status
vf status

# Update game version
cd dist
vf submit --update-type [patch|minor|major] --changelog "Updates"
```

---

## 📁 Project Structure

```
KpopDanceBattle/
├── dist/              # Production build (submit this)
├── src/               # Source code
│   ├── ui/           # Screen components
│   ├── systems/      # Game logic
│   ├── models/       # Data models
│   └── styles/       # CSS files
├── assets/           # Game assets
│   ├── audio/songs/  # MP3 files
│   ├── memories/     # Artwork
│   └── characters/   # Sprites
├── public/data/      # Charts JSON
└── scripts/          # Build utilities
```

---

## 🔧 Quick Fixes

**Clear cached game data:**
```javascript
// In browser console:
localStorage.clear();
location.reload();
```

**Regenerate charts:**
```bash
node scripts/generate-full-charts.js
npm run build:full
```

---

## 📞 Maintenance

**To update the game:**
1. Make changes to source
2. Run `npm run build:full`
3. Navigate to `dist/`
4. Run `vf submit --update-type [type]`

**Version types:**
- `patch`: Bug fixes (1.0.0 → 1.0.1)
- `minor`: New features (1.0.0 → 1.1.0)
- `major`: Breaking changes (1.0.0 → 2.0.0)

---

**Play Now**: https://getreel.onelink.me/9d7T/MmpcDVI78avVj4WTggIB 🎵✨

