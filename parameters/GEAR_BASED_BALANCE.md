# Gear-Based Balance Analysis

## Goal: Progression Targets
- **3★ Loadout** (2 passives @ 8% each = +16% damage): Reach **Wave 8** on average
- **4★ Loadout** (2 passives @ 12% each = +24% damage): Reach **Wave 11-12**
- **5★ Loadout** (2 passives @ 20% each = +40% damage): Reach **Wave 16-18**

---

## Current State (Phase 1 Balanced)

### Player Power by Loadout
| Loadout | Total Damage Boost | Effective Attack | Combined DPS |
|---------|-------------------|------------------|--------------|
| No Passives | +0% | 30 | ~24 DPS |
| 2x 3★ | +16% | 34.8 | ~28 DPS |
| 2x 4★ | +24% | 37.2 | ~30 DPS |
| 2x 5★ | +40% | 42 | ~34 DPS |

### Enemy Scaling (Current: 0.2 stat, 0.3 count)
| Wave | Enemy Count | Grunt HP | Total HP | Clear Time (3★) | Clear Time (5★) |
|------|-------------|----------|----------|-----------------|-----------------|
| 1    | 8           | 40       | 320      | 11s             | 9s              |
| 2    | 10          | 48       | 480      | 17s             | 14s             |
| 3    | 13          | 56       | 728      | 26s             | 21s             |
| 4    | 15          | 64       | 960      | 34s             | 28s             |
| 5    | 18          | 72       | 1,296    | 46s             | 38s             |
| 6    | 21          | 80       | 1,680    | 60s             | 49s             |
| 7    | 23          | 88       | 2,024    | 72s             | 60s             |
| **8**| **26**      | **96**   | **2,496**| **89s**         | **73s**         |
| 10   | 30          | 112      | 3,360    | 120s            | 99s             |
| **12**| **33**     | **128**  | **4,224**| **151s**        | **124s**        |
| 15   | 39          | 152      | 5,928    | 212s            | 174s            |
| **18**| **45**     | **176**  | **7,920**| **283s**        | **233s**        |

**Current Problem**: User can only reach Wave 3 with 3★ loadout, but needs to reach Wave 8!

---

## Root Cause Analysis

### Why Wave 3 is the Wall?
**Current Time to Clear Wave 3**: ~26 seconds of combat
**BUT**: Enemies attack player/partner continuously!

**Enemy Damage Taken**:
- 13 enemies × 10 damage × (26s / 2.5s per attack) = **1,352 total damage incoming**
- Player + Partner HP = 150 + 150 = **300 HP total**
- **Result**: Players are dying before clearing the wave!

**The Real Issue**: It's not DPS—it's **survivability**!

---

## Recommended Solution: Multi-Pronged Approach

### Phase 2A: Improve Survivability ⭐ PRIORITY

#### 1. Increase Base Health
```csv
player_base_health,150 → 200  (+33% survivability)
```

#### 2. Reduce Enemy Attack Power
```csv
grunt_attack,10 → 8  (-20% damage taken)
elite_attack,20 → 16  (-20% damage taken)
```

#### 3. Increase Attack Speed
```csv
attack_cooldown_base,2500 → 2000  (+25% attack rate)
```
**Result**: Enemies die faster, less time for them to attack

---

### Phase 2B: Fine-Tune Scaling for Gear Progression

#### Current Scaling (Too Fast for 3★)
```
Wave 8 Total HP: 2,496
Wave 12 Total HP: 4,224 (169% more than Wave 8)
Wave 18 Total HP: 7,920 (317% more than Wave 8)
```

#### Recommended: Tiered Scaling
**Concept**: Slower scaling in early waves, steeper in late waves

```csv
# Option 1: Further reduce multipliers
wave_stat_multiplier,0.2 → 0.15  (-25% scaling rate)
wave_count_multiplier,0.3 → 0.25  (-17% spawn rate)
```

