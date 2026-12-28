# Shellwood prototype

The Village (Navigation module) from `docs/linux-game-spec.md`, playable from start to finish.

    npm install
    npm run dev      # play it
    npm run build    # static files in dist/
    npm test         # shell, stage and reward tests
    npx playwright test   # plays the whole game in Chrome (run the build first)
    npm run art      # draws public/images again from tools/art
    npm run sounds   # rebuilds public/sounds from assets/ (needs ffmpeg)

- All modules and commands: `docs/content.md`
- Stage text and tasks: `src/content/navigation.ts`
- Map positions, used by both the art and the game: `src/content/villageLayout.ts`
- To replace any picture, save a PNG with the same name and size in `public/images`. `npm run art` overwrites it.
- Image and sound sources: `src/content/credits.ts`
