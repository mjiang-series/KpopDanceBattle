// Raid Confirmation Screen for KpopMafiaRaids
// Shows selected partner, ultimate, and roles before starting raid

import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { CombatScene } from '../combat/CombatScene';
import { getAbilityById, getAbilityIconPath, getPartnerUltimate } from '../utils/abilitiesData';
import { ScreenHeaderConfig } from './components/ScreenHeader';

export class RaidConfirmationScreen extends UnifiedBaseScreen {
  private selectedPartnerId: string = 'zephyr';
  private selectedPassives: string[] = []; // Up to 2 passives
  private campaignMode: boolean = false;
  private campaignNodeId: string | null = null;
  private campaignWaves: number = 5;
  private preCombatDialogue: any[] = [];
  private midCombatDialogue: any[] = [];
  private postCombatDialogue: any[] = [];
  
  constructor(
    id: string,
    eventSystem: EventSystem,
    gameState: GameStateManager
  ) {
    super(id, eventSystem, gameState);
  }
  
  /**
   * Override show to receive data from screen transitions
   */
  public show(data?: any): void {
    // Extract campaign data if provided
    if (data && data.mode === 'campaign') {
      this.campaignMode = true;
      this.campaignNodeId = data.nodeId || null;
      this.campaignWaves = data.waves || 5;
      this.preCombatDialogue = data.preCombatDialogue || [];
      this.midCombatDialogue = data.midCombatDialogue || [];
      this.postCombatDialogue = data.postCombatDialogue || [];
      
      // Locked partner and loadout for campaign
      if (data.lockedPartner) {
        this.selectedPartnerId = data.lockedPartner;
      }
      if (data.lockedLoadout) {
        this.selectedPassives = data.lockedLoadout.passives || [];
      }
      
      console.log('[RaidConfirmation] Received campaign data:', {
        mode: this.campaignMode,
        waves: this.campaignWaves,
        partner: this.selectedPartnerId,
        passives: this.selectedPassives,
        hasPreDialogue: this.preCombatDialogue.length > 0,
        hasMidDialogue: this.midCombatDialogue.length > 0,
        hasPostDialogue: this.postCombatDialogue.length > 0
      });
    } else {
      // Endless mode - auto-populate from last raid config
      this.campaignMode = false;
      this.campaignNodeId = null;
      this.campaignWaves = 5;
      this.preCombatDialogue = [];
      this.midCombatDialogue = [];
      this.postCombatDialogue = [];
      
      const state = this.gameState.getState();
      if (state.player?.lastRaidConfig) {
        this.selectedPartnerId = state.player.lastRaidConfig.partnerId;
        // Load passives (skip first element which is ultimate)
        this.selectedPassives = state.player.lastRaidConfig.loadout.slice(1, 3);
      } else {
        // Use favorite partner
        this.selectedPartnerId = state.player?.favoritePartnerId || 'zephyr';
        this.selectedPassives = [];
      }
    }
    
    super.show(data);
    
    // CRITICAL: Refresh content after data is set
    // createContent() was called before show(), so we need to regenerate with correct data
    this.refresh();
  }

  getScreenHeaderConfig(): ScreenHeaderConfig | null {
    // PersistentHeader handles the header for this screen
    return null;
  }
  
  protected showBottomNav(): boolean {
    return false;
  }

