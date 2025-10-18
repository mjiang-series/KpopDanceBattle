# Rhythm Minigame Integration Plan
## Merging Dance Gameplay with KpopDanceBattle

**Project**: KpopDanceBattle - Rhythm Mode Integration  
**Version**: 2.0  
**Date**: October 16, 2025  
**Status**: Integration Planning Phase

---

## 1. Executive Summary

This document outlines the integration of the Hatsune Miku-style rhythm minigame into the existing KpopDanceBattle game structure. The integration maintains the game's existing light neon UI aesthetic and navigation patterns while replacing combat-focused features with rhythm gameplay.

### Key Changes from Original Plan

- **"RAID" → "DANCE"**: HQ screen button now launches rhythm mode instead of combat
- **Song Selection UI**: Uses memory card grid layout (not dropdown) for visual song browsing
- **Focus on Zephyr**: Initial implementation features only Zephyr's music and assets
- **Integrated Assets**: Uses existing character chibis and stage backgrounds
- **Consistent Theme**: Maintains light neon cyan/magenta aesthetic throughout

---

## 2. Navigation Flow Integration

### 2.1 Updated Screen Flow

```
HQ Screen (main menu)
    ↓
[DANCE Button] → Song Selection Screen (memory card grid)
    ↓
Select Song Card → Difficulty Selection Modal
    ↓
[START Button] → Gameplay Screen (rhythm game)
    ↓
Complete Song → Results Screen
    ↓
[Return] → Song Selection or HQ
```

### 2.2 HQ Screen Changes

**File**: `src/ui/HQScreen.ts`

**Changes Required**:
1. Replace "RAID" button with "DANCE" button
2. Update button action to navigate to `dance-selection` screen
3. Keep all other UI elements (player info, leaderboard, partner display)
4. Update leaderboard to show "Dance Scores" instead of "Endless Raid"

**HTML Changes**:
```html
<!-- Replace this: -->
<button class="raid-button" data-action="raid">
  <span class="material-icons-outlined">flash_on</span>
  <span>RAID</span>
</button>

<!-- With this: -->
<button class="dance-button" data-action="dance">
  <span class="material-icons-outlined">music_note</span>
  <span>DANCE</span>
</button>
```

**EventListener Changes**:
```typescript
// Replace raid button handler
const danceButton = this.element.querySelector('[data-action="dance"]');
if (danceButton) {
  danceButton.addEventListener('click', () => {
    console.log('[HQScreen] DANCE button clicked - launching Song Selection');
    this.eventSystem.emit('ui:show_screen', { screenId: 'dance-selection' });
  });
}
```

**CSS Changes** (`src/styles/hq-screen.css`):
```css
/* Rename .raid-button to .dance-button */
.dance-button {
  /* Keep same styling as raid-button */
  position: fixed;
  bottom: calc(72px + 16px);
  left: 50%;
  transform: translateX(-50%);
  /* ... same styles ... */
  background: linear-gradient(135deg, rgba(0, 255, 255, 0.95), rgba(72, 219, 251, 0.95));
}
```

---

## 3. Song Selection Screen (Memory Card Style)

### 3.1 Design Concept

Uses the **same visual layout as MemoriesScreen** but adapted for songs instead of abilities.

**File**: `src/ui/DanceSelectionScreen.ts` (NEW)

### 3.2 Screen Structure

```
┌─────────────────────────────────────────┐
│ ← Back        DANCE          [Filter]   │  ← Header
├─────────────────────────────────────────┤
│ [Filter Tabs: All | Zephyr | Kai | N]  │  ← Filters (Fixed)
├─────────────────────────────────────────┤
│ Songs: 2 / 15                           │  ← Stats (Fixed)
│ ████████░░░░░░░░░░ 13%                  │
├─────────────────────────────────────────┤
│ ┌──────┐  ┌──────┐  ┌──────┐           │
│ │ Song │  │ Song │  │ Song │           │  ← Scrollable Grid
│ │Card 1│  │Card 2│  │Card 3│           │
│ └──────┘  └──────┘  └──────┘           │
│ ┌──────┐  ┌──────┐  ┌──────┐           │
│ │ 🔒   │  │ 🔒   │  │ 🔒   │           │
│ │Locked│  │Locked│  │Locked│           │
│ └──────┘  └──────┘  └──────┘           │
└─────────────────────────────────────────┘
```

### 3.3 Song Card Design

**Visual Elements**:
- **Card Portrait**: Song cover art (use memory portrait assets)
  - Zephyr's memory portraits as placeholders
  - `zephyr_memory_one_shot_portrait.png` for "One Shot"
  - `zephyr_memory_edge_of_limit_portrait.png` for "Edge of Limit"
