// Playlist Modal - Shows music player controls and playlist
import { EventSystem } from '../../systems/EventSystem';
import { AudioManager, PlaylistTrack, LoopMode, PlaylistFilter } from '../../systems/AudioManager';

export class PlaylistModal {
  private eventSystem: EventSystem;
  private audioManager: AudioManager;
  private modal: HTMLElement | null = null;
  
  constructor(eventSystem: EventSystem, audioManager: AudioManager) {
    this.eventSystem = eventSystem;
    this.audioManager = audioManager;
    this.setupEventListeners();
  }
  
  private setupEventListeners(): void {
    // Listen for audio state changes to update UI
    this.eventSystem.on('audio:state_changed', () => {
      if (this.modal) {
        this.updatePlaylist();
      }
    });
    
    this.eventSystem.on('audio:shuffle_changed', () => {
      if (this.modal) {
        this.updateControls();
      }
    });
    
    this.eventSystem.on('audio:loop_changed', () => {
      if (this.modal) {
        this.updateControls();
      }
    });
    
    this.eventSystem.on('audio:filter_changed', () => {
      if (this.modal) {
        this.updatePlaylist();
        this.updateFilterTabs();
      }
    });
  }
  
  /**
   * Show the playlist modal
   */
  public show(): void {
    if (this.modal) {
      this.modal.remove();
    }
    
    this.modal = this.createModal();
    document.body.appendChild(this.modal);
    
    // Animate in
    setTimeout(() => {
      if (this.modal) {
        this.modal.classList.add('visible');
      }
    }, 10);
  }
  
  /**
   * Hide the playlist modal
   */
  public hide(): void {
    if (!this.modal) return;
    
    this.modal.classList.remove('visible');
    setTimeout(() => {
      if (this.modal) {
        this.modal.remove();
        this.modal = null;
      }
    }, 300);
  }
  
  /**
   * Create the modal element
   */
  private createModal(): HTMLElement {
    const modal = document.createElement('div');
    modal.className = 'playlist-modal-overlay';
    modal.innerHTML = `
      <div class="playlist-modal">
        <div class="playlist-header">
          <h2>Music Playlist</h2>
          <button class="playlist-close-btn" data-action="close">
            <span class="material-icons">close</span>
          </button>
        </div>
        
        <div class="playlist-filter-tabs">
          <button class="filter-tab" data-filter="all">ALL</button>
          <button class="filter-tab" data-filter="player">YOU</button>
          <button class="filter-tab" data-filter="zephyr">ZEPHYR</button>
          <button class="filter-tab" data-filter="kai">KAI</button>
          <button class="filter-tab" data-filter="n">N</button>
        </div>
        
        <div class="playlist-controls">
          <button class="playlist-control-btn" data-action="shuffle" title="Shuffle">
            <span class="material-icons">shuffle</span>
          </button>
          <button class="playlist-control-btn" data-action="loop" title="Loop">
            <span class="material-icons">repeat</span>
          </button>
        </div>
        
        <div class="playlist-tracks">
          ${this.renderPlaylist()}
        </div>
      </div>
    `;
    
    // Attach event listeners
    this.attachEventListeners(modal);
    
    // Update controls and filter tabs to show active states
    setTimeout(() => {
      this.updateControls();
      this.updateFilterTabs();
    }, 0);
    
    return modal;
  }
  
  /**
   * Render the playlist
   */
  private renderPlaylist(): string {
    const playlist = this.audioManager.getPlaylist();
    const currentIndex = this.audioManager.getCurrentTrackIndex();
    const state = this.audioManager.getState();
    
    return playlist.map((track, index) => {
      const isCurrent = index === currentIndex;
      const isPlaying = isCurrent && state.isPlaying;
      
      return `
        <div class="playlist-track ${isCurrent ? 'current' : ''}" data-track-index="${index}">
          <div class="track-info">
            <span class="track-title">${track.title}</span>
          </div>
          <button class="track-play-btn" data-action="${isPlaying ? 'pause' : 'play'}" data-track-index="${index}">
            <span class="material-icons">${isPlaying ? 'pause' : 'play_arrow'}</span>
          </button>
        </div>
      `;
    }).join('');
  }
  
  /**
   * Update playlist UI
   */
  private updatePlaylist(): void {
    if (!this.modal) return;
    
    const tracksContainer = this.modal.querySelector('.playlist-tracks');
    if (tracksContainer) {
      tracksContainer.innerHTML = this.renderPlaylist();
      this.attachTrackListeners(tracksContainer);
    }
  }
  
  /**
   * Update control buttons
   */
  private updateControls(): void {
    if (!this.modal) return;
    
    const state = this.audioManager.getState();
    
    // Update shuffle button
    const shuffleBtn = this.modal.querySelector('[data-action="shuffle"]');
    if (shuffleBtn) {
      if (state.shuffleMode) {
        shuffleBtn.classList.add('active');
      } else {
        shuffleBtn.classList.remove('active');
      }
    }
    
    // Update loop button
    const loopBtn = this.modal.querySelector('[data-action="loop"]');
    if (loopBtn) {
      const loopIcon = loopBtn.querySelector('.material-icons');
      if (loopIcon) {
        if (state.loopMode === 'one') {
          loopIcon.textContent = 'repeat_one';
          loopBtn.classList.add('active');
        } else if (state.loopMode === 'all') {
          loopIcon.textContent = 'repeat';
          loopBtn.classList.add('active');
        } else {
          loopIcon.textContent = 'repeat';
          loopBtn.classList.remove('active');
        }
      }
    }
  }
  
  /**
   * Update filter tab active states
   */
  private updateFilterTabs(): void {
    if (!this.modal) return;
    
    const currentFilter = this.audioManager.getCurrentFilter();
    const filterTabs = this.modal.querySelectorAll('.filter-tab');
    
    filterTabs.forEach(tab => {
      const filter = tab.getAttribute('data-filter');
      if (filter === currentFilter) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });
  }
  
  /**
   * Attach event listeners to modal
   */
  private attachEventListeners(modal: HTMLElement): void {
    // Close button
    const closeBtn = modal.querySelector('[data-action="close"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hide());
    }
    
    // Overlay click to close
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        this.hide();
      }
    });
    
    // Filter tabs
    const filterTabs = modal.querySelectorAll('.filter-tab');
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const filter = tab.getAttribute('data-filter') as PlaylistFilter;
        if (filter) {
          this.audioManager.setFilter(filter);
        }
      });
    });
    
    // Shuffle button
    const shuffleBtn = modal.querySelector('[data-action="shuffle"]');
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', () => {
        this.audioManager.toggleShuffle();
      });
    }
    
    // Loop button
    const loopBtn = modal.querySelector('[data-action="loop"]');
    if (loopBtn) {
      loopBtn.addEventListener('click', () => {
        this.audioManager.cycleLoopMode();
      });
    }
    
    // Track list
    const tracksContainer = modal.querySelector('.playlist-tracks');
    if (tracksContainer) {
      this.attachTrackListeners(tracksContainer);
    }
  }
  
  /**
   * Attach listeners to track elements
   */
  private attachTrackListeners(container: Element): void {
    const playBtns = container.querySelectorAll('.track-play-btn');
    playBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const action = btn.getAttribute('data-action');
        const indexStr = btn.getAttribute('data-track-index');
        if (!indexStr) return;
        
        const index = parseInt(indexStr);
        
        if (action === 'play') {
          this.audioManager.playTrack(index);
        } else if (action === 'pause') {
          this.audioManager.pause();
        }
      });
    });
  }
}

