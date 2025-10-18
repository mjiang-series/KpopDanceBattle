// Cinematic Player Component
// Plays pre-rendered cinematic sequences before campaign chapters

export class CinematicPlayer {
  private overlay: HTMLElement | null = null;
  private isPlaying: boolean = false;
  
  /**
   * Play a cinematic sequence
   * @param cinematicId - ID of the cinematic to play (e.g., 'chapter1_intro')
   * @param onComplete - Callback when cinematic finishes or is skipped
   */
  public async play(cinematicId: string, onComplete: () => void): Promise<void> {
    if (this.isPlaying) {
      console.warn('[CinematicPlayer] Already playing a cinematic');
      return;
    }
    
    this.isPlaying = true;
    this.createOverlay(cinematicId, onComplete);
  }
  
  private createOverlay(cinematicId: string, onComplete: () => void): void {
    // Create full-screen overlay
    this.overlay = document.createElement('div');
    this.overlay.className = 'cinematic-overlay';
    this.overlay.innerHTML = `
      <iframe 
        src="./cinematics/${cinematicId}.html" 
        class="cinematic-iframe"
        allowfullscreen
      ></iframe>
      <button class="cinematic-skip-btn">
        <span class="material-icons">fast_forward</span>
        Skip
      </button>
    `;
    
    // Add to body
    document.body.appendChild(this.overlay);
    
    // Skip button handler
    const skipBtn = this.overlay.querySelector('.cinematic-skip-btn');
    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        this.close(onComplete);
      });
    }
    
    // Auto-close after duration (15 seconds for chapter intros)
    setTimeout(() => {
      if (this.isPlaying) {
        this.close(onComplete);
      }
    }, 15000);
  }
  
  private close(onComplete: () => void): void {
    if (!this.isPlaying) return;
    
    this.isPlaying = false;
    
    if (this.overlay) {
      this.overlay.style.opacity = '0';
      setTimeout(() => {
        this.overlay?.remove();
        this.overlay = null;
        onComplete();
      }, 300);
    } else {
      onComplete();
    }
  }
}

