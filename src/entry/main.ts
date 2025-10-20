// Main entry point for Kpop Dance Battle game
import { GameStateManager } from '../systems/GameState';
import { EventSystem } from '../systems/EventSystem';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioManager } from '../systems/AudioManager';
import { UIManager } from '../ui/UIManager';
import { HQScreen } from '../ui/HQScreen';
import { GachaSystem } from '../systems/GachaSystem';
import { NotificationsOverlay } from '../ui/components/NotificationsOverlay';
import { DMListScreen } from '../ui/DMListScreen';
import { DMScreen } from '../ui/DMScreen';
import { PartnerSelectionModal } from '../ui/components/PartnerSelectionModal';
import { MemoriesScreen } from '../ui/MemoriesScreen';
import { RecallScreen } from '../ui/RecallScreen';
import { MemoryDetailModal } from '../ui/components/MemoryDetailModal';
import { GachaResultsModal } from '../ui/components/GachaResultsModal';
import { VoiceCallOverlay } from '../ui/components/VoiceCallOverlay';
// Rhythm game imports (replace combat/campaign)
import { SongSelectionScreen } from '../ui/SongSelectionScreen';
import { RhythmGameplayScreen } from '../ui/RhythmGameplayScreen';
import { ChartEditorScreen } from '../ui/ChartEditorScreen';
// import VenusAPI from 'venus-sdk-api';

class KpopDanceBattleGame {
  private eventSystem: EventSystem;
  private gameState: GameStateManager;
  private saveSystem: SaveSystem;
  private audioManager: AudioManager;
  private uiManager: UIManager;
  private gachaSystem: GachaSystem;
  private voiceCallOverlay: VoiceCallOverlay;
  private partnerSelectionModal: PartnerSelectionModal;
  private isInitialized: boolean = false;