- **Icon Badge**: Song icon overlay (bottom-right)
  - `zephyr_icon_one_shot.png`
  - `zephyr_icon_edge_of_limit.png`
- **Card Info**:
  - Song title
  - Artist name (Zephyr)
  - BPM and duration
  - Best grade (S/A/B/C/F)
  - High score
- **Difficulty Indicators**: Row of 4 badges (Easy/Normal/Hard/Expert)
  - Color-coded: Green, Yellow, Orange, Red
  - Shows rating number (1-12 scale)

### 3.4 Implementation

```typescript
// src/ui/DanceSelectionScreen.ts

import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { ScreenHeaderConfig } from './components/ScreenHeader';

interface Song {
  id: string;
  title: string;
  artist: string;
  artistId: 'zephyr' | 'kai' | 'n';
  bpm: number;
  duration: number; // seconds
  audioFile: string;
  coverArt: string; // portrait path
  iconPath: string; // icon badge path
  difficulties: {
    easy: { noteCount: number; rating: number; };
    normal: { noteCount: number; rating: number; };
    hard: { noteCount: number; rating: number; };
    expert: { noteCount: number; rating: number; };
  };
  unlocked: boolean;
  unlockRequirement?: string;
}

export class DanceSelectionScreen extends UnifiedBaseScreen {
  private currentFilter: 'all' | 'zephyr' | 'kai' | 'n' = 'zephyr'; // Default to Zephyr
  private songs: Song[] = [];

  constructor(
    id: string,
    eventSystem: EventSystem,
    gameState: GameStateManager
  ) {
    super(id, eventSystem, gameState);
    this.loadSongs();
  }

  protected showBottomNav(): boolean {
    return false; // Use back button navigation
  }

  getScreenHeaderConfig(): ScreenHeaderConfig {
    return {
      leftContent: {
        type: 'back',
        action: () => {
          this.eventSystem.emit('ui:show_screen', { screenId: 'hq' });
        }
      },
      centerContent: {
        type: 'text',
        text: 'Dance Mode'
      },
      rightContent: null
    };
  }

  private loadSongs(): void {
    // Load Zephyr's songs
    this.songs = [
      {
        id: 'zephyr_one_shot',
        title: 'One Shot',
        artist: 'Zephyr',
        artistId: 'zephyr',
        bpm: 150,
        duration: 180, // 3:00
        audioFile: './audio/songs/zephyr/One Shot.mp3',
        coverArt: './memories/zephyr_memory_one_shot_portrait.png',
        iconPath: './memories/zephyr_icon_one_shot.png',
        difficulties: {
          easy: { noteCount: 150, rating: 3 },
          normal: { noteCount: 300, rating: 6 },
          hard: { noteCount: 500, rating: 9 },
          expert: { noteCount: 800, rating: 12 }
        },
        unlocked: true
      },
      {
        id: 'zephyr_edge_of_limit',
        title: 'Edge of Limit',
        artist: 'Zephyr',
        artistId: 'zephyr',
        bpm: 175,
        duration: 210, // 3:30
        audioFile: './audio/songs/zephyr/Edge of Limit.mp3',
        coverArt: './memories/zephyr_memory_edge_of_limit_portrait.png',
        iconPath: './memories/zephyr_icon_edge_of_limit.png',
        difficulties: {
          easy: { noteCount: 180, rating: 4 },
          normal: { noteCount: 350, rating: 7 },
          hard: { noteCount: 550, rating: 10 },
          expert: { noteCount: 900, rating: 13 }
        },
        unlocked: true
      }
    ];
  }

  protected createContent(): string {
    const state = this.gameState.getState();
    const danceRecords = state.player?.danceRecords || {};
    
    // Filter songs
    let displaySongs = this.songs;
    if (this.currentFilter !== 'all') {
      displaySongs = this.songs.filter(s => s.artistId === this.currentFilter);
    }
    
    return `
      <!-- Background -->
      <div class="dance-selection-background"></div>
      
      <!-- Fixed Header Container -->
      <div class="dance-header-container">
        <!-- Filter Tabs -->
        <div class="dance-filter-tabs">
          ${this.renderFilterTab('all', 'All')}
          ${this.renderFilterTab('zephyr', 'Zephyr', 'zephyr')}
          ${this.renderFilterTab('kai', 'Kai', 'kai')}
          ${this.renderFilterTab('n', 'N', 'n')}
        </div>
        
        <!-- Collection Stats -->
        <div class="dance-collection-stats">
          ${this.renderCollectionStats(danceRecords)}
        </div>
      </div>
      
      <!-- Scrollable Content -->
      <div class="dance-selection-screen">
        <!-- Songs Grid -->
        <div class="songs-grid">
          ${displaySongs.map(song => this.renderSongCard(song, danceRecords)).join('')}
        </div>
      </div>
    `;
  }

  private renderFilterTab(filterId: 'all' | 'zephyr' | 'kai' | 'n', label: string, partnerId?: string): string {
    const isActive = this.currentFilter === filterId;
    const activeClass = isActive ? 'dance-filter-tab-active' : '';
    
    let profileImage = '';
    if (partnerId) {
      profileImage = `<img src="./characters/${partnerId}_profile_headshot.png" alt="${label}" class="filter-tab-portrait" />`;
    }
    
    return `
      <button class="dance-filter-tab ${activeClass}" data-filter="${filterId}">
        ${profileImage}
        <span class="filter-label">${label}</span>
      </button>
    `;
  }

  private renderCollectionStats(danceRecords: any): string {
    const unlockedCount = this.songs.filter(s => s.unlocked).length;
    const totalCount = this.songs.length;
    const percentage = totalCount > 0 ? Math.floor((unlockedCount / totalCount) * 100) : 0;
    
    return `
      <div class="collection-stat-item">
        <span class="stat-label">Songs Unlocked</span>
        <span class="stat-value">${unlockedCount} / ${totalCount}</span>
        <div class="stat-progress-bar">
          <div class="stat-progress-fill" style="width: ${percentage}%"></div>
        </div>
      </div>
    `;
  }

  private renderSongCard(song: Song, danceRecords: any): string {
    const isUnlocked = song.unlocked;
    const lockedClass = isUnlocked ? 'song-card-unlocked' : 'song-card-locked';
    
    // Get best grade and score
    const songRecord = danceRecords[song.id] || {};
    const bestGrade = songRecord.bestGrade || 'F';
    const bestScore = songRecord.bestScore || 0;
    
    // Icon badge
    let iconBadge = '';
    if (isUnlocked && song.iconPath) {
      iconBadge = `<div class="song-icon-badge"><img src="${song.iconPath}" alt="${song.title}" /></div>`;
    }
    
    // Hero content
    let heroContent = '<div class="song-locked-icon"><span class="material-icons">lock</span></div>';
    if (isUnlocked) {
      heroContent = `<img src="${song.coverArt}" alt="${song.title}" />`;
    }
    
    // Format duration
    const minutes = Math.floor(song.duration / 60);
    const seconds = song.duration % 60;
    const durationText = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    return `
      <div class="song-card ${lockedClass}" data-song-id="${song.id}">
        <div class="song-card-portrait">
          ${heroContent}
          ${iconBadge}
          ${isUnlocked && bestGrade !== 'F' ? `<div class="song-grade-badge grade-${bestGrade}">${bestGrade}</div>` : ''}
        </div>
        <div class="song-card-info">
          <div class="song-card-title">${isUnlocked ? song.title : '???'}</div>
          <div class="song-card-artist">${song.artist}</div>
          ${isUnlocked ? `
            <div class="song-card-meta">
              <span>♪ ${song.bpm} BPM</span>
              <span>⏱ ${durationText}</span>
            </div>
            <div class="song-difficulty-indicators">
              <div class="diff-badge diff-easy">${song.difficulties.easy.rating}</div>
              <div class="diff-badge diff-normal">${song.difficulties.normal.rating}</div>
              <div class="diff-badge diff-hard">${song.difficulties.hard.rating}</div>
              <div class="diff-badge diff-expert">${song.difficulties.expert.rating}</div>
            </div>
            ${bestScore > 0 ? `
              <div class="song-high-score">
                <span class="high-score-label">Best:</span>
                <span class="high-score-value">${bestScore.toLocaleString()}</span>
              </div>
            ` : ''}
          ` : '<div class="song-locked-text">Locked</div>'}
        </div>
      </div>
    `;
  }

  setupEventListeners(): void {
    super.setupEventListeners();
    
    // Filter tabs
    const filterTabs = this.element.querySelectorAll('.dance-filter-tab');
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const filter = tab.getAttribute('data-filter') as 'all' | 'zephyr' | 'kai' | 'n';
        if (filter && filter !== this.currentFilter) {
          this.currentFilter = filter;
          this.refresh();
        }
      });
    });
    
    // Song cards
    const songCards = this.element.querySelectorAll('.song-card-unlocked');
    songCards.forEach(card => {
      card.addEventListener('click', () => {
        const songId = card.getAttribute('data-song-id');
        if (songId) {
          this.openDifficultySelection(songId);
        }
      });
    });
  }

  private openDifficultySelection(songId: string): void {
    const song = this.songs.find(s => s.id === songId);
    if (!song) return;
    
    console.log('[DanceSelection] Opening difficulty selection for:', song.title);
    this.eventSystem.emit('dance:show_difficulty_modal', { song });
  }

  private refresh(): void {
    const contentContainer = this.element.querySelector('.screen-content');
    if (contentContainer) {
      contentContainer.innerHTML = this.createContent();
      this.setupEventListeners();
    }
  }
}
```

