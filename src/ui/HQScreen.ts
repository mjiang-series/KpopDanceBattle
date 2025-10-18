// HQ Screen - Main Menu for KpopMafiaRaids
// Displays nightclub HQ with favorite partner rotation and action dock
import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { AudioManager } from '../systems/AudioManager';
import { ScreenHeaderConfig } from './components/ScreenHeader';
import { PlaylistModal } from './components/PlaylistModal';
import partnersData from '../data/partners.json';

interface Partner {
  partnerId: string;
  name: string;
  element: string;
  artRefs: {
    portrait: string;
    idle: string;
    idleBlink: string;
    neutral: string;
  };
  spriteConfig: {
    idle: { frameCount: number; frameWidth: number; frameHeight: number; frameDelay: number };
    idleBlink: { frameCount: number; frameWidth: number; frameHeight: number; frameDelay: number };
  };
}

export class HQScreen extends UnifiedBaseScreen {
  private currentPartner: Partner;
  private partnerCanvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  
  // Simplified sprite animation state
  private spriteSheet: HTMLImageElement | null = null;
  private currentFrame: number = 0;
  private frameCount: number = 0;
  private animationFrameId: number | null = null;
  private isPaused: boolean = false;
  private pauseEndTime: number = 0;
  
  // New spritesheet config
  private readonly FRAME_WIDTH = 816;
  private readonly FRAME_HEIGHT = 1120;
  private readonly TOTAL_FRAMES = 9;
  private readonly FRAME_DELAY = 10; // ~10 frames at 60fps = ~167ms per sprite frame (slower)
  private readonly LOOP_PAUSE_DURATION = 2000; // 2 second pause between loops
  
  // Audio and playlist
  private audioManager: AudioManager;
  private playlistModal: PlaylistModal;

  constructor(id: string, eventSystem: EventSystem, gameState: GameStateManager, audioManager: AudioManager) {
    super(id, eventSystem, gameState);
    
    // Get favorite partner (default to Zephyr)
    const state = this.gameState.getState();
    const favoriteId = state.player?.favoritePartnerId || 'zephyr';
    
    this.currentPartner = this.getPartnerById(favoriteId);
    
    // Store AudioManager reference
    this.audioManager = audioManager;
    this.playlistModal = new PlaylistModal(this.eventSystem, this.audioManager);
  }

  protected getScreenHeaderConfig(): ScreenHeaderConfig | null {
    // No header for main HQ screen
    return null;
  }

  protected createContent(): string {
    const player = this.gameState.getPlayer();
    return `
      <!-- HQ Background -->
      <div class="hq-background">
        <img src="./backgrounds/hq_background_2.webp" alt="Nightclub HQ" class="hq-background-image" />
      </div>

      <!-- Embedded Player Info (top-left, not persistent header) -->
      <div class="hq-player-info">
        <div class="hq-player-avatar">
          <img src="./player_profile_placeholder.png" alt="Player" />
          <div class="hq-player-level-badge">Lv ${player.level || 1}</div>
        </div>
        <div class="hq-player-details">
          <span class="hq-player-name">${player.name || 'Player'}</span>
        </div>
        <!-- Music Player Button (leftmost) -->
        <button class="music-player-button" data-action="music" aria-label="Music player">
          <span class="material-symbols-outlined music-visualizer">graphic_eq</span>
        </button>
        <!-- Change Partner Icon -->
        <button class="change-partner-button" data-action="change-partner" aria-label="Change partner">
          <span class="material-symbols-outlined">swap_horiz</span>
        </button>
        <!-- Home Button (top-right) -->
        <button class="hq-home-button" data-action="home" aria-label="Home decoration">
          <span class="material-symbols-outlined">home_work</span>
        </button>
      </div>

      <!-- Floating Leaderboard (translucent) -->
      <div class="floating-leaderboard">
        <div class="leaderboard-header">
          <span class="material-icons">emoji_events</span>
          <span>Rhythm Mode</span>
        </div>
        <div class="leaderboard-entries">
          <div class="leaderboard-entry leaderboard-entry--personal">
            <span class="rank">—</span>
            <span class="name">Your Best</span>
            <span class="score">0</span>
          </div>
          <div class="leaderboard-entry">
            <span class="rank">1</span>
            <span class="name">RhythmMaster</span>
            <span class="score">998,750</span>
          </div>
          <div class="leaderboard-entry">
            <span class="rank">2</span>
            <span class="name">BeatQueen</span>
            <span class="score">995,240</span>
          </div>
          <div class="leaderboard-entry">
            <span class="rank">3</span>
            <span class="name">ComboKing</span>
            <span class="score">992,180</span>
          </div>
        </div>
      </div>

      <!-- Partner Display Area -->
      <div class="partner-display">
        <canvas id="partner-canvas" class="partner-canvas"></canvas>
      </div>

      <!-- Dance Button (replaces Raid) -->
      <button class="dance-button" data-action="dance">
        <span class="material-icons-outlined">music_note</span>
        <span>DANCE</span>
      </button>
      
      <!-- Create Edit Button (replaces Campaign) -->
      <button class="edit-button" data-action="create-edit">
        <span class="material-icons-outlined">edit_note</span>
        <span>CREATE EDIT</span>
      </button>
    `;
  }