  createContent(): string {
    const state = this.gameState.getState();
    
    // Get partner's ultimate
    const ultimate = getPartnerUltimate(this.selectedPartnerId);
    const ultimateId = ultimate?.id || '';
    
    // Get role assignments from ultimate
    const playerRole = ultimate?.playerRole || 'Tank';
    const partnerRole = ultimate?.partnerRole || 'Ranged';
    
    // Get partner name
    const partnerNames: { [key: string]: string } = {
      'zephyr': 'Zephyr',
      'kai': 'Kai',
      'n': 'N'
    };
    const partnerName = partnerNames[this.selectedPartnerId] || 'Partner';
    
    const wavesText = this.campaignMode ? `${this.campaignWaves} Waves` : 'Infinite Waves';
    
    return `
      <div class="raid-confirmation-screen">
        <div class="raid-confirmation-background"></div>
        
        <div class="raid-confirmation-content">
          <div class="raid-mode-info">${wavesText}</div>
          
          <!-- Raid Team -->
          <div class="raid-team-section">
            <h3>Raid Team:</h3>
            <div class="raid-team-display">
              <!-- Player -->
              <div class="raid-team-member">
                <div class="raid-member-portrait">
                  <img src="./player_portrait_fullbody_transparent.png" alt="You" />
                </div>
                <div class="raid-member-info">
                  <div class="raid-member-name">YOU</div>
                  <div class="raid-member-role raid-role-${playerRole.toLowerCase()}">${playerRole.toUpperCase()}</div>
                  <div class="raid-member-level">Lv ${state.player?.level || 1}</div>
                </div>
              </div>
              
              <div class="raid-team-plus">+</div>
              
              <!-- Partner -->
              <div class="raid-team-member">
                <div class="raid-member-portrait">
                  <img src="./characters/${this.selectedPartnerId}_portrait_fullbody_transparent.png" alt="${partnerName}" />
                </div>
                <div class="raid-member-info">
                  <div class="raid-member-name">${partnerName.toUpperCase()}</div>
                  <div class="raid-member-role raid-role-${partnerRole.toLowerCase()}">${partnerRole.toUpperCase()}</div>
                  <div class="raid-member-level">Lv ${state.player?.relationship?.[this.selectedPartnerId]?.tier || 1}</div>
                </div>
              </div>
            </div>
            
            <div class="raid-team-stats">
              <div class="raid-stat-item">
                <span class="raid-stat-label">Relationship Tier:</span>
                <span class="raid-stat-value">${state.player?.relationship?.[this.selectedPartnerId]?.tier || 1}</span>
              </div>
              <div class="raid-stat-item">
                <span class="raid-stat-label">Power Score:</span>
                <span class="raid-stat-value">${state.player?.powerScore || 0}</span>
              </div>
            </div>
            
            <!-- Ultimate Display -->
            <div class="raid-ultimate-section">
              <h4>Ultimate:</h4>
              <div class="raid-ultimate-display">
                <div class="raid-ultimate-icon">
                  <img src="${this.getAbilityIcon(ultimateId)}" alt="${ultimate?.name || 'Ultimate'}" class="ability-icon-img" />
                </div>
                <div class="raid-ultimate-info">
                  <div class="raid-ultimate-name">${ultimate?.name || 'Unknown'}</div>
                  <div class="raid-ultimate-desc">${ultimate?.ultimateDescription || ''}</div>
                </div>
              </div>
            </div>
            
            ${!this.campaignMode ? `
              <button class="raid-change-button" id="change-partner-button">
                <span class="material-icons-outlined">swap_horiz</span>
                Change Partner
              </button>
            ` : ''}
          </div>
          
          <!-- Loadout Section -->
          <div class="raid-loadout-section">
            <h3>Loadout:</h3>
            
            <!-- Passive Slots -->
            <div class="raid-loadout-slot raid-passive-slot">
              <div class="raid-slot-header">
                <span class="raid-slot-label">Passive 1</span>
              </div>
              ${this.selectedPassives[0] ? `
                <div class="raid-ability-display">
                  <div class="raid-ability-icon">
                    <img src="${this.getAbilityIcon(this.selectedPassives[0])}" alt="${this.getAbilityName(this.selectedPassives[0])}" class="ability-icon-img" />
                  </div>
                  <div class="raid-ability-info">
                    <div class="raid-ability-name">${this.getAbilityName(this.selectedPassives[0])}</div>
                    <div class="raid-ability-rarity">${this.getAbilityStatMods(this.selectedPassives[0])}</div>
                  </div>
                  ${!this.campaignMode ? `
                    <button class="raid-ability-change-btn" data-slot="passive1">
                      <span class="material-icons-outlined">edit</span>
                    </button>
                  ` : ''}
                </div>
              ` : `
                ${!this.campaignMode ? `
                  <button class="raid-empty-slot" data-slot="passive1">
                    <span class="material-icons-outlined">add_circle</span>
                    <span>Select Passive</span>
                  </button>
                ` : '<div class="raid-ability-display raid-ability-empty">No Passive</div>'}
              `}
            </div>
            
            <div class="raid-loadout-slot raid-passive-slot">
              <div class="raid-slot-header">
                <span class="raid-slot-label">Passive 2</span>
              </div>
              ${this.selectedPassives[1] ? `
                <div class="raid-ability-display">
                  <div class="raid-ability-icon">
                    <img src="${this.getAbilityIcon(this.selectedPassives[1])}" alt="${this.getAbilityName(this.selectedPassives[1])}" class="ability-icon-img" />
                  </div>
                  <div class="raid-ability-info">
                    <div class="raid-ability-name">${this.getAbilityName(this.selectedPassives[1])}</div>
                    <div class="raid-ability-rarity">${this.getAbilityStatMods(this.selectedPassives[1])}</div>
                  </div>
                  ${!this.campaignMode ? `
                    <button class="raid-ability-change-btn" data-slot="passive2">
                      <span class="material-icons-outlined">edit</span>
                    </button>
                  ` : ''}
                </div>
              ` : `
                ${!this.campaignMode ? `
                  <button class="raid-empty-slot" data-slot="passive2">
                    <span class="material-icons-outlined">add_circle</span>
                    <span>Select Passive</span>
                  </button>
                ` : '<div class="raid-ability-display raid-ability-empty">No Passive</div>'}
              `}
            </div>
          </div>
          
          <!-- Start Button -->
          <button class="raid-start-button" id="start-raid-button">
            <span class="material-icons">flash_on</span>
            START RAID
          </button>
        </div>
      </div>
    `;
  }

