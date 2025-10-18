# Integrated Rhythm Minigame Mockups
## KpopDanceBattle - Dance Mode UI

**Created**: October 16, 2025  
**Version**: 2.0 (Integrated)  
**Status**: Ready for Implementation

---

## Overview

These mockups demonstrate how the rhythm minigame integrates seamlessly with the existing KpopDanceBattle game. They maintain the light neon UI aesthetic and use actual game assets from Zephyr's memory collection.

---

## Mockup Files

### 1. HQ Screen - Integrated (`hq-screen-integrated.html`)

**Purpose**: Shows the modified main menu with DANCE button replacing RAID

**Key Features**:
- Player info bar (top-left) with avatar, level, and action buttons
- Floating leaderboard showing "Dance Scores" instead of "Endless Raid"
- Zephyr character display (animated dancer emoji placeholder)
- **DANCE button** (cyan gradient) instead of RAID button
- Bottom navigation bar with 5 sections

**Visual Changes from Original**:
- Button text: "RAID" → "DANCE"
- Button color: Magenta gradient → Cyan gradient  
- Button icon: `flash_on` → `music_note`
- Leaderboard title: "Endless Raid" → "Dance Scores"

**How to View**:
```bash
open hq-screen-integrated.html
```

---

### 2. Song Selection - Integrated (`song-selection-integrated.html`)

**Purpose**: Memory card grid layout for browsing and selecting songs

**Key Features**:
- **Memory-style card grid**: Same visual layout as Memories screen
- **Filter tabs**: All | Zephyr | Kai | N (with portrait icons)
- **Collection stats**: Progress bar showing unlocked songs
- **Song cards** with:
  - Cover art (memory portrait placeholders)
  - Icon badge overlay (song icon)
  - Grade badge (S/A/B/C/F) for completed songs
  - Song title and artist
  - BPM and duration
  - 4 difficulty indicators (Easy/Normal/Hard/Expert with ratings)
  - High score display
  - Lock icon for unreleased songs

**Asset Mapping**:
- Card portraits: Zephyr's memory portraits (gradient placeholders in mockup)
- Icon badges: Zephyr's memory icons
- Background: HQ background image

**Songs Shown**:
1. **One Shot** (Zephyr)
   - BPM: 150, Duration: 3:00
   - Difficulties: 3/6/9/12
   - Best Score: 985,420 (S rank)
   - Status: Unlocked

2. **Edge of Limit** (Zephyr)
   - BPM: 175, Duration: 3:30
   - Difficulties: 4/7/10/13
   - Best Score: 1,124,567 (A rank)
   - Status: Unlocked

3. **??? (Locked)**
   - Unlock requirement: "Clear 'Edge of Limit' (Hard)"

4. **??? (Locked)**
   - Unlock requirement: "Complete all Expert songs"

**Interactions**:
- Click filter tabs to switch between artists
- Click song cards to open difficulty selection modal
- Animated progress bar on page load

**How to View**:
```bash
open song-selection-integrated.html
```

---

### 3. Gameplay - Integrated (`gameplay-integrated.html`)

**Purpose**: Rhythm game interface using actual game assets

**Key Features**:
- **Stage background**: `stage.png` fills upper 60% of screen
- **Character chibis**:
  - Zephyr (`zephyr_chibi.png`) - Left side, animated bounce
  - Player (`player_chibi.png`) - Right side, animated bounce
- **Top HUD**:
  - Pause button (left)
  - Song info (center): "One Shot • NORMAL • Zephyr • ♪ 150 BPM"
  - Score counter (right)
- **Combo display**: Large centered combo counter
- **Note highway**: 5-lane perspective view with approaching notes
  - Note types: Tap (♪), Hold (↓), Slide (→)
  - Color-coded: Cyan, Yellow, Magenta
- **Hit zones**: 5 lanes at bottom with key labels (D, F, J, K, SPACE)
- **Progress bar**: Gradient fill showing song progress
- **Judgment display**: PERFECT/GREAT/GOOD feedback

**Asset Usage**:
- `stage.png` - Background stage image
- `zephyr_chibi.png` - Zephyr character sprite (left)
- `player_chibi.png` - Player character sprite (right)

**Character Animations**:
- Vertical bounce: 0px → -15px (0.5s loop)
- Scale pulse: 1.0 → 1.03 (on beat)
- Alternating timing between characters

**Keyboard Controls** (working):
- **D** - Lane 1 (leftmost)
- **F** - Lane 2
- **J** - Lane 3
- **K** - Lane 4
- **SPACE** - Lane 5 (rightmost)

**Visual Feedback**:
- Hit zones light up cyan on key press
- Random judgment text appears on hit
- Combo counter animates with pulse effect
- Score increments continuously

**How to View**:
```bash
# Ensure assets are in same directory:
# - zephyr_chibi.png
# - player_chibi.png
# - stage.png

open gameplay-integrated.html
```

---

## Design Consistency

### Color Palette (Matching Existing Game)

