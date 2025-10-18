# Combat Fixes Summary

## ✅ All 3 Issues Resolved

### **Issue 1: Mana Generation System Overhaul**

**Problem**: Mana generation felt stagnant

**Solution**: Implemented role-specific passive + active mana generation

#### **New Mana Generation Rates:**

| Role    | Passive (per second) | Per Auto-Attack | Per Hit Taken |
|---------|---------------------|-----------------|---------------|
| RANGED  | **10%**             | **5%**          | -             |
| MELEE   | **5%**              | **10%**         | -             |
| TANK    | -                   | **5%**          | **10%**       |

#### **Design Philosophy:**
- **Ranged carries**: Consistent passive generation + small attack bonus (safe playstyle)
- **Melee carries**: Lower passive + high attack bonus (rewards aggression)
- **Tanks**: No passive + high bonus from taking hits (rewards tanking)

#### **Implementation:**
- Added `lastManaTickTime` to track passive generation
- `generatePassiveMana()` ticks every 100ms (10x per second)
- Updated attack mana gains in `CombatCharacter.attack()`
- Tank mana gain in `CombatCharacter.takeDamage()` (already existed, no change)

---

### **Issue 2: Projectile Speed & Impact VFX**

**Problem**: 
- Projectiles moved too slowly
- Hit resolution felt unsatisfying (no visual feedback)

**Solution**: 
- **2x faster projectiles**: Speed increased from 8 → **16**
- **Impact VFX**: Cyan flash + expanding ring on hit

#### **Impact Effect Details:**
- **Duration**: 200ms
- **Visual**: 
  - Cyan filled circle that expands (radius 20 → 40)
  - White outer ring
  - Fades out over time
  - Shadow glow for emphasis
- **Timing**: Created simultaneously with damage application

#### **Implementation:**
- Added `ProjectileImpactEffect` interface
- Added `projectileImpacts[]` array to track active effects
- Impact created when `dist < projectile.speed` (hit detection)
- Rendered after melee effects in `render()` method

---

### **Issue 3: Mana Bar Synchronization**

**Problem**: Mana bar increase lagged behind attacks hitting

**Solution**: Mana bars now update every frame + immediate update on hit

#### **Fix Details:**
- `updateUIBars()` already called every frame in main update loop
- Added explicit `updateUIBars()` call on projectile hit for instant feedback
- Mana bar fill animation now perfectly synced with:
  - Passive mana generation (every 100ms)
  - Auto-attack mana gains (on attack)
  - Tank damage-taken mana gains (on hit)

---

## Files Modified

### `src/combat/CombatCharacter.ts`
1. Added `lastManaTickTime: number` field
2. Added `generatePassiveMana()` method (10% or 5% per second based on role)
3. Updated attack mana gains:
   - Ranged: 5% (was 10%)
   - Melee: 10% (unchanged)
   - Tank: 5% (new!)
4. Called `generatePassiveMana()` in `update()` loop

### `src/combat/CombatScene.ts`
1. Added `ProjectileImpactEffect` interface
2. Added `projectileImpacts: ProjectileImpactEffect[]` array
3. Updated projectile speed: 8 → 16
4. Added impact VFX creation on projectile hit
5. Added impact VFX rendering (cyan flash + ring)
6. Added cleanup for expired impact effects
7. Added explicit `updateUIBars()` call on hit

---

## Testing the Changes

### **Test Mana Generation:**
1. Select **Ranged partner** (Zephyr)
   - Mana bar should fill steadily even without attacking
   - Ultimate ready in ~10 seconds with no combat
2. Select **Melee partner** (Kai)
   - Slower passive fill
   - Faster fill when actively attacking
3. Select **Tank partner** (N)
   - No passive fill
   - Mana charges only when attacked

### **Test Projectile Impact:**
1. Select **Ranged partner** (Zephyr)
2. Watch projectiles:
   - ✅ Travel 2x faster than before
   - ✅ Cyan flash appears on enemy when hit
   - ✅ Flash expands and fades smoothly
   - ✅ Bullet disappears immediately on hit

### **Test Mana Bar Sync:**
1. Watch mana bars during combat
2. Verify:
   - ✅ Mana increases immediately when attacks land
   - ✅ No lag between hit and bar fill
   - ✅ Smooth animation (not jumpy)

---

## Expected Impact

### **Mana Generation:**
- **Ranged**: Ultimates available ~10 seconds (passive) + combat
- **Melee**: Ultimates available ~20 seconds (passive) + faster in combat
- **Tank**: Ultimates available based on damage taken (high aggro = fast charge)

### **Combat Feel:**
- ✅ Projectiles feel **snappier** (2x speed)
- ✅ Hits feel **impactful** (visual feedback)
- ✅ Mana feels **responsive** (no lag)

### **Role Differentiation:**
- **Ranged**: Safe, consistent power (steady mana)
- **Melee**: High-risk, high-reward (attack-based mana)
- **Tank**: Tanking rewarded (damage = mana)

---

## Configuration Values (for tuning)

### Mana Generation:
```typescript
// Passive rates (per second)
RANGED_PASSIVE = 10%; // In CombatCharacter.generatePassiveMana()
MELEE_PASSIVE = 5%;

// Active rates (per attack/hit)
RANGED_ATTACK = 5%;  // In CombatCharacter.attack()
MELEE_ATTACK = 10%;
TANK_ATTACK = 5%;
TANK_HIT = 10%;      // In CombatCharacter.takeDamage()
```

### Projectile:
```typescript
PROJECTILE_SPEED = 16; // In CombatScene.createProjectile()
IMPACT_DURATION = 200ms; // In projectile hit detection
IMPACT_RADIUS_START = 20;
IMPACT_RADIUS_END = 40;
```

### UI Update:
```typescript
// updateUIBars() called every frame in update() loop
// Additional call on projectile hit for instant feedback
```

---

## Notes

- Tank passive mana generation is intentionally 0% to emphasize tanking role
- Projectile speed can be further adjusted if still feels slow/fast
- Impact VFX duration (200ms) matches melee hit effect for consistency
- Mana bar updates are already optimized (only updates when mana changes)

