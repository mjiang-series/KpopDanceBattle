// Audio Manager - Handles music playback for the game
import { EventSystem } from './EventSystem';

export interface PlaylistTrack {
  id: string;
  title: string;
  filename: string;
  order: number;
  character: 'player' | 'zephyr' | 'kai' | 'n'; // Character association
}

export type LoopMode = 'off' | 'all' | 'one';
export type PlaylistFilter = 'all' | 'player' | 'zephyr' | 'kai' | 'n';

export class AudioManager {
  private eventSystem: EventSystem;
  private audio: HTMLAudioElement | null = null;
  private allTracks: PlaylistTrack[] = []; // All tracks unfiltered
  private playlist: PlaylistTrack[] = []; // Current filtered playlist
  private currentTrackIndex: number = 0;
  private isPlaying: boolean = false;
  private isPaused: boolean = false;
  private shuffleMode: boolean = false;
  private loopMode: LoopMode = 'all'; // Default to loop all
  private shuffleOrder: number[] = [];
  private currentFilter: PlaylistFilter = 'all'; // Current playlist filter
  
  // Track if we're on HQ screen
  private isOnHQScreen: boolean = false;
  
  // Track if user has interacted (for autoplay policy)
  private hasUserInteracted: boolean = false;

  constructor(eventSystem: EventSystem) {
    this.eventSystem = eventSystem;
    this.initializePlaylist();
    this.setupEventListeners();
    
    console.log('[AudioManager] Initialized with', this.playlist.length, 'tracks');
  }
  
  private initializePlaylist(): void {
    // Define ALL tracks from all character folders
    this.allTracks = [
      // Player tracks
      { id: 'bloodmoon', title: 'Bloodmoon Halo', filename: './audio/songs/player/1. Bloodmoon Halo.mp3', order: 1, character: 'player' },
      { id: 'venomous', title: 'Venomous Love', filename: './audio/songs/player/2. Venomous Love.mp3', order: 2, character: 'player' },
      { id: 'until-tomorrow', title: 'Until Tomorrow', filename: './audio/songs/player/10. Until Tomorrow.mp3', order: 10, character: 'player' },
      
      // Zephyr tracks
      { id: 'one-shot', title: 'One Shot', filename: './audio/songs/zephyr/One Shot.mp3', order: 20, character: 'zephyr' },
      { id: 'edge-of-limit', title: 'Edge of Limit', filename: './audio/songs/zephyr/Edge of Limit.mp3', order: 21, character: 'zephyr' },
      
      // Kai tracks
      { id: 'illusion', title: 'Illusion', filename: './audio/songs/kai/Illusion.mp3', order: 30, character: 'kai' },
      
      // N tracks
      { id: 'echoes', title: 'Echoes', filename: './audio/songs/n/Echoes.mp3', order: 40, character: 'n' }
    ];
    
    // Sort by order
    this.allTracks.sort((a, b) => a.order - b.order);
    
    // Initialize with 'all' filter
    this.setFilter('all');
  }
  
  private setupEventListeners(): void {
    // Listen for screen changes
    this.eventSystem.on('ui:screen_shown', (data: { screenId: string }) => {
      const wasOnHQ = this.isOnHQScreen;
      this.isOnHQScreen = data.screenId === 'hq';
      
      if (this.isOnHQScreen && !wasOnHQ) {
        // Returned to HQ - resume if not intentionally paused and user has interacted
        if (!this.isPaused && !this.isPlaying && this.hasUserInteracted) {
          this.play();
        }
      } else if (!this.isOnHQScreen && wasOnHQ) {
        // Left HQ - pause music
        if (this.isPlaying) {
          this.pause();
          this.isPaused = false; // Reset pause flag when leaving (not intentional pause)
        }
      }
    });
  }
  
  /**
   * Play current track
   */
  public play(): void {
    // Mark that user has interacted (for autoplay policy)
    this.hasUserInteracted = true;
    
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.addEventListener('ended', () => this.onTrackEnded());
      this.audio.addEventListener('error', (e) => {
        console.error('[AudioManager] Error loading track:', e);
      });
    }
    
    const track = this.getCurrentTrack();
    if (!track) return;
    
    if (this.audio.src !== track.filename) {
      this.audio.src = track.filename;
      this.audio.load();
    }
    
