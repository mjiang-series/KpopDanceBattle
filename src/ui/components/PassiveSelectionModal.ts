// Passive Selection Modal for Raid Loadout Configuration
// Shows passive abilities for selected partner

import { EventSystem } from '../../systems/EventSystem';
import { GameStateManager } from '../../systems/GameState';
import { getAbilitiesByPartner, getAbilityIconPath } from '../../utils/abilitiesData';

interface PassiveAbility {
  id: string;
  name: string;
  rarity: number;
  icon: string; // Path to icon image
  statMods: string; // Formatted stat modifiers
}

export class PassiveSelectionModal {
  private element: HTMLElement | null = null;
  private partnerId: string = 'zephyr';
  private slot: 'passive1' | 'passive2' = 'passive1';
  private currentPassives: string[] = [];
  private selectedPassiveId: string = '';

  constructor(
    private eventSystem: EventSystem,
    private gameState: GameStateManager
  ) {}

  show(partnerId: string = 'zephyr', slot: 'passive1' | 'passive2' = 'passive1', currentPassives: string[] = []): void {
    this.partnerId = partnerId;
    this.slot = slot;
    this.currentPassives = currentPassives;
    this.selectedPassiveId = currentPassives[slot === 'passive1' ? 0 : 1] || '';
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

  private getPassivesForPartner(partnerId: string): PassiveAbility[] {
    // Get all abilities for this partner
    const abilities = getAbilitiesByPartner(partnerId);
    
    console.log(`[PassiveSelectionModal] Found ${abilities.length} abilities for ${partnerId}`);
    
    // Filter to passives only and map to our PassiveAbility interface
    const passives = abilities
      .filter(ability => {
        const isPassive = ability.type === 'passive';
        console.log(`[PassiveSelectionModal] ${ability.id} (${ability.name}): type=${ability.type}, isPassive=${isPassive}`);
        return isPassive;
      })
      .map(ability => ({
        id: ability.id,
        name: ability.name,
        rarity: ability.rarity,
        icon: getAbilityIconPath(ability.id),
        statMods: this.formatStatMods(ability)
      }));
    
    console.log(`[PassiveSelectionModal] Filtered to ${passives.length} passives`);
    return passives;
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
    
    return result;
  }

  private render(): void {
    const state = this.gameState.getState();
    const passives = this.getPassivesForPartner(this.partnerId);
    const partnerNames: { [key: string]: string } = {
      'zephyr': 'Zephyr',
      'kai': 'Kai',
      'n': 'N'
    };
    const partnerName = partnerNames[this.partnerId];
    const slotLabel = this.slot === 'passive1' ? 'Passive 1' : 'Passive 2';

    const html = `
      <div class="modal-overlay passive-selection-modal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Select ${slotLabel}</h3>
            <button class="modal-close" id="close-modal">
              <span class="material-icons-outlined">close</span>
            </button>
          </div>
          
          <div class="modal-body">
            <div class="passive-partner-info">
              <span>Partner: ${partnerName}</span>
            </div>
            
            ${passives.length > 0 ? `
              <div class="passive-options-section">
                <h4>Available Passives:</h4>
                <div class="passive-options-list">
                  ${passives.map(passive => this.renderPassiveCard(passive)).join('')}
                </div>
              </div>
            ` : '<p class="passive-none">No passives available for this partner.</p>'}
          </div>
          
          <div class="modal-footer">
            <button class="modal-confirm-button" id="confirm-selection" ${!this.selectedPassiveId ? 'disabled' : ''}>
              <span class="material-icons">check_circle</span>
              Confirm ${slotLabel}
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

  private renderPassiveCard(passive: PassiveAbility): string {
    const otherSlotIndex = this.slot === 'passive1' ? 1 : 0;
    const isInOtherSlot = this.currentPassives[otherSlotIndex] === passive.id;
    const isSelected = this.selectedPassiveId === passive.id;
    
    return `
      <div class="passive-card ${isSelected ? 'passive-selected' : ''} ${isInOtherSlot ? 'passive-disabled' : ''}" 
           data-passive-id="${passive.id}"
           ${isInOtherSlot ? 'style="opacity: 0.5; pointer-events: none;"' : ''}>
        <div class="passive-card-icon">
          <img src="${passive.icon}" alt="${passive.name}" class="ability-icon-img" />
        </div>
        <div class="passive-card-info">
          <div class="passive-card-name">${passive.name}</div>
          <div class="passive-card-rarity">${passive.statMods}</div>
          ${isInOtherSlot ? '<div class="passive-card-status">Already Equipped</div>' : ''}
        </div>
        <div class="passive-card-action">
          ${isSelected ? '<span class="passive-badge-selected">✓ SELECTED</span>' : 
            isInOtherSlot ? '' : '<button class="passive-select-btn">SELECT</button>'}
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

    // Passive cards
    const passiveCards = this.element.querySelectorAll('.passive-card:not(.passive-disabled)');
    passiveCards.forEach(card => {
      card.addEventListener('click', () => {
        const passiveId = card.getAttribute('data-passive-id');
        if (passiveId) {
          this.selectPassive(passiveId);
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

  private selectPassive(passiveId: string): void {
    this.selectedPassiveId = passiveId;
    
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
    if (!this.selectedPassiveId) return;
    
    // Emit event with selected passive and slot
    this.eventSystem.emit('raid:passive_selected', {
      passiveId: this.selectedPassiveId,
      slot: this.slot
    });
    
    this.hide();
  }
}

