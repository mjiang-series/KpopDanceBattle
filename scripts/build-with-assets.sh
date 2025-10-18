#!/bin/bash

# Build the project
echo "Building project..."
npm run build

# Copy assets to dist
echo "Copying assets to dist..."
cp -r assets/backgrounds dist/
cp -r assets/characters dist/
cp -r assets/memories dist/
cp -r assets/audio dist/
cp assets/*.png dist/ 2>/dev/null || true
cp assets/*.webp dist/ 2>/dev/null || true

# Copy mockup assets for rhythm game
mkdir -p dist/assets/mockups/rhythm
cp assets/mockups/rhythm/*.png dist/assets/mockups/rhythm/ 2>/dev/null || true

echo "✅ Build complete with assets!"

