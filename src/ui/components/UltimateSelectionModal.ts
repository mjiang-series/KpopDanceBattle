// Ultimate Selection Modal for Raid Configuration
// Shows ultimates for selected partner with role assignments

import { EventSystem } from '../../systems/EventSystem';
import { GameStateManager } from '../../systems/GameState';
import { getAbilitiesByPartner, getAbilityIconPath } from '../../utils/abilitiesData';

interface Ultimate {
  id: string;
  name: string;
  rarity: number;
  role: 'tank' | 'carry';
  icon: string; // Path to icon or material icon name
  statMods: string; // Formatted stat modifiers
}

export class UltimateSelectionModal {
  private element: HTMLElement | null = null;
  private partnerId: string = 'zephyr';
  private currentUltimateId: string = '';

  constructor(
    private eventSystem: EventSystem,
    private gameState: GameStateManager
  ) {}

  show(partnerId: string = 'zephyr', currentUltimate: string = ''): void {
    this.partnerId = partnerId;
    this.currentUltimateId = currentUltimate;
    this.render();
    this.setupEventListeners();
    
    // Animate in
    requestAnimationFrame(() => {
      if (this.element) {
        this.element.classList.add('modal-visible');
      }
    });
  }

  hide(): void {
    if (this.element) {
      this.element.classList.remove('modal-visible');
      setTimeout(() => {
        this.element?.remove();
        this.element = null;
      }, 300);
    }
  }

  private getUltimatesForPartner(partnerId: string): Ultimate[] {
    // Get all abilities for this partner
    const abilities = getAbilitiesByPartner(partnerId);
    
    console.log(`[UltimateSelectionModal] Found ${abilities.length} abilities for ${partnerId}`);
    
    // Filter to ultimates only and map to our Ultimate interface
    const ultimates = abilities
      .filter(ability => {
        const isUltimate = ability.type === 'ultimate';
        console.log(`[UltimateSelectionModal] ${ability.id} (${ability.name}): type=${ability.type}, isUltimate=${isUltimate}`);
        return isUltimate;
      })
      .map(ability => {
        // For ultimates, determine role from the ability ID or default to 'carry'
        // ZP010 (One Shot) = Carry, KA010 (Illusion) = Carry, N010 (Echoes) = Tank
        const role: 'tank' | 'carry' = ability.id === 'N010' ? 'tank' : 'carry';
        
        return {
          id: ability.id,
          name: ability.name,
          rarity: ability.rarity,
          role: role,
          icon: getAbilityIconPath(ability.id),
          statMods: this.formatStatMods(ability)
        };
      });
    
    console.log(`[UltimateSelectionModal] Filtered to ${ultimates.length} ultimates`);
    return ultimates;
  }
  
  private formatStatMods(ability: any): string {
    const formatStat = (stat: string): string => {
      const statMap: { [key: string]: string } = {
        'damage': 'DMG',
        'damageReduction': 'DEF',
        'manaGeneration': 'MANA',
        'health': 'HP',
        'speed': 'SPD'
      };
      return statMap[stat] || stat.toUpperCase();
    };
    
    const formatMod = (mod: number): string => {
      return `+${Math.round(mod * 100)}%`;
    };
    
    let result = '';
    if (ability.primaryStat && ability.primaryStatMod) {
      result += `${formatMod(ability.primaryStatMod)} ${formatStat(ability.primaryStat)}`;
    }
    if (ability.secondaryStat && ability.secondaryStatMod) {
      result += ` | ${formatMod(ability.secondaryStatMod)} ${formatStat(ability.secondaryStat)}`;
    }
    
    return result || 'Ultimate';
  }

