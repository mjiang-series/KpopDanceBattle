# Combat Balance Guide - Kpop Demon Raids

## ✅ PHASE 1 IMPLEMENTED - Balanced Approach

### Changes Applied:
- ✅ Reduced `wave_stat_multiplier` from **0.3 → 0.2** (-33% scaling)
- ✅ Reduced `wave_count_multiplier` from **0.5 → 0.3** (-40% scaling)
- ✅ Increased `player_base_attack` from **25 → 30** (+20% damage)
- ✅ Reduced `grunt_health` from **50 → 40** (-20% HP)

### Result:
- User reached Wave 3 with 3★ loadout (improvement!)
- Still not enough for target progression curve

---

## ✅ PHASE 2 IMPLEMENTED - Survivability & Draft Fix

### Changes Applied:
- ✅ Increased `player_base_health` from **150 → 200** (+33% survivability)
- ✅ Reduced `grunt_attack` from **10 → 8** (-20% damage taken)
- ✅ Reduced `elite_attack` from **20 → 16** (-20% damage taken)
- ✅ Increased attack speed: `attack_cooldown_base` from **2500 → 2000** (+25% DPS)
- ✅ Further reduced `wave_stat_multiplier` from **0.2 → 0.15** (-25% scaling)
- ✅ Further reduced `wave_count_multiplier` from **0.3 → 0.25** (-17% spawns)
- ✅ **CRITICAL FIX**: Draft system now uses **additive stacking** (was compounding incorrectly!)

### Expected Impact:
- **3★ Loadout**: Should reach **Wave 5-6** (base changes alone)
- **3★ with Drafts**: Should reach **Wave 8** (draft upgrades add +70% damage by Wave 8)
- **5★ with Drafts**: Should reach **Wave 16-18** (draft upgrades add +170% damage by Wave 18)

---

## Overview
This document explains how combat balance works in the game and how to tune it using the `combat_tuning.csv` file.

---

## Current Combat System

### 1. Player & Partner Characters

**Base Stats** (Before Role Modifiers):
- **Max Health**: 150 HP
- **Attack Power**: 25 damage per hit
- **Defense**: 15 (reduces incoming damage)
- **Speed**: 1.0 (affects attack cooldown)

**Role Modifiers**:
- **Tank Role**:
  - +50% Max Health (150 → 225 HP)
  - +30% Defense (15 → 19.5)
  - No attack bonus
  - Attack Range: 100px (melee)
  - Mana Gain: 10% per enemy hit within 100px
  
- **Carry Role** (Ranged/Melee):
  - +30% Attack Power (25 → 32.5 damage)
  - No health/defense bonus
  - **Ranged**: Attack Range: Infinite
  - **Melee**: Attack Range: 100px
  - Mana Gain: 10% per auto-attack

**Attack Cooldown**: `2500ms / speed`
- Default (1.0 speed): 2.5 seconds per attack
- Higher speed = faster attacks

---

### 2. Enemy Units

#### Base Stats (Wave 1)

| Type  | Health | Attack | Speed | Size (WxH) |
|-------|--------|--------|-------|------------|
| Grunt | 50     | 10     | 2.0   | 60x60      |
| Elite | 120    | 20     | 1.6   | 90x90      |
| Boss  | 300    | 35     | 1.0   | 120x120    |

#### Wave Scaling
**Formula**: `stat * (1 + (wave - 1) * 0.3)`

- Wave 1: 1.0x multiplier (base stats)
- Wave 2: 1.3x multiplier (+30%)
- Wave 3: 1.6x multiplier (+60%)
- Wave 4: 1.9x multiplier (+90%)
- Wave 5: 2.2x multiplier (+120%)

**Example** (Grunt Health):
- Wave 1: 50 HP
- Wave 2: 65 HP
- Wave 3: 80 HP
- Wave 4: 95 HP
- Wave 5: 110 HP

---

### 3. Wave Composition

**Enemy Count Formula**: `baseCount * (1 + (wave - 1) * 0.5)`
- Base Count: 8 enemies
- Wave 1: 8 enemies
- Wave 2: 12 enemies
- Wave 3: 16 enemies
- Wave 4: 20 enemies
- Wave 5: 24 enemies

