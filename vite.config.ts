import { defineConfig } from 'vite';

export default defineConfig({
  // Use relative base path so assets work on any CDN/subdirectory
  base: './',
  
  build: {
    // Output to dist/
    outDir: 'dist',
    
    // Generate sourcemaps for debugging
    sourcemap: true,
    
    // Optimize chunks
    rollupOptions: {
      output: {
        manualChunks: {
          // Separate vendor chunk for better caching
          'vendor': ['./src/systems/EventSystem.ts', './src/systems/GameState.ts'],
        }
      }
    }
  },
  
  // Make sure assets are copied correctly
  publicDir: 'public',
});

