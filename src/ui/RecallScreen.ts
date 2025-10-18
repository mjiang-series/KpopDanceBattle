// Recall Screen - Gacha system for obtaining memories/abilities

import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { ScreenHeaderConfig } from './components/ScreenHeader';
import {
  getAllAbilities,
  getAbilitiesByRarity,
  getRarityStars,
  getAbilityPortraitPath,
  type Ability
} from '../utils/abilitiesData';

export class RecallScreen extends UnifiedBaseScreen {
  private selectedBanner: 'standard' | 'featured' = 'standard';

  constructor(
    id: string,
    eventSystem: EventSystem,
    gameState: GameStateManager
  ) {
    super(id, eventSystem, gameState);
  }

  protected showBottomNav(): boolean {
    return false; // No bottom nav (has back button)
  }

  getScreenHeaderConfig(): ScreenHeaderConfig {
    const state = this.gameState.getState();
    const tickets = state.player?.recallTickets || 0;
    const diamonds = state.player?.diamonds || 0;

    return {
      leftContent: {
        type: 'back',
        action: () => {
          this.eventSystem.emit('ui:show_screen', { screenId: 'hq' });
        }
      },
      centerContent: null,
      rightContent: {
        type: 'custom',
        html: `
          <div class="recall-header-resources">
            <div class="resource-display">
              <span class="material-icons">confirmation_number</span>
              <span class="resource-value">${tickets}</span>
            </div>
            <div class="resource-display">
              <span class="material-icons">diamond</span>
              <span class="resource-value">${diamonds}</span>
            </div>
          </div>
        `
      }
    };
  }

  protected createContent(): string {
    return `
      <!-- Background -->
      <div class="recall-background"></div>
      
      <!-- Fixed Banner Tabs -->
      <div class="recall-banner-tabs">
        ${this.renderBannerTab('standard', 'Standard', 'Standard pool - All memories available')}
        ${this.renderBannerTab('featured', 'Featured', 'Featured pool - Increased 5★ rates')}
      </div>
      
      <!-- Scrollable Content -->
      <div class="recall-screen">
        <!-- Banner Display -->
        <div class="recall-banner-display">
          ${this.renderBannerContent()}
        </div>
        
        <!-- Pull Buttons -->
        <div class="recall-pull-section">
          ${this.renderPullButtons()}
        </div>
        
        <!-- Rates Info -->
        <div class="recall-rates-info">
          ${this.renderRatesInfo()}
        </div>
      </div>
    `;
  }

  private renderBannerTab(bannerId: 'standard' | 'featured', title: string, subtitle: string): string {
    const isActive = this.selectedBanner === bannerId;
    const activeClass = isActive ? 'recall-banner-tab-active' : '';
    
    return `
      <button class="recall-banner-tab ${activeClass}" data-banner="${bannerId}">
        <span class="banner-tab-title">${title}</span>
        <span class="banner-tab-subtitle">${subtitle}</span>
      </button>
    `;
  }

  private renderBannerContent(): string {
    if (this.selectedBanner === 'standard') {
      return `
        <div class="banner-content">
          <h2 class="banner-title">Standard Recall</h2>
          <p class="banner-description">All memories available with standard rates</p>
          <div class="banner-featured-abilities">
            ${this.renderFeaturedAbilities([5, 5, 5])}
          </div>
        </div>
      `;
    } else {
      return `
        <div class="banner-content">
          <h2 class="banner-title">Featured Recall</h2>
          <p class="banner-description">Increased rates for 5★ memories</p>
          <div class="banner-featured-abilities">
            ${this.renderFeaturedAbilities([5, 5, 5])}
          </div>
          <div class="banner-rate-boost">
            <span class="material-icons">trending_up</span>
            2x rates for 5★ memories
          </div>
        </div>
      `;
    }
  }

  private renderFeaturedAbilities(rarities: number[]): string {
    // Get random abilities of the specified rarities for display
    const abilities: Ability[] = [];
    rarities.forEach(rarity => {
      const pool = getAbilitiesByRarity(rarity);
      if (pool.length > 0) {
        const randomAbility = pool[Math.floor(Math.random() * pool.length)];
        abilities.push(randomAbility);
      }
    });
    
    return abilities.map(ability => {
      const portraitPath = getAbilityPortraitPath(ability);
      const stars = getRarityStars(ability.rarity);
      return `
        <div class="featured-ability-card">
          <img src="${portraitPath}" alt="${ability.name}" />
          <div class="featured-ability-rarity">${stars}</div>
        </div>
      `;
    }).join('');
  }

