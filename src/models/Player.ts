// Player state and progression interfaces for Kpop Dance Battle

import { SongProgress, PlayResult } from './Song';

export interface Player {
  playerId: string;
  name: string;
  level: number;
  profile: PlayerProfile;
  currencies: PlayerCurrencies;
  
  // Partner system (Zephyr only for now)
  favoritePartnerId: string; // Which partner is displayed on HQ (always 'zephyr' for now)
  relationship: { // Relationship progress with Zephyr
    [partnerId: string]: {
      points: number;
      tier: number;
    };
  };
  
  // Ability system (Memories) - kept for collection UI
  ownedAbilities: { // Abilities organized by partner
    [partnerId: string]: string[]; // ability IDs
  };
  loadout: { // Active loadout for each partner (max 3 abilities)
    [partnerId: string]: string[]; // ability IDs
  };
  viewedAbilities?: string[]; // Track which abilities have been viewed in collection
  abilityLevels?: { [abilityId: string]: number }; // Ability levels (1-10)
  abilityShards?: { [abilityId: string]: number }; // Shards for leveling up abilities
  recallTickets?: number; // Gacha tickets for pulling abilities
  
  // Rhythm Mode system (replaces Raid system)
  rhythm: {
    // Song progress tracking
    songProgress: { [songId: string]: SongProgress };
    
    // Recent plays
    recentPlays: PlayResult[];
    
    // Custom charts
    customCharts?: CustomChartInfo[];
    
    // Statistics
    totalSongsPlayed: number;
    totalNotesHit: number;
    totalPerfects: number;
    highestCombo: number;
  };
  
  // General
  pendingActions: PendingAction[];
  settings: PlayerSettings;
  statistics: PlayerStatistics;
  conversations?: ConversationData; // DM conversation history
  unlockedAchievements?: string[]; // Achievement IDs
  tutorialFlags?: Record<string, boolean>; // Track which tutorials have been shown
}

export interface CustomChartInfo {
  chartId: string;
  songId: string;
  difficulty: string;
  name: string;
  author: string;
  createdAt: number;
  playCount: number;
  chartData: string; // JSON string of chart
}

export interface RoomState {
  roomId: string;
  level: number;
  selectedBuffs: string[]; // buff IDs selected on level-up
  placedFurniture: PlacedFurniture[];
}

export interface PlacedFurniture {
  furnitureId: string;
  gridX: number;
  gridY: number;
}

export interface PlayerProfile {
  displayName?: string;
  joinedAt: number;
  lastActiveAt: number;
  totalPlayTime: number;
}

export interface PlayerCurrencies {
  coins: number; // Cash - used for furniture and upgrades
  diamonds: number; // Premium currency - used for gacha pulls
  tickets: number; // Recall tickets - free gacha pulls
}

export interface PendingAction {
  localId: string;
  type: 'gacha_pull' | 'raid_start' | 'partner_interaction';
  payload: any;
  timestamp: number;
  status: 'pending' | 'processing' | 'complete' | 'failed';
}

export interface PlayerSettings {
  audio: {
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
    voiceVolume: number;
  };
  notifications: {
    newMessages: boolean;
    voiceCalls: boolean;
    raidComplete: boolean;
  };
  accessibility: {
    reducedMotion: boolean;
    highContrast: boolean;
    textScale: number;
  };
}

export interface PlayerStatistics {
  // Gacha stats (kept for memories/abilities)
  totalGachaPulls: number;
  pityCounter?: number;
  totalAbilitiesCollected?: number;
  pullHistory?: {
    pullId: string;
    timestamp: number;
    resultCount: number;
    rarities: number[]; // 3, 4, or 5
  }[];
  
  // Rhythm stats (replaces raid stats)
  totalSongsPlayed: number;
  totalSClears: number; // Number of S-rank clears
  totalFullCombos: number;
  totalPerfectClears: number; // All perfects
  highestScore: number;
  highestCombo: number;
  
  // Social stats (kept minimal)
  totalDMsReceived: number;
  totalCallsAnswered: number;
  favoritePartner?: string;
}

// Conversation data structures
export interface ConversationData {
  [partnerId: string]: Conversation;
}

export interface Conversation {
  partnerId: string;
  messages: ConversationMessage[];
  lastMessageTime: number;
  unreadCount: number;
  totalMessages: number;
}

export interface ConversationMessage {
  id: string;
  sender: 'player' | 'partner';
  content: string;
  timestamp: number;
  isRead: boolean;
}
