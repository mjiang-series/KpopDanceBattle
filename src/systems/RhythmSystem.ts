// Rhythm game logic system
import { EventSystem } from './EventSystem';
import { Song, Chart, ChartNote, Difficulty, Grade, PlayResult, NoteType } from '../models/Song';

export interface JudgmentResult {
  type: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';
  timing: number; // milliseconds offset from perfect timing
  points: number;
  comboIncrement: number; // 1 for success, 0 for miss
}

export interface NoteHitData {
  noteId: string;
  lane: number;
  timing: number;
  judgment: JudgmentResult;
}

export class RhythmSystem {
  private eventSystem: EventSystem;
  
  // Timing windows (in milliseconds)
  private static readonly TIMING_WINDOWS = {
    PERFECT: 50,   // ±50ms
    GREAT: 100,    // ±100ms
    GOOD: 150,     // ±150ms
    MISS: 200      // Beyond ±200ms
  };
  
  // Scoring
  private static readonly SCORE_VALUES = {
    PERFECT: 100,
    GREAT: 75,
    GOOD: 50,
    MISS: 0
  };
  
  private static readonly FEVER_MULTIPLIER = 2.0;
  
  // Grade thresholds (based on accuracy percentage)
  private static readonly GRADE_THRESHOLDS = {
    S: 95,
    A: 90,
    B: 80,
    C: 70,
    F: 0
  };
  
  constructor(eventSystem: EventSystem) {
    this.eventSystem = eventSystem;
  }
  
  /**
   * Judge a note hit based on timing difference
   */
  judgeNote(timingDiff: number, isFeverActive: boolean = false): JudgmentResult {
    const absDiff = Math.abs(timingDiff);
    
    let type: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';
    let comboIncrement: number;
    
    if (absDiff <= RhythmSystem.TIMING_WINDOWS.PERFECT) {
      type = 'PERFECT';
      comboIncrement = 1;
    } else if (absDiff <= RhythmSystem.TIMING_WINDOWS.GREAT) {
      type = 'GREAT';
      comboIncrement = 1;
    } else if (absDiff <= RhythmSystem.TIMING_WINDOWS.GOOD) {
      type = 'GOOD';
      comboIncrement = 1;
    } else {
      type = 'MISS';
      comboIncrement = 0;
    }
    
    // Calculate points with fever multiplier
    let points = RhythmSystem.SCORE_VALUES[type];
    if (isFeverActive && type !== 'MISS') {
      points *= RhythmSystem.FEVER_MULTIPLIER;
    }
    
    return {
      type,
      timing: timingDiff,
      points,
      comboIncrement
    };
  }
  
  /**
   * Calculate grade from accuracy
   */
  calculateGrade(accuracy: number): Grade {
    if (accuracy >= RhythmSystem.GRADE_THRESHOLDS.S) return 'S';
    if (accuracy >= RhythmSystem.GRADE_THRESHOLDS.A) return 'A';
    if (accuracy >= RhythmSystem.GRADE_THRESHOLDS.B) return 'B';
    if (accuracy >= RhythmSystem.GRADE_THRESHOLDS.C) return 'C';
    return 'F';
  }
  
  /**
   * Calculate total score from judgments
   */
  calculateScore(judgments: { perfect: number; great: number; good: number; miss: number }): number {
    return (
      judgments.perfect * RhythmSystem.SCORE_VALUES.PERFECT +
      judgments.great * RhythmSystem.SCORE_VALUES.GREAT +
      judgments.good * RhythmSystem.SCORE_VALUES.GOOD
    );
  }
  
  /**
   * Calculate accuracy percentage
   */
  calculateAccuracy(judgments: { perfect: number; great: number; good: number; miss: number }): number {
    const totalNotes = judgments.perfect + judgments.great + judgments.good + judgments.miss;
    if (totalNotes === 0) return 0;
    
    const maxScore = totalNotes * RhythmSystem.SCORE_VALUES.PERFECT;
    const actualScore = this.calculateScore(judgments);
    
    return (actualScore / maxScore) * 100;
  }
  
  /**
   * Generate play result from game data
   */
  generatePlayResult(
    songId: string,
    difficulty: Difficulty,
    judgments: { perfect: number; great: number; good: number; miss: number },
    maxCombo: number,
    currentCombo: number
  ): PlayResult {
    const score = this.calculateScore(judgments);
    const accuracy = this.calculateAccuracy(judgments);
    const grade = this.calculateGrade(accuracy);
    const isFullCombo = currentCombo === maxCombo && judgments.miss === 0;
    const isPerfect = judgments.great === 0 && judgments.good === 0 && judgments.miss === 0;
    
    return {
      songId,
      difficulty,
      score,
      grade,
      combo: currentCombo,
      maxCombo,
      accuracy,
      judgments,
      timestamp: Date.now(),
      isFullCombo,
      isPerfect
    };
  }
  
