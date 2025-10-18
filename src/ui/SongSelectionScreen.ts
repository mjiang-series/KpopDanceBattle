// Song Selection Screen - Choose songs to play in Rhythm Mode
// Similar layout to Memories screen but for songs

import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { ScreenHeaderConfig } from './components/ScreenHeader';
import { Song, Difficulty, SongProgress } from '../models/Song';
import songsData from '../data/songs.json';

export class SongSelectionScreen extends UnifiedBaseScreen {
  private currentDifficultyFilter: Difficulty | 'ALL' = 'ALL';
  private songs: Song[] = [];

  constructor(
    id: string,
    eventSystem: EventSystem,
    gameState: GameStateManager
  ) {
    super(id, eventSystem, gameState);
    this.songs = songsData.songs as Song[];
  }

  protected showBottomNav(): boolean {
    return false; // No bottom nav (has back button)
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
        text: 'Song Selection'
      },
      rightContent: null
    };
  }

  protected createContent(): string {
    const state = this.gameState.getState();
    const songProgress = state.player?.rhythm?.songProgress || {};
    
    return `
      <!-- Background -->
      <div class="song-selection-background"></div>
      
      <!-- Fixed Header Container -->
      <div class="song-selection-header-container">
        <!-- Difficulty Filter Tabs -->
        <div class="song-selection-filter-tabs">
          ${this.renderDifficultyTab('ALL', 'All Songs')}
          ${this.renderDifficultyTab('EASY', 'Easy')}
          ${this.renderDifficultyTab('NORMAL', 'Normal')}
          ${this.renderDifficultyTab('HARD', 'Hard')}
          ${this.renderDifficultyTab('EXPERT', 'Expert')}
        </div>
        
        <!-- Collection Stats -->
        <div class="song-selection-collection-stats">
          ${this.renderCollectionStats(songProgress)}
        </div>
      </div>
      
      <!-- Scrollable Content -->
      <div class="song-selection-screen">
        <!-- Songs Grid -->
        <div class="song-selection-grid">
          ${this.songs.map(song => this.renderSongCard(song, songProgress)).join('')}
        </div>
      </div>
    `;
  }

  private renderDifficultyTab(difficulty: Difficulty | 'ALL', label: string): string {
    const isActive = this.currentDifficultyFilter === difficulty;
    return `
      <button 
        class="song-selection-filter-tab ${isActive ? 'active' : ''}" 
        data-difficulty="${difficulty}"
      >
        ${label}
      </button>
    `;
  }

  private renderCollectionStats(songProgress: { [songId: string]: SongProgress }): string {
    let totalCleared = 0;
    let totalSongs = this.songs.length;
    let totalSRanks = 0;
    
    this.songs.forEach(song => {
      const progress = songProgress[song.songId];
      if (progress) {
        // Count if any difficulty is cleared
        const anyCleared = Object.values(progress.progress).some(p => p.isCleared);
        if (anyCleared) totalCleared++;
        
        // Count S ranks
        Object.values(progress.progress).forEach(p => {
          if (p.bestGrade === 'S') totalSRanks++;
        });
      }
    });
    
    return `
      <div class="stat-item">
        <span class="stat-label">Songs Cleared</span>
        <span class="stat-value">${totalCleared} / ${totalSongs}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">S Ranks</span>
        <span class="stat-value">${totalSRanks} / ${totalSongs * 4}</span>
      </div>
    `;
  }

  private renderSongCard(song: Song, songProgress: { [songId: string]: SongProgress }): string {
    const progress = songProgress[song.songId];
    const isUnlocked = progress?.isUnlocked ?? false;
    const isLocked = !isUnlocked;
    
    // DEBUG: Log the unlock status
    console.log(`[SongSelectionScreen] Song: ${song.songId}, progress:`, progress, 'isUnlocked:', isUnlocked);
    
    // Get unlock requirement text if locked
    let lockText = '';
    if (isLocked && song.unlockRequirement) {
      const req = song.unlockRequirement;
      if (req.type === 'clear' && req.songId) {
        const reqSong = this.songs.find(s => s.songId === req.songId);
        lockText = `Clear "${reqSong?.title}" (${req.difficulty || 'EASY'})`;
      }
    }
    
    // Calculate overall best grade and score
    let bestGrade = '';
    let bestScore = 0;
    let hasFullCombo = false;
    
    if (progress && isUnlocked) {
      // Find best grade across all difficulties
      Object.values(progress.progress).forEach(p => {
        if (p.bestScore > bestScore) bestScore = p.bestScore;
        if (p.bestGrade && (!bestGrade || this.compareGrades(p.bestGrade, bestGrade) > 0)) {
          bestGrade = p.bestGrade;
        }
        if (p.bestCombo > 0 && p.isCleared) {
          // Check if this was a full combo (would need maxCombo data)
          // For now, just show if they have high combo
        }
      });
    }
    
    return `
      <div class="song-card ${isLocked ? 'locked' : ''}" data-song-id="${song.songId}">
        <!-- Cover Art -->
        <div class="song-cover">
          <img 
            src="${song.coverArt}" 
            alt="${song.title}"
            class="${isLocked ? 'locked-image' : ''}"
          />
          ${song.iconBadge ? `<div class="song-badge"><img src="${song.iconBadge}" alt="badge" /></div>` : ''}
          ${isLocked ? '<div class="lock-overlay"><span class="material-icons-outlined">lock</span></div>' : ''}
        </div>
        
        <!-- Song Info -->
        <div class="song-info">
          <div class="song-title">${song.title}</div>
          <div class="song-artist">${song.artist}</div>
          
          ${isLocked ? `
            <div class="song-unlock-req">${lockText}</div>
          ` : `
            <!-- Difficulty Pills -->
            <div class="song-difficulties">
              ${this.renderDifficultyPill(song, 'EASY', progress)}
              ${this.renderDifficultyPill(song, 'NORMAL', progress)}
              ${this.renderDifficultyPill(song, 'HARD', progress)}
              ${this.renderDifficultyPill(song, 'EXPERT', progress)}
            </div>
            
            <!-- Best Score -->
            ${bestScore > 0 ? `
              <div class="song-best-score">
                <span class="grade-badge grade-${bestGrade}">${bestGrade}</span>
                <span class="score-value">${bestScore.toLocaleString()}</span>
              </div>
            ` : ''}
          `}
        </div>
      </div>
    `;
  }

  private renderDifficultyPill(song: Song, difficulty: Difficulty, progress?: SongProgress): string {
    const difficultyNum = song.difficulties[difficulty];
    const isCleared = progress?.progress[difficulty]?.isCleared ?? false;
    const grade = progress?.progress[difficulty]?.bestGrade ?? null;
    
    return `
      <button 
        class="difficulty-pill difficulty-${difficulty.toLowerCase()} ${isCleared ? 'cleared' : ''}"
        data-song-id="${song.songId}"
        data-difficulty="${difficulty}"
      >
        <span class="difficulty-label">${difficulty.charAt(0)}</span>
        <span class="difficulty-rating">${difficultyNum}</span>
        ${grade ? `<span class="difficulty-grade">${grade}</span>` : ''}
      </button>
    `;
  }

  private compareGrades(grade1: string, grade2: string): number {
    const gradeOrder = { 'S': 5, 'A': 4, 'B': 3, 'C': 2, 'F': 1 };
    return (gradeOrder[grade1 as keyof typeof gradeOrder] || 0) - (gradeOrder[grade2 as keyof typeof gradeOrder] || 0);
  }

  protected override setupEventListeners(): void {
    super.setupEventListeners();
    
    // Difficulty filter tabs
    const difficultyTabs = this.element.querySelectorAll('.song-selection-filter-tab');
    difficultyTabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const difficulty = target.dataset.difficulty as Difficulty | 'ALL';
        this.currentDifficultyFilter = difficulty;
        this.refresh();
      });
    });
    
    // Song card clicks (for preview/info)
    const songCards = this.element.querySelectorAll('.song-card:not(.locked)');
    songCards.forEach(card => {
      card.addEventListener('click', (e) => {
        // Only if not clicking a difficulty pill
        if ((e.target as HTMLElement).closest('.difficulty-pill')) return;
        
        const songId = (card as HTMLElement).dataset.songId;
        console.log('[SongSelectionScreen] Song card clicked:', songId);
        // Could show song details modal here
      });
    });
    
    // Difficulty pill clicks (start gameplay)
    const difficultyPills = this.element.querySelectorAll('.difficulty-pill');
    difficultyPills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        const target = e.currentTarget as HTMLElement;
        const songId = target.dataset.songId;
        const difficulty = target.dataset.difficulty as Difficulty;
        
        console.log('[SongSelectionScreen] Starting song:', songId, 'difficulty:', difficulty);
        
        // Navigate to rhythm gameplay screen
        this.eventSystem.emit('ui:show_screen', { 
          screenId: 'rhythm-gameplay',
          params: { songId, difficulty }
        });
      });
    });
  }

  public override show(params?: any): void {
    super.show(params);
    console.log('[SongSelectionScreen] Showing song selection screen');
  }
}