    this.audio.play().then(() => {
      this.isPlaying = true;
      this.isPaused = false;
      this.eventSystem.emit('audio:state_changed', { isPlaying: true, track });
      console.log('[AudioManager] Playing:', track.title);
    }).catch(err => {
      console.error('[AudioManager] Playback failed:', err);
      // If playback fails, notify UI to update state
      this.isPlaying = false;
      this.eventSystem.emit('audio:state_changed', { isPlaying: false });
    });
  }
  
  /**
   * Pause current track
   */
  public pause(): void {
    if (this.audio) {
      this.audio.pause();
      this.isPlaying = false;
      this.isPaused = true;
      this.eventSystem.emit('audio:state_changed', { isPlaying: false });
      console.log('[AudioManager] Paused');
    }
  }
  
  /**
   * Play a specific track by index
   */
  public playTrack(index: number): void {
    if (index < 0 || index >= this.playlist.length) return;
    
    this.currentTrackIndex = index;
    this.play();
  }
  
  /**
   * Play next track
   */
  public next(): void {
    if (this.shuffleMode) {
      const currentShuffleIndex = this.shuffleOrder.indexOf(this.currentTrackIndex);
      const nextShuffleIndex = (currentShuffleIndex + 1) % this.shuffleOrder.length;
      this.currentTrackIndex = this.shuffleOrder[nextShuffleIndex];
    } else {
      this.currentTrackIndex = (this.currentTrackIndex + 1) % this.playlist.length;
    }
    this.play();
  }
  
  /**
   * Play previous track
   */
  public previous(): void {
    if (this.shuffleMode) {
      const currentShuffleIndex = this.shuffleOrder.indexOf(this.currentTrackIndex);
      const prevShuffleIndex = (currentShuffleIndex - 1 + this.shuffleOrder.length) % this.shuffleOrder.length;
      this.currentTrackIndex = this.shuffleOrder[prevShuffleIndex];
    } else {
      this.currentTrackIndex = (this.currentTrackIndex - 1 + this.playlist.length) % this.playlist.length;
    }
    this.play();
  }
  
  /**
   * Handle track ended
   */
  private onTrackEnded(): void {
    console.log('[AudioManager] Track ended, loop mode:', this.loopMode);
    
    if (this.loopMode === 'one') {
      // Loop current track
      this.play();
    } else if (this.loopMode === 'all') {
      // Play next track
      this.next();
    } else {
      // Stop at end
      this.isPlaying = false;
      this.eventSystem.emit('audio:state_changed', { isPlaying: false });
    }
  }
  
  /**
   * Toggle shuffle mode
   */
  public toggleShuffle(): void {
    this.shuffleMode = !this.shuffleMode;
    if (this.shuffleMode) {
      this.resetShuffleOrder();
    }
    this.eventSystem.emit('audio:shuffle_changed', { shuffleMode: this.shuffleMode });
    console.log('[AudioManager] Shuffle:', this.shuffleMode);
  }
  
  /**
   * Cycle through loop modes: off -> all -> one -> off
   */
  public cycleLoopMode(): void {
    if (this.loopMode === 'off') {
      this.loopMode = 'all';
    } else if (this.loopMode === 'all') {
      this.loopMode = 'one';
    } else {
      this.loopMode = 'off';
    }
    this.eventSystem.emit('audio:loop_changed', { loopMode: this.loopMode });
    console.log('[AudioManager] Loop mode:', this.loopMode);
  }
  
  /**
   * Reset shuffle order
   */
  private resetShuffleOrder(): void {
    this.shuffleOrder = this.playlist.map((_, i) => i);
    // Fisher-Yates shuffle
    for (let i = this.shuffleOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.shuffleOrder[i], this.shuffleOrder[j]] = [this.shuffleOrder[j], this.shuffleOrder[i]];
    }
  }
  
  /**
   * Get current track
   */
  public getCurrentTrack(): PlaylistTrack | null {
    return this.playlist[this.currentTrackIndex] || null;
  }
  
  /**
   * Get current track index
   */
  public getCurrentTrackIndex(): number {
    return this.currentTrackIndex;
  }
  
  /**
   * Get all tracks
   */
  public getPlaylist(): PlaylistTrack[] {
    return this.playlist;
  }
  
  /**
   * Set playlist filter by character
   */
  public setFilter(filter: PlaylistFilter): void {
    this.currentFilter = filter;
    
    // Filter tracks by character
    if (filter === 'all') {
      this.playlist = [...this.allTracks];
    } else {
      this.playlist = this.allTracks.filter(track => track.character === filter);
    }
    
    // Reset current track index if out of bounds
    if (this.currentTrackIndex >= this.playlist.length) {
      this.currentTrackIndex = 0;
    }
    
    // Reset shuffle order
    this.resetShuffleOrder();
    
    // Emit event
    this.eventSystem.emit('audio:filter_changed', { filter, playlistLength: this.playlist.length });
    console.log(`[AudioManager] Filter changed to: ${filter} (${this.playlist.length} tracks)`);
  }
  
  /**
   * Get current filter
   */
  public getCurrentFilter(): PlaylistFilter {
    return this.currentFilter;
  }
  
  /**
   * Get playback state
   */
  public getState() {
    return {
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      shuffleMode: this.shuffleMode,
      loopMode: this.loopMode,
      currentTrack: this.getCurrentTrack(),
      currentTrackIndex: this.currentTrackIndex,
      currentFilter: this.currentFilter
    };
  }
}
