// Memories Screen - Ability Collection for KpopMafiaRaids
// Shows all collected abilities (memories) organized by partner

import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { ScreenHeaderConfig } from './components/ScreenHeader';
import { 
  getAllAbilities, 
  getAbilitiesByPartner, 
  getAbilityById,
  getPartnerName,
  getRarityStars,
  getStatDisplayName,
  formatStatModifier,
  playerOwnsAbility,
  getOwnedAbilityCount,
  getTotalAbilityCount,
  getAbilityPortraitPath,
  getAbilityIconPath,
  getAbilityCinematicPath,
  type Ability 
} from '../utils/abilitiesData';

export class MemoriesScreen extends UnifiedBaseScreen {
  private currentFilter: 'all' | 'zephyr' | 'kai' | 'n' = 'all';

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
    return {
      leftContent: {
        type: 'back',
        action: () => {
          this.eventSystem.emit('ui:show_screen', { screenId: 'hq' });
        }
      },
      centerContent: {
        type: 'text',
        text: 'Memories'
      },
      rightContent: null
    };
  }

  protected createContent(): string {
    const state = this.gameState.getState();
    const ownedAbilities = state.player?.ownedAbilities || {};
    
    // Get abilities based on current filter
    let abilities: Ability[];
    if (this.currentFilter === 'all') {
      abilities = getAllAbilities();
    } else {
      abilities = getAbilitiesByPartner(this.currentFilter);
    }
    
    // Sort by rarity (descending), then by name
    abilities.sort((a, b) => {
      if (b.rarity !== a.rarity) return b.rarity - a.rarity;
      return a.name.localeCompare(b.name);
    });
    
    return `
      <!-- Background -->
      <div class="memories-background"></div>
      
      <!-- Fixed Header Container -->
      <div class="memories-header-container">
        <!-- Filter Tabs -->
        <div class="memories-filter-tabs">
          ${this.renderFilterTab('all', 'All')}
          ${this.renderFilterTab('zephyr', 'Zephyr', 'zephyr')}
          ${this.renderFilterTab('kai', 'Kai', 'kai')}
          ${this.renderFilterTab('n', 'N', 'n')}
        </div>
        
        <!-- Collection Stats -->
        <div class="memories-collection-stats">
          ${this.renderCollectionStats(ownedAbilities)}
        </div>
      </div>
      
      <!-- Scrollable Content -->
      <div class="memories-screen">
        <!-- Memories Grid -->
        <div class="memories-grid">
          ${abilities.map(ability => this.renderMemoryCard(ability, ownedAbilities)).join('')}
        </div>
      </div>
    `;
  }

  private renderFilterTab(filterId: 'all' | 'zephyr' | 'kai' | 'n', label: string, partnerId?: string): string {
    const isActive = this.currentFilter === filterId;
    const activeClass = isActive ? 'memories-filter-tab-active' : '';
    
    // Get profile headshot for partner-specific tabs
    let profileImage = '';
    if (partnerId) {
      const headshotPath = `./characters/${partnerId}_profile_headshot.png`;
      profileImage = `<img src="${headshotPath}" alt="${label}" class="filter-tab-portrait" />`;
    }
    
    return `
      <button class="memories-filter-tab ${activeClass}" data-filter="${filterId}">
        ${profileImage}
        <span class="filter-label">${label}</span>
      </button>
    `;
  }

  private renderCollectionStats(ownedAbilities: { [partnerId: string]: string[] }): string {
    if (this.currentFilter === 'all') {
      // Show total collection
      const totalOwned = Object.values(ownedAbilities).reduce((sum, ids) => sum + ids.length, 0);
      const totalAbilities = getAllAbilities().length;
      const percentage = totalAbilities > 0 ? Math.floor((totalOwned / totalAbilities) * 100) : 0;
      
      return `
        <div class="collection-stat-item">
          <span class="stat-label">Total Collection</span>
          <span class="stat-value">${totalOwned} / ${totalAbilities}</span>
          <div class="stat-progress-bar">
            <div class="stat-progress-fill" style="width: ${percentage}%"></div>
          </div>
        </div>
      `;
    } else {
      // Show partner-specific stats
      const partnerName = getPartnerName(this.currentFilter);
      const owned = getOwnedAbilityCount(ownedAbilities, this.currentFilter);
      const total = getTotalAbilityCount(this.currentFilter);
      const percentage = total > 0 ? Math.floor((owned / total) * 100) : 0;
      
      return `
        <div class="collection-stat-item">
          <span class="stat-label">${partnerName}'s Memories</span>
          <span class="stat-value">${owned} / ${total}</span>
          <div class="stat-progress-bar">
            <div class="stat-progress-fill" style="width: ${percentage}%"></div>
          </div>
        </div>
      `;
    }
  }

  private renderMemoryCard(ability: Ability, ownedAbilities: { [partnerId: string]: string[] }): string {
    const isOwned = playerOwnsAbility(ownedAbilities, ability.id);
    const ownedClass = isOwned ? 'memory-card-owned' : 'memory-card-locked';
    const stars = getRarityStars(ability.rarity);
    const partnerName = getPartnerName(ability.partnerId);
    const iconPath = getAbilityIconPath(ability);
    
    // Get current level if owned
    let levelBadge = '';
    if (isOwned) {
      const abilityLevels = this.gameState.getState().player?.abilityLevels || {};
      const level = abilityLevels[ability.id] || 1;
      levelBadge = `<div class="memory-level-badge">Lv ${level}</div>`;
    }
    
    // Create icon badge overlay
    let iconBadge = '';
    if (isOwned && iconPath) {
      iconBadge = `<div class="memory-icon-badge"><img src="${iconPath}" alt="${ability.name}" /></div>`;
    } else if (isOwned) {
      // Fallback to material icon based on type
      const fallbackIcon = ability.type === 'ultimate' ? 'bolt' : 'auto_awesome';
      iconBadge = `<div class="memory-icon-badge memory-icon-badge-fallback"><span class="material-icons">${fallbackIcon}</span></div>`;
    }
    
    // Determine hero content (cinematic video > portrait > placeholder)
    let heroContent = '<div class="memory-locked-icon"><span class="material-icons">lock</span></div>';
    if (isOwned) {
      const cinematicPath = getAbilityCinematicPath(ability);
      if (cinematicPath) {
        // Use cinematic video if available
        heroContent = `<video class="memory-card-video" autoplay loop muted playsinline>
                         <source src="${cinematicPath}" type="video/mp4">
                       </video>`;
      } else {
        // Otherwise use portrait
        const portraitPath = getAbilityPortraitPath(ability);
        heroContent = `<img src="${portraitPath}" alt="${ability.name}" />`;
      }
    }
    
    return `
      <div class="memory-card ${ownedClass}" data-ability-id="${ability.id}">
        <div class="memory-card-portrait">
          ${heroContent}
          ${iconBadge}
          ${levelBadge}
        </div>
        <div class="memory-card-info">
          <div class="memory-card-rarity">${stars} ${ability.type === 'ultimate' ? 'ULTIMATE' : 'PASSIVE'}</div>
          <div class="memory-card-name">${isOwned ? ability.name : '???'}</div>
          <div class="memory-card-partner">${partnerName}</div>
          ${isOwned ? this.renderMemoryStats(ability) : '<div class="memory-locked-text">Locked</div>'}
        </div>
      </div>
    `;
  }

  private renderMemoryStats(ability: Ability): string {
    let statsHTML = '<div class="memory-card-stats">';
    
    if (ability.type === 'passive') {
      // Show primary stat
      if (ability.primaryStat && ability.primaryStatMod) {
        statsHTML += `<span class="stat-item">${getStatDisplayName(ability.primaryStat)} ${formatStatModifier(ability.primaryStatMod)}</span>`;
      }
      // Show secondary stat if exists
      if (ability.secondaryStat && ability.secondaryStatMod) {
        statsHTML += `<span class="stat-item">${getStatDisplayName(ability.secondaryStat)} ${formatStatModifier(ability.secondaryStatMod)}</span>`;
      }
    } else {
      // Ultimate - show role
      if (ability.ultimateRole) {
        const roleIcon = ability.ultimateRole === 'tank' ? 'shield' : 'flash_on';
        statsHTML += `<span class="stat-item"><span class="material-icons">${roleIcon}</span> ${ability.ultimateRole.toUpperCase()}</span>`;
      }
    }
    
    statsHTML += '</div>';
    return statsHTML;
  }

  setupEventListeners(): void {
    super.setupEventListeners();
    
    // Filter tab clicks
    const filterTabs = this.element.querySelectorAll('.memories-filter-tab');
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const filter = tab.getAttribute('data-filter') as 'all' | 'zephyr' | 'kai' | 'n';
        if (filter && filter !== this.currentFilter) {
          this.currentFilter = filter;
          this.refresh();
        }
      });
    });
    
    // Memory card clicks
    const memoryCards = this.element.querySelectorAll('.memory-card-owned');
    memoryCards.forEach(card => {
      card.addEventListener('click', () => {
        const abilityId = card.getAttribute('data-ability-id');
        if (abilityId) {
          this.openMemoryDetail(abilityId);
        }
      });
    });
  }
  
  private refresh(): void {
    // Re-create content and re-attach event listeners
    const contentContainer = this.element.querySelector('.screen-content');
    if (contentContainer) {
      contentContainer.innerHTML = this.createContent();
      this.setupEventListeners();
    }
  }

  private openMemoryDetail(abilityId: string): void {
    console.log('[MemoriesScreen] Opening memory detail for:', abilityId);
    this.eventSystem.emit('memory:view_detail', { abilityId });
  }

  show(data?: any): void {
    // Reset filter if coming from elsewhere
    if (!data?.preserveFilter) {
      this.currentFilter = 'all';
    }
    super.show(data);
  }
}