---

## 4. Difficulty Selection Modal

### 4.1 Modal Design

A centered modal that appears when clicking a song card.

**Structure**:
```
┌────────────────────────────────┐
│   One Shot                     │
│   Zephyr • ♪ 150 BPM • 3:00   │
│                                │
│   ┌──────────────────────┐    │
│   │  EASY    ★★★         │    │
│   │  150 notes           │    │
│   └──────────────────────┘    │
│                                │
│   ┌──────────────────────┐    │
│   │  NORMAL  ★★★★★★      │    │
│   │  300 notes           │    │
│   └──────────────────────┘    │
│                                │
│   ┌──────────────────────┐    │
│   │  HARD    ★★★★★★★★★   │    │
│   │  500 notes           │    │
│   └──────────────────────┘    │
│                                │
│   ┌──────────────────────┐    │
│   │  EXPERT  ★★★★★★★★★★★★│    │
│   │  800 notes           │    │
│   └──────────────────────┘    │
│                                │
│        [START DANCE]           │
└────────────────────────────────┘
```

**File**: `src/ui/components/DifficultySelectionModal.ts` (NEW)

---

## 5. Gameplay Screen Integration

### 5.1 Visual Assets

**Character Positioning**:
```
Stage Background (stage.png)
    ↓
Zephyr (zephyr_chibi.png) - Center-left, animated
    +
Player (player_chibi.png) - Center-right, animated
    ↓
Note Highway (5 lanes) - Bottom third of screen
```

