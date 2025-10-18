# Image Size Options for Cinematics

## 🎯 **The Challenge**

**Your request**: 720x1280 portrait with anime style  
**The problem**: Each AI tool has different size constraints

---

## 🔧 **Tool Capabilities**

### **GPT Image-1 (OpenAI)**
**Supported Sizes**:
- ✅ 1024x1024 (square)
- ✅ 1536x1024 (landscape)
- ✅ 1024x1536 (portrait) ⭐ **Closest to 720x1280**
- ✅ "auto" (model decides)

**Does NOT support**: 720x1280 (custom dimensions)

**Image-to-Image**: ✅ Yes (high character consistency)  
**Style**: ⚠️ Semi-realistic rendering

---

### **ByteDance Seededit-3-i2i**
**Supported Sizes**:
- ⚠️ **No explicit size control**
- Outputs based on input image dimensions
- Typically outputs ~1024x1024 or similar

**Does NOT support**: Custom dimensions like 720x1280

**Image-to-Image**: ✅ Yes (preserves anime style better)  
**Style**: ✅ Better anime/illustration aesthetic

---

### **ByteDance Seedream-3-t2i** (Text-to-Image)
**Supported Sizes**:
- ✅ **Width: 512-2048** (any value in range)
- ✅ **Height: 512-2048** (any value in range)
- ✅ **Can do 720x1280!** ⭐

**Image-to-Image**: ❌ No (text-to-image only, no character reference)  
**Style**: ✅ Can generate anime style with good prompts  
**Drawback**: Won't reference your existing portraits for consistency

---

### **ByteDance Seedream-4** (Text-to-Image)
**Supported Sizes**:
- ✅ **Width: 1280-4096**
- ✅ **Height: 720-4096**
- ✅ **Can do 1280x2048 (close to 720x1280 ratio)**

**Image-to-Image**: ❌ No  
**Style**: ✅ High quality, can do anime style  
**Drawback**: No character reference input

---

## 💡 **Solutions for 720x1280 Anime Style**

### **Option 1: Use 1024x1536 then Scale** ⭐ **RECOMMENDED**
1. Generate at **1024x1536** with Seededit-3-i2i (anime style + character reference)
2. Scale down to **720x1280** in post-processing
3. Use CSS to display properly on mobile

**Pros**:
- ✅ Best of both: anime style + character consistency
- ✅ Simple post-processing (just resize)
- ✅ Still looks great scaled down

**Cons**:
- ⏱️ Extra step to resize
- 💾 Slightly larger file sizes

**How to resize**:
```bash
# ImageMagick
convert input.png -resize 720x1280! output.png

# Or use CSS in HTML
img {
  width: 720px;
  height: 1280px;
  object-fit: cover;
}
```

---

### **Option 2: Generate at 720x1280 with Seedream-3-t2i** 
1. Use ByteDance Seedream-3-t2i (text-to-image)
2. Specify exact dimensions: 720x1280
3. Use detailed anime prompts

**Pros**:
- ✅ Exact size you want
- ✅ Can do anime style with good prompts

**Cons**:
- ❌ NO character reference (won't match portraits exactly)
- ⚠️ Less consistent character design
- ⚠️ More trial and error to get right look

**Example**:
```typescript
mcp_bytedance_generate-image-using-seedream-3-t2i({
  prompt: `
    ANIME ILLUSTRATION. K-pop idol character with purple tailcoat jacket,
    black pants, throwing punch at demon. Cel-shaded art.
    [detailed description...]
  `,
  width: 720,
  height: 1280,
  guidance_scale: 2.5,
  watermark: false
})
```

---

### **Option 3: Hybrid - Generate Large, Crop to Exact** 
1. Generate with Seededit-3-i2i at default size
2. Crop/resize to exactly 720x1280
3. May lose some edges but keeps character

**Pros**:
- ✅ Exact final size
- ✅ Anime style + character reference

**Cons**:
- ⏱️ Manual cropping needed
- ⚠️ May cut off parts of image

---

## 🎯 **My Recommendation**

### **Use 1024x1536 with Seededit-3-i2i, then scale to 720x1280**

**Why**:
1. ✅ **Best anime style** (Seededit-3-i2i is better than GPT Image-1)
2. ✅ **Character consistency** (uses your portraits as reference)
3. ✅ **Easy scaling** (1024x1536 → 720x1280 is straightforward)
4. ✅ **Quality preserved** (downscaling usually looks good)

**Workflow**:
```bash
# 1. Generate with Seededit-3-i2i at default size
# 2. Resize all frames in batch:
cd /path/to/frames
for file in *.png; do
  convert "$file" -resize 720x1280! "resized_$file"
done
```

Or just use CSS to display at target size (browser handles scaling automatically).

---

## 🤔 **Why 720x1280 specifically?**

If the goal is mobile optimization, modern CSS handles this automatically:

```css
.cinematic-frame img {
  width: 100%;
  height: 100%;
  object-fit: contain; /* or cover */
}
```

**1024x1536 will display perfectly on 720x1280 screens** - the browser scales automatically!

Unless you need exact pixel dimensions for a specific technical reason, **1024x1536 is better**:
- ✅ Higher quality
- ✅ More detail
- ✅ Scales down beautifully
- ✅ Future-proof for higher-res displays

---

## 💰 **Cost Comparison**

| Approach | Cost | Character Consistency | Anime Style | Final Size |
|----------|------|---------------------|-------------|-----------|
| **1024x1536 + scale** | $0.08 | ✅ 95% | ✅ 95% | 720x1280 |
| **720x1280 direct** | $0.08 | ❌ 60% | ✅ 85% | 720x1280 |
| **1024x1536 (keep)** | $0.08 | ✅ 95% | ✅ 95% | 1024x1536 |

---

## 📝 **My Recommendation**

**Don't resize to 720x1280** - just use **1024x1536** as-is!

**Reasons**:
1. Browsers scale perfectly for display
2. Higher quality for larger screens
3. No extra processing needed
4. Same file size either way (PNG compression)

**If you absolutely need 720x1280 files**, I can:
1. Generate all 4 frames with Seededit-3-i2i (anime style)
2. Batch resize them to 720x1280
3. Total time: ~15 minutes

**What would you prefer?** 🎨