  private render(): void {
    const state = this.gameState.getState();
    const ultimates = this.getUltimatesForPartner(this.partnerId);
    const partnerNames: { [key: string]: string } = {
      'zephyr': 'Zephyr',
      'kai': 'Kai',
      'n': 'N'
    };
    const partnerName = partnerNames[this.partnerId];

    const html = `
      <div class="modal-overlay ultimate-selection-modal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Select Ultimate</h3>
            <button class="modal-close" id="close-modal">
              <span class="material-icons-outlined">close</span>
            </button>
          </div>
          
          <div class="modal-body">
            <div class="ultimate-partner-info">
              <span>Partner: ${partnerName}</span>
            </div>
            
            ${ultimates.length > 0 ? `
              <div class="ultimate-current-section">
                <h4>Current Ultimate:</h4>
                ${this.renderUltimateCard(ultimates.find(u => u.id === this.currentUltimateId) || ultimates[0], true)}
              </div>
              
              <div class="ultimate-options-section">
                <h4>${partnerName}'s Other Ultimates:</h4>
                <div class="ultimate-options-list">
                  ${ultimates.filter(u => u.id !== this.currentUltimateId).map(ultimate => 
                    this.renderUltimateCard(ultimate, false)
                  ).join('')}
                </div>
              </div>
            ` : '<p class="ultimate-none">No ultimates available for this partner.</p>'}
            
            <div class="ultimate-power-score">
              <span>Power Score:</span>
              <span class="power-score-value">${state.player?.powerScore || 0}</span>
            </div>
            
            <button class="modal-confirm-button" id="confirm-selection">
              <span class="material-icons">check_circle</span>
              Confirm Ultimate
            </button>
          </div>
        </div>
      </div>
    `;

    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = html;
    this.element = modalContainer.firstElementChild as HTMLElement;
    document.body.appendChild(this.element);
  }

  private renderUltimateCard(ultimate: Ultimate, isCurrent: boolean): string {
    const playerRole = ultimate.role === 'carry' ? 'tank' : 'carry';
    
    return `
      <div class="ultimate-card ${isCurrent ? 'ultimate-current' : ''}" data-ultimate-id="${ultimate.id}">
        <div class="ultimate-card-icon">
          <img src="${ultimate.icon}" alt="${ultimate.name}" class="ability-icon-img" />
        </div>
        <div class="ultimate-card-info">
          <div class="ultimate-card-name">${ultimate.name}</div>
          <div class="ultimate-card-rarity">${ultimate.statMods}</div>
          <div class="ultimate-card-role">
            Role: <span class="role-badge role-${ultimate.role}">${ultimate.role.toUpperCase()}</span>
          </div>
          <div class="ultimate-card-player-role">
            (You: <span class="role-badge role-${playerRole}">${playerRole.toUpperCase()}</span>)
          </div>
        </div>
        <div class="ultimate-card-action">
          ${isCurrent ? '<span class="ultimate-badge-current">✓ EQUIPPED</span>' : '<button class="ultimate-select-btn">SELECT</button>'}
        </div>
      </div>
    `;
  }

  private setupEventListeners(): void {
    if (!this.element) return;

    // Close button
    const closeBtn = this.element.querySelector('#close-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hide());
    }

    // Ultimate cards
    const ultimateCards = this.element.querySelectorAll('.ultimate-card');
    ultimateCards.forEach(card => {
      card.addEventListener('click', () => {
        const ultimateId = card.getAttribute('data-ultimate-id');
        if (ultimateId && ultimateId !== this.currentUltimateId) {
          this.selectUltimate(ultimateId);
        }
      });
    });

    // Confirm button
    const confirmBtn = this.element.querySelector('#confirm-selection');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        this.confirmSelection();
      });
    }

    // Overlay click to close
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) {
        this.hide();
      }
    });
  }

  private selectUltimate(ultimateId: string): void {
    this.currentUltimateId = ultimateId;
    
    // Re-render to update UI
    const oldElement = this.element;
    this.render();
    this.setupEventListeners();
    
    if (oldElement) {
      oldElement.replaceWith(this.element!);
    }
    
    // Ensure modal is visible
    requestAnimationFrame(() => {
      if (this.element) {
        this.element.classList.add('modal-visible');
      }
    });
  }

  private confirmSelection(): void {
    // Emit event with selected ultimate
    this.eventSystem.emit('raid:ultimate_selected', {
      ultimateId: this.currentUltimateId
    });
    
    this.hide();
  }
}