### 5.2 Layout Structure

```
┌─────────────────────────────────────────┐
│ ⏸  One Shot • NORMAL    Score: 458,920 │ ← HUD (top)
├─────────────────────────────────────────┤
│                                         │
│        [Stage Background]               │
│                                         │
│   🎤 Zephyr          Player 💃         │ ← Characters (mid)
│                                         │
│      COMBO: 127                         │ ← Combo display
│                                         │
├─────────────────────────────────────────┤
│     ↓  ♪  ↓  ♪  ★                      │ ← Notes (approaching)
│     │  │  │  │  │                      │
│ ────┼──┼──┼──┼──┼──────────────────    │ ← Note highway
│     D  F  J  K SPACE                    │ ← Hit zones
└─────────────────────────────────────────┘
```

### 5.3 Asset Specifications

**Files to Use**:
- `assets/mockups/rhythm/zephyr_chibi.png` - Zephyr character sprite
- `assets/mockups/rhythm/player_chibi.png` - Player character sprite  
- `assets/mockups/rhythm/stage.png` - Background stage image

**Character Animation**:
- Scale pulse: 1.0 → 1.05 → 1.0 (500ms, on beat)
- Vertical bounce: 0px → -10px → 0px (250ms, on note hit)
- Rotation: -3deg → 0deg → 3deg (1s loop)

**Implementation**:
```typescript
// src/rhythm/visual/RhythmRenderer.ts

class RhythmRenderer {
  private stageImg: HTMLImageElement;
  private zephyrImg: HTMLImageElement;
  private playerImg: HTMLImageElement;
  
  async loadAssets(): Promise<void> {
    this.stageImg = await this.loadImage('./mockups/rhythm/stage.png');
    this.zephyrImg = await this.loadImage('./mockups/rhythm/zephyr_chibi.png');
    this.playerImg = await this.loadImage('./mockups/rhythm/player_chibi.png');
  }
  
  renderCharacters(ctx: CanvasRenderingContext2D, beatProgress: number): void {
    // Draw stage background
    ctx.drawImage(this.stageImg, 0, 0, canvas.width, canvas.height * 0.7);
    
    // Animate characters on beat
    const scale = 1.0 + Math.sin(beatProgress * Math.PI) * 0.05;
    const bounce = Math.sin(beatProgress * Math.PI * 2) * 10;
    
    // Draw Zephyr (left)
    const zephyrX = canvas.width * 0.3;
    const zephyrY = canvas.height * 0.4 - bounce;
    this.drawScaledImage(ctx, this.zephyrImg, zephyrX, zephyrY, scale);
    
    // Draw Player (right)
    const playerX = canvas.width * 0.7;
    const playerY = canvas.height * 0.4 - bounce;
    this.drawScaledImage(ctx, this.playerImg, playerX, playerY, scale);
  }
}
```