  constructor() {
    console.log('[KpopDanceBattle] Initializing game...');
    
    // Initialize core systems
    this.eventSystem = new EventSystem(true); // Debug mode enabled
    this.gameState = new GameStateManager();
    this.saveSystem = new SaveSystem(this.eventSystem);
    this.audioManager = new AudioManager(this.eventSystem);
    this.uiManager = new UIManager(this.eventSystem);
    this.gachaSystem = new GachaSystem(this.eventSystem, this.gameState);
    this.voiceCallOverlay = new VoiceCallOverlay(this.eventSystem);
    
    // Initialize modals
    this.partnerSelectionModal = new PartnerSelectionModal(this.eventSystem, this.gameState);
    
    // Initialize Memories/Abilities modals
    new MemoryDetailModal(this.eventSystem, this.gameState);
    new GachaResultsModal(this.eventSystem, this.gameState);
    
    // Initialize UI components
    new NotificationsOverlay(this.eventSystem, this.gameState);

    this.setupSystemIntegration();
    this.setupEventListeners();
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // console.log('[KpopDanceBattle] Initializing Venus SDK...');
      // await VenusAPI.initializeAsync();
      
      console.log('[KpopDanceBattle] Loading game data...');
      
      // Check for reset parameter (useful for testing on Vibeforge)
      const urlParams = new URLSearchParams(window.location.search);
      const shouldReset = urlParams.has('reset') || urlParams.has('cleardata');
      
      if (shouldReset) {
        console.log('[KpopDanceBattle] Reset parameter detected - clearing save data');
        localStorage.clear();
        sessionStorage.clear();
        // Reload without the parameter
        const url = new URL(window.location.href);
        url.searchParams.delete('reset');
        url.searchParams.delete('cleardata');
        window.location.href = url.toString();
        return;
      }
      
      // Try to load existing save data
      const savedState = await this.saveSystem.load();
      if (savedState) {
        console.log('[KpopDanceBattle] Save data loaded successfully');
        this.gameState.setState(savedState);
      }

      // Initialize UI screens
      this.initializeScreens();

      // Start auto-save
      this.saveSystem.startAutoSave(() => this.gameState.getState());

      // Show initial screen
      this.showInitialScreen();

      this.isInitialized = true;
      console.log('[KpopDanceBattle] Game initialized successfully');

    } catch (error) {
      console.error('[KpopDanceBattle] Failed to initialize game:', error);
      this.uiManager.showError('Failed to initialize game. Please refresh and try again.');
    }
  }

  private setupSystemIntegration(): void {
    // Connect save system to game state
    this.gameState.setSaveCallback((state) => {
      this.saveSystem.save(state, { compress: true, validate: false, backup: false });
    });
  }

  private setupEventListeners(): void {
    // Game lifecycle events
    this.eventSystem.on('game:start_new', this.startNewGame.bind(this));
    this.eventSystem.on('game:continue', this.continueGame.bind(this));
    this.eventSystem.on('game:save', this.saveGame.bind(this));
    this.eventSystem.on('game:reset', this.resetGame.bind(this));
    this.eventSystem.on('game:reload', this.reloadGame.bind(this));

    // UI navigation events
    this.eventSystem.on('ui:show_screen', (data) => {
      if (data.screenId === 'memories') {
        // Handle memories (ability collection) screen
        let screen = this.uiManager.getScreen('memories') as MemoriesScreen;
        
        if (!screen) {
          screen = new MemoriesScreen(
            'memories',
            this.eventSystem,
            this.gameState
          );
          this.uiManager.registerScreen(screen);
        }
        
        this.uiManager.showScreen(screen.id, data.data);
      } else if (data.screenId === 'recall') {
        // Handle recall (gacha) screen
        let screen = this.uiManager.getScreen('recall') as RecallScreen;
        
        if (!screen) {
          screen = new RecallScreen(
            'recall',
            this.eventSystem,
            this.gameState
          );
          this.uiManager.registerScreen(screen);
        }
        
        this.uiManager.showScreen(screen.id, data.data);
      } else if (data.screenId === 'song-selection') {
        // Handle song selection screen
        let screen = this.uiManager.getScreen('song-selection') as SongSelectionScreen;
        
        if (!screen) {
          screen = new SongSelectionScreen(
            'song-selection',
            this.eventSystem,
            this.gameState
          );
          this.uiManager.registerScreen(screen);
        }
        
        this.uiManager.showScreen(screen.id, data.data);
      } else if (data.screenId === 'rhythm-gameplay') {
        // Handle rhythm gameplay screen
        let screen = this.uiManager.getScreen('rhythm-gameplay') as RhythmGameplayScreen;
        
        if (!screen) {
          screen = new RhythmGameplayScreen(
            'rhythm-gameplay',
            this.eventSystem,
            this.gameState,
            this.audioManager
          );
          this.uiManager.registerScreen(screen);
        }
        
        this.uiManager.showScreen(screen.id, data.params);
      } else if (data.screenId === 'chart-editor') {
        // Handle chart editor screen
        let screen = this.uiManager.getScreen('chart-editor') as ChartEditorScreen;
        
        if (!screen) {
          screen = new ChartEditorScreen(
            'chart-editor',
            this.eventSystem,
            this.gameState
          );
          this.uiManager.registerScreen(screen);
        }
        
        this.uiManager.showScreen(screen.id, data.data);
      } else if (data.screenId === 'dm-list') {
        // Handle DM list screen
        const screen = new DMListScreen(
          'dm-list',
          this.eventSystem,
          this.gameState
        );
        
        this.uiManager.registerScreen(screen);
        this.uiManager.showScreen(screen.id, data.data);
      } else if (data.screenId === 'dm' && data.params?.npcId) {
        // Handle individual DM screen with unique ID per NPC
        const dmScreenId = `dm-${data.params.npcId}`;
        let screen = this.uiManager.getScreen(dmScreenId);
        
        if (!screen) {
          screen = new DMScreen(
            dmScreenId,
            this.eventSystem,
            this.gameState
          );
          this.uiManager.registerScreen(screen);
        }
        
        this.uiManager.showScreen(dmScreenId, data.params);
      } else {
        this.uiManager.showScreen(data.screenId, data);
      }
    });

    this.eventSystem.on('ui:show_overlay', (data) => {
      this.uiManager.showOverlay(data.overlayId, data);
    });
    
    // Handle modal show events
    this.eventSystem.on('modal:show', (data: { modalType: string; currentPartner?: string; partnerId?: string }) => {
      if (data.modalType === 'partner-selection') {
        this.partnerSelectionModal.show(data.currentPartner || 'zephyr');
      }
    });

    // Add navigate back handler
    this.eventSystem.on('ui:navigate_back', () => {
      // For now, use browser history which will maintain proper navigation
      // In the future, we could maintain our own navigation stack
      window.history.back();
    });

    // Tutorial and progression events
    this.eventSystem.on('tutorial:start', this.startTutorial.bind(this));
    this.eventSystem.on('tutorial:complete_step', this.completeTutorialStep.bind(this));

    // Pet and gacha events
    this.eventSystem.on('gacha:pull', this.handleGachaPull.bind(this));
    this.eventSystem.on('pet:assign', this.handlePetAssignment.bind(this));

    // Shift management events
    this.eventSystem.on('shift:start', this.startShift.bind(this));
    this.eventSystem.on('shift:complete', this.completeShift.bind(this));

    // Blog and memory events
    this.eventSystem.on('memory:publish', this.publishMemory.bind(this));
    this.eventSystem.on('blog:update', this.updateBlog.bind(this));

    // NPC interaction events
    this.eventSystem.on('npc:send_dm', this.sendNPCMessage.bind(this));
    this.eventSystem.on('npc:start_call', this.startVoiceCall.bind(this));

    // Rhythm game events
    this.eventSystem.on('rhythm:song_complete', (data: { songId: string; score: number; grade: string }) => {
      console.log('[KpopDanceBattle] Song complete!', data);
      
      // Show results screen (to be implemented) or return to song selection
      this.eventSystem.emit('ui:show_screen', { screenId: 'song-selection' });
    });

    // Error handling
    this.eventSystem.on('game:error', (error) => {
      console.error('[PetCafe] Game error:', error);
      this.uiManager.showError(error.message || 'An unexpected error occurred');
    });
  }

  private initializeScreens(): void {
    // Register HQ screen (main menu)
    const hqScreen = new HQScreen('hq', this.eventSystem, this.gameState, this.audioManager);
    this.uiManager.registerScreen(hqScreen);

    // Log viewport info for debugging
    console.log(`[KpopDanceBattle] Initializing screens - Viewport: ${window.innerWidth}x${window.innerHeight}`);
    console.log('[KpopDanceBattle] HQ Screen registered');
  }

  private showInitialScreen(): void {
    // Always show HQ screen (no title screen for now)
    this.uiManager.showScreen('hq');
    
    // Note: Music will start when user clicks the music button (browser autoplay policy)
  }

  // Game lifecycle methods
  private async startNewGame(): Promise<void> {
    console.log('[KpopDanceBattle] Starting new game...');
    
    try {
      // Reset game state to initial values
      this.gameState.resetState();
      
      // TODO: Add starter abilities
      // TODO: Set default favorite partner (Zephyr)
      
      // Save the initial state
      await this.saveGame();
      
      // Navigate to HQ
      this.uiManager.showScreen('hq');
      
    } catch (error) {
      console.error('[KpopDanceBattle] Failed to start new game:', error);
      this.uiManager.showError('Failed to start new game');
    }
  }

  private async continueGame(): Promise<void> {
    console.log('[KpopDanceBattle] Continuing existing game...');
    
    try {
      const savedState = await this.saveSystem.load();
      if (savedState) {
        // Restore the saved state
        this.gameState.setState(savedState);
        
        // Navigate to HQ
        this.uiManager.showScreen('hq');
        this.uiManager.showSuccess('Welcome back!');
      } else {
        console.log('[KpopDanceBattle] No save data found, starting new game');
        this.startNewGame();
      }
    } catch (error) {
      console.error('[KpopDanceBattle] Failed to continue game:', error);
      this.uiManager.showError('Failed to load save data');
    }
  }

  private async saveGame(): Promise<void> {
    const success = await this.saveSystem.save(this.gameState.getState());
    if (!success) {
      this.uiManager.showError('Failed to save game');
    }
    // Success saves are silent - no notification needed
  }

  private resetGame(): void {
    if (confirm('Are you sure you want to reset all progress? This cannot be undone.')) {
      this.saveSystem.deleteSave();
      location.reload();
    }
  }

  private async reloadGame(): Promise<void> {
    console.log('[KpopDanceBattle] Reloading game state...');
    try {
      const savedState = await this.saveSystem.load();
      if (savedState) {
        this.gameState.setState(savedState);
        this.eventSystem.emit('game:state_loaded');
        this.eventSystem.emit('game:state_updated');
      }
    } catch (error) {
      console.error('[KpopDanceBattle] Failed to reload game:', error);
      this.uiManager.showError('Failed to reload game state');
    }
  }

  // Tutorial system (simplified for Phase 1)
  private startTutorial(): void {
    console.log('[KpopDanceBattle] Starting tutorial...');
    
    // Show intro scene
    this.eventSystem.emit('scene:play', { sceneId: 'game_intro' });
    
    // Unlock gacha for first pet pull
    this.gameState.unlock('features', 'gacha');
    // Tutorial is now handled by individual screens
  }

  private completeTutorialStep(data: { step: string }): void {
    console.log(`[KpopDanceBattle] Tutorial step completed: ${data.step}`);
    
    switch (data.step) {
      case 'first_gacha':
        this.gameState.unlock('features', 'shifts');
        // Tutorial is now handled by individual screens
        break;
      case 'first_shift':
        this.gameState.unlock('features', 'blog');
        // Tutorial is now handled by individual screens
        break;
      case 'first_blog':
        this.uiManager.showSuccess('Tutorial complete! You\'re ready to run your café.');
        break;
    }
  }

  // Gacha system placeholder
  private handleGachaPull(data: { type: '1x' | '10x' }): void {
    console.log(`[KpopDanceBattle] Gacha pull: ${data.type}`);
    // Placeholder for gacha logic
    this.uiManager.showSuccess('Gacha pull completed!');
  }

  // Pet management placeholder (to be removed)
  private handlePetAssignment(data: { petId: string; sectionId: string }): void {
    console.log(`[KpopDanceBattle] Pet ${data.petId} assigned to ${data.sectionId}`);
    // Placeholder for pet assignment logic
  }

  // Shift management placeholders (to be removed)
  private startShift(data: { sectionId: string; petIds: string[] }): void {
    console.log(`[KpopDanceBattle] Starting shift in ${data.sectionId} with pets:`, data.petIds);
    // Placeholder for shift start logic
  }

  private completeShift(data: { shiftId: string }): void {
    console.log(`[KpopDanceBattle] Completing shift: ${data.shiftId}`);
    // Placeholder for shift completion logic
  }

  // Blog system placeholders (to be removed)
  private publishMemory(data: { memoryId: string; caption: string; npcTag?: string }): void {
    console.log(`[KpopDanceBattle] Publishing memory: ${data.memoryId}`);
    // Placeholder for memory publishing logic
  }

  private updateBlog(): void {
    console.log('[KpopDanceBattle] Updating blog feed');
    // Placeholder for blog update logic
  }

  // NPC interaction placeholders (adapt to Partner system)
  private sendNPCMessage(data: { npcId: string; message: string }): void {
    console.log(`[KpopDanceBattle] Sending message to ${data.npcId}: ${data.message}`);
    // Placeholder for NPC message logic
  }

  private startVoiceCall(data: { npcId: string }): void {
    console.log(`[KpopDanceBattle] Starting voice call with ${data.npcId}`);
    // Placeholder for voice call logic
  }

  // Public methods for debugging
  public getGameState() {
    return this.gameState.getState();
  }

  public getGameStateManager() {
    return this.gameState;
  }

  public getEventSystem() {
    return this.eventSystem;
  }

  public getSaveSystem() {
    return this.saveSystem;
  }

  public getAudioManager() {
    return this.audioManager;
  }

  public getGachaSystem() {
    return this.gachaSystem;
  }

  public getVoiceCallOverlay() {
    return this.voiceCallOverlay;
  }

}