  /**
   * Load song data
   */
  async loadSong(songId: string): Promise<Song | null> {
    try {
      const response = await fetch('data/songs.json');
      const data = await response.json();
      const song = data.songs.find((s: Song) => s.songId === songId);
      return song || null;
    } catch (error) {
      console.error('[RhythmSystem] Failed to load song:', songId, error);
      return null;
    }
  }
  
  /**
   * Load all songs
   */
  async loadAllSongs(): Promise<Song[]> {
    try {
      const response = await fetch('data/songs.json');
      const data = await response.json();
      return data.songs || [];
    } catch (error) {
      console.error('[RhythmSystem] Failed to load songs:', error);
      return [];
    }
  }
  
  /**
   * Load chart for a specific song and difficulty
   */
  async loadChart(song: Song, difficulty: Difficulty): Promise<Chart | null> {
    try {
      const chartPath = song.charts[difficulty];
      console.log('[RhythmSystem] Loading chart:', {
        songId: song.songId,
        difficulty,
        chartPath,
        allCharts: song.charts
      });
      const response = await fetch(chartPath);
      if (!response.ok) {
        console.error('[RhythmSystem] Chart fetch failed:', response.status, response.statusText);
        return null;
      }
      const chartData = await response.json();
      
      // Normalize note data: convert "time" to "timing" if needed
      const notes = chartData.notes.map((note: any, index: number) => ({
        id: note.id || `note_${index}`,
        type: note.type,
        lane: note.lane,
        timing: note.timing || note.time, // Support both "timing" and "time"
        holdDuration: note.holdDuration || note.duration
      }));
      
      const chart: Chart = {
        songId: chartData.songId,
        difficulty: chartData.difficulty,
        chartVersion: chartData.chartVersion || '1.0.0',
        noteCount: notes.length,
        maxCombo: notes.length,
        notes: notes
      };
      
      console.log('[RhythmSystem] Chart loaded successfully:', chart.noteCount, 'notes');
      console.log('[RhythmSystem] First note timing:', notes[0]?.timing);
      return chart;
    } catch (error) {
      console.error('[RhythmSystem] Failed to load chart:', song.songId, difficulty, error);
      return null;
    }
  }
  
  /**
   * Generate a basic chart (for testing or chart editor)
   */
  generateBasicChart(song: Song, difficulty: Difficulty, noteCount: number = 50): Chart {
    const notes: ChartNote[] = [];
    const noteDensity = difficulty === 'EASY' ? 2000 : difficulty === 'NORMAL' ? 1500 : difficulty === 'HARD' ? 1000 : 750;
    
    // Generate evenly spaced tap notes
    for (let i = 0; i < noteCount; i++) {
      const timing = 2000 + (i * noteDensity); // Start at 2s to give player time
      const lane = Math.floor(Math.random() * 5);
      
      notes.push({
        id: `note_${i}`,
        type: 'TAP',
        lane,
        timing
      });
    }
    
    // Sort notes by timing
    notes.sort((a, b) => a.timing - b.timing);
    
    return {
      songId: song.songId,
      difficulty,
      chartVersion: '1.0.0',
      noteCount: notes.length,
      maxCombo: notes.length,
      notes,
      offset: 0,
      author: 'System Generated'
    };
  }
  
  /**
   * Validate chart data
   */
  validateChart(chart: Chart): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!chart.songId) errors.push('Missing songId');
    if (!chart.difficulty) errors.push('Missing difficulty');
    if (!chart.notes || chart.notes.length === 0) errors.push('Chart has no notes');
    
    // Validate notes
    chart.notes.forEach((note, index) => {
      if (note.lane < 0 || note.lane > 4) {
        errors.push(`Note ${index}: Invalid lane ${note.lane}`);
      }
      if (note.timing < 0) {
        errors.push(`Note ${index}: Invalid timing ${note.timing}`);
      }
      if (note.type === 'HOLD' && (!note.holdDuration || note.holdDuration <= 0)) {
        errors.push(`Note ${index}: Hold note missing duration`);
      }
      if ((note.type === 'SLIDE_LEFT' || note.type === 'SLIDE_RIGHT') && (note.slideLane === undefined || note.slideLane < 0 || note.slideLane > 4)) {
        errors.push(`Note ${index}: Slide note has invalid target lane`);
      }
    });
    
    // Check if notes are sorted by timing
    for (let i = 1; i < chart.notes.length; i++) {
      if (chart.notes[i].timing < chart.notes[i - 1].timing) {
        errors.push('Notes are not sorted by timing');
        break;
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
  
  /**
   * Export chart to JSON
   */
  exportChart(chart: Chart): string {
    return JSON.stringify(chart, null, 2);
  }
  
  /**
   * Import chart from JSON
   */
  importChart(json: string): Chart | null {
    try {
      const chart = JSON.parse(json) as Chart;
      const validation = this.validateChart(chart);
      
      if (!validation.valid) {
        console.error('[RhythmSystem] Invalid chart:', validation.errors);
        return null;
      }
      
      return chart;
    } catch (error) {
      console.error('[RhythmSystem] Failed to import chart:', error);
      return null;
    }
  }
}

