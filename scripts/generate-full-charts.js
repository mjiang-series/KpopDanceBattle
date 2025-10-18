#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Song data
const songs = [
  {
    songId: 'zephyr_one_shot',
    title: 'One Shot',
    bpm: 128,
    duration: 167000, // 2:47 in ms (actual MP3 duration)
    difficulties: {
      EASY: { noteCount: 110, pattern: 'simple' },
      NORMAL: { noteCount: 220, pattern: 'moderate' },
      HARD: { noteCount: 370, pattern: 'complex' },
      EXPERT: { noteCount: 510, pattern: 'extreme' }
    }
  },
  {
    songId: 'zephyr_edge_of_limit',
    title: 'Edge of Limit',
    bpm: 135,
    duration: 131000, // 2:11 in ms (actual MP3 duration)
    difficulties: {
      EASY: { noteCount: 90, pattern: 'simple' },
      NORMAL: { noteCount: 180, pattern: 'moderate' },
      HARD: { noteCount: 310, pattern: 'complex' },
      EXPERT: { noteCount: 430, pattern: 'extreme' }
    }
  }
];

function generateChart(song, difficulty, config) {
  const notes = [];
  const startTime = 2000; // Start 2s into the song
  const endTime = song.duration - 3000; // End 3s before song ends
  const timeRange = endTime - startTime;
  const avgInterval = timeRange / config.noteCount;
  
  console.log(`Generating ${song.songId} ${difficulty}:`);
  console.log(`  Duration: ${song.duration}ms (${song.duration/1000}s)`);
  console.log(`  Notes: ${config.noteCount}`);
  console.log(`  Time range: ${startTime}ms - ${endTime}ms`);
  console.log(`  Avg interval: ${avgInterval.toFixed(0)}ms`);
  
  let currentTime = startTime;
  
  for (let i = 0; i < config.noteCount; i++) {
    const lane = Math.floor(Math.random() * 5);
    const noteType = 'TAP';
    
    // Add some variation to timing based on difficulty
    let timeVariation = 0;
    if (config.pattern === 'moderate') {
      timeVariation = (Math.random() - 0.5) * avgInterval * 0.3;
    } else if (config.pattern === 'complex') {
      timeVariation = (Math.random() - 0.5) * avgInterval * 0.5;
    } else if (config.pattern === 'extreme') {
      timeVariation = (Math.random() - 0.5) * avgInterval * 0.7;
    }
    
    const timing = Math.round(currentTime + timeVariation);
    
    notes.push({
      id: `note_${i}`,
      type: noteType,
      lane: lane,
      timing: timing,
      duration: 0
    });
    
    currentTime += avgInterval;
  }
  
  // Sort by timing
  notes.sort((a, b) => a.timing - b.timing);
  
  // Add some doubles and triples for harder difficulties
  if (config.pattern === 'complex' || config.pattern === 'extreme') {
    const numMulti = config.pattern === 'complex' ? 20 : 40;
    for (let i = 0; i < numMulti; i++) {
      const baseIndex = Math.floor(Math.random() * (notes.length - 1));
      const baseTiming = notes[baseIndex].timing;
      const baseLane = notes[baseIndex].lane;
      
      // Add a simultaneous note in different lane
      let newLane = (baseLane + 2) % 5;
      notes.push({
        id: `note_multi_${i}`,
        type: 'TAP',
        lane: newLane,
        timing: baseTiming,
        duration: 0
      });
    }
    
    notes.sort((a, b) => a.timing - b.timing);
  }
  
  const chart = {
    songId: song.songId,
    difficulty: difficulty,
    chartVersion: '2.0.0',
    noteCount: notes.length,
    maxCombo: notes.length,
    notes: notes
  };
  
  console.log(`  Generated: ${notes.length} notes`);
  console.log(`  First note: ${notes[0].timing}ms`);
  console.log(`  Last note: ${notes[notes.length-1].timing}ms (${(notes[notes.length-1].timing/1000).toFixed(1)}s)`);
  
  return chart;
}

// Generate all charts
const outputDir = path.join(__dirname, '..', 'public', 'data', 'charts');
fs.mkdirSync(outputDir, { recursive: true });

songs.forEach(song => {
  Object.entries(song.difficulties).forEach(([difficulty, config]) => {
    const chart = generateChart(song, difficulty, config);
    const filename = `${song.songId}_${difficulty.toLowerCase()}.json`;
    const filepath = path.join(outputDir, filename);
    
    fs.writeFileSync(filepath, JSON.stringify(chart, null, 2));
    console.log(`✅ Written: ${filename}\n`);
  });
});

console.log('🎉 All charts generated!');

