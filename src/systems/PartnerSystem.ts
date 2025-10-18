// Partner System for KpopMafiaRaids
// Manages partner data, relationships, and interactions

import { EventSystem } from './EventSystem';
import { GameStateManager } from './GameState';
import { Partner, PartnersData, DMTemplates } from '../models/Partner';
import partnersDataRaw from '../data/partners.json';

export class PartnerSystem {
  private partners: Map<string, Partner> = new Map();
  private dmTemplates: DMTemplates;
  private relationshipTiers: { [tier: string]: any };

  constructor(
    private eventSystem: EventSystem,
    private gameState: GameStateManager
  ) {
    const data = partnersDataRaw as PartnersData;
    
    // Load partners into map
    data.partners.forEach(partner => {
      this.partners.set(partner.partnerId, partner);
    });

    this.dmTemplates = data.dmTemplates;
    this.relationshipTiers = data.relationshipTiers;

    console.log(`[PartnerSystem] Loaded ${this.partners.size} partners`);
    
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Listen for raid victories/defeats to trigger partner DMs
    this.eventSystem.on('raid:victory', (data: any) => {
      this.handleRaidVictory(data);
    });

    this.eventSystem.on('raid:defeat', (data: any) => {
      this.handleRaidDefeat(data);
    });

    // Listen for relationship changes
    this.eventSystem.on('partner:relationship_changed', (data: any) => {
      this.handleRelationshipChange(data.partnerId, data.newPoints, data.delta);
    });
  }

  /**
   * Get a partner by ID
   */
  getPartner(partnerId: string): Partner | undefined {
    return this.partners.get(partnerId);
  }

  /**
   * Get all partners
   */
  getAllPartners(): Partner[] {
    return Array.from(this.partners.values());
  }

  /**
   * Get the player's favorite partner
   */
  getFavoritePartner(): Partner {
    const state = this.gameState.getState();
    const favoriteId = state.player?.favoritePartnerId || 'zephyr';
    return this.getPartner(favoriteId) || this.partners.values().next().value;
  }

  /**
   * Set the player's favorite partner (displayed on HQ)
   */
  setFavoritePartner(partnerId: string): void {
    const partner = this.getPartner(partnerId);
    if (!partner) {
      console.error(`[PartnerSystem] Partner not found: ${partnerId}`);
      return;
    }

    const state = this.gameState.getState();
    state.player.favoritePartnerId = partnerId;
    this.gameState.saveState();

    this.eventSystem.emit('partner:favorite_changed', { partnerId });
    console.log(`[PartnerSystem] Favorite partner set to: ${partner.name}`);
  }

  /**
   * Get partner relationship points
   */
  getRelationshipPoints(partnerId: string): number {
    const state = this.gameState.getState();
    return state.player?.relationship?.[partnerId]?.points || 0;
  }

  /**
   * Get partner relationship tier
   */
  getRelationshipTier(partnerId: string): number {
    const points = this.getRelationshipPoints(partnerId);
    
    // Calculate tier based on points
    let tier = 1;
    for (const [tierKey, tierData] of Object.entries(this.relationshipTiers)) {
      if (points >= tierData.requiredPoints) {
        tier = parseInt(tierKey.replace('tier', ''));
      }
    }
    
    return tier;
  }

  /**
   * Add relationship points
   */
  addRelationshipPoints(partnerId: string, points: number): void {
    const state = this.gameState.getState();
    
    if (!state.player.relationship) {
      state.player.relationship = {};
    }
    
    if (!state.player.relationship[partnerId]) {
      state.player.relationship[partnerId] = { points: 0, tier: 1 };
    }

    const oldPoints = state.player.relationship[partnerId].points;
    const oldTier = this.getRelationshipTier(partnerId);
    
    state.player.relationship[partnerId].points += points;
    const newPoints = state.player.relationship[partnerId].points;
    const newTier = this.getRelationshipTier(partnerId);
    
    state.player.relationship[partnerId].tier = newTier;
    this.gameState.saveState();

    // Emit event
    this.eventSystem.emit('partner:relationship_changed', {
      partnerId,
      oldPoints,
      newPoints,
      delta: points,
      oldTier,
      newTier
    });

    // Check for tier up
    if (newTier > oldTier) {
      this.eventSystem.emit('partner:relationship_tier_up', {
        partnerId,
        newTier
      });
    }

    console.log(`[PartnerSystem] ${partnerId} relationship: ${oldPoints} → ${newPoints} (Tier ${newTier})`);
  }