```css
/* Primary Accents */
--neon-cyan: #00ffff;
--neon-magenta: #ff00ff;
--neon-yellow: #ffff00;
--neon-blue: #4169e1;

/* Backgrounds */
--bg-dark: #1a0033;
--bg-mid: #2d0a4e;
--bg-light: #4a0e78;

/* Gradients */
Cyan: linear-gradient(135deg, #00ffff, #48dbfb)
Magenta: linear-gradient(135deg, #ff00ff, #ff0080)
Multi: linear-gradient(90deg, #ff00ff, #00ffff)
```

### Typography

- **Headers**: 18-24px, bold, cyan (#00ffff)
- **Body**: 12-14px, regular, rgba(255, 255, 255, 0.7)
- **Stats**: 18-24px, bold, tabular numerals
- **Labels**: 11-12px, uppercase, rgba(255, 255, 255, 0.6)

### Card Structure (Memory Style)

All song cards follow the same visual pattern as memory cards:
- **Card container**: `rgba(0, 0, 0, 0.6)` background with blur
- **Portrait**: 3:4 aspect ratio, cover image
- **Icon badge**: Bottom-right, 40px circle, cyan border
- **Grade badge**: Top-right, 32px circle, colored gradient
- **Info section**: 12px padding, flex column with gaps
- **Hover effect**: translateY(-4px) with cyan glow shadow

### Button Styles

**DANCE Button** (cyan theme):
```css
background: linear-gradient(135deg, rgba(0, 255, 255, 0.95), rgba(72, 219, 251, 0.95));
border: 2px solid #00ffff;
box-shadow: 0 4px 20px rgba(0, 255, 255, 0.4);
```

**Hit Zones** (gameplay):
```css
border: 3px solid rgba(255, 255, 255, 0.5);
background: rgba(255, 255, 255, 0.1);
backdrop-filter: blur(5px);
```

**Active State**:
```css
background: rgba(0, 255, 255, 0.3);
border-color: #00ffff;
box-shadow: 0 0 30px rgba(0, 255, 255, 0.8);
```

---

## Asset Integration Guide

### From Existing Game Assets

**Zephyr Memory Portraits** (Song Covers):
```
assets/memories/
├── zephyr_memory_one_shot_portrait.png         → Song: "One Shot"
├── zephyr_memory_edge_of_limit_portrait.png    → Song: "Edge of Limit"
├── zephyr_memory_crystal_surge_portrait.png    → Future song
├── zephyr_memory_veil_of_quiet_portrait.png    → Future song
├── zephyr_memory_ice_sight_portrait.png        → Future song
├── zephyr_memory_wave_nexus_portrait.png       → Future song
├── zephyr_memory_precision_grip_portrait.png   → Future song
├── zephyr_memory_echo_slip_portrait.png        → Future song
├── zephyr_memory_shard_scope_portrait.png      → Future song
└── zephyr_memory_blue_vow_portrait.png         → Future song
```

**Zephyr Memory Icons** (Song Badges):
```
assets/memories/
├── zephyr_icon_one_shot.png         → Song: "One Shot"
├── zephyr_icon_edge_of_limit.png    → Song: "Edge of Limit"
├── zephyr_icon_crystal_surge.png    → Future song
└── ... (all other icons)
```

**Audio Files**:
```
assets/audio/songs/zephyr/
├── One Shot.mp3         → Currently available
└── Edge of Limit.mp3    → Currently available
```

**Gameplay Assets**:
```
assets/mockups/rhythm/
├── zephyr_chibi.png     → Character sprite (left)
├── player_chibi.png     → Character sprite (right)
└── stage.png            → Background stage
```

---

## Navigation Flow

### Full User Journey

```
1. Player opens game
   ↓
2. Lands on HQ Screen
   - Sees Zephyr character display
   - Sees DANCE button (cyan, centered)
   - Sees Dance Scores leaderboard
   ↓
3. Clicks DANCE button
   ↓
4. Navigates to Song Selection Screen
   - Grid of song cards (memory style)
   - Filter tabs at top (All | Zephyr | Kai | N)
   - Collection progress shown
   - 2 unlocked Zephyr songs visible
   ↓
5. Clicks a Song Card (e.g., "One Shot")
   ↓
6. Difficulty Selection Modal appears
   - 4 buttons: Easy, Normal, Hard, Expert
   - Shows note count and rating for each
   - Shows best scores if completed
   ↓
7. Selects difficulty (e.g., "Normal")
   ↓
8. Clicks START DANCE
   ↓
9. Gameplay Screen loads
   - Stage background appears
   - Zephyr and Player chibis animate
   - Music starts playing
   - Notes begin approaching
   - Player hits keys (D, F, J, K, SPACE)
   - Score and combo accumulate
   ↓
10. Song completes
   ↓
11. Results Screen displays
    - Grade (S/A/B/C/F)
    - Final score and stats
    - Rewards earned
    - Unlocks (if any)
   ↓
12. Player clicks "Return to Song Selection"
    ↓
13. Back to Song Selection (progress saved)
```

---

## Implementation Checklist

### Phase 1: HQ Screen Updates
- [ ] Modify HQScreen.ts
- [ ] Change button text: RAID → DANCE
- [ ] Update button class: `.raid-button` → `.dance-button`
- [ ] Change button colors to cyan gradient
- [ ] Update event emission: `raid-confirmation` → `dance-selection`
- [ ] Modify leaderboard title
- [ ] Test navigation flow

### Phase 2: Song Selection Screen
- [ ] Create DanceSelectionScreen.ts
- [ ] Copy MemoriesScreen.ts structure
- [ ] Load song data from JSON
- [ ] Render song cards with Zephyr assets
- [ ] Implement filter tabs
- [ ] Add collection stats display
- [ ] Create dance-selection.css (copy memories-screen.css)
- [ ] Test card interactions

### Phase 3: Asset Integration
- [ ] Copy zephyr_chibi.png to gameplay assets
- [ ] Copy player_chibi.png to gameplay assets
- [ ] Copy stage.png to gameplay assets
- [ ] Link memory portraits as song covers
- [ ] Link memory icons as song badges
- [ ] Verify all asset paths

### Phase 4: Gameplay Implementation
- [ ] Create DanceGameplayScreen.ts
- [ ] Implement RhythmRenderer with chibi positioning
- [ ] Load and animate character sprites
- [ ] Set up note highway rendering
- [ ] Integrate audio playback
- [ ] Add input detection
- [ ] Test keyboard controls

### Phase 5: Testing & Polish
- [ ] Test full navigation flow
- [ ] Verify all animations
- [ ] Check mobile responsiveness
- [ ] Validate asset loading
- [ ] Test keyboard controls
- [ ] Verify score saving

---

## Technical Notes

### Performance Considerations

- **Asset Preloading**: Load all images before gameplay starts
- **Character Animation**: Use CSS transforms (GPU-accelerated)
- **Note Rendering**: Object pooling for note sprites
- **Background**: Static image, no continuous animation
- **Blur Effects**: Use backdrop-filter sparingly

### Browser Compatibility

- Modern browsers (Chrome 90+, Firefox 88+, Safari 14+)
- CSS custom properties (variables)
- CSS backdrop-filter (for blur effects)
- CSS Grid and Flexbox
- Web Audio API (for precise timing)

### Responsive Design

**Desktop** (768px+):
- Full-width character sprites
- 600px note highway
- Larger combo counter

**Mobile** (< 768px):
- Scaled character sprites (70% height)
- Full-width note highway with padding
- Smaller combo counter
- Touch-friendly hit zones (larger tap area)

---

## File Structure

```
assets/mockups/rhythm/
├── INTEGRATION_MOCKUPS_README.md      ← This file
├── hq-screen-integrated.html          ← HQ with DANCE button
├── song-selection-integrated.html     ← Memory card grid layout
├── gameplay-integrated.html           ← Using chibi assets
├── zephyr_chibi.png                   ← Zephyr character sprite
├── player_chibi.png                   ← Player character sprite
└── stage.png                          ← Stage background

assets/memories/
├── zephyr_memory_*_portrait.png       ← Song cover images
└── zephyr_icon_*.png                  ← Song icon badges

assets/audio/songs/zephyr/
├── One Shot.mp3                       ← Song 1 audio
└── Edge of Limit.mp3                  ← Song 2 audio
```

---

## Next Steps

1. **Review Mockups**: Open all 3 HTML files in browser
2. **Test Interactions**: Try clicking buttons and pressing keys
3. **Verify Assets**: Ensure all 3 gameplay assets are present
4. **Plan Implementation**: Follow integration plan document
5. **Begin Development**: Start with HQ Screen modifications

---

## Related Documentation

- **Integration Plan**: `/docs/RHYTHM_INTEGRATION_PLAN.md`
- **Original Design Plan**: `/docs/RHYTHM_MINIGAME_PLAN.md`
- **Implementation Guide**: `/docs/RHYTHM_MINIGAME_IMPLEMENTATION_GUIDE.md`
- **Project Overview**: `/RHYTHM_MINIGAME_OVERVIEW.md`

---

## Questions & Feedback

### Design Decisions

**Q: Why use memory card grid instead of list view?**  
A: Memory card grid provides better visual browsing experience and maintains consistency with existing game UI. Players can see song covers at a glance, similar to browsing their memory collection.

**Q: Why replace RAID with DANCE entirely?**  
A: Clean transition from combat-focused to rhythm-focused gameplay. Maintains single primary action button on HQ screen for clear player intent.

**Q: Why use chibi sprites instead of full character renders?**  
A: Chibis are cuter, less visually demanding, and leave more screen space for note highway. They also match the playful tone of rhythm games.

**Q: Why 5 lanes instead of 4 or 6?**  
A: 5 lanes matches Project DIVA's design and provides good balance between complexity and playability. Maps naturally to D-F-J-K-SPACE key layout.

---

**Last Updated**: October 16, 2025  
**Version**: 2.0 (Integration)  
**Status**: Mockups Complete ✅

---

**End of Documentation**

*For questions or suggestions about these mockups, refer to the Integration Plan document.*

