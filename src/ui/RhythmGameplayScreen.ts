// Rhythm Gameplay Screen - Main rhythm game with 5-lane note highway

import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { ScreenHeaderConfig } from './components/ScreenHeader';
import { Song, Chart, ChartNote, Difficulty, Grade } from '../models/Song';
import { RhythmSystem, JudgmentResult } from '../systems/RhythmSystem';
import { AudioManager } from '../systems/AudioManager';
import songsData from '../data/songs.json';

interface GameplayParams {
  songId: string;
  difficulty: Difficulty;
}

interface ActiveNote {
  note: ChartNote;
  element: HTMLElement;
  hitTime: number; // When the note should be hit
  wasHit: boolean;
}

export class RhythmGameplayScreen extends UnifiedBaseScreen {
  private song: Song | null = null;
  private chart: Chart | null = null;
  private difficulty: Difficulty = 'EASY';
  private rhythmSystem: RhythmSystem;
  private audioManager: AudioManager | null = null;
  
  // Game state
  private isPlaying: boolean = false;
  private isPaused: boolean = false;
  private gameStartTime: number = 0;
  private currentTime: number = 0;
  private audio: HTMLAudioElement | null = null;
  
  // Gameplay stats
  private score: number = 0;
  private combo: number = 0;
  private maxCombo: number = 0;
  private judgments = {
    perfect: 0,
    great: 0,
    good: 0,
    miss: 0
  };
  
  // Note management
  private activeNotes: ActiveNote[] = [];
  private noteQueue: ChartNote[] = [];
  private spawnDistance: number = 2000; // ms ahead to spawn notes
  
  // Lane management
  private readonly laneCount = 5;
  private readonly keyBindings = ['KeyD', 'KeyF', 'KeyJ', 'KeyK', 'Space'];
  
  // UI elements
  private canvasElement: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  
  // Animation
  private animationFrameId: number = 0;

  constructor(
    id: string,
    eventSystem: EventSystem,
    gameState: GameStateManager,
    audioManager?: AudioManager
  ) {
    super(id, eventSystem, gameState);
    this.rhythmSystem = new RhythmSystem(eventSystem);
    this.audioManager = audioManager || null;
  }

  protected showBottomNav(): boolean {
    return false; // No bottom nav during gameplay
  }

  getScreenHeaderConfig(): ScreenHeaderConfig | null {
    return null; // No header during gameplay
  }

  protected createContent(): string {
    console.log('[RhythmGameplayScreen] ===== createContent() CALLED =====');
    console.log('[RhythmGameplayScreen] this.song:', this.song);
    console.log('[RhythmGameplayScreen] this.difficulty:', this.difficulty);
    
    if (!this.song) {
      console.error('[RhythmGameplayScreen] createContent() - Song is NULL! Returning error message.');
      return '<div class="error-message">Song not loaded</div>';
    }
    
    console.log('[RhythmGameplayScreen] createContent() - Song exists, generating full HTML...');
    
    const keyLabels = ['D', 'F', 'J', 'K', 'SPACE'];
    
    return `
      <!-- Stage Background -->
      <div class="stage-background"></div>
      
      <!-- Top HUD -->
      <div class="top-hud">
        <button class="pause-btn" data-action="pause">⏸</button>
        <div class="song-info-hud">
          <div class="song-title-hud">${this.song.title}</div>
          <div class="song-difficulty-hud">${this.difficulty} • Zephyr • ♪ ${this.song.bpm} BPM</div>
        </div>
        <div class="score-display">
          <div class="score-label">SCORE</div>
          <div class="score-value" data-score="0">0</div>
        </div>
      </div>
      
      <!-- Characters Stage -->
      <div class="characters-stage">
        <div class="character character-zephyr">
          <img src="./assets/mockups/rhythm/zephyr_chibi.png" alt="Zephyr" />
        </div>
        <div class="character character-player">
          <img src="./assets/mockups/rhythm/player_chibi.png" alt="Player" />
        </div>
      </div>
      
      <!-- Combo Display -->
      <div class="combo-display">
        <div class="combo-number" data-combo="0">0</div>
        <div class="combo-label">COMBO</div>
      </div>
      
      <!-- Note Highway with 3D Lanes -->
      <div class="note-highway">
        <div class="highway-container">
          <div class="lane"></div>
          <div class="lane"></div>
          <div class="lane"></div>
          <div class="lane"></div>
          <div class="lane"></div>
          <!-- Canvas for rendering notes -->
          <canvas id="rhythm-canvas" class="rhythm-canvas"></canvas>
        </div>
      </div>
      
      <!-- Hit Zones -->
      <div class="hit-zones">
        ${keyLabels.map((key, i) => `
          <div class="hit-zone" data-lane="${i}">
            ♪
            <div class="hit-zone-key">${key}</div>
          </div>
        `).join('')}
      </div>
      
      <!-- Judgment Display -->
      <div class="judgment-display"></div>
      
      <!-- Progress Bar -->
      <div class="progress-bar">
        <div class="progress-fill"></div>
      </div>
      
      <!-- Pause Menu -->
      <div class="pause-menu hidden">
        <div class="pause-menu-content">
          <h2>Paused</h2>
          <button class="menu-button" data-action="resume">
            <span class="material-icons-outlined">play_arrow</span>
            Resume
          </button>
          <button class="menu-button" data-action="restart">
            <span class="material-icons-outlined">refresh</span>
            Restart
          </button>
          <button class="menu-button" data-action="quit">
            <span class="material-icons-outlined">exit_to_app</span>
            Quit to Menu
          </button>
        </div>
      </div>
    `;
  }

