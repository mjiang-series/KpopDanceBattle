# Cinematic Style Guide - Anime/K-pop Aesthetic
**Goal**: Match existing character portrait style for cinematics  
**Issue**: GPT Image-1 tends toward semi-realistic rendering  
**Solution**: Enhanced prompts + alternative tools

---

## 🎨 **Target Style Analysis**

### **Existing Character Portraits Style**
Looking at `player_portrait_fullbody_transparent.png`, `zephyr_portrait_fullbody_transparent.png`, etc:

**Style Characteristics**:
- ✨ **Anime illustration** (not photorealistic)
- ✨ **Clean line art** with cel-shading
- ✨ **K-pop idol aesthetic** (fashion-forward, stylized)
- ✨ **Vibrant colors** with high saturation
- ✨ **Smooth gradients** for shading
- ✨ **Large expressive eyes** (anime proportion)
- ✨ **Sharp highlights** on hair and clothing
- ✨ **Stylized anatomy** (proportional but idealized)

**NOT**:
- ❌ Photorealistic rendering
- ❌ Painterly/sketch style
- ❌ Western comic book style
- ❌ 3D rendered look

---

## 🔧 **Solution 1: Enhanced GPT Image-1 Prompts**

### **Add Explicit Style Keywords**

**Current Prompt Pattern**:
```
Same character in dynamic combat action pose. [action description]
Dark warehouse interior. [environment description]
Maintain EXACT character design - [character details].
Mobile-optimized vertical composition.
```

**UPDATED Prompt Pattern**:
```
[STYLE] Anime illustration style, K-pop idol aesthetic, cel-shaded art.
Clean line art with vibrant colors. 2D illustration (NOT photorealistic).
Same character in dynamic combat action pose. [action description]
Dark warehouse interior. [environment description]
Maintain EXACT character design - [character details].
Mobile-optimized vertical composition, anime proportions.
```

### **Example: Re-generate Boss Punch with Anime Style**

```typescript
mcp_openAI_run-gpt-image-1-image-to-image({
  prompt: `
    ANIME ILLUSTRATION STYLE. K-pop idol aesthetic with cel-shaded art.
    Clean line art, vibrant colors, 2D illustration (NOT photorealistic).
    Anime proportions with sharp highlights.
    
    Same character in dynamic combat action pose.
    Throwing powerful punch at demonic creature with purple Rift corruption.
    Motion blur on fist showing impact moment.
    Dark abandoned warehouse interior with emergency lighting and neon blue accents.
    Purple Rift energy crackling in background.
    Dramatic angle shot with anime action composition.
    
    Maintain EXACT character design - purple tailcoat jacket with black trim,
    black leather pants, gun holster, confident commanding presence.
    K-pop fashion illustration style. Mobile-optimized vertical composition.
  `,
  imagePaths: ["/path/to/player_portrait_fullbody_transparent.png"],
  imageSize: "1024x1536",
  inputFidelity: "high",
  outputFormat: "png"
})
```

---

## 🔧 **Solution 2: Use ByteDance Seededit-3-i2i (RECOMMENDED)**

ByteDance's model tends to preserve illustration style better!

### **Why Seededit-3-i2i is Better for Style Preservation**

