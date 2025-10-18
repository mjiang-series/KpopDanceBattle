// Utility functions for working with abilities (memories)

import abilitiesData from '../data/abilities.json';

export interface Ability {
  id: string;
  partnerId: string;
  rarity: number;
  name: string;
  type: 'passive' | 'ultimate';
  primaryStat?: string;
  primaryStatMod?: number;
  secondaryStat?: string;
  secondaryStatMod?: number;
  ultimateRole?: 'tank' | 'carry';
  ultimateDescription?: string;
  description: string;
  icon: string;
  portrait: string;
  cinematic: string | null;
  audio: string | null;
}

// Get all abilities
export function getAllAbilities(): Ability[] {
  return abilitiesData.abilities as Ability[];
}

// Get ability by ID
export function getAbilityById(abilityId: string): Ability | undefined {
  return abilitiesData.abilities.find(a => a.id === abilityId) as Ability | undefined;
}

// Get abilities by partner
export function getAbilitiesByPartner(partnerId: string): Ability[] {
  return abilitiesData.abilities.filter(a => a.partnerId === partnerId) as Ability[];
}

// Get abilities by rarity
export function getAbilitiesByRarity(rarity: number): Ability[] {
  return abilitiesData.abilities.filter(a => a.rarity === rarity) as Ability[];
}

// Get abilities by type
export function getAbilitiesByType(type: 'passive' | 'ultimate'): Ability[] {
  return abilitiesData.abilities.filter(a => a.type === type) as Ability[];
}

// Get ultimates only
export function getUltimates(): Ability[] {
  return getAbilitiesByType('ultimate');
}

// Get partner's ultimate
export function getPartnerUltimate(partnerId: string): Ability | null {
  const ultimates = getUltimates();
  return ultimates.find(ability => ability.partnerId === partnerId) || null;
}

// Get passives only
export function getPassives(): Ability[] {
  return getAbilitiesByType('passive');
}

// Get partner name
export function getPartnerName(partnerId: string): string {
  const names: { [key: string]: string } = {
    'zephyr': 'Zephyr',
    'kai': 'Kai',
    'n': 'N'
  };
  return names[partnerId] || partnerId;
}

// Get rarity stars
export function getRarityStars(rarity: number): string {
  return '★'.repeat(rarity);
}

// Get stat display name
export function getStatDisplayName(stat: string): string {
  const statNames: { [key: string]: string } = {
    'damage': 'ATK',
    'damageReduction': 'DEF',
    'health': 'HP',
    'speed': 'SPD',
    'manaGeneration': 'MANA'
  };
  return statNames[stat] || stat.toUpperCase();
}

// Format stat modifier for display
export function formatStatModifier(mod: number): string {
  return `+${(mod * 100).toFixed(0)}%`;
}

// Get ability level multiplier
export function getLevelMultiplier(rarity: number, level: number, isUltimate: boolean = false): number {
  // Based on ability_levels.csv
  const multipliers: { [key: string]: number[] } = {
    '3': [1.0, 1.01, 1.02, 1.03, 1.04, 1.05, 1.06, 1.07, 1.09, 1.1],
    '4': [1.1, 1.115, 1.13, 1.145, 1.16, 1.175, 1.19, 1.205, 1.22, 1.25],
    '5': isUltimate 
      ? [1.5, 1.53, 1.56, 1.59, 1.62, 1.65, 1.68, 1.71, 1.74, 1.8]
      : [1.2, 1.22, 1.24, 1.26, 1.28, 1.3, 1.32, 1.34, 1.37, 1.4]
  };
  
  const key = rarity.toString();
  const levelIndex = Math.max(0, Math.min(level - 1, 9)); // Clamp to 0-9
  return multipliers[key]?.[levelIndex] || 1.0;
}

// Calculate ability shards needed for level up
export function getShardsForLevelUp(currentLevel: number): number {
  // Cost increases with level
  const baseCost = 10;
  return baseCost * currentLevel;
}

// Check if player owns ability
export function playerOwnsAbility(ownedAbilities: { [partnerId: string]: string[] }, abilityId: string): boolean {
  for (const partnerId in ownedAbilities) {
    if (ownedAbilities[partnerId].includes(abilityId)) {
      return true;
    }
  }
  return false;
}

// Get owned ability count for partner
export function getOwnedAbilityCount(ownedAbilities: { [partnerId: string]: string[] }, partnerId: string): number {
  return ownedAbilities[partnerId]?.length || 0;
}

// Get total ability count for partner
export function getTotalAbilityCount(partnerId: string): number {
  return getAbilitiesByPartner(partnerId).length;
}