**Spawn Pattern**:
1. **Intro**: 30% spawn immediately (visible on screen)
2. **Horde**: 70% spawn from off-screen over time (creates horde feeling)

**Enemy Type Distribution** (currently random):
- Majority: Grunts
- Some: Elites
- Rare: Bosses (higher waves)

---

### 4. Damage Calculation

**Outgoing Damage** (Character → Enemy):
```
finalDamage = attackPower
enemyHealth -= finalDamage
```

**Incoming Damage** (Enemy → Character):
```
damage = enemy.attackPower
// Defense doesn't currently reduce damage (bug/oversight)
character.health -= damage
```

**Attack Range**:
- Tank/Melee: 100px
- Ranged: Infinite (projectile system)
- Enemy: 100px (stop and attack when within 100px of hero)

---

### 5. Mana & Ultimate System

**Mana Gain**:
- **Ranged/Melee**: 10% per auto-attack
- **Tank**: 10% per enemy hit (within 100px)
- Max Mana: 100%

**Ultimate Activation**:
- Activated when Mana ≥ 100%
- Currently: Cutscene/visual only (no damage implemented yet)

---

### 6. Stat Modifiers (Passives)

Players can equip passives that modify stats:
- **Damage** (swords): Increases attack power
- **Damage Reduction** (shield): Should reduce incoming damage
- **Health** (heart): Increases max health
- **Speed** (boot): Increases attack speed
- **Mana** (lightning): Increases mana generation

**Current Formula**:
```
baseStat * (1 + totalModifier)
```

Example: 
- Base Attack: 25
- +20% from passive: 25 * 1.2 = 30
- +10% from another passive: 25 * 1.3 = 32.5

---

## Balance Issues (Why You Can't Pass Wave 2)

### Problem 1: Enemy Scaling Too Aggressive
- Wave 2 enemies have 30% more HP and damage
- Enemy count increases by 50% (8 → 12 enemies)
- Combined: Wave 2 is ~1.95x harder than Wave 1

### Problem 2: Hero Damage Output Low
- Base attack: 25 (32.5 for carry)
- Attack speed: 2.5 seconds
- DPS: 10-13 damage per second per hero
- Combined DPS: 20-26 per second (both heroes)

### Problem 3: Enemy Health Pool High
- Wave 1 Grunt: 50 HP = 2 hits to kill
- Wave 2 Grunt: 65 HP = 3 hits to kill (25% longer)
- Wave 2 Elite: 156 HP = 6 hits to kill
- Total Wave 2 HP: ~1000 HP (12 grunts) or more with elites

### Problem 4: Incoming Damage
- Wave 2 Grunt: 13 damage per hit
- 12 grunts attacking = 156 damage per wave
- Tank has 225 HP (survives ~17 hits)
- Carry has 150 HP (survives ~11 hits)
- If enemies swarm carry instead of tank, they die fast

### Problem 5: Defense Not Working
- Defense stat doesn't reduce incoming damage
- Makes Tank role less effective at protecting

---

## Recommended Balance Changes

### Option A: Reduce Enemy Scaling
```csv
wave_multiplier_per_wave,0.2  (was 0.3)
enemy_count_multiplier,0.3    (was 0.5)
```

### Option B: Increase Hero Power
```csv
player_base_health,200        (was 150)
player_base_attack,35         (was 25)
tank_health_bonus,0.6         (was 0.5)
carry_attack_bonus,0.5        (was 0.3)
```

### Option C: Reduce Enemy Base Stats
```csv
grunt_health,35               (was 50)
grunt_attack,7                (was 10)
elite_health,80               (was 120)
elite_attack,15               (was 20)
```

### Option D: Increase Hero Attack Speed
```csv
player_base_speed,1.5         (was 1.0)
attack_cooldown_base,2000     (was 2500)
```

---

## CSV File Usage

Edit `combat_tuning.csv` to adjust these values. The game will read from this file at runtime.

**Test Process**:
1. Edit CSV values
2. Rebuild game (`npm run build`)
3. Test in-game
4. Iterate

**Start with small changes** (10-20% adjustments) and test incrementally.

