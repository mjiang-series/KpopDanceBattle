// Persistent Header Component - Displays contextual info based on current screen
import { EventSystem } from '../../systems/EventSystem';
import { GameStateManager } from '../../systems/GameState';

export interface HeaderConfig {
  leftContent?: 'back' | 'player-info';
  rightContent?: 'currencies' | 'page-title' | 'actions' | 'none';
  pageTitle?: string;
  actions?: Array<{ icon: string; label: string; action: string }>;
  backTarget?: string; // Screen ID to return to
}

export class PersistentHeader {
  private element: HTMLElement;
  private eventSystem: EventSystem;
  private gameState: GameStateManager;
  private currentConfig: HeaderConfig | null = null;
  private screenData: any = null;

  constructor(eventSystem: EventSystem, gameState: GameStateManager) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.element = this.createElement();
    this.setupEventListeners();
  }

  private createElement(): HTMLElement {
    const header = document.createElement('header');
    header.className = 'persistent-header';
    header.style.display = 'none'; // Hidden by default
    return header;
  }

  private setupEventListeners(): void {
    // Listen for screen changes to update header configuration
    this.eventSystem.on('ui:screen_changed', (eventData: { screenId: string; data?: any }) => {
      this.screenData = eventData.data || null;
      this.updateForScreen(eventData.screenId);
    });

    // Listen for game state updates to refresh currencies/player info
    this.eventSystem.on('game:state_updated', () => {
      if (this.currentConfig) {
        this.render();
      }
    });

    // Handle back button clicks
    this.element.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      
      // Back button
      if (target.closest('.header-back-btn')) {
        e.preventDefault();
        if (this.currentConfig?.backTarget) {
          this.eventSystem.emit('ui:show_screen', { screenId: this.currentConfig.backTarget });
        }
      }
      
      // Action buttons
      const actionBtn = target.closest('[data-action]');
      if (actionBtn) {
        const action = actionBtn.getAttribute('data-action');
        if (action) {
          this.eventSystem.emit('header:action_clicked', { action });
        }
      }
    });
  }

  private updateForScreen(screenId: string): void {
    const config = this.getConfigForScreen(screenId);
    this.currentConfig = config;
    
    // Update screen elements to account for header presence
    const screens = document.querySelectorAll('.screen.with-unified-nav');
    
    if (config === null) {
      this.hide();
      // Remove has-header class from all screens
      screens.forEach(screen => screen.classList.remove('has-header'));
    } else {
      this.show();
      this.render();
      // Add has-header class to all screens
      screens.forEach(screen => screen.classList.add('has-header'));
    }
  }

  private getConfigForScreen(screenId: string): HeaderConfig | null {
    // HQ screen has no persistent header
    if (screenId === 'hq') {
      return null;
    }

    // Memories (Collection)
    if (screenId === 'memories') {
      return {
        leftContent: 'back',
        rightContent: 'page-title',
        pageTitle: 'Memories',
        backTarget: 'hq'
      };
    }

    // Recall (Gacha)
    if (screenId === 'recall') {
      return {
        leftContent: 'back',
        rightContent: 'currencies',
        backTarget: 'hq'
      };
    }

    // Raid Confirmation
    if (screenId === 'raid-confirmation') {
      // Check if campaign mode - if so, hide page title
      const isCampaignMode = this.screenData && this.screenData.mode === 'campaign';
      return {
        leftContent: 'back',
        rightContent: isCampaignMode ? 'none' : 'page-title',
        pageTitle: isCampaignMode ? undefined : 'Endless Raid',
        backTarget: isCampaignMode ? 'campaign' : 'hq'
      };
    }

    // Contact (DM List)
    if (screenId === 'dm-list') {
      return {
        leftContent: 'back',
        rightContent: 'page-title',
        pageTitle: 'Messages',
        backTarget: 'hq'
      };
    }

    // DM Thread
    if (screenId.startsWith('dm-')) {
      return {
        leftContent: 'back',
        rightContent: 'actions',
        actions: [
          { icon: 'call', label: 'Voice', action: 'voice_call' },
          { icon: 'videocam', label: 'Video', action: 'video_call' }
        ],
        backTarget: 'dm-list'
      };
    }

    // Story (Campaign)
    if (screenId === 'campaign') {
      return {
        leftContent: 'back',
        rightContent: 'none',
        backTarget: 'hq'
      };
    }

    // Home (Decoration)
    if (screenId === 'home') {
      return {
        leftContent: 'back',
        rightContent: 'currencies',
        backTarget: 'hq'
      };
    }

    // Default: show back button
    return {
      leftContent: 'back',
      rightContent: 'none',
      backTarget: 'hq'
    };
  }

  private render(): void {
    if (!this.currentConfig) return;

    const leftHTML = this.renderLeftContent(this.currentConfig);
    const rightHTML = this.renderRightContent(this.currentConfig);

    this.element.innerHTML = `
      <div class="header-left">
        ${leftHTML}
      </div>
      <div class="header-right">
        ${rightHTML}
      </div>
    `;
  }

  private renderLeftContent(config: HeaderConfig): string {
    if (config.leftContent === 'back') {
      return `
        <button class="header-back-btn" aria-label="Go back">
          <span class="material-icons-outlined">arrow_back</span>
        </button>
      `;
    }

    if (config.leftContent === 'player-info') {
      const player = this.gameState.getPlayer();
      return `
        <div class="header-player-info">
          <div class="player-avatar">
            <img src="characters/zephyr_portrait_fullbody_transparent.png" alt="Player" />
          </div>
          <div class="player-details">
            <span class="player-name">${player.name || 'Player'}</span>
            <span class="player-level">Lv ${player.level || 1}</span>
          </div>
        </div>
      `;
    }

    return '';
  }

  private renderRightContent(config: HeaderConfig): string {
    if (config.rightContent === 'currencies') {
      const player = this.gameState.getPlayer();
      // TODO: Add actual currency properties to Player model
      const tickets = 10; // Placeholder
      const diamonds = 50; // Placeholder
      const coins = 1250; // Placeholder

      return `
        <div class="header-currencies">
          <div class="currency-item">
            <span class="material-icons">confirmation_number</span>
            <span class="currency-value">${tickets}</span>
          </div>
          <div class="currency-item">
            <span class="material-icons">diamond</span>
            <span class="currency-value">${diamonds}</span>
          </div>
        </div>
      `;
    }

    if (config.rightContent === 'page-title' && config.pageTitle) {
      return `
        <div class="header-page-title">
          <h1>${config.pageTitle}</h1>
        </div>
      `;
    }

    if (config.rightContent === 'actions' && config.actions) {
      return `
        <div class="header-actions">
          ${config.actions.map(action => `
            <button class="header-action-btn" data-action="${action.action}" aria-label="${action.label}">
              <span class="material-icons-outlined">${action.icon}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    return '';
  }

  public getElement(): HTMLElement {
    return this.element;
  }

  public show(): void {
    this.element.style.display = 'flex';
  }

  public hide(): void {
    this.element.style.display = 'none';
  }

  public setConfig(config: HeaderConfig): void {
    this.currentConfig = config;
    this.show();
    this.render();
  }

  public cleanup(): void {
    this.eventSystem.off('ui:screen_shown', (data: { screenId: string }) => {
      this.updateForScreen(data.screenId);
    });
    this.eventSystem.off('game:state_updated', () => {
      if (this.currentConfig) {
        this.render();
      }
    });
  }
}