**New Scaling**:
| Wave | Old HP | New HP | Change |
|------|--------|--------|--------|
| 3    | 728    | 598    | -18%   |
| 8    | 2,496  | 1,824  | -27%   |
| 12   | 4,224  | 2,912  | -31%   |
| 18   | 7,920  | 4,752  | -40%   |

---

### Phase 2C: Add Draft Power Scaling 🚀 KEY FEATURE

**Draft System** (Between Waves):
- Each wave, player chooses 1 of 3 stat upgrades
- Each upgrade: **+10% to selected stat**

#### Power Progression with Drafts

| Wave Reached | Draft Choices Made | Total Stat Boost |
|--------------|-------------------|------------------|
| 3            | 2 choices         | +20% (1 stat)    |
| 8            | 7 choices         | +70% (mixed)     |
| 12           | 11 choices        | +110% (mixed)    |
| 18           | 17 choices        | +170% (mixed)    |

**Example 3★ Loadout Progression**:
- **Wave 1**: 34.8 attack (+16% from passives)
- **Wave 3**: 38.3 attack (+16% passives, +10% damage draft)
- **Wave 5**: 41.8 attack (+16% passives, +20% damage drafts)
- **Wave 8**: 48.3 attack (+16% passives, +40% damage drafts)

**This allows player power to scale with enemy power!**

---

## Recommended Implementation Order

### ✅ Quick Wins (15 minutes)
1. **Increase `player_base_health`**: 150 → 200
2. **Reduce `grunt_attack`**: 10 → 8
3. **Reduce `elite_attack`**: 20 → 16
4. **Increase `attack_cooldown_base`**: 2500 → 2000
5. **Reduce `wave_stat_multiplier`**: 0.2 → 0.15

**Expected Result**: 3★ loadout reaches Wave 5-6

### ⭐ Key Feature (30 minutes)
6. **Verify draft upgrades are stacking correctly**
   - Check if +10% damage actually increases attack power
   - Ensure draft bonuses persist across waves
   - Test that stat modifiers compound properly

**Expected Result**: 3★ reaches Wave 8, 5★ reaches Wave 15+

### 🎯 Fine-Tuning (Optional)
7. Adjust multipliers based on playtesting
8. Add diminishing returns after Wave 15

---

## Math Check: Will This Work?

### 3★ Loadout Reaching Wave 8

**Before Drafts**:
- DPS: 28 (not enough)
- HP: 300 (dies too fast)

**After Changes + Drafts**:
- DPS: 38 (+35% from drafts by Wave 8)
- HP: 400 (+33% base HP)
- Enemy Damage: -20%
- Attack Speed: +25%

**Combined Improvement**: ~80% easier to reach Wave 8! ✅

### 5★ Loadout Reaching Wave 18

**After Changes + Drafts**:
- DPS: 51 (34 base × 1.5 from drafts)
- HP: 400
- Attack Speed: +25%

**Wave 18 Total HP**: 4,752 (down from 7,920)
**Time to Clear**: ~93 seconds (vs 233 seconds)

**Result**: Achievable with good play! ✅

---

## Summary: Recommended Changes

```csv
# SURVIVABILITY
player_base_health,200         (was 150, +33%)
grunt_attack,8                 (was 10, -20%)
elite_attack,16                (was 20, -20%)

# DPS
attack_cooldown_base,2000      (was 2500, +25% attack speed)

# SCALING
wave_stat_multiplier,0.15      (was 0.2, -25%)
wave_count_multiplier,0.25     (was 0.3, -17%)
```

**Then verify draft system is working properly!**

---

## Bonus: Diminishing Returns (Phase 3)

If even with these changes, Wave 15+ is too hard for 5★ loadout:

```csv
wave_scaling_type,diminishing
wave_scaling_softcap,15
```

Formula: `baseStat * (1 + min(wave, 15) * 0.15 + (max(wave - 15, 0) * 0.05))`

**Result**: Waves 16+ scale much slower (5% vs 15%)