  setupEventListeners(): void {
    super.setupEventListeners();
    
    // Change Partner button
    const changePartnerBtn = this.element.querySelector('#change-partner-button');
    if (changePartnerBtn) {
      changePartnerBtn.addEventListener('click', () => {
        this.openPartnerSelection();
      });
    }
    
    // Ability slot buttons (passives only)
    const abilityChangeButtons = this.element.querySelectorAll('.raid-ability-change-btn');
    abilityChangeButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const slot = btn.getAttribute('data-slot');
        if (slot === 'passive1' || slot === 'passive2') {
          this.openPassiveSelection(slot as 'passive1' | 'passive2');
        }
      });
    });
    
    // Empty slot buttons
    const emptySlotButtons = this.element.querySelectorAll('.raid-empty-slot');
    emptySlotButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const slot = btn.getAttribute('data-slot');
        if (slot === 'passive1' || slot === 'passive2') {
          this.openPassiveSelection(slot as 'passive1' | 'passive2');
        }
      });
    });
    
    // Start Raid button
    const startRaidBtn = this.element.querySelector('#start-raid-button');
    if (startRaidBtn) {
      startRaidBtn.addEventListener('click', () => {
        this.startRaid();
      });
    }
    
    // Listen for partner/passive selection updates
    this.eventSystem.on('raid:partner_selected', (data: { partnerId: string }) => {
      this.selectedPartnerId = data.partnerId;
      this.refresh();
    });
    
    this.eventSystem.on('raid:passive_selected', (data: { passiveId: string; slot: 'passive1' | 'passive2' }) => {
      const slotIndex = data.slot === 'passive1' ? 0 : 1;
      this.selectedPassives[slotIndex] = data.passiveId;
      this.refresh();
    });
  }

  private openPartnerSelection(): void {
    this.eventSystem.emit('modal:show', {
      modalType: 'partner-selection',
      currentPartner: this.selectedPartnerId
    });
  }

  private openPassiveSelection(slot: 'passive1' | 'passive2'): void {
    this.eventSystem.emit('modal:show', {
      modalType: 'passive-selection',
      partnerId: this.selectedPartnerId,
      slot,
      currentPassives: this.selectedPassives
    });
  }

  private startRaid(): void {
    // Get partner's ultimate
    const ultimate = getPartnerUltimate(this.selectedPartnerId);
    const ultimateId = ultimate?.id || '';
    const playerRole = ultimate?.playerRole || 'Tank';
    const partnerRole = ultimate?.partnerRole || 'Ranged';
    
    // Save raid config to player state (ultimate + passives)
    const fullLoadout = [ultimateId, ...this.selectedPassives].filter(Boolean);
    this.gameState.updatePlayer({
      lastRaidConfig: {
        partnerId: this.selectedPartnerId,
        loadout: fullLoadout,
        playerRole,
        partnerRole
      }
    });
    
    // Emit event to start combat
    this.eventSystem.emit('raid:start', {
      partnerId: this.selectedPartnerId,
      ultimateId: ultimateId,
      passiveIds: this.selectedPassives,
      playerRole,
      partnerRole,
      mode: this.campaignMode ? 'campaign' : 'endless',
      waves: this.campaignMode ? this.campaignWaves : -1, // -1 for infinite
      nodeId: this.campaignNodeId,
      // Pass dialogue data for campaign mode
      preCombatDialogue: this.preCombatDialogue,
      midCombatDialogue: this.midCombatDialogue,
      postCombatDialogue: this.postCombatDialogue
    });
    
    console.log('[RaidConfirmation] Starting raid:', {
      partner: this.selectedPartnerId,
      ultimate: ultimateId,
      passives: this.selectedPassives,
      playerRole,
      partnerRole,
      mode: this.campaignMode ? 'campaign' : 'endless',
      waves: this.campaignMode ? this.campaignWaves : 'infinite'
    });
    
    // Launch combat scene
    const combatScene = new CombatScene(this.eventSystem, this.gameState);
    combatScene.start({
      mode: this.campaignMode ? 'campaign' : 'endless',
      partnerId: this.selectedPartnerId,
      ultimateId: ultimateId,
      passiveIds: this.selectedPassives,
      maxWaves: this.campaignMode ? this.campaignWaves : undefined,
      nodeId: this.campaignNodeId,
      // Pass dialogue data for campaign mode
      preCombatDialogue: this.preCombatDialogue,
      midCombatDialogue: this.midCombatDialogue,
      postCombatDialogue: this.postCombatDialogue
    });
    
    // Hide this screen while combat is active
    this.hide();
  }

  private getAbilityName(abilityId: string): string {
    const ability = getAbilityById(abilityId);
    return ability ? ability.name : 'Ability';
  }

  private getAbilityIcon(abilityId: string): string {
    return getAbilityIconPath(abilityId);
  }
  
  private getAbilityRarity(abilityId: string): number {
    const ability = getAbilityById(abilityId);
    return ability ? ability.rarity : 3;
  }
  
  private getAbilityStatMods(abilityId: string): string {
    const ability = getAbilityById(abilityId);
    if (!ability) return '';
    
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

  private refresh(): void {
    // Re-render content without hiding/showing or resetting selections
    const content = this.createContent();
    const container = this.element?.querySelector('.screen-content');
    if (container) {
      container.innerHTML = content;
      this.setupEventListeners();
    }
  }

}

