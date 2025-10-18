// Ability System for KpopMafiaRaids
// Manages abilities (memories), loadouts, and upgrades

import { EventSystem } from './EventSystem';
import { GameStateManager } from './GameState';
import { Ability, AbilitiesData, getAbilityPower } from '../models/Ability';
import abilitiesDataRaw from '../data/abilities.json';

export class AbilitySystem {
  private abilities: Map<string, Ability> = new Map();

  constructor(
    private eventSystem: EventSystem,
    private gameState: GameStateManager
  ) {
    const data = abilitiesDataRaw as AbilitiesData;
    
    // Load abilities into map
    data.abilities.forEach(ability => {
      this.abilities.set(ability.abilityId, ability);
    });

    console.log(`[AbilitySystem] Loaded ${this.abilities.size} abilities`);
    
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Listen for ability collection events
    this.eventSystem.on('ability:collected', (data: { abilityId: string }) => {
      this.handleAbilityCollected(data.abilityId);
    });
  }

  /**
   * Get an ability by ID
   */
  getAbility(abilityId: string): Ability | undefined {
    return this.abilities.get(abilityId);
  }

  /**
   * Get all abilities
   */
  getAllAbilities(): Ability[] {
    return Array.from(this.abilities.values());
  }

  /**
   * Get abilities for a specific partner
   */
  getAbilitiesByPartner(partnerId: string): Ability[] {
    return this.getAllAbilities().filter(ability => ability.partnerId === partnerId);
  }

  /**
   * Get abilities by rarity
   */
  getAbilitiesByRarity(rarity: 3 | 4 | 5): Ability[] {
    return this.getAllAbilities().filter(ability => ability.rarity === rarity);
  }

  /**
   * Check if player owns an ability
   */
  ownsAbility(abilityId: string): boolean {
    const state = this.gameState.getState();
    const ability = this.getAbility(abilityId);
    
    if (!ability) return false;
    
    const partnerId = ability.partnerId;
    return state.player?.ownedAbilities?.[partnerId]?.includes(abilityId) || false;
  }

  /**
   * Get all abilities owned by the player for a specific partner
   */
  getOwnedAbilities(partnerId: string): Ability[] {
    const state = this.gameState.getState();
    const ownedIds = state.player?.ownedAbilities?.[partnerId] || [];
    
    return ownedIds
      .map(id => this.getAbility(id))
      .filter((ability): ability is Ability => ability !== undefined);
  }

  /**
   * Get count of owned abilities for a partner
   */
  getOwnedAbilityCount(partnerId: string): number {
    return this.getOwnedAbilities(partnerId).length;
  }

  /**
   * Get total count of abilities available for a partner
   */
  getTotalAbilityCount(partnerId: string): number {
    return this.getAbilitiesByPartner(partnerId).length;
  }

  /**
   * Add an ability to player's collection
   */
  addAbility(abilityId: string): boolean {
    const ability = this.getAbility(abilityId);
    if (!ability) {
      console.error(`[AbilitySystem] Ability not found: ${abilityId}`);
      return false;
    }

    if (this.ownsAbility(abilityId)) {
      console.log(`[AbilitySystem] Player already owns ${ability.name}`);
      return false;
    }

    const state = this.gameState.getState();
    
    // Initialize owned abilities structure if needed
    if (!state.player.ownedAbilities) {
      state.player.ownedAbilities = {};
    }
    
    if (!state.player.ownedAbilities[ability.partnerId]) {
      state.player.ownedAbilities[ability.partnerId] = [];
    }

    // Add ability
    state.player.ownedAbilities[ability.partnerId].push(abilityId);
    this.gameState.saveState();

    // Emit events
    this.eventSystem.emit('ability:collected', { abilityId, ability });
    this.eventSystem.emit('abilities:collection_updated', { partnerId: ability.partnerId });

    console.log(`[AbilitySystem] Collected ${ability.name} (${ability.rarity}★)`);
    return true;
  }

  /**
   * Get player's loadout for a partner
   */
  getLoadout(partnerId: string): Ability[] {
    const state = this.gameState.getState();
    const loadoutIds = state.player?.loadout?.[partnerId] || [];
    
    return loadoutIds
      .map(id => this.getAbility(id))
      .filter((ability): ability is Ability => ability !== undefined);
  }

