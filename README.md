# Shellwood

A browser game that teaches Linux commands. All eight places are playable from start to finish: the Village (Navigation), the Workshop (File System), the Library (Reading and Searching), the Factory (Pipes and Text), the Castle (Permissions), the Power Station (Processes), the Harbour (Networking) and the Mines (Storage and Archives). The design is in `docs/linux-game-spec.md`.

    npm install
    npm run dev      # play it
    npm run build    # static files in dist/
    npm test         # shell, stage and reward tests
    npx playwright test   # plays the whole game in Chrome (run the build first)
    npm run art      # draws public/images again from tools/art
    npm run pictures # takes the sharing picture and the install screenshots from the built game
    npm run sounds   # rebuilds public/sounds from assets/ (needs ffmpeg)

## Before you put it online

The build must know the public address of the game. Without it, the canonical address, the sitemap, the structured data and the picture for shared links are left out, and the build shows a warning. Write the address into a file with the name `.env`, or set it for one build:

    SITE_URL=https://your-address.example/ npm run build

Then upload `dist/` to any server for static files. Use `https`, because installing and offline play need it. Tell the server not to cache `sw.js` and `index.html` for long. Add the address to Google Search Console and send it `sitemap.xml`. `robots.txt` works only if the game is at the root of its domain.

## Where things are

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
- Words for search engines and the part below the start screen: `src/content/site.ts`. `tools/site/pages.ts` makes the pages in `/learn/` from the lessons of the stages, so they are always up to date.
- Offline play and installing: `tools/site/sw.js` is the service worker, and `src/app/pwa.ts` is its part in the game. A new version waits until the player presses "Load the new version", or closes the game. With `npm run dev` there is no service worker.
- Image and sound sources: `src/content/credits.ts`