// Get ability icon path
export function getAbilityIconPath(abilityIdOrObject: string | Ability): string {
  // Handle both ability ID string and Ability object
  let ability: Ability | null = null;
  
  if (typeof abilityIdOrObject === 'string') {
    ability = getAbilityById(abilityIdOrObject);
  } else {
    ability = abilityIdOrObject;
  }
  
  if (!ability) {
    console.warn(`[abilitiesData] Could not find ability: ${abilityIdOrObject}`);
    return ''; // Empty string means use fallback icon
  }
  
  // Whitelist of icons that actually exist
  const existingIcons = [
    // Zephyr's icons (all 10)
    'zephyr_icon_ice_sight.png',
    'zephyr_icon_veil_of_quiet.png',
    'zephyr_icon_crystal_surge.png',
    'zephyr_icon_precision_grip.png',
    'zephyr_icon_echo_slip.png',
    'zephyr_icon_shard_scope.png',
    'zephyr_icon_blue_vow.png',
    'zephyr_icon_edge_of_limit.png',
    'zephyr_icon_wave_nexus.png',
    'zephyr_icon_one_shot.png',
    // Kai's icons (all 10)
    'kai_icon_phantom_step.png',
    'kai_icon_sunstrike.png',
    'kai_icon_silent_current.png',
    'kai_icon_split_image.png',
    'kai_icon_golden_fade.png',
    'kai_icon_silken_veil.png',
    'kai_icon_refraction_edge.png',
    'kai_icon_ghost_protocol.png',
    'kai_icon_tempo_crash.png',
    'kai_icon_illusion.png',
    // N's icons (all 10)
    'n_icon_steel_resolve.png',
    'n_icon_beatbreaker.png',
    'n_icon_crimson_flow.png',
    'n_icon_tempo_forge.png',
    'n_icon_resonant_core.png',
    'n_icon_blaze_step.png',
    'n_icon_crimson_ratio.png',
    'n_icon_rage_circuit.png',
    'n_icon_afterpulse.png',
    'n_icon_echoes.png'
  ];
  
  // Check if we have the actual icon
  if (ability.icon && ability.icon !== '' && existingIcons.includes(ability.icon)) {
    console.log(`[abilitiesData] Icon path for ${ability.id}: /memories/${ability.icon}`);
    return `./memories/${ability.icon}`;
  }
  
  console.warn(`[abilitiesData] Icon not found for ${ability.id}, icon field: ${ability.icon}`);
  // Use a generic placeholder icon (Material Icons)
  return ''; // Empty string means use fallback icon
}

// Get ability portrait path
export function getAbilityPortraitPath(ability: Ability): string {
  // Whitelist of portraits that actually exist in /memories/
  // Note: CSV stores names without extensions, JSON stores with .png
  const existingPortraits = [
    // Zephyr portraits
    'zephyr_memory_ice_sight_portrait.png',
    'zephyr_memory_veil_of_quiet_portrait.png',
    'zephyr_memory_crystal_surge_portrait.png',
    'zephyr_memory_precision_grip_portrait.png',
    'zephyr_memory_echo_slip_portrait.png',
    'zephyr_memory_blue_vow_portrait.png',
    'zephyr_memory_edge_of_limit_portrait.png',
    'zephyr_memory_wave_nexus_portrait.png',
    'zephyr_memory_one_shot_portrait.png',
    'zephyr_memory_shard_scope_portrait.png'
  ];
  
  // Check if we have the actual portrait
  if (ability.portrait && ability.portrait !== '') {
    // Try with the exact filename from JSON
    if (existingPortraits.includes(ability.portrait)) {
      return `./memories/${ability.portrait}`;
    }
    // If portrait doesn't have extension, add .png and check
    const portraitWithExt = ability.portrait.endsWith('.png') ? ability.portrait : `${ability.portrait}.png`;
    if (existingPortraits.includes(portraitWithExt)) {
      return `./memories/${portraitWithExt}`;
    }
  }
  
  // Fall back to placeholder
  return `./memories/placeholder_memory_portrait.png`;
}

// Get ability cinematic path
export function getAbilityCinematicPath(ability: Ability): string | null {
  // Whitelist of cinematics that actually exist in /memories/
  // Note: CSV stores names without extensions, JSON stores with .mp4
  const existingCinematics = [
    'zephyr_memory_one_shot_cinematic.mp4',
    'zephyr_memory_edge_of_limit_cinematic.mp4',
    'kai_memory_illusion_cinematic.mp4',
    'n_memory_echoes_cinematic.mp4'
  ];
  
  if (ability.cinematic && ability.cinematic !== '') {
    // Try with the exact filename from JSON
    if (existingCinematics.includes(ability.cinematic)) {
      return `./memories/${ability.cinematic}`;
    }
    // If cinematic doesn't have extension, add .mp4 and check
    const cinematicWithExt = ability.cinematic.endsWith('.mp4') ? ability.cinematic : `${ability.cinematic}.mp4`;
    if (existingCinematics.includes(cinematicWithExt)) {
      return `./memories/${cinematicWithExt}`;
    }
  }
  
  return null; // No cinematic available
}

// Get ability audio path
export function getAbilityAudioPath(ability: Ability): string | null {
  // Map of audio files to their paths (character folders)
  const audioPathMap: { [key: string]: string } = {
    'One Shot.mp3': './audio/songs/zephyr/One Shot.mp3',
    'Edge of Limit.mp3': './audio/songs/zephyr/Edge of Limit.mp3',
    'Illusion.mp3': './audio/songs/kai/Illusion.mp3',
    'Echoes.mp3': './audio/songs/n/Echoes.mp3',
    'Rage Circuit.mp3': './audio/songs/n/Rage Circuit.mp3'
  };
  
  if (ability.audio && audioPathMap[ability.audio]) {
    return audioPathMap[ability.audio];
  }
  return null; // No audio available
}