---

## 6. CSS Theme Integration

### 6.1 Color Palette (Match Existing Game)

```css
/* src/styles/dance-selection.css */

:root {
  /* Use existing theme variables */
  --dance-cyan: var(--neon-cyan, #00ffff);
  --dance-magenta: var(--neon-magenta, #ff00ff);
  --dance-yellow: var(--neon-yellow, #ffff00);
  --dance-blue: var(--neon-blue, #4169e1);
}

/* Copy memories-screen.css structure */
#dance-selection {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  padding-bottom: 0 !important;
}

.dance-selection-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: url('/backgrounds/hq_background.webp');
  background-size: cover;
  background-position: center;
  z-index: 1;
}

/* Song cards use same styling as memory cards */
.song-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.2s ease;
}

.song-card-unlocked {
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(10px);
  border-color: rgba(79, 209, 197, 0.3);
  cursor: pointer;
}

.song-card-unlocked:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(79, 209, 197, 0.4);
  border-color: rgba(79, 209, 197, 0.6);
}

/* Grade badges */
.song-grade-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}

.grade-S {
  background: linear-gradient(135deg, #FFD700, #FFA500);
  color: #000;
  box-shadow: 0 0 20px rgba(255, 215, 0, 0.8);
}

.grade-A {
  background: linear-gradient(135deg, #00ffff, #0080ff);
  color: #fff;
}

.grade-B {
  background: linear-gradient(135deg, #00ff00, #00cc00);
  color: #000;
}

/* Difficulty badges */
.diff-badge {
  flex: 1;
  padding: 4px;
  text-align: center;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
}

.diff-easy {
  background: rgba(0, 255, 0, 0.2);
  border: 1px solid #00ff00;
  color: #00ff00;
}

.diff-normal {
  background: rgba(255, 255, 0, 0.2);
  border: 1px solid #ffff00;
  color: #ffff00;
}

.diff-hard {
  background: rgba(255, 128, 0, 0.2);
  border: 1px solid #ff8000;
  color: #ff8000;
}

.diff-expert {
  background: rgba(255, 0, 0, 0.2);
  border: 1px solid #ff0000;
  color: #ff0000;
}
```

---

## 7. Data Structure Integration

### 7.1 Player State Extensions

**File**: `src/models/Player.ts`

Add dance-related properties:

```typescript
interface Player {
  // ... existing properties ...
  
  // Dance Mode Data
  danceRecords?: {
    [songId: string]: {
      bestScore: number;
      bestGrade: 'S' | 'A' | 'B' | 'C' | 'F';
      bestAccuracy: number;
      bestCombo: number;
      timesPlayed: number;
      difficultiesCleared: {
        easy?: boolean;
        normal?: boolean;
        hard?: boolean;
        expert?: boolean;
      };
    };
  };
  
  unlockedSongs?: string[]; // Array of unlocked song IDs
}
```

### 7.2 Song Data File

**File**: `src/data/dance-songs.json` (NEW)

