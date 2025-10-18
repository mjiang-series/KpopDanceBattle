# Endless Mode Balance Analysis

## Current Scaling Math

### Wave Scaling Formula
**Stats**: `baseStat * (1 + (wave - 1) * multiplier)`
**Count**: `baseCount * (1 + (wave - 1) * multiplier)`

---

## Current System (Too Hard)

### Enemy Stats Scaling (`0.3` multiplier)
| Wave | Stats Multiplier | Grunt HP | Elite HP | Boss HP |
|------|------------------|----------|----------|---------|
| 1    | 1.0x             | 50       | 120      | 300     |
| 2    | 1.3x             | 65       | 156      | 390     |
| 5    | 2.2x             | 110      | 264      | 660     |
| 10   | 3.7x             | 185      | 444      | 1,110   |
| 15   | 5.2x             | 260      | 624      | 1,560   |
| 20   | 6.7x             | 335      | 804      | 2,010   |
| 30   | 9.7x             | 485      | 1,164    | 2,910   |

### Enemy Count Scaling (`0.5` multiplier)
| Wave | Count Multiplier | Enemy Count |
|------|------------------|-------------|
| 1    | 1.0x             | 8           |
| 2    | 1.5x             | 12          |
| 5    | 3.0x             | 24          |
| 10   | 5.5x             | 44          |
| 15   | 8.0x             | 64          |
| 20   | 10.5x            | 84          |
| 30   | 15.5x            | 124         |

**Problem**: Wave 30 has 124 enemies with 485 HP each = **60,140 total HP**!

---

## Balanced Approach

### Enemy Stats Scaling (`0.2` multiplier)
| Wave | Stats Multiplier | Grunt HP | Elite HP | Boss HP |
|------|------------------|----------|----------|---------|
| 1    | 1.0x             | 50       | 120      | 300     |
| 2    | 1.2x             | 60       | 144      | 360     |
| 5    | 1.8x             | 90       | 216      | 540     |
| 10   | 2.8x             | 140      | 336      | 840     |
| 15   | 3.8x             | 190      | 456      | 1,140   |
| 20   | 4.8x             | 240      | 576      | 1,440   |
| 30   | 6.8x             | 340      | 816      | 2,040   |

### Enemy Count Scaling (`0.3` multiplier)
| Wave | Count Multiplier | Enemy Count |
|------|------------------|-------------|
| 1    | 1.0x             | 8           |
| 2    | 1.3x             | 10          |
| 5    | 2.2x             | 18          |
| 10   | 3.7x             | 30          |
| 15   | 5.2x             | 42          |
| 20   | 6.7x             | 54          |
| 30   | 9.7x             | 78          |

**Improvement**: Wave 30 has 78 enemies with 340 HP each = **26,520 total HP** (56% reduction!)

---

## Player Power Scaling

### Without Passives (Base)
- Attack: 25 (Carry: 32.5)
- Speed: 1.0 → Attack every 2.5 seconds
- Combined DPS: ~23 per second

### With Passives (Fully Equipped - 2 Passives)
**Example Loadout**: 2x 5★ Damage Passives (20% each)
- Attack: 25 * 1.4 = 35 (Carry: 45.5)
- Combined DPS: ~32 per second (+39%)

**Problem**: Player DPS increases by ~40%, but enemy HP can increase by **680%** (Wave 30)!

---

## Does Balanced Approach Work for Endless?

### Short Answer: **Yes, for early waves (1-10)**
- Waves 1-10 become beatable
- Progression feels smoother
- Players can learn mechanics

### Long Answer: **No, for late waves (15+)**
- Even with reduced scaling, enemies eventually overtake player power
- Wave 15+: Enemies scale faster than player can handle
- **Mathematical Impossibility**: Linear scaling (passives) can't beat polynomial scaling (waves)

---

## The Math

### Time to Clear Wave (Simplified)
```
clearTime = (totalEnemyHP) / (combinedDPS)
```

**Example Wave 10**:
- **Current** (too hard): 44 enemies * 185 HP = 8,140 HP / 23 DPS = **354 seconds** (6 minutes!)
- **Balanced**: 30 enemies * 140 HP = 4,200 HP / 32 DPS = **131 seconds** (2 minutes)

