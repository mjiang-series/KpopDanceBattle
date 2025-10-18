// Memory Detail Modal - View and level up abilities

import { EventSystem } from '../../systems/EventSystem';
import { GameStateManager } from '../../systems/GameState';
import {
  getAbilityById,
  getPartnerName,
  getRarityStars,
  getStatDisplayName,
  formatStatModifier,
  getLevelMultiplier,
  getShardsForLevelUp,
  getAbilityPortraitPath,
  getAbilityIconPath,
  getAbilityCinematicPath,
  getAbilityAudioPath,
  type Ability
} from '../../utils/abilitiesData';

export class MemoryDetailModal {
  private element: HTMLElement | null = null;
  private eventSystem: EventSystem;
  private gameState: GameStateManager;
  private currentAbilityId: string | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private isAudioPlaying: boolean = false;

  constructor(eventSystem: EventSystem, gameState: GameStateManager) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.eventSystem.on('memory:view_detail', (data: { abilityId: string }) => {
      this.show(data.abilityId);
    });
  }

  show(abilityId: string): void {
    this.currentAbilityId = abilityId;
    const ability = getAbilityById(abilityId);
    
    if (!ability) {
      console.error('[MemoryDetailModal] Ability not found:', abilityId);
      return;
    }
    
    this.render(ability);
  }

  private render(ability: Ability): void {
    const state = this.gameState.getState();
    const abilityLevels = state.player?.abilityLevels || {};
    const currentLevel = abilityLevels[ability.id] || 1;
    const maxLevel = 10;
    const isMaxLevel = currentLevel >= maxLevel;
    
    // Get shards (placeholder - will be implemented in gacha system)
    const abilityShards = state.player?.abilityShards || {};
    const currentShards = abilityShards[ability.id] || 0;
    const shardsNeeded = getShardsForLevelUp(currentLevel);
    const canLevelUp = !isMaxLevel && currentShards >= shardsNeeded;
    
    const stars = getRarityStars(ability.rarity);
    const partnerName = getPartnerName(ability.partnerId);
    const portraitPath = getAbilityPortraitPath(ability);
    const iconPath = getAbilityIconPath(ability);
    const cinematicPath = getAbilityCinematicPath(ability);
    const audioPath = getAbilityAudioPath(ability);
    const isFiveStar = ability.rarity === 5;
    const hasAudio = !!audioPath;
    
    // Create icon badge overlay
    let iconBadge = '';
    if (iconPath) {
      iconBadge = `<div class="memory-detail-icon-badge"><img src="${iconPath}" alt="${ability.name}" /></div>`;
    } else {
      // Fallback to material icon based on type
      const fallbackIcon = ability.type === 'ultimate' ? 'bolt' : 'auto_awesome';
      iconBadge = `<div class="memory-detail-icon-badge memory-detail-icon-badge-fallback"><span class="material-icons">${fallbackIcon}</span></div>`;
    }
    
    // Calculate current stats
    const multiplier = getLevelMultiplier(ability.rarity, currentLevel, ability.type === 'ultimate');
    
    const content = `
      <div class="memory-detail-modal">
        <div class="memory-detail-overlay"></div>
        <div class="memory-detail-content">
          <!-- Header -->
          <div class="memory-detail-header">
            <button class="memory-detail-close">
              <span class="material-icons">close</span>
            </button>
          </div>
          
          <!-- Portrait / Cinematic Video -->
          <div class="memory-detail-portrait">
            ${cinematicPath && isFiveStar
              ? `<video class="memory-detail-video" autoplay loop muted playsinline>
                   <source src="${cinematicPath}" type="video/mp4">
                 </video>`
              : `<img src="${portraitPath}" alt="${ability.name}" />`
            }
            ${iconBadge}
            ${hasAudio ? `<button class="memory-play-audio-icon"><span class="material-icons">play_circle_filled</span></button>` : ''}
          </div>
          
          <!-- Info -->
          <div class="memory-detail-info">
            <div class="memory-detail-rarity">${stars} ${ability.type === 'ultimate' ? 'ULTIMATE' : 'PASSIVE'}</div>
            <h2 class="memory-detail-name">${ability.name}</h2>
            <div class="memory-detail-partner">${partnerName}</div>
            
            <div class="memory-detail-level-section">
              <div class="memory-level-display">
                <span class="level-label">Level</span>
                <span class="level-value">${currentLevel} / ${maxLevel}</span>
              </div>
              <div class="memory-level-progress-bar">
                <div class="memory-level-progress-fill" style="width: ${(currentLevel / maxLevel) * 100}%"></div>
              </div>
            </div>
            
            <!-- Description -->
            <div class="memory-detail-description">
              ${ability.type === 'ultimate' && ability.ultimateDescription 
                ? `<p class="ultimate-description"><strong>Effect:</strong> ${ability.ultimateDescription}</p>`
                : ''
              }
              <p class="memory-flavor-text">${ability.description}</p>
            </div>
            
            <!-- Stats -->
            <div class="memory-detail-stats-section">
              <h3 class="stats-section-title">Stats (Lv ${currentLevel})</h3>
              <div class="memory-detail-stats-grid">
                ${this.renderStats(ability, multiplier)}
              </div>
            </div>
            
            <!-- Level Up Section -->
            ${!isMaxLevel ? `
              <div class="memory-levelup-section">
                <div class="memory-shards-display">
                  <span class="material-icons-outlined">auto_awesome</span>
                  <span class="shards-count">${currentShards} / ${shardsNeeded}</span>
                  <span class="shards-label">Shards</span>
                </div>
                <button class="memory-levelup-button ${canLevelUp ? '' : 'disabled'}" ${canLevelUp ? '' : 'disabled'}>
                  <span class="material-icons">arrow_upward</span>
                  Level Up
                </button>
              </div>
            ` : `
              <div class="memory-max-level-badge">
                <span class="material-icons">military_tech</span>
                MAX LEVEL
              </div>
            `}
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
    
    // Attach event listeners
    this.attachModalEventListeners(ability, canLevelUp, cinematicPath);
  }

  private renderStats(ability: Ability, multiplier: number): string {
    let statsHTML = '';
    
    if (ability.type === 'passive') {
      // Primary stat
      if (ability.primaryStat && ability.primaryStatMod) {
        const effectiveBonus = ability.primaryStatMod * multiplier;
        statsHTML += `
          <div class="memory-stat-item">
            <span class="stat-name">${getStatDisplayName(ability.primaryStat)}</span>
            <span class="stat-value">${formatStatModifier(effectiveBonus)}</span>
          </div>
        `;
      }
      
      // Secondary stat
      if (ability.secondaryStat && ability.secondaryStatMod) {
        const effectiveBonus = ability.secondaryStatMod * multiplier;
        statsHTML += `
          <div class="memory-stat-item">
            <span class="stat-name">${getStatDisplayName(ability.secondaryStat)}</span>
            <span class="stat-value">${formatStatModifier(effectiveBonus)}</span>
          </div>
        `;
      }
    } else {
      // Ultimate - show role and multiplier
      if (ability.ultimateRole) {
        const roleIcon = ability.ultimateRole === 'tank' ? 'shield' : 'flash_on';
        statsHTML += `
          <div class="memory-stat-item">
            <span class="stat-name"><span class="material-icons">${roleIcon}</span> Role</span>
            <span class="stat-value">${ability.ultimateRole.toUpperCase()}</span>
          </div>
          <div class="memory-stat-item">
            <span class="stat-name">Power</span>
            <span class="stat-value">${(multiplier * 100).toFixed(0)}%</span>
          </div>
        `;
      }
    }
    
    return statsHTML;
  }

  private attachModalEventListeners(ability: Ability, canLevelUp: boolean, cinematicPath: string | null): void {
    if (!this.element) return;
    
    // Close button
    const closeButton = this.element.querySelector('.memory-detail-close');
    const overlay = this.element.querySelector('.memory-detail-overlay');
    
    const closeHandler = () => this.hide();
    closeButton?.addEventListener('click', closeHandler);
    overlay?.addEventListener('click', closeHandler);
    
    // Level up button
    if (canLevelUp) {
      const levelUpButton = this.element.querySelector('.memory-levelup-button');
      levelUpButton?.addEventListener('click', () => this.levelUpAbility(ability));
    }
    
    // Play/Pause audio button (for abilities with audio)
    const audioPath = getAbilityAudioPath(ability);
    if (audioPath) {
      const playButton = this.element.querySelector('.memory-play-audio-icon');
      playButton?.addEventListener('click', () => this.toggleAudio(audioPath));
    }
  }

  private levelUpAbility(ability: Ability): void {
    const state = this.gameState.getState();
    const abilityLevels = state.player?.abilityLevels || {};
    const abilityShards = state.player?.abilityShards || {};
    const currentLevel = abilityLevels[ability.id] || 1;
    const currentShards = abilityShards[ability.id] || 0;
    const shardsNeeded = getShardsForLevelUp(currentLevel);
    
    if (currentShards >= shardsNeeded && currentLevel < 10) {
      // Update level
      this.gameState.updatePlayer({
        abilityLevels: {
          ...abilityLevels,
          [ability.id]: currentLevel + 1
        },
        abilityShards: {
          ...abilityShards,
          [ability.id]: currentShards - shardsNeeded
        }
      });
      
      // Show notification
      this.eventSystem.emit('ui:show_notification', {
        message: `${ability.name} leveled up to ${currentLevel + 1}!`,
        type: 'success'
      });
      
      // Refresh modal
      this.show(ability.id);
    }
  }

  private toggleAudio(audioPath: string): void {
    if (!this.element) return;
    
    const playButton = this.element.querySelector('.memory-play-audio-icon');
    const icon = playButton?.querySelector('.material-icons');
    
    if (!icon) return;
    
    // If audio is currently playing, pause it
    if (this.isAudioPlaying && this.currentAudio) {
      this.currentAudio.pause();
      this.isAudioPlaying = false;
      icon.textContent = 'play_circle_filled';
      console.log('[MemoryDetailModal] Audio paused');
      return;
    }
    
    // Otherwise, play the audio
    // Stop any currently playing audio first
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    
    // Create and play new audio
    this.currentAudio = new Audio(audioPath);
    this.currentAudio.play().then(() => {
      this.isAudioPlaying = true;
      icon.textContent = 'pause_circle_filled';
      console.log('[MemoryDetailModal] Audio playing:', audioPath);
    }).catch(err => {
      console.error('[MemoryDetailModal] Error playing audio:', err);
      this.isAudioPlaying = false;
      icon.textContent = 'play_circle_filled';
    });
    
    // Handle audio end
    this.currentAudio.addEventListener('ended', () => {
      this.isAudioPlaying = false;
      icon.textContent = 'play_circle_filled';
      console.log('[MemoryDetailModal] Audio ended');
    });
  }

  hide(): void {
    // Stop any playing audio
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    this.isAudioPlaying = false;
    
    if (this.element) {
      this.element.remove();
      this.element = null;
    }
    this.currentAbilityId = null;
  }
}