```json
{
  "songs": [
    {
      "id": "zephyr_one_shot",
      "title": "One Shot",
      "artist": "Zephyr",
      "artistId": "zephyr",
      "bpm": 150,
      "duration": 180,
      "audioFile": "./audio/songs/zephyr/One Shot.mp3",
      "coverArt": "./memories/zephyr_memory_one_shot_portrait.png",
      "iconPath": "./memories/zephyr_icon_one_shot.png",
      "difficulties": {
        "easy": {
          "noteCount": 150,
          "rating": 3,
          "chartFile": "./data/rhythm-charts/zephyr_one_shot_easy.json"
        },
        "normal": {
          "noteCount": 300,
          "rating": 6,
          "chartFile": "./data/rhythm-charts/zephyr_one_shot_normal.json"
        },
        "hard": {
          "noteCount": 500,
          "rating": 9,
          "chartFile": "./data/rhythm-charts/zephyr_one_shot_hard.json"
        },
        "expert": {
          "noteCount": 800,
          "rating": 12,
          "chartFile": "./data/rhythm-charts/zephyr_one_shot_expert.json"
        }
      },
      "unlockRequirement": {
        "type": "default",
        "description": "Available from start"
      }
    },
    {
      "id": "zephyr_edge_of_limit",
      "title": "Edge of Limit",
      "artist": "Zephyr",
      "artistId": "zephyr",
      "bpm": 175,
      "duration": 210,
      "audioFile": "./audio/songs/zephyr/Edge of Limit.mp3",
      "coverArt": "./memories/zephyr_memory_edge_of_limit_portrait.png",
      "iconPath": "./memories/zephyr_icon_edge_of_limit.png",
      "difficulties": {
        "easy": {
          "noteCount": 180,
          "rating": 4,
          "chartFile": "./data/rhythm-charts/zephyr_edge_of_limit_easy.json"
        },
        "normal": {
          "noteCount": 350,
          "rating": 7,
          "chartFile": "./data/rhythm-charts/zephyr_edge_of_limit_normal.json"
        },
        "hard": {
          "noteCount": 550,
          "rating": 10,
          "chartFile": "./data/rhythm-charts/zephyr_edge_of_limit_hard.json"
        },
        "expert": {
          "noteCount": 900,
          "rating": 13,
          "chartFile": "./data/rhythm-charts/zephyr_edge_of_limit_expert.json"
        }
      },
      "unlockRequirement": {
        "type": "grade",
        "songId": "zephyr_one_shot",
        "difficulty": "normal",
        "minGrade": "B",
        "description": "Clear 'One Shot' (Normal) with B or better"
      }
    }
  ]
}
```

---

## 8. Integration Checklist

### Phase 1: HQ Screen Modifications
- [ ] Update HQScreen.ts button from RAID to DANCE
- [ ] Change button icon from `flash_on` to `music_note`
- [ ] Update event emission to `dance-selection` screen
- [ ] Modify CSS class from `.raid-button` to `.dance-button`
- [ ] Update button gradient colors to cyan theme
- [ ] Change leaderboard header to "Dance Scores"

### Phase 2: Song Selection Screen
- [ ] Create `DanceSelectionScreen.ts` class
- [ ] Copy MemoriesScreen layout structure
- [ ] Create `dance-songs.json` data file
- [ ] Add Zephyr's 2 songs to data
- [ ] Implement song card rendering with memory assets
- [ ] Create `dance-selection.css` (copy memories-screen.css)
- [ ] Register screen in UIManager
- [ ] Add navigation from HQ → Dance Selection

### Phase 3: Difficulty Modal
- [ ] Create `DifficultySelectionModal.ts` component
- [ ] Design modal UI with 4 difficulty buttons
- [ ] Add difficulty metadata display
- [ ] Implement selection confirmation
- [ ] Connect to gameplay launch

### Phase 4: Gameplay Screen
- [ ] Create `DanceGameplayScreen.ts`
- [ ] Implement RhythmRenderer with chibi assets
- [ ] Load and position zephyr_chibi.png
- [ ] Load and position player_chibi.png
- [ ] Load and display stage.png background
- [ ] Add character beat animations
- [ ] Integrate note highway rendering

### Phase 5: Results Screen
- [ ] Create `DanceResultsScreen.ts`
- [ ] Adapt RaidConfirmation results styling
- [ ] Show grade, score, accuracy, combo
- [ ] Display rewards earned
- [ ] Save results to player.danceRecords
- [ ] Unlock check for next song
- [ ] Navigation back to Song Selection

### Phase 6: Data & State
- [ ] Extend Player interface with danceRecords
- [ ] Create dance-songs.json
- [ ] Update GameState to save dance progress
- [ ] Implement unlock system logic

---

## 9. File Structure

