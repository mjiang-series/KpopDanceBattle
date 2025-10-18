// Partner Model for KpopMafiaRaids
// Represents a partner character in the game

export interface PartnerPersonality {
  traits: string[];
  voiceStyle: string;
  archetype: string;
}

export interface PartnerArtRefs {
  portrait: string;
  idle: string;
  idleBlink: string;
  neutral: string;
}

export interface SpriteAnimation {
  frameCount: number;
  frameWidth: number;
  frameHeight: number;
  frameDelay: number;
}

export interface PartnerSpriteConfig {
  idle: SpriteAnimation;
  idleBlink: SpriteAnimation;
}

export interface UnlockCondition {
  milestoneId: string;
  requiredRelationshipTier: number;
  requiredRelationshipPoints: number;
  requiredPowerScore: number;
  unlocks: {
    scenes?: string[];
    voiceCalls?: string[];
    videoCalls?: string[];
    relationshipBonus?: number;
  };
}

export interface UnlockedScene {
  sceneId: string;
  viewedAt: number | null;
  voicePlayed: boolean;
}

export interface Partner {
  partnerId: string;
  name: string;
  element: string;
  personality: PartnerPersonality;
  artRefs: PartnerArtRefs;
  spriteConfig: PartnerSpriteConfig;
  relationshipLevel: number;
  unlockConditions: UnlockCondition[];
  unlockedScenes: UnlockedScene[];
}

export interface RelationshipTier {
  requiredPoints: number;
  unlocks: {
    features: string[];
    content: string[];
  };
}

export interface DMTemplates {
  [partnerId: string]: {
    greeting: string[];
    post_raid_victory: string[];
    post_raid_defeat: string[];
    relationship_increase: string[];
  };
}

export interface PartnersData {
  partners: Partner[];
  relationshipTiers: {
    [tier: string]: RelationshipTier;
  };
  dmTemplates: DMTemplates;
}

