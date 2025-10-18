// Song and Chart data models for Rhythm Mode

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD' | 'EXPERT';

export type NoteType = 'TAP' | 'HOLD' | 'SLIDE_LEFT' | 'SLIDE_RIGHT' | 'MULTI' | 'FEVER';

export interface Song {
  songId: string;
  title: string;
  artist: string; // "Zephyr" for now
  duration: number; // in seconds
  bpm: number;
  audioFile: string; // path to audio file
  coverArt: string; // path to cover art (uses memory portrait)
  iconBadge?: string; // path to icon badge (uses memory icon)
  
  // Difficulty ratings (1-14 scale)
  difficulties: {
    [key in Difficulty]: number;
  };
  
  // Chart file paths
  charts: {
    [key in Difficulty]: string; // path to chart JSON
  };
  
  // Unlock requirements
  unlockRequirement?: {
    type: 'grade' | 'clear' | 'unlock';
    songId?: string; // required song to clear
    difficulty?: Difficulty; // required difficulty
    grade?: 'S' | 'A' | 'B' | 'C'; // required grade
  };
  
  // Metadata
  genre?: string;
  releaseDate?: string;
  description?: string;
}

export interface Chart {
  songId: string;
  difficulty: Difficulty;
  chartVersion: string;
  
  // Chart metadata
  noteCount: number;
  maxCombo: number;
  
  // Chart data
  notes: ChartNote[];
  
  // Timing
  offset: number; // Audio offset in milliseconds
  
  // Chart author
  author?: string;
  createdAt?: number;
}

export interface ChartNote {
  id: string;
  type: NoteType;
  lane: number; // 0-4 for 5-lane system
  timing: number; // milliseconds from start
  
  // For HOLD notes
  holdDuration?: number; // milliseconds
  
  // For SLIDE notes (lane to slide to)
  slideLane?: number; // target lane for slide notes
  
  // For MULTI notes (simultaneous taps)
  groupId?: string; // All notes with same groupId should be hit together
}

export interface SongProgress {
  songId: string;
  
  // Progress per difficulty
  progress: {
    [key in Difficulty]: DifficultyProgress;
  };
  
  // Overall
  isUnlocked: boolean;
  timesPlayed: number;
  firstPlayedAt?: number;
  lastPlayedAt?: number;
}

export interface DifficultyProgress {
  isCleared: boolean;
  bestGrade: Grade | null;
  bestScore: number;
  bestCombo: number;
  bestAccuracy: number; // percentage
  playCount: number;
  
  // Judgments
  bestJudgments: {
    perfect: number;
    great: number;
    good: number;
    miss: number;
  };
}

export type Grade = 'S' | 'A' | 'B' | 'C' | 'F';

export interface PlayResult {
  songId: string;
  difficulty: Difficulty;
  score: number;
  grade: Grade;
  combo: number;
  maxCombo: number;
  accuracy: number;
  
  judgments: {
    perfect: number;
    great: number;
    good: number;
    miss: number;
  };
  
  // Metadata
  timestamp: number;
  isFullCombo: boolean;
  isPerfect: boolean; // All perfects
}