// Initialize and start the game when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
  console.log('[KpopDanceBattle] DOM loaded, starting game...');
  
  try {
    const game = new KpopDanceBattleGame();
    await game.initialize();
    
    // Make game instance available globally for debugging
    (window as any).KpopDanceBattle = {
      game,
      getGameState: () => game.getGameState(),
      getGameStateManager: () => game.getGameStateManager(),
      getVoiceCallOverlay: () => game.getVoiceCallOverlay(),
      getEventSystem: () => game.getEventSystem(),
      getSaveSystem: () => game.getSaveSystem(),
      getGachaSystem: () => game.getGachaSystem(),
      getAudioManager: () => game.getAudioManager()
    };
    
    // Load validation tools in development mode
    if (process.env.NODE_ENV === 'development') {
      import('../validation/validate-all').then(() => {
        // Module loads and registers functions automatically
      }).catch(err => {
        console.warn('Validation tools not available:', err);
      });
    }
    
  } catch (error) {
    console.error('[KpopDanceBattle] Failed to start game:', error);
    
    // Show basic error message if UI system isn't available
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #ff6b6b;
      color: white;
      padding: 20px;
      border-radius: 8px;
      text-align: center;
      z-index: 10000;
    `;
    errorDiv.innerHTML = `
      <h3>Failed to start Kpop Dance Battle</h3>
      <p>Please refresh the page and try again.</p>
      <button onclick="location.reload()" style="margin-top: 10px; padding: 8px 16px;">Refresh</button>
    `;
    document.body.appendChild(errorDiv);
  }
});

export { KpopDanceBattleGame };