  private renderPullButtons(): string {
    const state = this.gameState.getState();
    const tickets = state.player?.recallTickets || 0;
    const diamonds = state.player?.diamonds || 0;
    
    const singleCost = 1;
    const multiCost = 10;
    const canSingle = tickets >= singleCost || diamonds >= 100;
    const canMulti = tickets >= multiCost || diamonds >= 1000;
    
    return `
      <div class="pull-buttons">
        <!-- Single Pull -->
        <button class="pull-button ${canSingle ? '' : 'disabled'}" data-pull-type="single" ${canSingle ? '' : 'disabled'}>
          <div class="pull-button-icon">
            <span class="material-icons">auto_awesome</span>
          </div>
          <div class="pull-button-info">
            <span class="pull-button-label">Single Recall</span>
            <span class="pull-button-cost">
              ${tickets >= singleCost 
                ? `<span class="material-icons">confirmation_number</span> ${singleCost}` 
                : `<span class="material-icons">diamond</span> 100`
              }
            </span>
          </div>
        </button>
        
        <!-- Multi Pull -->
        <button class="pull-button pull-button-multi ${canMulti ? '' : 'disabled'}" data-pull-type="multi" ${canMulti ? '' : 'disabled'}>
          <div class="pull-button-icon">
            <span class="material-icons">auto_fix_high</span>
          </div>
          <div class="pull-button-info">
            <span class="pull-button-label">10x Recall</span>
            <span class="pull-button-cost">
              ${tickets >= multiCost 
                ? `<span class="material-icons">confirmation_number</span> ${multiCost}` 
                : `<span class="material-icons">diamond</span> 1000`
              }
            </span>
            <span class="pull-button-guarantee">Guaranteed 4★+</span>
          </div>
        </button>
      </div>
    `;
  }

  private renderRatesInfo(): string {
    const rates = this.selectedBanner === 'standard' 
      ? { five: 2, four: 10, three: 88 }
      : { five: 4, four: 12, three: 84 };
    
    return `
      <div class="rates-info-content">
        <h3 class="rates-info-title">Drop Rates</h3>
        <div class="rates-list">
          <div class="rate-item rate-5star">
            <span class="rate-rarity">5★</span>
            <span class="rate-value">${rates.five}%</span>
          </div>
          <div class="rate-item rate-4star">
            <span class="rate-rarity">4★</span>
            <span class="rate-value">${rates.four}%</span>
          </div>
          <div class="rate-item rate-3star">
            <span class="rate-rarity">3★</span>
            <span class="rate-value">${rates.three}%</span>
          </div>
        </div>
        <p class="rates-note">Duplicate memories are converted to shards for leveling up.</p>
      </div>
    `;
  }

  setupEventListeners(): void {
    super.setupEventListeners();
    
    // Banner tab selection
    const bannerTabs = this.element.querySelectorAll('.recall-banner-tab');
    bannerTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const banner = tab.getAttribute('data-banner') as 'standard' | 'featured';
        if (banner) {
          this.selectedBanner = banner;
          this.hide();
          this.show();
        }
      });
    });
    
    // Pull buttons
    const pullButtons = this.element.querySelectorAll('.pull-button:not(.disabled)');
    pullButtons.forEach(button => {
      button.addEventListener('click', () => {
        const pullType = button.getAttribute('data-pull-type') as 'single' | 'multi';
        if (pullType) {
          this.performPull(pullType);
        }
      });
    });
  }

  private performPull(pullType: 'single' | 'multi'): void {
    const count = pullType === 'single' ? 1 : 10;
    const results = this.simulateGacha(count);
    
    console.log('[RecallScreen] Pull results:', results);
    
    // Show results modal
    this.eventSystem.emit('gacha:show_results', { 
      results,
      banner: this.selectedBanner 
    });
    
    // Deduct cost
    this.deductPullCost(pullType);
    
    // Refresh screen to update tickets/diamonds
    this.hide();
    this.show();
  }

  private simulateGacha(count: number): Ability[] {
    const results: Ability[] = [];
    const rates = this.selectedBanner === 'standard' 
      ? { five: 2, four: 10, three: 88 }
      : { five: 4, four: 12, three: 84 };
    
    for (let i = 0; i < count; i++) {
      const roll = Math.random() * 100;
      let rarity = 3;
      
      if (roll < rates.five) {
        rarity = 5;
      } else if (roll < rates.five + rates.four) {
        rarity = 4;
      }
      
      // Ensure at least one 4★ in multi-pull
      if (count === 10 && i === 9 && results.every(r => r.rarity < 4)) {
        rarity = 4;
      }
      
      const pool = getAbilitiesByRarity(rarity);
      if (pool.length > 0) {
        const randomAbility = pool[Math.floor(Math.random() * pool.length)];
        results.push(randomAbility);
      }
    }
    
    return results;
  }

  private deductPullCost(pullType: 'single' | 'multi'): void {
    const state = this.gameState.getState();
    const tickets = state.player?.recallTickets || 0;
    const diamonds = state.player?.diamonds || 0;
    
    const ticketCost = pullType === 'single' ? 1 : 10;
    const diamondCost = pullType === 'single' ? 100 : 1000;
    
    if (tickets >= ticketCost) {
      // Use tickets
      this.gameState.updatePlayer({
        recallTickets: tickets - ticketCost
      });
    } else {
      // Use diamonds
      this.gameState.updatePlayer({
        diamonds: diamonds - diamondCost
      });
    }
  }
}