- ✅ **Higher guidance_scale** preserves original art style
- ✅ **Better for anime/illustration** inputs
- ✅ **Maintains 2D aesthetic** (doesn't shift to photorealism)
- ✅ **Preserves line art** from source image

### **Example: Boss Punch with Seededit-3-i2i**

```typescript
mcp_bytedance_generate-image-using-seededit-3-i2i({
  prompt: `
    Anime illustration, K-pop idol art style, cel-shaded with clean lines.
    Character in dynamic combat action pose throwing powerful punch at demon.
    Motion blur on fist. Dark warehouse with neon blue emergency lighting.
    Purple Rift energy. Dramatic anime action composition.
    Maintain character design exactly - purple coat, black pants, anime proportions.
  `,
  image: "http://res.cloudinary.com/autobot/image/upload/[cloudinary path to player portrait]",
  guidance_scale: 7.5, // Higher = more faithful to original style (range 1-10)
  seed: -1,
  watermark: false
})
```

**Key Parameter**: `guidance_scale: 7.5-8.5` (higher preserves anime style better)

---

## 🔧 **Solution 3: Hybrid Approach - Use Combat Sprites**

Your existing combat sprites already match the style!

### **Use Combat Sprites as Base Instead**

```
assets/characters/combat/
├── player_tank.png (Boss combat stance)
├── zephyr_ranged.png (Zephyr with weapon)
├── kai_melee.png
├── n_melee.png
```

These are ALREADY in the correct anime style!

### **Process**:

**Option A: Direct Use with Minimal Edits**
```typescript
// Generate action effects around existing combat sprites
mcp_openAI_run-gpt-image-1-image-to-image({
  prompt: `
    Keep exact anime illustration style. Add dynamic motion effects only.
    Impact flash, motion blur, energy particles around character.
    Dark warehouse background with purple Rift energy and neon blue lighting.
    Maintain 2D anime aesthetic with cel-shading. Do NOT change character rendering.
  `,
  imagePaths: ["./assets/characters/combat/player_tank.png"],
  imageSize: "1024x1536",
  inputFidelity: "high" // Keep as much of original as possible
})
```

**Option B: Composite in Editor**
1. Use combat sprites directly
2. Add environment backgrounds (warehouse, etc)
3. Add VFX layers (energy, flashes) in photo editor
4. Faster and 100% style-consistent

---

## 🔧 **Solution 4: Reference Multiple Source Images**

Feed multiple images to train the style!

```typescript
// For GPT Image-1, use the combat sprite + portrait together
mcp_openAI_run-gpt-image-1-image-to-image({
  prompt: `
    Anime illustration style matching reference images EXACTLY.
    K-pop idol aesthetic with cel-shading and clean line art.
    Character in dynamic combat pose. Maintain 2D illustration style.
    [rest of prompt]
  `,
  imagePaths: [
    "./assets/characters/player_portrait_fullbody_transparent.png",
    "./assets/characters/combat/player_tank.png"
  ],
  imageSize: "1024x1536",
  inputFidelity: "high"
})
```

---

## 🎯 **Recommended Workflow**

### **Quick Fix (1 hour)**

**Use Existing Combat Sprites + Manual Compositing**:
1. Use `player_tank.png`, `zephyr_ranged.png` directly
2. Scale to 1024x1536 in Photoshop/GIMP
3. Add warehouse background layer behind
4. Add VFX layers (glow, motion blur, energy)
5. Export as PNG

**Pros**: 
- ✅ 100% style consistency (using actual game assets)
- ✅ Fastest
- ✅ Zero AI generation cost

**Cons**:
- ❌ Less dramatic poses than generated
- ❌ Manual work required

---

### **Better Fix (2 hours)**

**Re-generate with ByteDance Seededit-3-i2i**:
1. Use combat sprites as base (already correct style)
2. Generate with `guidance_scale: 8.0` (high preservation)
3. Add anime-specific keywords to prompts
4. Test 2-3 variations per frame

**Pros**:
- ✅ High style consistency (90%+)
- ✅ More dynamic poses
- ✅ Better than GPT Image-1 for anime

**Cons**:
- ⏱️ Takes longer
- 💰 Additional generation cost (~$0.10)

---

### **Best Fix (3 hours)**

**Hybrid: Combat Sprites + Environment Generation + Manual VFX**:
1. Use combat sprites for characters (style-accurate)
2. Generate only backgrounds with Seedream 4 (no characters)
3. Composite in editor
4. Add VFX layers manually (energy trails, glows, flashes)

**Pros**:
- ✅ 100% character style consistency
- ✅ Custom backgrounds still AI-generated
- ✅ Full creative control

**Cons**:
- ⏱️ Requires manual compositing
- 🎨 Need basic photo editing skills

---

## 📝 **Style Keywords Reference**

### **FOR Anime/K-pop Style**
Add these to ALL prompts:

```
- "Anime illustration style"
- "K-pop idol aesthetic"
- "Cel-shaded art with clean line art"
- "2D illustration (NOT photorealistic)"
- "Vibrant colors with sharp highlights"
- "Anime proportions"
- "Stylized fashion illustration"
- "Digital anime art"
```

### **AGAINST Photorealism**
Explicitly exclude:

```
- "NOT photorealistic"
- "NOT 3D rendered"
- "NOT realistic photography"
- "2D illustration only"
```

---

## 🧪 **Test Recommendations**

### **Test 1: Re-generate ONE Frame with Enhanced Prompt**
Try Boss punch with anime keywords (GPT Image-1)

### **Test 2: Try Seededit-3-i2i**
Same frame with ByteDance (guidance_scale: 8.0)

### **Test 3: Direct Combat Sprite Use**
Scale `player_tank.png` and add background

**Compare all three** → Pick best approach for remaining frames!

---

## 💰 **Cost Comparison**

| Approach | Cost | Time | Style Match |
|----------|------|------|-------------|
| **Combat Sprites Only** | $0 | 1h | 100% ✅ |
| **Enhanced GPT Image-1** | ~$0.16 | 30min | 80% ⚠️ |
| **Seededit-3-i2i** | ~$0.10 | 1h | 95% ✨ |
| **Hybrid Manual** | $0.06 | 3h | 100% ✅ |

---

## 🎬 **Next Steps**

1. **Immediate**: Add anime keywords to existing prompts
2. **Test**: Try ONE frame with Seededit-3-i2i (higher guidance_scale)
3. **Compare**: Generated vs combat sprites
4. **Decide**: Best workflow for Chapters 2 & 3

**Want me to re-generate one frame with anime-specific styling to test?** 🎨

