# Rhythm Minigame Implementation Guide
## Technical Documentation for Developers

**Project**: KpopDanceBattle Rhythm Minigame  
**Version**: 1.0  
**Date**: October 16, 2025  
**Audience**: Developers and Technical Leads

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Core Systems](#core-systems)
3. [Implementation Steps](#implementation-steps)
4. [Code Examples](#code-examples)
5. [Performance Optimization](#performance-optimization)
6. [Testing Strategy](#testing-strategy)
7. [Deployment Checklist](#deployment-checklist)

---

## Architecture Overview

### System Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         UI Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ RhythmHub    │  │ SongSelect   │  │ GameplayUI   │     │
│  │ Screen       │  │ Screen       │  │ Screen       │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                          ↓                                  │
├─────────────────────────────────────────────────────────────┤
│                    Game Logic Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ RhythmGame   │  │ NoteChart    │  │ Scoring      │     │
│  │ Manager      │  │ System       │  │ System       │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                          ↓                                  │
├─────────────────────────────────────────────────────────────┤
│                    Core Systems Layer                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Audio        │  │ Input        │  │ Visual       │     │
│  │ Engine       │  │ Handler      │  │ Renderer     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                          ↓                                  │
├─────────────────────────────────────────────────────────────┤
│                    Integration Layer                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ GameState    │  │ EventSystem  │  │ SaveManager  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

### Directory Structure

```
src/
├── rhythm/
│   ├── core/
│   │   ├── RhythmGameManager.ts      # Main game loop
│   │   ├── NoteChart.ts              # Chart data and loading
│   │   ├── ScoringSystem.ts          # Score calculation
│   │   └── RhythmTypes.ts            # Type definitions
│   ├── input/
│   │   ├── RhythmInputHandler.ts     # Input detection
│   │   ├── TouchHandler.ts           # Touch events
│   │   └── KeyboardHandler.ts        # Keyboard events
│   ├── audio/
│   │   ├── RhythmAudioEngine.ts      # Audio synchronization
│   │   ├── AudioPreloader.ts         # Asset preloading
│   │   └── SFXManager.ts             # Sound effects
│   ├── visual/
│   │   ├── RhythmRenderer.ts         # Main renderer
│   │   ├── NoteVisualizer.ts         # Note rendering
│   │   ├── CharacterAnimator.ts      # Character animations
│   │   └── EffectsRenderer.ts        # Particles & effects
│   ├── ui/
│   │   ├── RhythmHubScreen.ts        # Hub menu
│   │   ├── SongSelectionScreen.ts    # Song selection
│   │   ├── RhythmGameplayScreen.ts   # Gameplay UI
│   │   └── ResultsScreen.ts          # Results display
│   └── utils/
│       ├── TimingCalculator.ts       # Timing utilities
│       ├── ChartParser.ts            # JSON parsing
│       └── PerformanceAnalyzer.ts    # Performance metrics
├── data/
│   ├── rhythm-songs.json             # Song metadata
│   └── rhythm-charts/                # Chart files
│       ├── song_001_easy.json
│       ├── song_001_normal.json
│       ├── song_001_hard.json
│       └── song_001_expert.json
└── styles/
    ├── rhythm-hub.css
    ├── song-selection.css
    ├── rhythm-gameplay.css
    └── rhythm-results.css
```

---

## Core Systems

### 1. RhythmGameManager

**Responsibility**: Orchestrate the entire rhythm game session

```typescript
// src/rhythm/core/RhythmGameManager.ts

export class RhythmGameManager {
  private currentSong: Song;
  private difficulty: Difficulty;
  private noteChart: NoteChart;
  private inputHandler: RhythmInputHandler;
  private audioEngine: RhythmAudioEngine;
  private visualizer: RhythmRenderer;
  private scoringSystem: ScoringSystem;
  
  private isPlaying: boolean = false;
  private isPaused: boolean = false;
  private gameStartTime: number = 0;
  private currentTime: number = 0;
  
  private score: number = 0;
  private combo: number = 0;
  private maxCombo: number = 0;
  
  constructor(
    audioEngine: RhythmAudioEngine,
    inputHandler: RhythmInputHandler,
    visualizer: RhythmRenderer,
    scoringSystem: ScoringSystem
  ) {
    this.audioEngine = audioEngine;
    this.inputHandler = inputHandler;
    this.visualizer = visualizer;
    this.scoringSystem = scoringSystem;
  }
  
  /**
   * Initialize a new game session
   */
  async startGame(song: Song, difficulty: Difficulty): Promise<void> {
    this.currentSong = song;
    this.difficulty = difficulty;
    
    // Load chart data
    this.noteChart = await NoteChart.load(song.id, difficulty);
    
    // Preload audio
    await this.audioEngine.loadSong(song.audioFile);
    await this.audioEngine.preloadSFX();
    
    // Reset state
    this.resetGameState();
    
    // Start audio playback
    this.gameStartTime = performance.now();
    this.audioEngine.play();
    this.isPlaying = true;
    
    // Start game loop
    this.startGameLoop();
  }
  
  /**
   * Main game update loop
   */
  private startGameLoop(): void {
    const gameLoop = () => {
      if (!this.isPlaying) return;
      
      // Calculate current time
      this.currentTime = performance.now() - this.gameStartTime;
      
      // Update systems
      this.updateNotes();
      this.processInputs();
      this.updateVisuals();
      
      // Check for game end
      if (this.currentTime >= this.currentSong.duration) {
        this.endGame();
        return;
      }
      
      // Continue loop
      requestAnimationFrame(gameLoop);
    };
    
    requestAnimationFrame(gameLoop);
  }
  
  /**
   * Update active notes
   */
  private updateNotes(): void {
    const upcomingNotes = this.noteChart.getNotesInTimeRange(
      this.currentTime,
      this.currentTime + 3000 // 3 second lookahead
    );
    
    upcomingNotes.forEach(note => {
      if (!note.isActive) {
        note.isActive = true;
        this.visualizer.spawnNote(note);
      }
    });
  }
  
  /**
   * Process player inputs
   */
  private processInputs(): void {
    const inputs = this.inputHandler.getInputsSinceLastFrame();
    
    inputs.forEach(input => {
      const note = this.findNoteForInput(input);
      
      if (note) {
        const judgment = this.calculateJudgment(note, input.timestamp);
        this.processHit(note, judgment);
      } else {
        // Missed or wrong timing
        this.breakCombo();
      }
    });
  }
  
  /**
   * Calculate timing judgment
   */
  private calculateJudgment(note: Note, inputTime: number): Judgment {
    const timeDiff = Math.abs(note.timestamp - inputTime);
    
    if (timeDiff <= 30) return Judgment.PERFECT;
    if (timeDiff <= 60) return Judgment.GREAT;
    if (timeDiff <= 100) return Judgment.GOOD;
    return Judgment.MISS;
  }
  
  /**
   * Process successful hit
   */
  private processHit(note: Note, judgment: Judgment): void {
    // Update score
    const points = this.scoringSystem.calculatePoints(note, judgment, this.combo);
    this.score += points;
    
    // Update combo
    if (judgment !== Judgment.MISS) {
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
    } else {
      this.breakCombo();
    }
    
    // Visual feedback
    this.visualizer.showJudgment(judgment, note.lane);
    this.visualizer.removeNote(note);
    
    // Audio feedback
    this.audioEngine.playHitSFX(judgment);
    
    // Mark note as processed
    note.isHit = true;
  }
  
  /**
   * Break combo chain
   */
  private breakCombo(): void {
    this.combo = 0;
    this.visualizer.showComboBreak();
  }
  
  /**
   * End game and show results
   */
  private async endGame(): Promise<void> {
    this.isPlaying = false;
    this.audioEngine.stop();
    
    const results: RhythmGameResults = {
      song: this.currentSong,
      difficulty: this.difficulty,
      score: this.score,
      maxCombo: this.maxCombo,
      accuracy: this.scoringSystem.calculateAccuracy(),
      grade: this.scoringSystem.calculateGrade(),
      judgmentCounts: this.scoringSystem.getJudgmentCounts(),
      rewards: this.calculateRewards(),
      unlocks: this.checkUnlocks()
    };
    
    // Emit event for results screen
    EventSystem.getInstance().emit('rhythm:gameComplete', results);
  }
  
  /**
   * Pause/Resume game
   */
  pauseGame(): void {
    this.isPaused = true;
    this.audioEngine.pause();
  }
  
  resumeGame(): void {
    this.isPaused = false;
    this.gameStartTime = performance.now() - this.currentTime;
    this.audioEngine.resume();
  }
  
  /**
   * Clean up resources
   */
  dispose(): void {
    this.isPlaying = false;
    this.audioEngine.dispose();
    this.visualizer.dispose();
    this.inputHandler.dispose();
  }
}
```

---

### 2. NoteChart System

**Responsibility**: Load, parse, and provide note data

```typescript
// src/rhythm/core/NoteChart.ts

export class NoteChart {
  private notes: Note[] = [];
  private metadata: ChartMetadata;
  private noteIndex: number = 0;
  
  constructor(data: ChartData) {
    this.metadata = data.metadata;
    this.notes = this.parseNotes(data.notes);
  }
  
  /**
   * Load chart from JSON file
   */
  static async load(songId: string, difficulty: Difficulty): Promise<NoteChart> {
    const chartPath = `/data/rhythm-charts/${songId}_${difficulty}.json`;
    
    try {
      const response = await fetch(chartPath);
      const data = await response.json();
      return new NoteChart(data);
    } catch (error) {
      console.error(`Failed to load chart: ${chartPath}`, error);
      throw new Error(`Chart not found: ${songId} (${difficulty})`);
    }
  }
  
  /**
   * Parse raw note data into Note objects
   */
  private parseNotes(rawNotes: any[]): Note[] {
    return rawNotes.map((raw, index) => ({
      id: `note_${index}`,
      type: raw.type,
      lane: raw.lane,
      timestamp: raw.timestamp,
      duration: raw.duration || 0,
      direction: raw.direction,
      isActive: false,
      isHit: false,
      isMissed: false
    }));
  }
  
  /**
   * Get notes within a time range
   */
  getNotesInTimeRange(startTime: number, endTime: number): Note[] {
    const result: Note[] = [];
    
    // Use cached index for efficiency
    for (let i = this.noteIndex; i < this.notes.length; i++) {
      const note = this.notes[i];
      
      if (note.timestamp < startTime) {
        continue;
      }
      
      if (note.timestamp > endTime) {
        break;
      }
      
      result.push(note);
    }
    
    return result;
  }
  
  /**
   * Get note closest to timestamp in specific lane
   */
  getClosestNote(timestamp: number, lane: number, tolerance: number = 100): Note | null {
    let closest: Note | null = null;
    let minDiff = tolerance;
    
    for (const note of this.notes) {
      if (note.isHit || note.isMissed) continue;
      if (note.lane !== lane) continue;
      
      const diff = Math.abs(note.timestamp - timestamp);
      if (diff < minDiff) {
        closest = note;
        minDiff = diff;
      }
    }
    
    return closest;
  }
  
  /**
   * Get total note count
   */
  getTotalNotes(): number {
    return this.notes.length;
  }
  
  /**
   * Get chart metadata
   */
  getMetadata(): ChartMetadata {
    return this.metadata;
  }
}
```

---

### 3. Audio Synchronization

**Responsibility**: Precise audio playback and timing

```typescript
// src/rhythm/audio/RhythmAudioEngine.ts

export class RhythmAudioEngine {
  private audioContext: AudioContext;
  private songBuffer: AudioBuffer | null = null;
  private songSource: AudioBufferSourceNode | null = null;
  private sfxBuffers: Map<string, AudioBuffer> = new Map();
  
  private startTime: number = 0;
  private pauseTime: number = 0;
  private isPaused: boolean = false;
  
  constructor() {
    this.audioContext = new AudioContext();
  }
  
  /**
   * Load song audio file
   */
  async loadSong(audioPath: string): Promise<void> {
    try {
      const response = await fetch(audioPath);
      const arrayBuffer = await response.arrayBuffer();
      this.songBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    } catch (error) {
      console.error('Failed to load song:', error);
      throw error;
    }
  }
  
  /**
   * Preload sound effects
   */
  async preloadSFX(): Promise<void> {
    const sfxFiles = {
      'tap_perfect': '/assets/audio/rhythm-sfx/tap_perfect.ogg',
      'tap_great': '/assets/audio/rhythm-sfx/tap_great.ogg',
      'tap_good': '/assets/audio/rhythm-sfx/tap_good.ogg',
      'hold_sustain': '/assets/audio/rhythm-sfx/hold_sustain.ogg',
      'combo_milestone': '/assets/audio/rhythm-sfx/combo_milestone.ogg',
      'miss': '/assets/audio/rhythm-sfx/miss.ogg'
    };
    
    const loadPromises = Object.entries(sfxFiles).map(async ([key, path]) => {
      const response = await fetch(path);
      const arrayBuffer = await response.arrayBuffer();
      const buffer = await this.audioContext.decodeAudioData(arrayBuffer);
      this.sfxBuffers.set(key, buffer);
    });
    
    await Promise.all(loadPromises);
  }
  
  /**
   * Start song playback
   */
  play(): void {
    if (!this.songBuffer) {
      throw new Error('Song not loaded');
    }
    
    this.songSource = this.audioContext.createBufferSource();
    this.songSource.buffer = this.songBuffer;
    this.songSource.connect(this.audioContext.destination);
    
    this.startTime = this.audioContext.currentTime;
    this.songSource.start(0);
  }
  
  /**
   * Get current playback time in milliseconds
   */
  getCurrentTime(): number {
    if (this.isPaused) {
      return this.pauseTime;
    }
    return (this.audioContext.currentTime - this.startTime) * 1000;
  }
  
  /**
   * Pause playback
   */
  pause(): void {
    if (this.songSource && !this.isPaused) {
      this.pauseTime = this.getCurrentTime();
      this.songSource.stop();
      this.isPaused = true;
    }
  }
  
  /**
   * Resume playback
   */
  resume(): void {
    if (this.songBuffer && this.isPaused) {
      this.songSource = this.audioContext.createBufferSource();
      this.songSource.buffer = this.songBuffer;
      this.songSource.connect(this.audioContext.destination);
      
      const offset = this.pauseTime / 1000;
      this.startTime = this.audioContext.currentTime - offset;
      this.songSource.start(0, offset);
      this.isPaused = false;
    }
  }
  
  /**
   * Play hit sound effect
   */
  playHitSFX(judgment: Judgment): void {
    const sfxKey = this.getSFXKeyForJudgment(judgment);
    const buffer = this.sfxBuffers.get(sfxKey);
    
    if (buffer) {
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(this.audioContext.destination);
      source.start(0);
    }
  }
  
  /**
   * Stop all playback
   */
  stop(): void {
    if (this.songSource) {
      this.songSource.stop();
      this.songSource = null;
    }
  }
  
  /**
   * Clean up resources
   */
  dispose(): void {
    this.stop();
    this.audioContext.close();
  }
  
  private getSFXKeyForJudgment(judgment: Judgment): string {
    switch (judgment) {
      case Judgment.PERFECT: return 'tap_perfect';
      case Judgment.GREAT: return 'tap_great';
      case Judgment.GOOD: return 'tap_good';
      case Judgment.MISS: return 'miss';
      default: return 'tap_good';
    }
  }
}
```

---

### 4. Input Handling

**Responsibility**: Capture and process player inputs

```typescript
// src/rhythm/input/RhythmInputHandler.ts

export class RhythmInputHandler {
  private keyboardHandler: KeyboardHandler;
  private touchHandler: TouchHandler;
  private inputQueue: InputEvent[] = [];
  private lanes: Lane[] = [];
  
  constructor(laneCount: number = 5) {
    this.initializeLanes(laneCount);
    this.keyboardHandler = new KeyboardHandler(this.lanes);
    this.touchHandler = new TouchHandler(this.lanes);
    
    this.setupEventListeners();
  }
  
  /**
   * Initialize lane configuration
   */
  private initializeLanes(count: number): void {
    const laneWidth = window.innerWidth / count;
    
    for (let i = 0; i < count; i++) {
      this.lanes.push({
        index: i,
        x: i * laneWidth,
        width: laneWidth,
        isActive: false
      });
    }
  }
  
  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    // Keyboard events
    this.keyboardHandler.on('keydown', (event) => {
      this.handleInput(event);
    });
    
    this.keyboardHandler.on('keyup', (event) => {
      this.handleRelease(event);
    });
    
    // Touch events
    this.touchHandler.on('touchstart', (event) => {
      this.handleInput(event);
    });
    
    this.touchHandler.on('touchend', (event) => {
      this.handleRelease(event);
    });
  }
  
  /**
   * Handle input event
   */
  private handleInput(event: InputEvent): void {
    event.timestamp = performance.now();
    this.inputQueue.push(event);
    
    // Visual feedback
    this.lanes[event.lane].isActive = true;
    EventSystem.getInstance().emit('input:laneActivate', event.lane);
  }
  
  /**
   * Handle input release
   */
  private handleRelease(event: InputEvent): void {
    this.lanes[event.lane].isActive = false;
    EventSystem.getInstance().emit('input:laneDeactivate', event.lane);
  }
  
  /**
   * Get inputs since last frame
   */
  getInputsSinceLastFrame(): InputEvent[] {
    const inputs = [...this.inputQueue];
    this.inputQueue = [];
    return inputs;
  }
  
  /**
   * Get lane at screen position
   */
  getLaneAtPosition(x: number): number {
    for (let i = 0; i < this.lanes.length; i++) {
      const lane = this.lanes[i];
      if (x >= lane.x && x < lane.x + lane.width) {
        return i;
      }
    }
    return -1;
  }
  
  /**
   * Clean up event listeners
   */
  dispose(): void {
    this.keyboardHandler.dispose();
    this.touchHandler.dispose();
  }
}
```

---

## Implementation Steps

### Phase 1: Core Foundation (Week 1-2)

1. **Set up project structure**
   ```bash
   mkdir -p src/rhythm/{core,input,audio,visual,ui,utils}
   ```

2. **Implement type definitions**
   - Create `RhythmTypes.ts` with all interfaces
   - Define Note, Song, Chart, Judgment types

3. **Build basic audio engine**
   - Web Audio API integration
   - Load and play audio files
   - Implement getCurrentTime()

4. **Create input handler**
   - Keyboard input detection
   - Lane mapping (D, F, Space, J, K)
   - Input queuing system

5. **Develop note chart system**
   - JSON chart parser
   - Note data structures
   - Chart loading and validation

### Phase 2: Gameplay Loop (Week 3-4)

1. **Implement RhythmGameManager**
   - Game state management
   - Main update loop (requestAnimationFrame)
   - Note spawning logic

2. **Build scoring system**
   - Timing judgment calculation
   - Score accumulation
   - Combo tracking

3. **Create basic visualizer**
   - Canvas setup
   - Note rendering
   - Lane visualization

4. **Add input processing**
   - Note-input matching
   - Hit detection
   - Miss detection

### Phase 3: Polish & Effects (Week 5-6)

1. **Visual enhancements**
   - Particle effects (perfect hits, combo milestones)
   - Screen shake on hits
   - Note approach animations
   - Character animations

2. **Audio improvements**
   - SFX integration
   - Audio/visual synchronization
   - Latency calibration

3. **UI implementation**
   - HUD (score, combo, accuracy)
   - Pause menu
   - Results screen

### Phase 4: Content & Testing (Week 7-8)

1. **Create songs and charts**
   - Convert audio files
   - Design charts for each difficulty
   - Playtest and balance

2. **Implement progression**
   - Unlock system
   - High score tracking
   - Reward distribution

3. **Testing and optimization**
   - Performance profiling
   - Cross-browser testing
   - Mobile optimization

---

## Performance Optimization

### 1. Object Pooling

```typescript
class NotePool {
  private pool: Note[] = [];
  private active: Note[] = [];
  
  acquire(): Note {
    let note = this.pool.pop();
    if (!note) {
      note = this.createNote();
    }
    this.active.push(note);
    return note;
  }
  
  release(note: Note): void {
    const index = this.active.indexOf(note);
    if (index > -1) {
      this.active.splice(index, 1);
      this.pool.push(note);
    }
  }
  
  private createNote(): Note {
    return {
      id: '',
      type: NoteType.TAP,
      lane: 0,
      timestamp: 0,
      isActive: false,
      isHit: false
    };
  }
}
```

### 2. RAF Optimization

```typescript
class GameLoop {
  private lastTime: number = 0;
  private accumulator: number = 0;
  private readonly fixedTimeStep: number = 1000 / 60; // 60 FPS
  
  start(): void {
    const loop = (currentTime: number) => {
      const deltaTime = currentTime - this.lastTime;
      this.lastTime = currentTime;
      
      this.accumulator += deltaTime;
      
      while (this.accumulator >= this.fixedTimeStep) {
        this.update(this.fixedTimeStep);
        this.accumulator -= this.fixedTimeStep;
      }
      
      this.render();
      requestAnimationFrame(loop);
    };
    
    requestAnimationFrame(loop);
  }
}
```

### 3. Canvas Optimization

```typescript
// Use layered canvases
const backgroundCanvas = document.createElement('canvas');
const notesCanvas = document.createElement('canvas');
const effectsCanvas = document.createElement('canvas');

// Only redraw what changed
function renderNotes(): void {
  const ctx = notesCanvas.getContext('2d');
  ctx.clearRect(0, 0, notesCanvas.width, notesCanvas.height);
  
  // Only render visible notes
  activeNotes.forEach(note => {
    if (isNoteVisible(note)) {
      drawNote(ctx, note);
    }
  });
}
```

---

## Testing Strategy

### Unit Tests

```typescript
describe('RhythmGameManager', () => {
  it('should calculate correct judgment for perfect hit', () => {
    const note = { timestamp: 1000 };
    const input = { timestamp: 1015 }; // 15ms diff
    const judgment = calculateJudgment(note, input);
    expect(judgment).toBe(Judgment.PERFECT);
  });
  
  it('should break combo on miss', () => {
    const manager = new RhythmGameManager();
    manager.combo = 50;
    manager.processHit(note, Judgment.MISS);
    expect(manager.combo).toBe(0);
  });
});
```

### Integration Tests

```typescript
describe('Full gameplay flow', () => {
  it('should complete a song and show results', async () => {
    const game = await startGame(testSong, Difficulty.EASY);
    
    // Simulate perfect gameplay
    testChart.notes.forEach(note => {
      game.processInput({ lane: note.lane, timestamp: note.timestamp });
    });
    
    const results = await game.waitForCompletion();
    expect(results.grade).toBe('S');
  });
});
```

---

## Deployment Checklist

- [ ] All assets optimized and compressed
- [ ] Audio files converted to web-friendly formats
- [ ] Chart JSON validated
- [ ] Performance tested on target devices
- [ ] Cross-browser compatibility verified
- [ ] Mobile touch controls tested
- [ ] Loading screens implemented
- [ ] Error handling for missing assets
- [ ] Analytics integration
- [ ] A/B testing setup for difficulty

---

## Additional Resources

- [Web Audio API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [Canvas Performance Tips](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas)
- [requestAnimationFrame Guide](https://developer.mozilla.org/en-US/docs/Web/API/window/requestAnimationFrame)
- [Pointer Events API](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)

---

**End of Implementation Guide**

*For design specifications, see: `/docs/RHYTHM_MINIGAME_PLAN.md`*  
*For UI mockups, see: `/assets/mockups/rhythm/`*