  /**
   * Set player's loadout for a partner (max 3 abilities)
   */
  setLoadout(partnerId: string, abilityIds: string[]): boolean {
    if (abilityIds.length > 3) {
      console.error(`[AbilitySystem] Loadout can only have 3 abilities, got ${abilityIds.length}`);
      return false;
    }

    // Verify all abilities belong to this partner and are owned
    for (const abilityId of abilityIds) {
      const ability = this.getAbility(abilityId);
      
      if (!ability) {
        console.error(`[AbilitySystem] Ability not found: ${abilityId}`);
        return false;
      }
      
      if (ability.partnerId !== partnerId) {
        console.error(`[AbilitySystem] Ability ${abilityId} doesn't belong to ${partnerId}`);
        return false;
      }
      
      if (!this.ownsAbility(abilityId)) {
        console.error(`[AbilitySystem] Player doesn't own ${abilityId}`);
        return false;
      }
    }

    const state = this.gameState.getState();
    
    if (!state.player.loadout) {
      state.player.loadout = {};
    }
    
    state.player.loadout[partnerId] = abilityIds;
    this.gameState.saveState();

    this.eventSystem.emit('loadout:updated', { partnerId, abilityIds });
    console.log(`[AbilitySystem] Updated ${partnerId} loadout:`, abilityIds);
    return true;
  }

  /**
   * Upgrade an ability's rank
   */
  upgradeAbility(abilityId: string): boolean {
    const ability = this.getAbility(abilityId);
    if (!ability) {
      console.error(`[AbilitySystem] Ability not found: ${abilityId}`);
      return false;
    }

    if (!this.ownsAbility(abilityId)) {
      console.error(`[AbilitySystem] Player doesn't own ${abilityId}`);
      return false;
    }

    if (ability.rank >= ability.maxRank) {
      console.log(`[AbilitySystem] ${ability.name} is already max rank`);
      return false;
    }

    const nextRank = ability.rank + 1;
    const shardsCost = ability.upgradeShardsCost[nextRank];

    // TODO: Check if player has enough shards
    // For now, just upgrade
    
    ability.rank = nextRank;
    this.gameState.saveState();

    this.eventSystem.emit('ability:upgraded', { abilityId, newRank: nextRank });
    console.log(`[AbilitySystem] Upgraded ${ability.name} to rank ${nextRank}`);
    return true;
  }

  /**
   * Calculate player's power score from abilities
   */
  calculateAbilityPowerScore(partnerId?: string): number {
    let totalPower = 0;

    if (partnerId) {
      // Calculate for specific partner
      const abilities = this.getOwnedAbilities(partnerId);
      abilities.forEach(ability => {
        totalPower += getAbilityPower(ability);
      });
    } else {
      // Calculate for all partners
      const state = this.gameState.getState();
      const ownedAbilities = state.player?.ownedAbilities || {};
      
      Object.keys(ownedAbilities).forEach(partnerId => {
        const abilities = this.getOwnedAbilities(partnerId);
        abilities.forEach(ability => {
          totalPower += getAbilityPower(ability);
        });
      });
    }

    return totalPower;
  }

  /**
   * Handle ability collected event
   */
  private handleAbilityCollected(abilityId: string): void {
    const ability = this.getAbility(abilityId);
    if (!ability) return;

    // Check if this is a new ability (not a duplicate)
    // If new, mark as unviewed for collection screen badge
    const state = this.gameState.getState();
    if (!state.player.viewedAbilities) {
      state.player.viewedAbilities = [];
    }

    if (!state.player.viewedAbilities.includes(abilityId)) {
      // New ability - show badge
      this.eventSystem.emit('ability:new', { abilityId });
    }
  }

  /**
   * Mark an ability as viewed in collection
   */
  markAbilityAsViewed(abilityId: string): void {
    const state = this.gameState.getState();
    
    if (!state.player.viewedAbilities) {
      state.player.viewedAbilities = [];
    }

    if (!state.player.viewedAbilities.includes(abilityId)) {
      state.player.viewedAbilities.push(abilityId);
      this.gameState.saveState();
      
      this.eventSystem.emit('ability:viewed_in_collection', { abilityId });
    }
  }
}