  /**
   * Get a random DM template message
   */
  getDMMessage(partnerId: string, category: 'greeting' | 'post_raid_victory' | 'post_raid_defeat' | 'relationship_increase'): string {
    const templates = this.dmTemplates[partnerId];
    if (!templates || !templates[category]) {
      return 'Hello.';
    }

    const messages = templates[category];
    return messages[Math.floor(Math.random() * messages.length)];
  }

  /**
   * Handle raid victory - trigger partner DM
   */
  private handleRaidVictory(data: { partnerId?: string; score: number }): void {
    const partnerId = data.partnerId || this.getFavoritePartner().partnerId;
    const message = this.getDMMessage(partnerId, 'post_raid_victory');
    
    // Add relationship points for victory
    this.addRelationshipPoints(partnerId, 10);

    // Emit DM event
    this.eventSystem.emit('dm:new_message', {
      partnerId,
      message,
      timestamp: Date.now()
    });
  }

  /**
   * Handle raid defeat - trigger partner DM
   */
  private handleRaidDefeat(data: { partnerId?: string }): void {
    const partnerId = data.partnerId || this.getFavoritePartner().partnerId;
    const message = this.getDMMessage(partnerId, 'post_raid_defeat');
    
    // Emit DM event
    this.eventSystem.emit('dm:new_message', {
      partnerId,
      message,
      timestamp: Date.now()
    });
  }

  /**
   * Handle relationship change
   */
  private handleRelationshipChange(partnerId: string, newPoints: number, delta: number): void {
    // If significant relationship increase, send a message
    if (delta >= 20) {
      const message = this.getDMMessage(partnerId, 'relationship_increase');
      
      this.eventSystem.emit('dm:new_message', {
        partnerId,
        message,
        timestamp: Date.now()
      });
    }
  }

  /**
   * Check if a scene is unlocked
   */
  isSceneUnlocked(partnerId: string, sceneId: string): boolean {
    const partner = this.getPartner(partnerId);
    if (!partner) return false;

    return partner.unlockedScenes.some(scene => scene.sceneId === sceneId);
  }

  /**
   * Check unlock conditions and unlock new content
   */
  checkUnlockConditions(partnerId: string): void {
    const partner = this.getPartner(partnerId);
    if (!partner) return;

    const relationshipPoints = this.getRelationshipPoints(partnerId);
    const relationshipTier = this.getRelationshipTier(partnerId);
    const state = this.gameState.getState();
    const powerScore = state.player?.powerScore || 0;

    for (const condition of partner.unlockConditions) {
      // Check if already unlocked
      const alreadyUnlocked = condition.unlocks.scenes?.every(sceneId =>
        this.isSceneUnlocked(partnerId, sceneId)
      );

      if (alreadyUnlocked) continue;

      // Check if conditions met
      if (
        relationshipPoints >= condition.requiredRelationshipPoints &&
        relationshipTier >= condition.requiredRelationshipTier &&
        powerScore >= condition.requiredPowerScore
      ) {
        // Unlock content
        if (condition.unlocks.scenes) {
          condition.unlocks.scenes.forEach(sceneId => {
            if (!this.isSceneUnlocked(partnerId, sceneId)) {
              partner.unlockedScenes.push({
                sceneId,
                viewedAt: null,
                voicePlayed: false
              });
            }
          });
        }

        // Emit unlock event
        this.eventSystem.emit('partner:content_unlocked', {
          partnerId,
          milestoneId: condition.milestoneId,
          unlocks: condition.unlocks
        });

        console.log(`[PartnerSystem] Unlocked content for ${partnerId}: ${condition.milestoneId}`);
      }
    }
  }
}

