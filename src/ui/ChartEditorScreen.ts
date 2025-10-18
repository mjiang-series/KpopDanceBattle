// Chart Editor Screen - Create custom beatmaps (replaces Campaign mode)

import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { ScreenHeaderConfig } from './components/ScreenHeader';
import { Song, Chart, ChartNote, Difficulty, NoteType } from '../models/Song';
import { RhythmSystem } from '../systems/RhythmSystem';
import songsData from '../data/songs.json';

export class ChartEditorScreen extends UnifiedBaseScreen {
  private rhythmSystem: RhythmSystem;
  private selectedSong: Song | null = null;
  private selectedDifficulty: Difficulty = 'EASY';
  private chart: Chart | null = null;
  private isPlaying: boolean = false;
  private audio: HTMLAudioElement | null = null;
  
  // Editor state
  private currentTime: number = 0;
  private selectedNoteType: NoteType = 'TAP';
  private selectedLane: number = 2;
  private zoom: number = 1.0;
  private notes: ChartNote[] = [];
  
  constructor(
    id: string,
    eventSystem: EventSystem,
    gameState: GameStateManager
  ) {
    super(id, eventSystem, gameState);
    this.rhythmSystem = new RhythmSystem(eventSystem);
  }

  protected showBottomNav(): boolean {
    return false;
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
        text: 'Chart Editor'
      },
      rightContent: null
    };
  }

  protected createContent(): string {
    const songs = songsData.songs as Song[];
    
    return `
      <!-- Background -->
      <div class="chart-editor-background"></div>
      
      <!-- Main Editor Container -->
      <div class="chart-editor-container">
        
        <!-- Toolbar -->
        <div class="chart-editor-toolbar">
          <!-- Song Selection -->
          <div class="toolbar-section">
            <label>Song:</label>
            <select class="song-selector" data-action="select-song">
              <option value="">Select a song...</option>
              ${songs.map(song => `
                <option value="${song.songId}">${song.title} - ${song.artist}</option>
              `).join('')}
            </select>
          </div>
          
          <!-- Difficulty -->
          <div class="toolbar-section">
            <label>Difficulty:</label>
            <select class="difficulty-selector" data-action="select-difficulty">
              <option value="EASY">Easy</option>
              <option value="NORMAL">Normal</option>
              <option value="HARD">Hard</option>
              <option value="EXPERT">Expert</option>
            </select>
          </div>
          
          <!-- Note Type -->
          <div class="toolbar-section">
            <label>Note Type:</label>
            <div class="note-type-buttons">
              ${this.renderNoteTypeButton('TAP', 'Touch')}
              ${this.renderNoteTypeButton('HOLD', 'Hold')}
              ${this.renderNoteTypeButton('SLIDE_LEFT', 'Slide ←')}
              ${this.renderNoteTypeButton('SLIDE_RIGHT', 'Slide →')}
              ${this.renderNoteTypeButton('MULTI', 'Multi')}
            </div>
          </div>
          
          <!-- Playback Controls -->
          <div class="toolbar-section">
            <button class="editor-button" data-action="play-pause">
              <span class="material-icons-outlined">play_arrow</span>
            </button>
            <button class="editor-button" data-action="stop">
              <span class="material-icons-outlined">stop</span>
            </button>
            <span class="time-display">0:00 / 0:00</span>
          </div>
          
          <!-- Zoom -->
          <div class="toolbar-section">
            <label>Zoom:</label>
            <button class="editor-button" data-action="zoom-out">
              <span class="material-icons-outlined">zoom_out</span>
            </button>
            <span class="zoom-display">100%</span>
            <button class="editor-button" data-action="zoom-in">
              <span class="material-icons-outlined">zoom_in</span>
            </button>
          </div>
          
          <!-- Actions -->
          <div class="toolbar-section">
            <button class="editor-button primary" data-action="save">
              <span class="material-icons-outlined">save</span>
              Save
            </button>
            <button class="editor-button" data-action="export">
              <span class="material-icons-outlined">download</span>
              Export
            </button>
            <button class="editor-button" data-action="load">
              <span class="material-icons-outlined">upload</span>
              Load
            </button>
            <button class="editor-button danger" data-action="clear">
              <span class="material-icons-outlined">delete</span>
              Clear All
            </button>
          </div>
        </div>
        
        <!-- Editor Grid -->
        <div class="chart-editor-grid-container">
          <div class="chart-editor-timeline">
            <!-- Timeline markers will be generated -->
            <canvas id="timeline-canvas" class="timeline-canvas"></canvas>
          </div>
          
          <div class="chart-editor-grid">
            <!-- 5 lanes for note placement -->
            ${Array.from({ length: 5 }, (_, lane) => `
              <div class="editor-lane" data-lane="${lane}">
                <div class="lane-header">Lane ${lane + 1}</div>
                <div class="lane-content" data-lane="${lane}"></div>
              </div>
            `).join('')}
          </div>
        </div>
        
        <!-- Info Panel -->
        <div class="chart-editor-info">
          <div class="info-item">
            <span class="info-label">Total Notes:</span>
            <span class="info-value" data-info="note-count">0</span>
          </div>
          <div class="info-item">
            <span class="info-label">Chart Duration:</span>
            <span class="info-value" data-info="duration">0:00</span>
          </div>
          <div class="info-item">
            <span class="info-label">BPM:</span>
            <span class="info-value" data-info="bpm">--</span>
          </div>
        </div>
        
      </div>
      
      <!-- Help Overlay -->
      <div class="chart-editor-help">
        <button class="help-toggle" data-action="toggle-help">
          <span class="material-icons-outlined">help</span>
        </button>
        <div class="help-content hidden">
          <h3>Chart Editor Help</h3>
          <ul>
            <li><strong>Click on lanes</strong> to place notes</li>
            <li><strong>Click on notes</strong> to remove them</li>
            <li><strong>Scroll</strong> to navigate timeline</li>
            <li><strong>Play/Pause</strong> to preview your chart</li>
            <li><strong>Save</strong> to store your chart locally</li>
            <li><strong>Export</strong> to download chart JSON</li>
          </ul>
        </div>
      </div>
    `;
  }

  private renderNoteTypeButton(type: NoteType, label: string): string {
    const isActive = this.selectedNoteType === type;
    return `
      <button 
        class="note-type-button ${isActive ? 'active' : ''}" 
        data-note-type="${type}"
      >
        ${label}
      </button>
    `;
  }

  protected override setupEventListeners(): void {
    super.setupEventListeners();
    
    // Song selection
    const songSelector = this.element.querySelector('.song-selector') as HTMLSelectElement;
    songSelector?.addEventListener('change', (e) => {
      const songId = (e.target as HTMLSelectElement).value;
      if (songId) {
        this.loadSong(songId);
      }
    });
    
    // Difficulty selection
    const difficultySelector = this.element.querySelector('.difficulty-selector') as HTMLSelectElement;
    difficultySelector?.addEventListener('change', (e) => {
      this.selectedDifficulty = (e.target as HTMLSelectElement).value as Difficulty;
      this.updateInfo();
    });
    
    // Note type buttons
    const noteTypeButtons = this.element.querySelectorAll('.note-type-button');
    noteTypeButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const type = (e.currentTarget as HTMLElement).dataset.noteType as NoteType;
        this.selectedNoteType = type;
        this.updateNoteTypeButtons();
      });
    });
    
    // Playback controls
    const playPauseBtn = this.element.querySelector('[data-action="play-pause"]');
    playPauseBtn?.addEventListener('click', () => this.togglePlayback());
    
    const stopBtn = this.element.querySelector('[data-action="stop"]');
    stopBtn?.addEventListener('click', () => this.stopPlayback());
    
    // Zoom controls
    const zoomInBtn = this.element.querySelector('[data-action="zoom-in"]');
    zoomInBtn?.addEventListener('click', () => this.adjustZoom(0.1));
    
    const zoomOutBtn = this.element.querySelector('[data-action="zoom-out"]');
    zoomOutBtn?.addEventListener('click', () => this.adjustZoom(-0.1));
    
    // Action buttons
    const saveBtn = this.element.querySelector('[data-action="save"]');
    saveBtn?.addEventListener('click', () => this.saveChart());
    
    const exportBtn = this.element.querySelector('[data-action="export"]');
    exportBtn?.addEventListener('click', () => this.exportChart());
    
    const loadBtn = this.element.querySelector('[data-action="load"]');
    loadBtn?.addEventListener('click', () => this.loadChart());
    
    const clearBtn = this.element.querySelector('[data-action="clear"]');
    clearBtn?.addEventListener('click', () => this.clearChart());
    
    // Help toggle
    const helpToggle = this.element.querySelector('[data-action="toggle-help"]');
    helpToggle?.addEventListener('click', () => {
      const helpContent = this.element.querySelector('.help-content');
      helpContent?.classList.toggle('hidden');
    });
    
    // Lane clicks for note placement
    const laneContents = this.element.querySelectorAll('.lane-content');
    laneContents.forEach(lane => {
      lane.addEventListener('click', (e) => {
        const laneNum = parseInt((e.currentTarget as HTMLElement).dataset.lane || '0');
        this.placeNote(laneNum, this.currentTime);
      });
    });
  }

  private async loadSong(songId: string): Promise<void> {
    const songs = songsData.songs as Song[];
    this.selectedSong = songs.find(s => s.songId === songId) || null;
    
    if (this.selectedSong) {
      console.log('[ChartEditorScreen] Loaded song:', this.selectedSong.title);
      this.updateInfo();
      
      // Try to load existing chart
      const existingChart = await this.rhythmSystem.loadChart(this.selectedSong, this.selectedDifficulty);
      if (existingChart) {
        this.notes = [...existingChart.notes];
        this.renderNotes();
      }
    }
  }

  private placeNote(lane: number, timing: number): void {
    const newNote: ChartNote = {
      id: `note_${Date.now()}_${lane}`,
      type: this.selectedNoteType,
      lane,
      timing: Math.round(timing)
    };
    
    this.notes.push(newNote);
    this.notes.sort((a, b) => a.timing - b.timing);
    
    this.renderNotes();
    this.updateInfo();
    
    console.log('[ChartEditorScreen] Placed note:', newNote);
  }

  private renderNotes(): void {
    // Clear all lanes
    const laneContents = this.element.querySelectorAll('.lane-content');
    laneContents.forEach(lane => {
      lane.innerHTML = '';
    });
    
    // Render notes
    this.notes.forEach(note => {
      const noteEl = document.createElement('div');
      noteEl.className = `editor-note note-${note.type.toLowerCase()}`;
      noteEl.dataset.noteId = note.id;
      noteEl.style.top = `${note.timing / 100}px`; // Simplified positioning
      noteEl.textContent = note.type.charAt(0);
      
      noteEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.removeNote(note.id);
      });
      
      const laneContent = this.element.querySelector(`.lane-content[data-lane="${note.lane}"]`);
      laneContent?.appendChild(noteEl);
    });
  }

  private removeNote(noteId: string): void {
    this.notes = this.notes.filter(n => n.id !== noteId);
    this.renderNotes();
    this.updateInfo();
  }

  private updateNoteTypeButtons(): void {
    const buttons = this.element.querySelectorAll('.note-type-button');
    buttons.forEach(button => {
      const type = (button as HTMLElement).dataset.noteType;
      if (type === this.selectedNoteType) {
        button.classList.add('active');
      } else {
        button.classList.remove('active');
      }
    });
  }

  private togglePlayback(): void {
    if (!this.selectedSong) return;
    
    if (this.isPlaying) {
      this.audio?.pause();
      this.isPlaying = false;
    } else {
      if (!this.audio) {
        this.audio = new Audio(this.selectedSong.audioFile);
      }
      this.audio.play();
      this.isPlaying = true;
    }
  }

  private stopPlayback(): void {
    this.audio?.pause();
    if (this.audio) {
      this.audio.currentTime = 0;
    }
    this.isPlaying = false;
    this.currentTime = 0;
  }

  private adjustZoom(delta: number): void {
    this.zoom = Math.max(0.5, Math.min(2.0, this.zoom + delta));
    const zoomDisplay = this.element.querySelector('.zoom-display');
    if (zoomDisplay) {
      zoomDisplay.textContent = `${Math.round(this.zoom * 100)}%`;
    }
  }

  private updateInfo(): void {
    // Update note count
    const noteCountEl = this.element.querySelector('[data-info="note-count"]');
    if (noteCountEl) {
      noteCountEl.textContent = this.notes.length.toString();
    }
    
    // Update duration
    if (this.selectedSong) {
      const durationEl = this.element.querySelector('[data-info="duration"]');
      if (durationEl) {
        const minutes = Math.floor(this.selectedSong.duration / 60);
        const seconds = this.selectedSong.duration % 60;
        durationEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
      }
      
      const bpmEl = this.element.querySelector('[data-info="bpm"]');
      if (bpmEl) {
        bpmEl.textContent = this.selectedSong.bpm.toString();
      }
    }
  }

  private saveChart(): void {
    if (!this.selectedSong) {
      alert('Please select a song first');
      return;
    }
    
    const chart: Chart = {
      songId: this.selectedSong.songId,
      difficulty: this.selectedDifficulty,
      chartVersion: '1.0.0',
      noteCount: this.notes.length,
      maxCombo: this.notes.length,
      notes: this.notes,
      offset: 0,
      author: 'Player',
      createdAt: Date.now()
    };
    
    // Save to player's custom charts
    const state = this.gameState.getState();
    if (!state.player.rhythm.customCharts) {
      state.player.rhythm.customCharts = [];
    }
    
    const chartInfo = {
      chartId: `custom_${Date.now()}`,
      songId: this.selectedSong.songId,
      difficulty: this.selectedDifficulty,
      name: `${this.selectedSong.title} (${this.selectedDifficulty})`,
      author: 'Player',
      createdAt: Date.now(),
      playCount: 0,
      chartData: JSON.stringify(chart)
    };
    
    state.player.rhythm.customCharts.push(chartInfo);
    this.gameState.updatePlayer({ rhythm: state.player.rhythm });
    
    alert('Chart saved successfully!');
    console.log('[ChartEditorScreen] Chart saved:', chartInfo);
  }

  private exportChart(): void {
    if (!this.selectedSong) {
      alert('Please select a song first');
      return;
    }
    
    const chart: Chart = {
      songId: this.selectedSong.songId,
      difficulty: this.selectedDifficulty,
      chartVersion: '1.0.0',
      noteCount: this.notes.length,
      maxCombo: this.notes.length,
      notes: this.notes,
      offset: 0,
      author: 'Player',
      createdAt: Date.now()
    };
    
    const chartJson = this.rhythmSystem.exportChart(chart);
    
    // Create download
    const blob = new Blob([chartJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.selectedSong.songId}_${this.selectedDifficulty.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    console.log('[ChartEditorScreen] Chart exported');
  }

  private loadChart(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      const text = await file.text();
      const chart = this.rhythmSystem.importChart(text);
      
      if (chart) {
        this.notes = [...chart.notes];
        this.selectedDifficulty = chart.difficulty;
        this.renderNotes();
        this.updateInfo();
        alert('Chart loaded successfully!');
      } else {
        alert('Failed to load chart. Invalid format.');
      }
    };
    
    input.click();
  }

  private clearChart(): void {
    if (confirm('Are you sure you want to clear all notes?')) {
      this.notes = [];
      this.renderNotes();
      this.updateInfo();
    }
  }

  public override hide(): void {
    this.stopPlayback();
    super.hide();
  }
}