  override onShow(): void {
    this.setupPartnerCanvas();
    this.loadPartnerSprites();
    this.startAnimation();
    
    // Update music icon to match current audio state
    const state = this.audioManager.getState();
    this.updateMusicIcon(state.isPlaying);
  }

  override onHide(): void {
    this.stopAnimation();
  }

  protected override setupEventListeners(): void {
    super.setupEventListeners();

    // Music Player button
    const musicButton = this.element.querySelector('[data-action="music"]');
    if (musicButton) {
      musicButton.addEventListener('click', () => {
        console.log('[HQScreen] Music button clicked');
        
        // If music isn't playing yet, start it (handles first user interaction)
        const state = this.audioManager.getState();
        if (!state.isPlaying && !state.isPaused) {
          console.log('[HQScreen] Starting music playback');
          this.audioManager.play();
        }
        
        // Open playlist modal
        this.playlistModal.show();
      });
    }

    // Home button
    const homeButton = this.element.querySelector('[data-action="home"]');
    if (homeButton) {
      homeButton.addEventListener('click', () => {
        console.log('[HQScreen] Home button clicked - navigating to home decoration');
        this.eventSystem.emit('ui:show_screen', { screenId: 'home' });
      });
    }

    // Change Partner button
    const changePartnerButton = this.element.querySelector('[data-action="change-partner"]');
    if (changePartnerButton) {
      changePartnerButton.addEventListener('click', () => {
        this.showPartnerSelector();
      });
    }

    // DANCE button (replaces RAID)
    const danceButton = this.element.querySelector('[data-action="dance"]');
    if (danceButton) {
      danceButton.addEventListener('click', () => {
        console.log('[HQScreen] DANCE button clicked - launching Song Selection');
        this.eventSystem.emit('ui:show_screen', { screenId: 'song-selection' });
      });
    }
    
    // CREATE EDIT button (replaces Campaign)
    const editButton = this.element.querySelector('[data-action="create-edit"]');
    if (editButton) {
      editButton.addEventListener('click', () => {
        console.log('[HQScreen] CREATE EDIT button clicked - launching Chart Editor');
        this.eventSystem.emit('ui:show_screen', { screenId: 'chart-editor' });
      });
    }

    // Listen for partner favorite changes
    this.eventSystem.on('partner:favorite_changed', (data: { partnerId: string }) => {
      this.switchPartner(data.partnerId);
    });
    
    // Listen for audio state changes to update icon
    this.eventSystem.on('audio:state_changed', (data: { isPlaying: boolean }) => {
      this.updateMusicIcon(data.isPlaying);
    });
  }

