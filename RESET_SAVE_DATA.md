# 🔄 How to Reset Save Data

## The Problem
When you test the game on Vibeforge, it may load an old game state from your browser's localStorage. This can cause issues like:
- Songs appearing locked when they should be unlocked
- Old statistics or progress showing up
- Settings from previous versions

## The Solution
Add `?reset` or `?cleardata` to the end of the game URL:

### Direct Reset Link
```
https://getreel.onelink.me/9d7T/MmpcDVI78avVj4WTggIB?reset
```

### What Happens
1. Game detects the `?reset` parameter
2. Clears all localStorage and sessionStorage
3. Automatically reloads without the parameter
4. Fresh game starts with:
   - ✅ Both songs unlocked ("One Shot" and "Edge of Limit")
   - ✅ All 8 difficulty charts available
   - ✅ Fresh player profile
   - ✅ Starting currencies (1000 coins, 200 diamonds, 10 tickets)

## Alternative: Manual Clear
If you prefer to manually clear data:

### On Desktop
1. Open Developer Tools (F12)
2. Go to Application/Storage tab
3. Click "Clear site data"
4. Reload the page

### On Mobile
1. Open browser settings
2. Find "Site settings" or "Storage"
3. Clear data for the game's domain
4. Reload the page

## When to Use This
- After a new version is deployed
- When songs appear locked incorrectly
- When you want to test the fresh player experience
- When debugging save data issues

## Technical Details
The reset functionality is implemented in `/src/entry/main.ts` and checks for URL parameters on game startup before loading any save data.

