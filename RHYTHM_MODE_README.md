# Rhythm Mode - Dance Minigame
## KpopDanceBattle Integration

**Status**: Planning Complete ✅ Ready for Implementation  
**Version**: 2.0 (Integrated)  
**Last Updated**: October 16, 2025

---

## 📋 Quick Start

This folder contains everything needed to integrate a Hatsune Miku-style rhythm minigame into KpopDanceBattle.

### **View the Plan**
```bash
open docs/RHYTHM_INTEGRATION_PLAN.md        # Full integration plan
open RHYTHM_INTEGRATION_SUMMARY.md          # Quick overview
```

### **View the Mockups**
```bash
cd assets/mockups/rhythm
open index-integrated.html                  # Mockup navigation
```

---

## 📁 Repository Structure

```
KpopDanceBattle/
│
├── RHYTHM_INTEGRATION_SUMMARY.md          ← START HERE (Executive Summary)
│
├── docs/
│   ├── RHYTHM_INTEGRATION_PLAN.md         ← Complete integration plan
│   └── RHYTHM_MINIGAME_IMPLEMENTATION_GUIDE.md  ← Technical code examples
│
└── assets/mockups/rhythm/
    ├── INTEGRATION_MOCKUPS_README.md      ← Mockup documentation
    ├── index-integrated.html              ← Mockup navigation hub
    │
    ├── hq-screen-integrated.html          ← HQ with DANCE button
    ├── song-selection-integrated.html     ← Memory card grid layout
    ├── gameplay-integrated.html           ← Using chibi assets
    │
    ├── zephyr_chibi.png                   ← Zephyr character sprite
    ├── player_chibi.png                   ← Player character sprite
    └── stage.png                          ← Stage background
```

---

## 🎯 What's Included

### Documentation
- **Integration Plan** (1,200+ lines) - Complete design and implementation roadmap
- **Integration Summary** - Quick reference and overview
- **Implementation Guide** - TypeScript code examples and architecture
- **Mockup Documentation** - Asset usage and design specs

### UI Mockups
- **HQ Screen** - Modified with DANCE button (replaces RAID)
- **Song Selection** - Memory card grid (matches existing Memories screen)
- **Gameplay** - Full rhythm game with character chibis

### Assets
- **Character Sprites** - Zephyr and Player chibis for gameplay
- **Stage Background** - Stage image for rhythm gameplay
- **Memory Assets** (already in game) - Zephyr portraits and icons for songs

---

## 🚀 Implementation Overview

### Key Changes
1. **HQ Screen**: Change RAID button → DANCE button (cyan theme)
2. **Song Selection**: Create memory card grid for songs
3. **Gameplay**: Build 5-lane rhythm game with chibis
4. **Zephyr Focus**: Start with 2 Zephyr songs

### Asset Reuse
- **Zephyr Memory Portraits** → Song cover art
- **Zephyr Memory Icons** → Song icon badges
- **Existing Audio Files** → 2 playable songs ("One Shot", "Edge of Limit")
- **Character Chibis** → Gameplay dancers

### Timeline
- **Sprint 1-2**: HQ button + navigation (2 weeks)
- **Sprint 3-4**: Song selection screen (2 weeks)
- **Sprint 5-6**: Core gameplay (2 weeks)
- **Sprint 7-8**: Visual polish (2 weeks)
- **Sprint 9-10**: Results & progression (2 weeks)

**Total**: 8-10 weeks for MVP

---

## 📖 Reading Order

**For Stakeholders**:
1. `RHYTHM_INTEGRATION_SUMMARY.md` - Executive overview
2. `assets/mockups/rhythm/index-integrated.html` - Visual mockups
3. `docs/RHYTHM_INTEGRATION_PLAN.md` (Sections 1-4) - Design details

**For Designers**:
1. `assets/mockups/rhythm/index-integrated.html` - All mockups
2. `assets/mockups/rhythm/INTEGRATION_MOCKUPS_README.md` - Design specs
3. `docs/RHYTHM_INTEGRATION_PLAN.md` (Section 6) - Asset requirements

