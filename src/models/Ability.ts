// Ability Model for KpopMafiaRaids
// Represents abilities (memories) that players collect and use in combat

export type AbilityRarity = 3 | 4 | 5;
export type AbilityType = 'active' | 'passive' | 'ultimate';
export type UltimateRole = 'tank' | 'carry';

export interface AbilityEffect {
  description: string;
  values: {
    [key: string]: number | string;
  };
}

export interface Ability {
  abilityId: string;
  partnerId: string; // Which partner this ability belongs to
  name: string;
  rarity: AbilityRarity;
  type: AbilityType;
  element: string; // 'Ice', 'Fire', 'Shadow', etc.
  description: string;
  effect: AbilityEffect;
  cooldown?: number; // In seconds (for active abilities)
  ultimateRole?: UltimateRole; // Only for ultimate abilities - determines combat role
  rank: number; // Current rank (1-5)
  maxRank: number;
  upgradeShardsCost: {
    [rank: number]: number; // Shards needed to upgrade to this rank
  };
  artRef?: string; // Icon/art for the ability
}

export interface AbilitiesData {
  abilities: Ability[];
}

// Helper to calculate ability power based on rank and rarity
export function getAbilityPower(ability: Ability): number {
  const rarityMultiplier = ability.rarity === 5 ? 3 : ability.rarity === 4 ? 2 : 1;
  return ability.rank * rarityMultiplier * 10;
}