  private setupPartnerCanvas(): void {
    this.partnerCanvas = this.element.querySelector('#partner-canvas') as HTMLCanvasElement;
    if (!this.partnerCanvas) return;

    this.ctx = this.partnerCanvas.getContext('2d');
    
    // Set canvas internal resolution to match frame size exactly
    this.partnerCanvas.width = this.FRAME_WIDTH;
    this.partnerCanvas.height = this.FRAME_HEIGHT;
    
    // Display size via CSS - 25% larger, show only top 2/3
    // 800px * 1.25 = 1000px total height
    // Show 2/3 = 667px visible, hide bottom 1/3 = 333px below screen
    this.partnerCanvas.style.width = 'auto';
    this.partnerCanvas.style.height = 'auto';
    this.partnerCanvas.style.maxHeight = '1000px'; // 25% larger than before (800px * 1.25)
    this.partnerCanvas.style.display = 'block';
    this.partnerCanvas.style.margin = '0 auto';
    this.partnerCanvas.style.position = 'relative';
    this.partnerCanvas.style.bottom = '-333px'; // Hide bottom 1/3 to show only top 2/3
    
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = 'high';
    }
  }

  private async loadPartnerSprites(): Promise<void> {
    const loadImage = (src: string): Promise<HTMLImageElement> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.src = src;
      });
    };

    try {
      // Load single combined spritesheet
      this.spriteSheet = await loadImage('./characters/zephyr_idle_blink_loop_spritesheet.png');
      
      console.log('[HQScreen] Partner spritesheet loaded', {
        src: './characters/zephyr_idle_blink_loop_spritesheet.png',
        complete: this.spriteSheet.complete,
        width: this.spriteSheet.width,
        height: this.spriteSheet.height
      });
    } catch (error) {
      console.error('[HQScreen] Failed to load spritesheet:', error);
    }
  }

  private startAnimation(): void {
    this.animate();
  }

  private stopAnimation(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private animate = (): void => {
    // Check if we're in a pause between loops
    if (this.isPaused) {
      if (performance.now() >= this.pauseEndTime) {
        // Pause is over, resume animation
        this.isPaused = false;
      } else {
        // Still paused, just draw the current frame and wait
        this.drawFrame();
        this.animationFrameId = requestAnimationFrame(this.animate);
        return;
      }
    }
    
    // Update frame
    this.updateFrame();
    
    // Draw current frame
    this.drawFrame();

    // Continue animation loop
    this.animationFrameId = requestAnimationFrame(this.animate);
  };

  private updateFrame(): void {
    // Advance frames at fixed intervals
    this.frameCount++;
    if (this.frameCount >= this.FRAME_DELAY) {
      this.frameCount = 0;
      
      // Advance to next frame
      this.currentFrame++;
      
      // Check if we completed the loop (reached the end)
      if (this.currentFrame >= this.TOTAL_FRAMES) {
        this.currentFrame = 0; // Reset to first frame
        
        // Start pause between loops for natural blink cadence
        this.isPaused = true;
        this.pauseEndTime = performance.now() + this.LOOP_PAUSE_DURATION;
        console.log('[HQScreen] Animation loop complete, pausing for', this.LOOP_PAUSE_DURATION, 'ms');
      }
    }
  }

  private drawFrame(): void {
    if (!this.ctx || !this.partnerCanvas || !this.spriteSheet || !this.spriteSheet.complete) return;

    // Clear canvas
    this.ctx.clearRect(0, 0, this.FRAME_WIDTH, this.FRAME_HEIGHT);

    // Draw current frame from spritesheet (horizontal layout)
    this.ctx.drawImage(
      this.spriteSheet,
      this.currentFrame * this.FRAME_WIDTH, 0, this.FRAME_WIDTH, this.FRAME_HEIGHT,  // source slice
      0, 0, this.FRAME_WIDTH, this.FRAME_HEIGHT  // destination (full canvas)
    );
  }

  private getPartnerById(partnerId: string): Partner {
    const partner = (partnersData as any).partners.find((p: Partner) => p.partnerId === partnerId);
    return partner || (partnersData as any).partners[0]; // Fallback to first partner
  }

  private switchPartner(partnerId: string): void {
    this.stopAnimation();
    this.currentPartner = this.getPartnerById(partnerId);

    // Reset animation state
    this.currentFrame = 0;
    this.frameCount = 0;
    this.isPaused = false;
    this.pauseEndTime = 0;
    
    // Reload spritesheet and restart animation
    this.loadPartnerSprites();
    this.startAnimation();

    console.log(`[HQScreen] Switched to partner: ${this.currentPartner.name}`);
  }

  private showPartnerSelector(): void {
    // TODO: Show modal to select favorite partner
    console.log('[HQScreen] Partner selector - coming soon');
    // For now, cycle through partners
    const partners = (partnersData as any).partners;
    const currentIndex = partners.findIndex((p: Partner) => p.partnerId === this.currentPartner.partnerId);
    const nextIndex = (currentIndex + 1) % partners.length;
    this.switchPartner(partners[nextIndex].partnerId);
  }
  
  /**
   * Update music icon based on playback state
   */
  private updateMusicIcon(isPlaying: boolean): void {
    const musicButton = this.element.querySelector('[data-action="music"]');
    if (!musicButton) return;
    
    const icon = musicButton.querySelector('.material-symbols-outlined');
    if (!icon) return;
    
    if (isPlaying) {
      icon.textContent = 'graphic_eq';
      icon.classList.add('music-visualizer');
    } else {
      icon.textContent = 'music_note';
      icon.classList.remove('music-visualizer');
    }
  }

}