**For Developers**:
1. `docs/RHYTHM_INTEGRATION_PLAN.md` - Complete plan
2. `docs/RHYTHM_MINIGAME_IMPLEMENTATION_GUIDE.md` - Code examples
3. `assets/mockups/rhythm/gameplay-integrated.html` - Gameplay preview

---

## 🎨 Design Highlights

### Maintains Game Aesthetics
- ✅ Light neon cyan/magenta color palette
- ✅ Memory card grid layout (same as Memories screen)
- ✅ Translucent panels with backdrop blur
- ✅ Consistent navigation patterns
- ✅ Same button styling and animations

### New Rhythm Features
- 🆕 5-lane note highway
- 🆕 Character chibi animations
- 🆕 Combo and judgment feedback
- 🆕 Song difficulty badges
- 🆕 Grade system (S/A/B/C/F)

---

## 🎮 Features

### Song Selection
- Memory card grid layout
- Filter by artist (Zephyr, Kai, N)
- Song covers using memory portraits
- Difficulty ratings (1-14 scale)
- High scores and grades display
- Collection progress tracking

### Gameplay
- 5-lane note highway with perspective
- Multiple note types (Tap, Hold, Slide, Multi, Fever)
- Keyboard controls (D, F, J, K, SPACE)
- Real-time combo counter
- Judgment feedback (PERFECT, GREAT, GOOD, MISS)
- Character animations synchronized to beat
- Stage background with dancing chibis

### Progression
- Unlock new songs with grades
- 4 difficulty levels per song
- Performance-based rewards
- Grade badges on song cards
- Leaderboards

---

## 📊 Content Status

### Ready Now
- ✅ 2 Zephyr songs with audio
- ✅ 10 Zephyr memory portraits (song covers)
- ✅ 10 Zephyr memory icons (song badges)
- ✅ 3 gameplay assets (chibis + stage)

### To Be Created
- ⏳ 8 chart files (2 songs × 4 difficulties)
- ⏳ TypeScript screen classes
- ⏳ CSS styling files
- ⏳ Results screen mockup

### Future Expansion
- 🔮 Kai's songs (assets ready)
- 🔮 N's songs (assets ready)
- 🔮 Player songs from player/ folder
- 🔮 Chart editor tool
- 🔮 Multiplayer mode

---

## 🔧 Technical Notes

### Architecture
- Modular screen-based design
- Integrates with existing GameState
- Reuses EventSystem for communication
- AudioManager handles music playback
- SaveManager persists progress

### Performance
- Object pooling for notes
- GPU-accelerated CSS transforms
- Canvas/WebGL rendering for highway
- Preloaded audio assets
- 60fps target

### Browser Support
- Chrome 90+
- Firefox 88+
- Safari 14+
- Modern mobile browsers

---

## ✅ Cleanup Status

**Removed (Superseded)**:
- ❌ Standalone design plan
- ❌ Standalone mockups (5 files)
- ❌ Original overview document
- ❌ Original deliverables doc

**Kept (Essential)**:
- ✅ Integration plan
- ✅ Integration summary
- ✅ Integrated mockups (3 files)
- ✅ Implementation guide
- ✅ Asset files (3 images)

---

## 🎯 Next Steps

1. **Review** mockups and plan
2. **Test** navigation in mockups
3. **Begin** HQ screen modification (1 hour task)
4. **Create** song selection screen (1 week)
5. **Prototype** gameplay (2 weeks)
6. **Integrate** assets and polish (3 weeks)
7. **Test** and iterate (2 weeks)

---

## 📞 Support

**Questions about design?**  
→ See `docs/RHYTHM_INTEGRATION_PLAN.md`

**Questions about implementation?**  
→ See `docs/RHYTHM_MINIGAME_IMPLEMENTATION_GUIDE.md`

**Questions about mockups?**  
→ See `assets/mockups/rhythm/INTEGRATION_MOCKUPS_README.md`

---

**Last Updated**: October 16, 2025  
**Status**: Planning Complete, Ready for Development ✅