**Example Wave 20**:
- **Current**: 84 enemies * 335 HP = 28,140 HP / 32 DPS = **879 seconds** (15 minutes!)
- **Balanced**: 54 enemies * 240 HP = 12,960 HP / 32 DPS = **405 seconds** (7 minutes)

**Example Wave 30**:
- **Current**: 124 enemies * 485 HP = 60,140 HP / 32 DPS = **1,879 seconds** (31 minutes!)
- **Balanced**: 78 enemies * 340 HP = 26,520 HP / 32 DPS = **829 seconds** (14 minutes)

---

## Recommended Solutions for Endless Mode

### Option 1: Diminishing Returns Scaling (Recommended)
**Formula**: `baseStat * (1 + wave * multiplier / (wave + 10))`

This creates a **soft cap** where scaling slows down at higher waves:

| Wave | Current (0.3) | Balanced (0.2) | Diminishing (0.3) |
|------|---------------|----------------|-------------------|
| 1    | 1.0x          | 1.0x           | 1.0x              |
| 2    | 1.3x          | 1.2x           | 1.05x             |
| 5    | 2.2x          | 1.8x           | 1.10x             |
| 10   | 3.7x          | 2.8x           | 1.15x             |
| 20   | 6.7x          | 4.8x           | 1.20x             |
| 30   | 9.7x          | 6.8x           | 1.23x             |

**Result**: Wave 30 feels only ~25% harder than Wave 1 (sustainable!)

---

### Option 2: Cap Scaling at Wave X
**Formula**: `baseStat * (1 + min(wave, 15) * multiplier)`

- Waves 1-15: Normal scaling
- Waves 16+: Enemies stop getting stronger
- Challenge becomes: "How long can you survive?"

---

### Option 3: Add Draft Power Scaling
Between each wave, player chooses upgrades:
- +10% Damage
- +10% Defense
- +10% Health
- +10% Speed
- +10% Mana Generation

**Result**: Player power scales alongside enemy power

**Example**:
- Wave 5: +40% damage boost (4 draft choices)
- Wave 10: +90% damage boost (9 draft choices)
- Wave 20: +190% damage boost (19 draft choices)

**NEW Combined DPS**:
- Wave 1: 23 DPS
- Wave 10: 43 DPS (+87%)
- Wave 20: 67 DPS (+191%)

---

### Option 4: Hybrid Approach (Best for Endless)
1. **Balanced linear scaling** (0.2 multiplier) for Waves 1-10
2. **Diminishing returns** for Waves 11+
3. **Draft upgrades** every wave (+5% stat boost per choice)
4. **Soft cap** at Wave 30 (stop scaling)

**Result**:
- Early game (1-10): Smooth learning curve
- Mid game (11-20): Challenging but fair
- Late game (21-30): Test of endurance
- Endless (31+): Survival mode (fixed difficulty)

---

## Recommended CSV Values for Endless Mode

```csv
# BALANCED APPROACH
wave_stat_multiplier,0.20
wave_count_multiplier,0.30
player_base_attack,30
grunt_health,40

# ADDITIONAL FOR ENDLESS
wave_scaling_type,diminishing      # Options: linear, diminishing, capped
wave_scaling_cap,30                # Stop scaling after wave 30
draft_stat_boost,0.05              # 5% stat boost per draft choice
```

---

## Summary

### ✅ Balanced Approach Works For:
- **Campaign Mode** (fixed 5 waves) - Perfect fit
- **Endless Waves 1-10** - Much better progression
- **Learning the game** - Players can actually survive

### ⚠️ Balanced Approach Needs Help For:
- **Endless Waves 15+** - Still too hard without draft upgrades
- **Endless Waves 30+** - Mathematically impossible without caps

### 🎯 Recommended Full Solution:
1. Use **Balanced Approach** (0.2/0.3 multipliers)
2. Add **Draft Upgrade System** (+5% per choice)
3. Implement **Diminishing Returns** after Wave 10
4. Add **Soft Cap** at Wave 30

This makes Endless Mode:
- **Accessible** (early waves)
- **Challenging** (mid waves)
- **Endless** (soft cap prevents impossibility)
- **Rewarding** (draft upgrades show progress)

