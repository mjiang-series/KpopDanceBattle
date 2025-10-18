// Gacha Results Modal - Shows pull results

import { EventSystem } from '../../systems/EventSystem';
import { GameStateManager } from '../../systems/GameState';
import {
  getRarityStars,
  getPartnerName,
  getAbilityPortraitPath,
  playerOwnsAbility,
  type Ability
} from '../../utils/abilitiesData';

export class GachaResultsModal {
  private element: HTMLElement | null = null;
  private eventSystem: EventSystem;
  private gameState: GameStateManager;

  constructor(eventSystem: EventSystem, gameState: GameStateManager) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.eventSystem.on('gacha:show_results', (data: { results: Ability[], banner: string }) => {
      this.show(data.results, data.banner);
    });
  }

  show(results: Ability[], banner: string): void {
    // Process results - add new abilities or convert to shards
    this.processResults(results);
    
    // Render modal
    this.render(results, banner);
  }

  private processResults(results: Ability[]): void {
    const state = this.gameState.getState();
    const ownedAbilities = state.player?.ownedAbilities || {};
    const abilityShards = state.player?.abilityShards || {};
    const abilityLevels = state.player?.abilityLevels || {};
    
    const newOwnedAbilities = { ...ownedAbilities };
    const newShards = { ...abilityShards };
    const newLevels = { ...abilityLevels };
    
    results.forEach(ability => {
      const isOwned = playerOwnsAbility(ownedAbilities, ability.id);
      
      if (!isOwned) {
        // New ability - add to collection
        const partnerId = ability.partnerId;
        if (!newOwnedAbilities[partnerId]) {
          newOwnedAbilities[partnerId] = [];
        }
        newOwnedAbilities[partnerId].push(ability.id);
        
        // Initialize level
        newLevels[ability.id] = 1;
        
        // Initialize shards
        newShards[ability.id] = 0;
      } else {
        // Duplicate - convert to shards
        const shardsToAdd = ability.rarity === 5 ? 25 : ability.rarity === 4 ? 10 : 5;
        newShards[ability.id] = (newShards[ability.id] || 0) + shardsToAdd;
      }
    });
    
    // Update game state
    this.gameState.updatePlayer({
      ownedAbilities: newOwnedAbilities,
      abilityShards: newShards,
      abilityLevels: newLevels
    });
  }

  private render(results: Ability[], banner: string): void {
    const state = this.gameState.getState();
    const ownedAbilities = state.player?.ownedAbilities || {};
    
    // Determine if any are new
    const hasNew = results.some(ability => {
      // Check against original state before processing
      return true; // For now, we'll highlight all
    });
    
    const content = `
      <div class="gacha-results-modal">
        <div class="gacha-results-overlay"></div>
        <div class="gacha-results-content">
          <!-- Header -->
          <div class="gacha-results-header">
            <h2 class="gacha-results-title">${banner === 'featured' ? 'Featured ' : ''}Recall Results</h2>
            <button class="gacha-results-close">
              <span class="material-icons">close</span>
            </button>
          </div>
          
          <!-- Results Grid -->
          <div class="gacha-results-grid ${results.length > 1 ? 'grid-multi' : 'grid-single'}">
            ${results.map((ability, index) => this.renderResultCard(ability, index)).join('')}
          </div>
          
          <!-- Actions -->
          <div class="gacha-results-actions">
            <button class="gacha-action-button gacha-action-recall">
              <span class="material-icons">restart_alt</span>
              Recall Again
            </button>
            <button class="gacha-action-button gacha-action-collection">
              <span class="material-icons">collections_bookmark</span>
              View Collection
            </button>
          </div>
        </div>
      </div>
    `;
    
    // Remove existing modal
    this.hide();
    
    // Create and append
    this.element = document.createElement('div');
    this.element.innerHTML = content;
    document.body.appendChild(this.element);
    
    // Animate cards in
    setTimeout(() => {
      const cards = this.element!.querySelectorAll('.gacha-result-card');
      cards.forEach((card, index) => {
        setTimeout(() => {
          card.classList.add('card-revealed');
        }, index * 100);
      });
    }, 100);
    
    // Attach event listeners
    this.attachModalEventListeners();
  }

  private renderResultCard(ability: Ability, index: number): string {
    const stars = getRarityStars(ability.rarity);
    const partnerName = getPartnerName(ability.partnerId);
    const portraitPath = getAbilityPortraitPath(ability);
    
    // Determine card class based on rarity
    let rarityClass = 'rarity-3';
    if (ability.rarity === 5) rarityClass = 'rarity-5';
    else if (ability.rarity === 4) rarityClass = 'rarity-4';
    
    return `
      <div class="gacha-result-card ${rarityClass}" data-ability-id="${ability.id}">
        <div class="result-card-glow"></div>
        <div class="result-card-portrait">
          <img src="${portraitPath}" alt="${ability.name}" />
        </div>
        <div class="result-card-info">
          <div class="result-card-rarity">${stars}</div>
          <div class="result-card-name">${ability.name}</div>
          <div class="result-card-partner">${partnerName}</div>
          <div class="result-card-type">${ability.type.toUpperCase()}</div>
        </div>
        ${ability.rarity === 5 ? '<div class="result-card-sparkle"><span class="material-icons">auto_awesome</span></div>' : ''}
      </div>
    `;
  }

  private attachModalEventListeners(): void {
    if (!this.element) return;
    
    // Close button
    const closeButton = this.element.querySelector('.gacha-results-close');
    const overlay = this.element.querySelector('.gacha-results-overlay');
    
    const closeHandler = () => this.hide();
    closeButton?.addEventListener('click', closeHandler);
    overlay?.addEventListener('click', closeHandler);
    
    // Recall again button
    const recallButton = this.element.querySelector('.gacha-action-recall');
    recallButton?.addEventListener('click', () => {
      this.hide();
      // Stay on recall screen
    });
    
    // View collection button
    const collectionButton = this.element.querySelector('.gacha-action-collection');
    collectionButton?.addEventListener('click', () => {
      this.hide();
      this.eventSystem.emit('ui:show_screen', { screenId: 'memories' });
    });
  }

  hide(): void {
    if (this.element) {
      this.element.remove();
      this.element = null;
    }
  }
}

