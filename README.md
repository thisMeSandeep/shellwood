# Shellwood

A browser game that teaches Linux commands. All eight places are playable from start to finish: the Village (Navigation), the Workshop (File System), the Library (Reading and Searching), the Factory (Pipes and Text), the Castle (Permissions), the Power Station (Processes), the Harbour (Networking) and the Mines (Storage and Archives). The design is in `docs/linux-game-spec.md`.

    npm install
    npm run dev      # play it
    npm run build    # static files in dist/
    npm test         # shell, stage and reward tests
    npx playwright test   # plays the whole game in Chrome (run the build first)
    npm run art      # draws public/images again from tools/art
    npm run sounds   # rebuilds public/sounds from assets/ (needs ffmpeg)

- All modules and commands: `docs/content.md`
- Each place has a folder in `src/content` with 3 files: `stages.ts` (text and tasks), `layout.ts` (map positions, used by both the art and the game) and `place.ts` (where `cd` walks to).
- To add a place: make its folder, add it to `src/content/openPlaces.ts` and `src/content/places.ts` in the same order, and draw its map in `tools/art`.
- Map objects can appear or disappear when a stage is finished: use `from` and `until` in `layout.ts`.
- The opening story of Linux: words in `src/content/story.ts`, pictures in `tools/art/story.ts`.
- Owners and permissions are real inside the game: `src/shell/permissions.ts` guards every file, and `locks` in a stage sets who owns what.
- Programs that keep running are pretend: `src/shell/processes.ts` has jobs, signals, `ps` and `top`, and `programs` in a stage says what is running and what each script does.
- Other computers are pretend too: `src/shell/network.ts` has `ping`, `curl`, `ssh` and `scp`, and `network` in a stage lists the computers. The game never contacts a real server.
- Disks have a size: `src/shell/storageCommands.ts` has `df`, `du`, `free` and `tar`, and `disk` in a stage sets how big the disk is. A full disk refuses new files. `archives` in a stage lists archives that are there from the start.
- Shop items and prices: `src/content/shop.ts`. Outfits are drawn in `tools/art/characters.ts`.
- With `npm run dev`, every place and stage is open, for testing. The built game keeps its locks. Add `?locks=1` to the address to see them.
- It rains on about 1 in 5 visits to a map. Add `?rain=1` or `?rain=0` to the address to choose.
- To replace any picture, save a PNG with the same name and size in `public/images`. `npm run art` overwrites it.
- Image and sound sources: `src/content/credits.ts`