```
src/
├── ui/
│   ├── DanceSelectionScreen.ts         ← NEW (based on MemoriesScreen)
│   ├── DanceGameplayScreen.ts          ← NEW (rhythm game UI)
│   ├── DanceResultsScreen.ts           ← NEW (results display)
│   ├── HQScreen.ts                     ← MODIFY (RAID → DANCE button)
│   └── components/
│       └── DifficultySelectionModal.ts ← NEW
├── rhythm/                              ← NEW directory
│   ├── core/
│   │   ├── RhythmGameManager.ts
│   │   ├── NoteChart.ts
│   │   └── ScoringSystem.ts
│   ├── audio/
│   │   └── RhythmAudioEngine.ts
│   ├── input/
│   │   └── RhythmInputHandler.ts
│   └── visual/
│       └── RhythmRenderer.ts
├── data/
│   ├── dance-songs.json                ← NEW
│   └── rhythm-charts/                  ← NEW directory
│       ├── zephyr_one_shot_easy.json
│       ├── zephyr_one_shot_normal.json
│       ├── zephyr_edge_of_limit_easy.json
│       └── zephyr_edge_of_limit_normal.json
├── models/
│   └── Player.ts                       ← MODIFY (add danceRecords)
└── styles/
    ├── hq-screen.css                   ← MODIFY (.raid → .dance)
    ├── dance-selection.css             ← NEW (copy memories-screen.css)
    ├── dance-gameplay.css              ← NEW
    └── dance-results.css               ← NEW

assets/
├── mockups/
│   └── rhythm/
│       ├── zephyr_chibi.png           ← USE IN GAMEPLAY
│       ├── player_chibi.png           ← USE IN GAMEPLAY
│       └── stage.png                  ← USE IN GAMEPLAY
├── memories/
│   ├── zephyr_memory_one_shot_portrait.png        ← USE AS SONG COVER
│   ├── zephyr_memory_edge_of_limit_portrait.png   ← USE AS SONG COVER
│   ├── zephyr_icon_one_shot.png                   ← USE AS SONG ICON
│   └── zephyr_icon_edge_of_limit.png              ← USE AS SONG ICON
└── audio/
    └── songs/
        └── zephyr/
            ├── One Shot.mp3           ← USE FOR GAMEPLAY
            └── Edge of Limit.mp3      ← USE FOR GAMEPLAY
```

---

## 10. Visual Mockup Updates

### 10.1 HQ Screen Mockup

**Changes to Existing Mockup**:
```html
<!-- Update button text and icon -->
<button class="dance-button" data-action="dance">
  <span class="material-icons-outlined">music_note</span>
  <span>DANCE</span>
</button>

<!-- Update leaderboard header -->
<div class="leaderboard-header">
  <span class="material-icons">emoji_events</span>
  <span>Dance Scores</span>
</div>
```

### 10.2 Song Selection Mockup Integration

**Create**: `assets/mockups/rhythm/dance-selection-integrated.html`

Uses the memory grid layout but with song cards showing:
- Zephyr's memory portraits as covers
- Song title and artist
- BPM and duration
- Difficulty rating badges
- High scores and grades
- Lock icon for unreleased songs

---

## 11. Implementation Priority

### Sprint 1 (Week 1-2): Navigation & UI Shell
1. Modify HQScreen button
2. Create DanceSelectionScreen with mock data
3. Style song cards using memory CSS
4. Implement filter tabs
5. Add basic navigation flow

### Sprint 2 (Week 3-4): Core Gameplay
1. Implement RhythmGameManager
2. Create note chart system
3. Add audio engine integration
4. Build input handler
5. Render note highway

### Sprint 3 (Week 5-6): Visual Integration
1. Integrate chibi character sprites
2. Add stage background
3. Implement character animations
4. Add particle effects
5. Polish hit feedback

### Sprint 4 (Week 7-8): Scoring & Progression
1. Build scoring system
2. Create results screen
3. Save dance records to player state
4. Implement unlock system
5. Add rewards

---

## 12. Success Criteria

### Functional Requirements
- ✅ HQ screen DANCE button navigates to song selection
- ✅ Song selection displays 2 Zephyr songs with memory card styling
- ✅ Clicking song opens difficulty modal
- ✅ Selecting difficulty launches gameplay
- ✅ Gameplay uses zephyr_chibi, player_chibi, and stage assets
- ✅ Notes spawn and approach in sync with music
- ✅ Input detection works on keyboard (D, F, Space, J, K)
- ✅ Scoring calculates correctly
- ✅ Results screen shows grade and unlocks
- ✅ Progress saves to player state

### Visual Consistency
- ✅ Maintains light neon cyan/magenta theme
- ✅ Uses same card grid layout as Memories screen
- ✅ Character portraits match existing asset style
- ✅ Buttons follow existing design patterns
- ✅ Animations use existing CSS transitions
- ✅ Mobile responsive matches existing screens

---

## 13. Future Expansions

### Phase 2 Content (After MVP)
- Add Kai's songs (using kai memory assets)
- Add N's songs (using n memory assets)
- Create more charts (currently 2 songs × 4 difficulties = 8 charts)
- Add player songs from player/ folder

### Phase 3 Features
- Multiplayer/Co-op rhythm mode
- Custom chart editor
- Weekly challenges
- Leaderboards per song
- Replay system
- Photo mode during gameplay

---

## 14. Asset Mapping Reference

### Zephyr Song Assets