  protected override setupEventListeners(): void {
    super.setupEventListeners();
    
    // Keyboard input for lanes
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));
    
    // Pause button
    const pauseButton = this.element.querySelector('[data-action="pause"]');
    if (pauseButton) {
      pauseButton.addEventListener('click', () => this.pauseGame());
    }
    
    // Pause menu buttons
    const resumeButton = this.element.querySelector('[data-action="resume"]');
    if (resumeButton) {
      resumeButton.addEventListener('click', () => this.resumeGame());
    }
    
    const restartButton = this.element.querySelector('[data-action="restart"]');
    if (restartButton) {
      restartButton.addEventListener('click', () => this.restartGame());
    }
    
    const quitButton = this.element.querySelector('[data-action="quit"]');
    if (quitButton) {
      quitButton.addEventListener('click', () => this.quitGame());
    }
  }

  public override async show(params?: any): Promise<void> {
    console.log('[RhythmGameplayScreen] show() called with params:', params);
    
    const gameplayParams = params as GameplayParams;
    if (!gameplayParams || !gameplayParams.songId || !gameplayParams.difficulty) {
      console.error('[RhythmGameplayScreen] Missing required parameters', {
        params,
        hasSongId: gameplayParams?.songId,
        hasDifficulty: gameplayParams?.difficulty
      });
      return;
    }
    
    console.log('[RhythmGameplayScreen] Loading song:', gameplayParams.songId, 'difficulty:', gameplayParams.difficulty);
    this.difficulty = gameplayParams.difficulty;
    
    // Load song data BEFORE calling super.show() so createContent() has the song
    await this.loadSongData(gameplayParams.songId);
    
    console.log('[RhythmGameplayScreen] Song loaded:', this.song?.title || 'NO SONG');
    
    // Now show the screen with loaded content
    super.show(params);
    
    // IMPORTANT: Manually regenerate content after song is loaded
    // because super.show() might reuse existing element
    console.log('[RhythmGameplayScreen] Manually updating screen content...');
    const contentWrapper = this.element.querySelector('.screen-content');
    if (contentWrapper) {
      contentWrapper.innerHTML = this.createContent();
      console.log('[RhythmGameplayScreen] Content updated!');
    } else {
      console.error('[RhythmGameplayScreen] No .screen-content wrapper found!');
    }
    
    // Re-setup event listeners after updating content
    this.setupEventListeners();
    
    // Initialize canvas
    this.initializeCanvas();
    
    // Start countdown then gameplay
    await this.startCountdown();
    this.startGameplay();
  }

  private async loadSongData(songId: string): Promise<void> {
    console.log('[RhythmGameplayScreen] loadSongData() called with songId:', songId);
    console.log('[RhythmGameplayScreen] songsData:', songsData);
    console.log('[RhythmGameplayScreen] songsData.songs:', songsData.songs);
    
    // Load song
    this.song = (songsData.songs as Song[]).find(s => s.songId === songId) || null;
    
    if (!this.song) {
      console.error('[RhythmGameplayScreen] Song not found:', songId);
      console.error('[RhythmGameplayScreen] Available songs:', (songsData.songs as Song[]).map(s => s.songId));
      return;
    }
    
    console.log('[RhythmGameplayScreen] Loading song:', this.song.title);
    
    // Load chart
    this.chart = await this.rhythmSystem.loadChart(this.song, this.difficulty);
    
    if (!this.chart) {
      console.warn('[RhythmGameplayScreen] Chart not found, generating basic chart');
      this.chart = this.rhythmSystem.generateBasicChart(this.song, this.difficulty);
    }
    
    // Initialize note queue
    this.noteQueue = [...this.chart.notes];
    
    console.log('[RhythmGameplayScreen] Chart loaded:', this.chart.noteCount, 'notes');
  }

  private initializeCanvas(): void {
    console.log('[RhythmGameplayScreen] Initializing canvas...');
    
    this.canvasElement = this.element.querySelector('#rhythm-canvas') as HTMLCanvasElement;
    console.log('[RhythmGameplayScreen] canvasElement:', this.canvasElement);
    
    if (!this.canvasElement) {
      console.error('[RhythmGameplayScreen] Canvas element not found!');
      return;
    }
    
    // Get the highway container size
    const highwayContainer = this.element.querySelector('.note-highway') as HTMLElement;
    if (highwayContainer) {
      // Set canvas to match highway size (600px x 40vh)
      this.canvasElement.width = 600;
      this.canvasElement.height = highwayContainer.clientHeight;
    } else {
      // Fallback
      this.canvasElement.width = 600;
      this.canvasElement.height = Math.floor(window.innerHeight * 0.4);
    }
    
    console.log('[RhythmGameplayScreen] Canvas size:', this.canvasElement.width, 'x', this.canvasElement.height);
    
    this.ctx = this.canvasElement.getContext('2d');
    console.log('[RhythmGameplayScreen] Canvas context:', this.ctx);
  }

  private async startCountdown(): Promise<void> {
    console.log('[RhythmGameplayScreen] Starting countdown...');
    
    // Show countdown: 3, 2, 1, GO!
    const countdownElement = document.createElement('div');
    countdownElement.className = 'countdown-overlay';
    this.element.appendChild(countdownElement);
    
    const counts = ['3', '2', '1', 'GO!'];
    for (const count of counts) {
      countdownElement.textContent = count;
      await new Promise(resolve => setTimeout(resolve, 600));
    }
    
    countdownElement.remove();
  }

  private async startGameplay(): Promise<void> {
    console.log('[RhythmGameplayScreen] Starting gameplay');
    console.log('[RhythmGameplayScreen] Chart:', this.chart);
    console.log('[RhythmGameplayScreen] Note queue length:', this.noteQueue.length);
    console.log('[RhythmGameplayScreen] First 5 notes:', this.noteQueue.slice(0, 5));
    
    this.isPlaying = true;
    this.gameStartTime = Date.now();
    
    // Start audio
    if (this.song) {
      this.audio = new Audio(this.song.audioFile);
      this.audio.volume = 0.7;
      await this.audio.play();
    }
    
    // Start game loop
    this.gameLoop();
  }

  private gameLoop = (): void => {
    if (!this.isPlaying || this.isPaused) return;
    
    this.currentTime = Date.now() - this.gameStartTime;
    
    // Spawn notes
    this.spawnNotes();
    
    // Update notes
    this.updateNotes();
    
    // Render
    this.render();
    
    // Check for song end
    // End when audio finishes AND either no notes left OR all notes have been processed
    const allNotesProcessed = this.noteQueue.length === 0 && this.activeNotes.length === 0;
    const audioEnded = this.audio && this.audio.ended;
    const timeExceeded = this.song && this.currentTime > (this.song.duration * 1000);
    
    if ((audioEnded && allNotesProcessed) || timeExceeded) {
      console.log('[RhythmGameplayScreen] Song end detected:', { audioEnded, allNotesProcessed, timeExceeded });
      this.endGameplay();
      return;
    }
    
    // Continue loop
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  };

  private spawnNotes(): void {
    let spawnedCount = 0;
    while (this.noteQueue.length > 0 && this.noteQueue[0].timing <= this.currentTime + this.spawnDistance) {
      const note = this.noteQueue.shift()!;
      this.activeNotes.push({
        note,
        element: this.createNoteElement(note),
        hitTime: note.timing,
        wasHit: false
      });
      spawnedCount++;
    }
    
    if (spawnedCount > 0) {
      console.log(`[RhythmGameplayScreen] Spawned ${spawnedCount} notes. Active: ${this.activeNotes.length}, Queue: ${this.noteQueue.length}`);
    }
  }

  private createNoteElement(note: ChartNote): HTMLElement {
    const noteEl = document.createElement('div');
    noteEl.className = `note note-${note.type.toLowerCase()}`;
    noteEl.dataset.lane = note.lane.toString();
    noteEl.dataset.noteId = note.id;
    return noteEl;
  }

  private updateNotes(): void {
    const hitWindow = 200; // ms
    
    this.activeNotes = this.activeNotes.filter(activeNote => {
      const timeDiff = this.currentTime - activeNote.hitTime;
      
      // Auto-miss if note passed too far
      if (timeDiff > hitWindow && !activeNote.wasHit) {
        this.handleMiss(activeNote);
        return false;
      }
      
      return !activeNote.wasHit;
    });
  }

  private render(): void {
    if (!this.ctx || !this.canvasElement) return;
    
    // Clear canvas
    this.ctx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
    
    // Draw notes only (lanes are CSS-based 3D)
    this.activeNotes.forEach(activeNote => {
      this.drawNote(activeNote);
    });
  }

  private drawNote(activeNote: ActiveNote): void {
    if (!this.ctx || !this.canvasElement) return;
    
    const note = activeNote.note;
    const canvasWidth = this.canvasElement.width;
    const canvasHeight = this.canvasElement.height;
    
    // Calculate progress (0 = spawn, 1 = hit zone)
    const timeDiff = activeNote.hitTime - this.currentTime;
    const progress = 1 - (timeDiff / this.spawnDistance);
    
    if (progress < 0 || progress > 1.2) return; // Don't draw if too early or too late
    
    // Each lane is 20% of canvas width (5 lanes)
    const laneWidth = canvasWidth / 5;
    const laneX = note.lane * laneWidth;
    
    // Y position: notes travel from top (0) to bottom (90% of height = hit zone)
    const hitZoneY = canvasHeight * 0.9;
    const y = hitZoneY - (canvasHeight * 0.9 * (1 - progress));
    
    // Scale effect for 3D depth: notes appear smaller at the top (further away)
    const scale = 0.3 + (progress * 0.7); // Scale from 0.3 to 1.0
    const noteWidth = laneWidth * 0.85 * scale;
    const noteHeight = 50 * scale;
    const noteX = laneX + (laneWidth - noteWidth) / 2;
    
    // Draw note with glow
    const color = this.getNoteColor(note.type);
    this.ctx.fillStyle = color;
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 3 * scale;
    
    // Add glow effect
    this.ctx.shadowBlur = 20 * scale;
    this.ctx.shadowColor = color;
    
    // Draw rounded rectangle note
    this.ctx.beginPath();
    const radius = 12 * scale;
    this.ctx.roundRect(noteX, y - noteHeight / 2, noteWidth, noteHeight, radius);
    this.ctx.fill();
    this.ctx.stroke();
    
    // Reset shadow
    this.ctx.shadowBlur = 0;
    
    // Draw note icon
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    this.ctx.font = `bold ${24 * scale}px Arial`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('♪', noteX + noteWidth / 2, y);
  }

  private getNoteColor(type: string): string {
    switch (type) {
      case 'TAP': return 'rgba(0, 255, 255, 0.8)';
      case 'HOLD': return 'rgba(255, 0, 255, 0.8)';
      case 'SLIDE_LEFT':
      case 'SLIDE_RIGHT': return 'rgba(255, 255, 0, 0.8)';
      case 'MULTI': return 'rgba(255, 128, 0, 0.8)';
      case 'FEVER': return 'rgba(255, 0, 128, 0.8)';
      default: return 'rgba(255, 255, 255, 0.8)';
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.isPlaying || this.isPaused) return;
    
    const laneIndex = this.keyBindings.indexOf(event.code);
    if (laneIndex === -1) return;
    
    event.preventDefault();
    
    // Visual feedback for hit zone
    const hitZone = this.element.querySelector(`.hit-zone[data-lane="${laneIndex}"]`);
    hitZone?.classList.add('active');
    
    // Check for note hit
    this.checkNoteHit(laneIndex);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const laneIndex = this.keyBindings.indexOf(event.code);
    if (laneIndex === -1) return;
    
    const hitZone = this.element.querySelector(`.hit-zone[data-lane="${laneIndex}"]`);
    hitZone?.classList.remove('active');
  }

  private checkNoteHit(lane: number): void {
    // Find closest note in this lane that hasn't been hit
    const notesInLane = this.activeNotes
      .filter(n => n.note.lane === lane && !n.wasHit)
      .sort((a, b) => Math.abs(a.hitTime - this.currentTime) - Math.abs(b.hitTime - this.currentTime));
    
    if (notesInLane.length === 0) return;
    
    const closestNote = notesInLane[0];
    const timingDiff = this.currentTime - closestNote.hitTime;
    
    // Judge the hit
    const judgment = this.rhythmSystem.judgeNote(timingDiff);
    
    if (judgment.type !== 'MISS') {
      closestNote.wasHit = true;
      this.handleHit(judgment);
    }
  }

  private handleHit(judgment: JudgmentResult): void {
    // Update stats
    this.score += judgment.points;
    
    if (judgment.comboIncrement > 0) {
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    } else {
      this.combo = 0;
    }
    
    // Update judgments
    const judgmentType = judgment.type.toLowerCase() as keyof typeof this.judgments;
    this.judgments[judgmentType]++;
    
    // Update UI
    this.updateHUD();
    this.showJudgment(judgment.type);
  }

  private handleMiss(activeNote: ActiveNote): void {
    this.judgments.miss++;
    this.combo = 0;
    this.updateHUD();
    this.showJudgment('MISS');
  }

  private updateHUD(): void {
    const scoreEl = this.element.querySelector('[data-score]');
    if (scoreEl) scoreEl.textContent = this.score.toLocaleString();
    
    const comboEl = this.element.querySelector('.combo-number');
    if (comboEl) {
      comboEl.textContent = this.combo.toString();
      
      // Add pulse animation on combo increase
      if (this.combo > 0) {
        comboEl.style.animation = 'none';
        // Force reflow
        void comboEl.offsetWidth;
        comboEl.style.animation = 'comboPulse 0.3s ease-out';
      }
    }
    
    // Update progress bar
    if (this.song && this.audio) {
      const progress = (this.audio.currentTime / this.audio.duration) * 100;
      const progressFill = this.element.querySelector('.progress-fill') as HTMLElement;
      if (progressFill) {
        progressFill.style.width = `${progress}%`;
      }
    }
  }

  private showJudgment(type: string): void {
    const judgmentDisplay = this.element.querySelector('.judgment-display');
    if (!judgmentDisplay) return;
    
    judgmentDisplay.textContent = type;
    judgmentDisplay.className = `judgment-display judgment-${type.toLowerCase()}`;
    
    setTimeout(() => {
      judgmentDisplay.className = 'judgment-display';
    }, 500);
  }

  private pauseGame(): void {
    this.isPaused = true;
    if (this.audio) this.audio.pause();
    
    const pauseMenu = this.element.querySelector('.pause-menu');
    pauseMenu?.classList.remove('hidden');
  }

  private resumeGame(): void {
    this.isPaused = false;
    if (this.audio) this.audio.play();
    
    const pauseMenu = this.element.querySelector('.pause-menu');
    pauseMenu?.classList.add('hidden');
    
    this.gameLoop();
  }

  private restartGame(): void {
    this.stopGameplay();
    this.show({ songId: this.song?.songId, difficulty: this.difficulty });
  }

  private quitGame(): void {
    this.stopGameplay();
    this.eventSystem.emit('ui:show_screen', { screenId: 'song-selection' });
  }

  private stopGameplay(): void {
    this.isPlaying = false;
    if (this.audio) {
      this.audio.pause();
      this.audio = null;
    }
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private endGameplay(): void {
    console.log('[RhythmGameplayScreen] Song complete!');
    this.stopGameplay();
    
    // Calculate results
    if (!this.song || !this.chart) return;
    
    const result = this.rhythmSystem.generatePlayResult(
      this.song.songId,
      this.difficulty,
      this.judgments,
      this.chart.maxCombo,
      this.maxCombo
    );
    
    console.log('[RhythmGameplayScreen] Results:', result);
    
    // Show results modal
    this.showResultsModal(result);
  }

  private showResultsModal(result: any): void {
    const modal = document.createElement('div');
    modal.className = 'results-modal';
    modal.innerHTML = `
      <div class="results-overlay"></div>
      <div class="results-content">
        <h1 class="results-title">SONG COMPLETE!</h1>
        
        <div class="results-grade ${result.grade.toLowerCase()}">
          ${result.grade}
        </div>
        
        <div class="results-stats">
          <div class="stat-row">
            <span class="stat-label">Score</span>
            <span class="stat-value">${result.score.toLocaleString()}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Accuracy</span>
            <span class="stat-value">${(result.accuracy * 100).toFixed(2)}%</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Max Combo</span>
            <span class="stat-value">${result.maxCombo}</span>
          </div>
        </div>
        
        <div class="results-judgments">
          <div class="judgment-item perfect">
            <span class="judgment-label">PERFECT</span>
            <span class="judgment-count">${this.judgments.perfect}</span>
          </div>
          <div class="judgment-item great">
            <span class="judgment-label">GREAT</span>
            <span class="judgment-count">${this.judgments.great}</span>
          </div>
          <div class="judgment-item good">
            <span class="judgment-label">GOOD</span>
            <span class="judgment-count">${this.judgments.good}</span>
          </div>
          <div class="judgment-item miss">
            <span class="judgment-label">MISS</span>
            <span class="judgment-count">${this.judgments.miss}</span>
          </div>
        </div>
        
        <div class="results-buttons">
          <button class="results-btn retry" data-action="retry">
            <span class="material-icons-outlined">refresh</span>
            Retry
          </button>
          <button class="results-btn continue" data-action="continue">
            <span class="material-icons-outlined">arrow_forward</span>
            Continue
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Add event listeners
    modal.querySelector('[data-action="retry"]')?.addEventListener('click', () => {
      modal.remove();
      this.eventSystem.emit('ui:show_screen', { 
        screenId: 'rhythm-gameplay',
        params: { songId: this.song!.songId, difficulty: this.difficulty }
      });
    });
    
    modal.querySelector('[data-action="continue"]')?.addEventListener('click', () => {
      modal.remove();
      this.eventSystem.emit('ui:show_screen', { screenId: 'song-selection' });
    });
  }

  public override hide(): void {
    this.stopGameplay();
    
    // Remove keyboard listeners
    document.removeEventListener('keydown', this.handleKeyDown.bind(this));
    document.removeEventListener('keyup', this.handleKeyUp.bind(this));
    
    super.hide();
  }
}

