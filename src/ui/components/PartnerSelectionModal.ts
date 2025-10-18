// Partner Selection Modal for Raid Configuration

import { EventSystem } from '../../systems/EventSystem';
import { GameStateManager } from '../../systems/GameState';
import { getPartnerUltimate, getAbilityIconPath } from '../../utils/abilitiesData';

export class PartnerSelectionModal {
  private element: HTMLElement | null = null;
  private currentPartner: string = 'zephyr';

  constructor(
    private eventSystem: EventSystem,
    private gameState: GameStateManager
  ) {}

  show(currentPartner: string = 'zephyr'): void {
    this.currentPartner = currentPartner;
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

  private render(): void {
    const state = this.gameState.getState();
    
    const partners = [
      {
        id: 'zephyr',
        name: 'Zephyr',
        tier: state.player?.relationship?.['zephyr']?.tier || 1
      },
      {
        id: 'kai',
        name: 'Kai',
        tier: state.player?.relationship?.['kai']?.tier || 1
      },
      {
        id: 'n',
        name: 'N',
        tier: state.player?.relationship?.['n']?.tier || 1
      }
    ];

    const html = `
      <div class="modal-overlay partner-selection-modal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Select Partner</h3>
            <button class="modal-close" id="close-modal">
              <span class="material-icons-outlined">close</span>
            </button>
          </div>
          
          <div class="modal-body">
            <div class="partner-selection-grid">
              ${partners.map(partner => {
                const ultimate = getPartnerUltimate(partner.id);
                const partnerRole = ultimate?.partnerRole || 'Unknown';
                return `
                  <div class="partner-card ${partner.id === this.currentPartner ? 'partner-selected' : ''}" data-partner-id="${partner.id}">
                    <div class="partner-card-portrait">
                      <img src="./characters/${partner.id}_portrait_fullbody_transparent.png" alt="${partner.name}" />
                    </div>
                    <div class="partner-card-role-badge">
                      <span class="role-badge role-${partnerRole.toLowerCase()}">${partnerRole.toUpperCase()}</span>
                    </div>
                    <div class="partner-card-ultimate">
                      <div class="partner-ultimate-icon">
                        <img src="${getAbilityIconPath(ultimate?.id || '')}" alt="${ultimate?.name || 'Ultimate'}" />
                      </div>
                      <div class="partner-ultimate-info">
                        <div class="partner-ultimate-name">${ultimate?.name || 'Unknown'}</div>
                        <div class="partner-ultimate-desc">${ultimate?.ultimateDescription || ''}</div>
                      </div>
                    </div>
                    ${partner.id === this.currentPartner ? '<div class="partner-card-badge">✓ CURRENT</div>' : '<div class="partner-card-select">SELECT</div>'}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="modal-confirm-button" id="confirm-selection">
              <span class="material-icons">check_circle</span>
              Confirm Selection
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


  private setupEventListeners(): void {
    if (!this.element) return;

    // Close button
    const closeBtn = this.element.querySelector('#close-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hide());
    }

    // Partner cards
    const partnerCards = this.element.querySelectorAll('.partner-card');
    partnerCards.forEach(card => {
      card.addEventListener('click', () => {
        const partnerId = card.getAttribute('data-partner-id');
        if (partnerId) {
          this.selectPartner(partnerId);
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

  private selectPartner(partnerId: string): void {
    this.currentPartner = partnerId;
    
    // Update selected state
    if (this.element) {
      const cards = this.element.querySelectorAll('.partner-card');
      cards.forEach(card => {
        const cardPartnerId = card.getAttribute('data-partner-id');
        if (cardPartnerId === partnerId) {
          card.classList.add('partner-selected');
          const badge = card.querySelector('.partner-card-badge, .partner-card-select');
          if (badge) {
            badge.textContent = '✓ SELECTED';
            badge.className = 'partner-card-badge';
          }
        } else {
          card.classList.remove('partner-selected');
          const badge = card.querySelector('.partner-card-badge, .partner-card-select');
          if (badge) {
            badge.textContent = 'SELECT';
            badge.className = 'partner-card-select';
          }
        }
      });
    }
  }

  private confirmSelection(): void {
    // Emit event with selected partner
    this.eventSystem.emit('raid:partner_selected', {
      partnerId: this.currentPartner
    });
    
    this.hide();
  }
}