**Song 1: "One Shot"**
- Audio: `assets/audio/songs/zephyr/One Shot.mp3`
- Cover: `assets/memories/zephyr_memory_one_shot_portrait.png`
- Icon: `assets/memories/zephyr_icon_one_shot.png`
- Cinematic: `assets/memories/zephyr_memory_one_shot_cinematic.mp4` (optional)

**Song 2: "Edge of Limit"**
- Audio: `assets/audio/songs/zephyr/Edge of Limit.mp3`
- Cover: `assets/memories/zephyr_memory_edge_of_limit_portrait.png`
- Icon: `assets/memories/zephyr_icon_edge_of_limit.png`
- Cinematic: `assets/memories/zephyr_memory_edge_of_limit_cinematic.mp4` (optional)

### Gameplay Character Assets

- **Zephyr Character**: `assets/mockups/rhythm/zephyr_chibi.png`
- **Player Character**: `assets/mockups/rhythm/player_chibi.png`
- **Stage Background**: `assets/mockups/rhythm/stage.png`

### Fallback Memory Assets (for additional songs)

All of Zephyr's memory portraits can serve as song covers:
- `zephyr_memory_crystal_surge_portrait.png`
- `zephyr_memory_veil_of_quiet_portrait.png`
- `zephyr_memory_ice_sight_portrait.png`
- `zephyr_memory_wave_nexus_portrait.png`
- `zephyr_memory_precision_grip_portrait.png`
- `zephyr_memory_echo_slip_portrait.png`
- `zephyr_memory_shard_scope_portrait.png`
- `zephyr_memory_blue_vow_portrait.png`

All with corresponding icon files:
- `zephyr_icon_crystal_surge.png`
- `zephyr_icon_veil_of_quiet.png`
- etc.

---

## 15. Quick Start Guide

### For Developers

1. **Modify HQ Screen**
   ```bash
   # Edit HQScreen.ts
   # Change RAID button to DANCE
   # Update event emission
   ```

2. **Create Song Selection Screen**
   ```bash
   # Copy MemoriesScreen.ts → DanceSelectionScreen.ts
   # Replace ability data with song data
   # Update card rendering logic
   ```

3. **Add CSS Styling**
   ```bash
   # Copy memories-screen.css → dance-selection.css
   # Update class names (memory → song)
   # Keep same visual structure
   ```

4. **Register New Screen**
   ```typescript
   // In UIManager or main.ts
   const danceSelection = new DanceSelectionScreen(
     'dance-selection',
     eventSystem,
     gameState
   );
   ```

5. **Test Navigation Flow**
   ```
   HQ → Click DANCE → Song Selection → Click Song → Difficulty Modal
   ```

---

## 16. Questions & Decisions

### Open Questions
1. Should we show video cinematics on song cards (like memories)?
   - **Decision**: Yes, use cinematic MP4s if available for visual impact
2. Unlock progression - linear or branching?
   - **Decision**: Linear (Easy → Normal → Hard → Expert per song)
3. Rewards for dance mode - same as raid rewards?
   - **Decision**: Similar but dance-themed (rhythm crystals, beat badges)

### Design Decisions Made
- ✅ Use memory card grid layout (not list or carousel)
- ✅ Focus on Zephyr only for MVP (expand later)
- ✅ Reuse existing memory portraits as song covers
- ✅ 5-lane highway (matches mockup design)
- ✅ Use chibi sprites for characters (cute aesthetic)
- ✅ Keep light neon theme (cyan/magenta palette)

---

## 17. Risk Mitigation

### Technical Risks
- **Audio Sync Issues**: Use Web Audio API for precise timing
- **Performance on Mobile**: Optimize rendering with object pooling
- **Touch Input Lag**: Implement input buffering system
- **Chart Difficulty**: Start with easier charts, playtest extensively

### Content Risks
- **Limited Songs**: Start with 2, expand incrementally
- **Chart Creation Time**: Build chart editor tool to speed up
- **Asset Consistency**: Use existing memory portraits maintain visual cohesion

---

**End of Integration Plan**

*This plan prioritizes maintaining the existing game's look and feel while seamlessly integrating rhythm gameplay. All UI patterns, navigation flows, and visual styling remain consistent with the current KpopDanceBattle aesthetic.*

---

**Next Steps**:
1. Review this integration plan
2. Create updated mockups for HQ screen and Song Selection
3. Begin implementation starting with HQ Screen modifications
4. Prototype song selection screen
5. Test navigation flow

**Estimated Timeline**: 8-10 weeks for full MVP implementation

