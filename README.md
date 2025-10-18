# Kpop Dance Battle 🎵✨

A stylish K-Pop rhythm game where you dance with Zephyr!

## 🎮 Features

- **Rhythm Gameplay**: 5-lane rhythm game with tap notes
- **3D Perspective Highway**: Beautiful CSS-based 3D note highway
- **Song Collection**: Dance to Zephyr's hit songs
- **Multiple Difficulties**: EASY, NORMAL, HARD, and EXPERT modes
- **Chart Editor**: Create your own custom charts (coming soon)
- **Combo System**: Build combos and achieve high scores
- **Memory Collection**: Unlock memories of Zephyr

## 🚀 Quick Start

### Development
```bash
npm install
npm run dev
```

### Build for Production
```bash
npm run build:full
```

This will build the game and copy all assets to the `dist/` folder.

### Serve Built Version
```bash
cd dist
python3 -m http.server 8080
```

Then visit `http://localhost:8080`

## 🎹 Controls

- **D** - Lane 1 (leftmost)
- **F** - Lane 2
- **J** - Lane 3
- **K** - Lane 4
- **SPACE** - Lane 5 (rightmost)

## 📁 Project Structure

```
KpopDanceBattle/
├── src/
│   ├── entry/          # Main entry point
│   ├── ui/             # UI screens and components
│   ├── systems/        # Game systems (rhythm, audio, etc.)
│   ├── models/         # Data models
│   ├── styles/         # CSS stylesheets
│   └── data/           # Game data (songs, charts)
├── assets/
│   ├── audio/songs/    # Music files
│   ├── characters/     # Character sprites
│   ├── backgrounds/    # Stage backgrounds
│   └── mockups/rhythm/ # Rhythm game assets
├── public/
│   └── data/charts/    # Chart data files
└── dist/               # Built game (after build)
```

## 🎵 Songs

- **One Shot** by Zephyr (EASY, NORMAL, HARD, EXPERT)
- **Edge of Limit** by Zephyr (EASY, NORMAL, HARD, EXPERT)

## 🛠️ Tech Stack

- **TypeScript** - Type-safe development
- **Vite** - Fast build tool
- **Canvas API** - Note rendering
- **CSS 3D Transforms** - Perspective highway
- **Web Audio API** - Music playback

## 📝 Development

### Adding New Songs

1. Add your song MP3 to `assets/audio/songs/zephyr/`
2. Add song metadata to `src/data/songs.json`
3. Create chart files in `public/data/charts/`
4. Add cover art to `assets/memories/`

### Chart Format

Charts are JSON files with this structure:
```json
{
  "songId": "zephyr_one_shot",
  "difficulty": "EASY",
  "noteCount": 50,
  "notes": [
    {
      "time": 1000,
      "lane": 0,
      "type": "TAP",
      "duration": 0
    }
  ]
}
```

## 🎨 Credits

- **Game Design & Development**: Kpop Dance Battle Team
- **Music**: Zephyr
- **Character Art**: Original assets

## 📄 License

MIT License - See LICENSE file for details

---

**Version**: 1.0.0
**Last Updated**: October 2025

Enjoy dancing with Zephyr! 💃🎵✨
