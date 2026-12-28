# Shellwood: Version 1 Spec

**Shellwood** is a working name. Store the name and the line below it in one file, `src/content/game.ts`, and read them from there everywhere.

> Learn Linux commands by playing

A free 2D browser game for learning Linux commands. Each module is a place on a map. Each command is a stage inside that place. The player learns a command, runs it in a terminal, completes a task and answers a quiz to unlock the next stage.

## 1. Scope

### In version 1

- World map with 8 places. The **Village** (Navigation, 5 stages), the **Workshop** (File System, 8 stages), the **Library** (Reading and Searching, 8 stages), the **Factory** (Pipes and Text, 9 stages), the **Castle** (Permissions, 6 stages), the **Power Station** (Processes, 8 stages), the **Harbour** (Networking, 6 stages) and the **Mines** (Storage and Archives, 7 stages) can all be played.
- An ending: when all places are finished, Mira says goodbye on the world map and shows the title, level and stars.
- A place opens when the place before it is finished. Clouds cover the places that are not open.
- Each place has its own map, which changes after every finished stage.
- Character selection and naming.
- Points, levels, stars and coins.
- Place map larger than the screen, with a camera that follows the character.
- Moving leaves, birds, smoke, water and occasional rain.
- Day and night lighting with glowing lamps.
- Shop with characters and outfits.
- Sound effects, music and a settings screen.
- Progress saved in IndexedDB.
- Installing the game as an app, and playing it without a connection.
- Pages for search engines: a described start page, and a lesson in `/learn/` for each place, made from the texts of the stages.

### Not in version 1

- Backend, accounts, analytics or leaderboard
- Free walking with arrow keys
- A game world that changes while commands run, except that `cd` moves the character (section 4). The map changes only after a stage is finished.
- Hair, face or hat customisation
- Export and import of the save data
- Real Linux emulation

### Theme and story

The theme is **exploration**. The player is a new explorer who arrives in a land where everything is controlled by commands. In each place, people need help with a problem. The player learns commands to solve it, and then the next place opens.

| Order | Place on the map | Module | Problem to solve |
|---|---|---|---|
| 1 | Village | Navigation | A letter is lost, and the explorer must learn to find the way around |
| 2 | Workshop | File System | The workshop's files are in the wrong places |
| 3 | Library | Reading and Searching | Important information is hidden in many books |
| 4 | Factory | Pipes and Text | The machines must be connected to sort the goods |
| 5 | Castle | Permissions | People cannot open the rooms they need |
| 6 | Power Station | Processes | Some machines will not stop |
| 7 | Harbour | Networking | Ships cannot contact other harbours |
| 8 | Mines | Storage and Archives | The mine is full, so nobody can work |

The Mines are on their own small island. No road goes there, only a boat from the Harbour.

- The world map shows both names, such as "Village: Navigation". All places are playable in version 1.
- One guide character, **Mira**, speaks in every stage. She is friendly, patient and brief.
- After the player is created, Mira tells the true story of Linux: 14 lines with 11 moving pictures (`src/content/story.ts`). Each line stays long enough to read, and then the next one comes by itself. The player can press Next, Back, Pause or "Skip story". The last line encourages the player to finish the game, and waits.
- The start screen has "Hear the story of Linux" for players who already have a game.
- Every fact in the story must be correct: names, years and quotes.
- Then show the village introduction once: 2 short dialogue lines with a Skip button.
- Story text must not delay learning. Use at most 2 story sentences before the first explanation in a stage.
- The story must never make a command mean something it does not mean in real Linux.

**Introduction**
1. "Here is our village, {name}. I am its guide, and I will stay with you."
2. "Learn the commands, and you can help every place on the map. Let's start here."

## 2. Technology

| Need | Choice |
|---|---|
| App | React, TypeScript (strict), Vite |
| Maps | PixiJS 8 (tested with 8.24.0), used only for the world map and place maps |
| Shell | `just-bash` (pin the exact version; tested with 3.6.5) |
| Database | IndexedDB through Dexie |
| Sound | Howler |
| Styling | CSS Modules |
| Tests | Vitest for logic, Playwright for the main flow |

The build output is static files that work on any static host. A full game engine is not needed, because the character only moves between fixed points.

**React and PixiJS have separate jobs.** PixiJS draws the maps. React draws everything else: the top bar, dialogue, terminal, quiz, shop and settings.

## 3. Screens

| Screen | Purpose |
|---|---|
| Start | "Start" or "Continue" button. This click also allows the browser to play sound. |
| Create player | Choose the free male or female character and enter a name (1 to 16 characters after trimming). |
| Story | Mira tells the history of Linux with moving pictures. |
| World map | Shows all places. Click an open place to enter. |
| Place map | Path with connected stage points and the player's character. |
| Stage | Learn, practise, task, quiz and result. |
| Shop | Preview, buy and select characters and outfits. |
| Settings | Music volume, effects volume, mute, time of day, reset progress (with confirmation), credits. |

The world map, place map and shop show a top bar with name, level, points, coins, and buttons for Shop and Settings.

### Place map behaviour

- Point states: `locked`, `current`, `completed` (shows 1 to 3 stars).
- Clicking an unlocked point makes the character walk along the path to it. The stage opens on arrival.
- Clicking a locked point plays the "locked" sound and does nothing else.
- After a stage is completed for the first time, the next point unlocks and the character walks to it.
- Ignore clicks on points while the character is walking.
- A **Stages** button opens a normal HTML list of all stages with their state. A stage can also be opened from there. This is needed for keyboard and screen reader users, because they cannot use the PixiJS canvas.

### Map size and camera

- Each place map is 1280 × 800 art pixels. Positions in the content files use art pixels.
- Scale the map by a whole number: the smallest number, 2 or higher, that covers the whole map area. At scale 2 the map is 2560 × 1600 screen pixels.
- The camera keeps the character in the centre and moves smoothly. It stops at the map edges, so the player never sees outside the map.
- The player can drag the map to look around. The camera returns to the character when it starts walking.
- The world map is one image that fits the screen, built with HTML instead of PixiJS. Each place is a button. On small screens the map scrolls. It has no moving camera.

### How a map changes

- An object, lamp or chimney can have `from` and `until`, each with a stage id. It appears after the first stage is finished and disappears after the second.
- After a stage is finished for the first time, the map opens, waits 0.8 seconds, shows the change with a sound, and then the character walks on.
- The scene above the terminal shows the same changes. A finished place always shows its tidy map, also during a replay.
- After the final stage, Mira says a closing line and offers the world map, where the clouds over the next place clear.

### Map layers, from back to front

| Layer | Contents |
|---|---|
| 1. Background | One image: ground, path, water base |
| 2. Ground animations | Water movement, glowing stage points |
| 3. Objects and character | Buildings, trees, lamps and the character, sorted by the bottom edge of each image |
| 4. Air | Leaves, birds, chimney smoke |
| 5. Lighting | Night colour and lamp light, using multiply blending |
| 6. Rain | Drawn after lighting, so it stays visible at night |

Trees and buildings that the character can walk behind must be separate images, not part of the background. Draw stage stars and state icons above the lighting, so they are always readable.

### Weather and moving objects

- Use `ParticleContainer` for leaves and rain. Create the particles once and reuse them; do not create new ones every frame.
- Rain appears on about 1 in 5 visits to a place map. Leaves and birds appear in dry weather.
- The weather is chosen when the player enters a place from the world map, and stays until they leave. The first visit of a new player is dry.
- Rain plays a quiet looping sound, darkens the map a little and turns on the lamps. It never shows or sounds in a stage.
- Use about 500 raindrops and 40 leaves.

### Day and night

- Settings offer **Automatic**, **Day** and **Night**. Automatic uses the device clock:

| Time | Light colour |
|---|---|
| 07:00 to 17:00 | `#ffffff` (no change) |
| 17:00 to 19:00 | Gradual change through `#ffc9a0` to night |
| 19:00 to 05:00 | `#7f88b8` |
| 05:00 to 07:00 | Gradual change through `#ffd8c0` to day |

- To draw the light, fill a `RenderTexture` with the light colour, add a soft round glow at each lamp with `add` blending, then draw that texture over the map with `multiply` blending.
- Lamps, windows and the current stage point glow at night. Lamps change size slightly to look like a flame.
- Lighting affects only the maps. The terminal, dialogue and quiz always look the same.

### PixiJS rules

- Set `scaleMode` to `nearest` and turn on `roundPixels`, so pixel art stays sharp.
- Create the PixiJS application when a map opens and destroy it, including its textures, when the map closes. No map should run during a stage.
- Stop animation when the browser tab is hidden.
- Base movement on elapsed time, not on the number of frames.
- Load PixiJS separately from the start screen. It adds about 170 KB compressed.
- If the canvas cannot start, show the HTML stage list instead, so the game still works.

The React side uses only this component:

```ts
interface PlaceMapProps {
  place: Place;
  stageStates: Record<string, { state: "locked" | "current" | "completed"; stars: number }>;
  look: { characterId: string; outfitId: string };
  reveal: string | null; // the stage that was just finished
  raining: boolean;
  startStageId: string | null;
  walkToStageId: string | null;
  timeOfDay: "automatic" | "day" | "night";
  onStageClick: (stageId: string) => void;
  onWalkFinished: (stageId: string) => void;
}
```

## 4. Stage flow

```
learn -> practise -> task -> quiz -> result
```

| Step | Behaviour |
|---|---|
| Learn | A guide character shows 3 or 4 short dialogue lines and one example. |
| Practise | The exact command to type is shown. The player runs each one in order. |
| Task | A problem is described without naming the full command. Up to 2 hints are available. |
| Quiz | 3 multiple-choice questions, one at a time. After a wrong answer, show the explanation and let the player try again. |
| Result | Shows stars, points and coins earned, then returns to the place map. |

- The upper part of the screen shows a 2D scene with the guide and dialogue box. The lower part shows the terminal.
- When the current directory changes, the character and Mira walk to that directory's place in the scene. Its name appears on the ground after it has been visited, so names are not given away. Stage 1 shows no names. After `ssh`, they walk to the place of the other computer. The places are listed in `src/content/villagePlaces.ts`.
- The filesystem is recreated at the start of practise and at the start of the task.
- A **Reset** button recreates the filesystem during a step. It has no penalty.
- The final stage of a place has no practise step and no quiz.
- Leaving a stage early discards that attempt. Only finished stages are saved.

## 5. Terminal and shell

### Terminal component

Build it as a plain React component: a scrollable output area and a real HTML `<input>`. Only `top`, `less` and `nano` fill the terminal. `top` is drawn as plain text, and `less` and `nano` are small React components (`FullScreen.tsx`), so a terminal emulator library is not needed. A real input also works with phone keyboards and screen readers.

Required:

- Prompt that shows the current directory, such as `player:~/village$`. On another computer it also shows the name, such as `player@lighthouse:~$`
- Up and Down arrows for command history
- Tab completion for file and directory names
- `Ctrl+L` and `clear` to clear the output
- Errors in a different colour, together with their text
- `less` turns pages with `Space` and `b`, searches with `/` and `n`, and only `q` leaves it. `nano` saves with `Ctrl+O` and `Enter`, and asks before `Ctrl+X` throws changes away. Every key also has a button, for phones
- A line with `!!` or `!5` is shown in full before its output
- Only one command runs at a time; disable input until it finishes
- Output of a running program appears line by line, and background programs can print between commands

Render output as text, never as HTML.

### Shell wrapper

All use of `just-bash` stays inside `src/shell/`. The rest of the app uses only this interface:

```ts
interface ShellResult {
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  cwd: string;
  key?: Key; // the key that ended or paused the program in front
  program?: string; // the name of that program
  notice?: string; // news about background jobs
  host?: string; // the other computer where the player is now, after ssh
  recalled?: string; // the whole command, if the player used !! or !5
  ran?: string; // what really ran, if the player used an alias, !! or !5
  saved?: boolean; // the player saved a file in nano
}

interface GameShell {
  run(command: string): Promise<ShellResult>;
  press(key: Key): void; // Ctrl+C, Ctrl+Z, Ctrl+X or q
  save(text: string): Promise<string>; // saves the file that is open in nano, and returns what nano says
  listen(listener: (event: ShellEvent) => void): () => void; // live output
  takeNotices(): string;
  findProcess(name: string): { paused: boolean; background: boolean } | null;
  stopAll(): void; // when the player leaves
  getCwd(): string;
  exists(path: string): Promise<boolean>;
  isDirectory(path: string): Promise<boolean>;
  readFile(path: string): Promise<string>;
  lockOf(path: string): Promise<Lock>; // owner, group and permissions
  complete(line: string): Promise<{ line: string; options: string[] }>; // for the Tab key
  on(computer: string): GameShell; // the shell of another computer
}
```

### Library behaviour to handle

These points were checked by running version 3.6.5.

1. **The working directory resets after every `exec()` call.** The filesystem is kept, but `cd` is not. After each call, read `result.env.PWD` and pass it as `cwd` in the next call. Also keep the previous directory and pass it as `OLDPWD`, so `cd -` works.

   ```ts
   const result = await bash.exec(command, { cwd, env: { OLDPWD: previousCwd } });
   const nextCwd = result.env.PWD;
   if (nextCwd !== cwd) {
     previousCwd = cwd;
     cwd = nextCwd;
   }
   ```

2. **The browser build imports `node:zlib`**, which does not exist in a browser, so bundling fails. Alias `node:zlib` to a small local file that exports `gunzipSync`, `gzipSync` and `constants`. `src/shell/zlib.ts` does this with the small library `fflate`, so `gzip` and `gunzip` are real.
3. **`man` does not exist.** Add it with `defineCommand`. `man ls` should print the same text as `ls --help`.
4. **`whoami` prints `user`.** Override it with `defineCommand` to print `player`.
5. **Permissions are saved but never used**, and `groups`, `chown` and `sudo` do not exist. `src/shell/permissions.ts` puts a guard around the file system, so every command obeys owners and permissions. `src/shell/castleCommands.ts` adds the missing commands and shows the real owners in `ls -l`.
6. **There are no processes.** Every command runs to its end before it returns, `&` waits, and `ps`, `top`, `jobs`, `fg`, `bg` and `kill` do not exist. `src/shell/processes.ts` adds them:
   - `gameShell.ts` splits a line at `;`, `&`, `&&` and `||`, but only if a part starts or moves a program. All other lines go to the library in one piece.
   - A stage lists the scripts that keep running in `programs.machines`. The script file is only for reading. A script that is not in the list runs in the library, which stops after 4 seconds.
   - The terminal listens to the shell for live output. A program in front ends with `Ctrl+C`, pauses with `Ctrl+Z`, and `top` closes with `q`. The same keys are buttons, for phones.
   - Leaving a stage or pressing "Reset files" stops every program.
   - A program inside a pipe, such as `./fan.sh | head`, cannot run live.
7. **`!!` and aliases do nothing.** `src/shell/lines.ts` puts the earlier command or the long command into the line before it runs. A stage can give the shell older commands in `history`.
8. **Every variable reaches every program**, because the shell starts again for each line. `gameShell.ts` remembers which variables were exported and passes only those. A script that starts with `./` runs as `bash ./script`, because the library would show it all variables. If there is a `~/.bashrc`, the shell reads it before the first command.
9. **`less`, `nano`, `whatis`, `apropos`, `who` and `wget` do not exist.** `helpCommands.ts`, `processes.ts` and `network.ts` add them. `less` and `nano` only work as the last command of a line.
10. **Disks have no size, and `df`, `du`, `free` and `tar` do not exist.** `storageCommands.ts` and `tar.ts` add them. A stage can give a directory its own disk with a fixed size. `permissions.ts` then refuses a file that does not fit, with "No space left on device". `sort -h` ignores the letter of a size when a name follows it, so the game has its own version.
11. **Size:** the shell adds about 380 KB compressed. Load it only when a stage opens.

Set `HOME` to `/home/player`.

## 6. Content format

Stages are data. Adding a normal stage must not require new component code.

```ts
interface Place {
  id: string; // the same id as on the world map
  name: string;
  module: string;
  layout: Layout;
  stages: Stage[];
  directories: Record<string, { label: string; at: Point; lift?: number }>; // where cd walks to
  finishedLine: string; // Mira says this after the final stage
}

interface Changing {
  from?: string; // visible after this stage is finished
  until?: string; // hidden after this stage is finished
}

interface MapObject extends Changing {
  image: string;
  frames?: string[]; // moving pictures
  flat?: boolean; // lies on the ground, so everyone walks over it, like the drawbridge
  x: number; // centre of the bottom edge, art pixels
  y: number;
}

interface Stage {
  id: string; // never change after release; saved progress uses it
  title: string;
  kind: "normal" | "final";
  mapPosition: { x: number; y: number }; // art pixels
  files: Record<string, string>; // absolute path -> content
  locks?: Record<string, string>; // absolute path -> "owner:group rw-r--r--"
  programs?: Programs; // the processes that are running, and what each script does
  network?: Network; // the other computers, with their addresses, pages and files
  disk?: { mount: string; size: number }; // this directory is a disk of its own, with so many bytes
  archives?: Record<string, Record<string, string>>; // absolute path of a .tar.gz -> the files in it
  history?: string[]; // commands that somebody typed here before the player
  learn: { lines: string[]; example?: { command: string; output: string; directory?: string } };
  practice?: { startDirectory: string; steps: PracticeStep[] };
  task: {
    startDirectory: string;
    description: string;
    hints: string[];
    checks: Check[]; // all must pass
  };
  quiz: QuizQuestion[];
}

interface PracticeStep {
  instruction: string;
  command: string;
  fails?: boolean; // the command must show an error here
  key?: "Ctrl+C" | "Ctrl+Z" | "Ctrl+X" | "q"; // the player ends or pauses the program with this key
  edit?: string; // the player must save something in nano; the automated test saves this text
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

type Check =
  | { type: "currentDirectory"; path: string }
  | { type: "exists"; path: string; kind: "file" | "directory" }
  | { type: "missing"; path: string }
  | { type: "fileContains"; path: string; text: string }
  | { type: "commandOutput"; commandName: string; includes: string }
  | { type: "archive"; path: string; includes: string[] } // a tar archive that holds at least these names
  | { type: "process"; name: string; running: boolean; background?: boolean }
  | { type: "key"; key: "Ctrl+C" | "Ctrl+Z" | "q"; program: string } // the key that ended or paused a program
  | { type: "lock"; path: string; owner?: string; letters?: string } // "?" in letters stands for any letter
  | { type: "file"; on?: string; path: string; includes?: string[]; excludes?: string[]; exactly?: string } // what is in a file, here or "on" another computer
  | { type: "output"; includes?: string[]; excludes?: string[]; exactly?: string }; // any command that prints the answer
```

### Checking rules

- Run the checks after every command. The task is complete when **all** checks pass after the same command.
- Prefer checks on the filesystem or current directory, so any correct solution passes.
- Use `commandOutput` only for commands that change nothing, such as `pwd` and `ls`. It passes when the command line contains that command, the exit code is 0 and the output includes the text.
- In practise, compare the typed command after trimming and reducing repeated spaces to one. Other commands still run normally but do not complete the step.
- Shuffle quiz options when they are shown.

## 7. Rewards and shop

### Normal stage

| Reward item | Points | Coins |
|---|---|---|
| Task completed | 50 | 20 |
| Each quiz question correct on the first try (3 questions) | 10 | 5 |
| No hints used | 20 | 5 |
| **Maximum** | **100** | **40** |

### Final stage

Completing it gives 200 points and 100 coins.

### Later modules pay more

The amounts above are for module 1. For module `n`, with `k = n - 1`:

| Reward | Points | Coins |
|---|---|---|
| Task completed | 50 + 10k | 20 + 5k |
| Each quiz question correct first time | 10 + 5k | 5 + k |
| No hints used | 20 | 5 + 2k |
| **Normal stage, maximum** | **100 + 25k** | **40 + 10k** |
| Final stage | 200 + 50k | 100 + 25k |

### Stars

| Stars | Normal stage | Final stage |
|---|---|---|
| 1 | Completed | Completed |
| 2 | Completed, plus one of: no hints, or all quiz answers correct first time | Completed with 1 hint |
| 3 | Completed, no hints, and all quiz answers correct first time | Completed with no hints |

Save the best star result.

### Rules

- Each reward item is paid **once per stage**. Save the ids of paid items, such as `task`, `noHints` and `quiz:q1`.
- On replay, pay only the items not earned before. A player can therefore recover missed coins but cannot repeat a stage for unlimited coins.
- Level = `floor(points / 250) + 1`.
- Each level has a title, shown beside the player's name:

| Levels | Title |
|---|---|
| 1 to 2 | Newcomer |
| 3 to 5 | Traveller |
| 6 to 10 | Explorer |
| 11 to 16 | Pathfinder |
| 17 to 27 | Trailblazer |
| 28 and above | Master Explorer |

- A perfect Village gives 600 points, which is level 3 (Traveller). Level 3 needs 500 points, so a player can make some mistakes and still get the title. Perfect play in all eight places gives 12,200 points (level 49, Master Explorer) and 5,180 coins.
- Show a short message with sound when the title changes.
- Points never decrease. Coins decrease only through the shop.

### Shop items

| Item | Type | Price |
|---|---|---|
| Short brown hair | Character | Free |
| Long dark hair | Character | Free |
| Black hair and beard | Character | 150 |
| Red hair in a bun | Character | 200 |
| Traveller Clothes | Outfit | Free |
| Forest Ranger | Outfit | 100 |
| Ninja | Outfit | 150 |
| Ship Captain | Outfit | 200 |
| Carpenter | Outfit | 250, on sale after the Workshop is finished |
| Librarian | Outfit | 300, on sale after the Library is finished |
| Engineer | Outfit | 350, on sale after the Factory is finished |
| Knight | Outfit | 400, on sale after the Castle is finished |
| Inventor | Outfit | 450, on sale after the Power Station is finished |
| Pirate | Outfit | 500, on sale after the Harbour is finished |
| Miner | Outfit | 550, on sale after the Mines are finished |

- Both free characters are owned from the start, so the player can switch between them.
- Every outfit works with every character.
- Switching character does not change the player's name.
- Show a preview before purchase and ask for confirmation.
- If the player has too few coins, disable the button and show how many more are needed.
- A bought item is put on at once.
- All items cost 3,600 coins, and the eight places pay at most 5,180.

## 8. Saved data

```ts
interface PlayerRecord {
  id: "player";
  name: string;
  points: number;
  coins: number;
  characterId: string;
  outfitId: string;
  musicVolume: number;
  effectsVolume: number;
  muted: boolean;
  timeOfDay: "automatic" | "day" | "night";
}

interface InventoryRecord {
  itemId: string;
}

interface ProgressRecord {
  stageId: string;
  stars: 1 | 2 | 3;
  paidRewards: string[];
}
```

- A `ProgressRecord` exists only for a completed stage. Calculate locked and unlocked states from these records; do not save them.
- Version 2 of the database adds the inventory and `outfitId`. Older saves are upgraded and keep everything.
- **Purchase:** in one transaction, check the balance and ownership, deduct coins and add the item.
- **Stage completion:** in one transaction, update the progress record, points and coins.
- Characters, prices and stage content stay in code, not in the database.
- Call `navigator.storage.persist()` after the player is created. The browser may refuse, and the game must still work.
- If IndexedDB is unavailable, show a message that progress will not be saved and let the player continue.

## 9. Navigation content

All stages use these files unless stated otherwise:

```
/home/player/notes.txt
/home/player/village/.old-map.txt
/home/player/village/market/apples.txt
/home/player/village/market/bread.txt
/home/player/village/well/bucket.txt
```

The full list of modules and commands is in `docs/content.md`.

Mira says one story line at the start of each stage, before the Learn lines:

| Stage | Story line |
|---|---|
| 1 | "An explorer must always know the current location. Let's find yours." |
| 2 | "Now look around you. Some things here are not easy to see." |
| 3 | "You know what is here. Now it is time to walk." |
| 4 | "Every explorer must also know the way back." |
| 5 | "The village needs your help, {name}. An important letter is lost." |

After stage 5, Mira says: "You found it. You can now find your way anywhere in this land. The Workshop will need you next."

### Stage 1: `pwd`

**Learn**
1. Every terminal is always working inside one directory. A directory is the same thing as a folder.
2. `pwd` means "print working directory". It shows the directory you are in now.
3. The result is a path. `/home/player` means the `player` directory inside the `home` directory.

**Practise** (start in `/home/player`): run `pwd`.

**Task** (start in `/home/player/village/well`)
- Description: "You have been moved to a different directory. Show its full path."
- Check: `commandOutput`, command `pwd`, includes `/home/player/village/well`
- Hints: "You need the command that prints the working directory." / "Type `pwd` and press Enter."

**Quiz**
1. What does `pwd` show? **The directory you are in now** / The files in a directory / Your password
   *It prints the path of the current directory. It has nothing to do with passwords.*
2. `pwd` prints `/home/player/village`. Which directory are you in? **village** / home / player
   *The last name in the path is the directory you are in.*
3. What does `pwd` change? **Nothing** / The current directory / The directory name
   *It only prints information.*

### Stage 2: `ls`

**Learn**
1. `ls` lists what is inside the current directory.
2. A name that starts with a dot, such as `.old-map.txt`, is hidden. Plain `ls` does not show it.
3. `ls -a` shows everything, including hidden names. The `-a` part is called an option. It changes how the command works.

**Practise** (start in `/home/player`): run `ls`, then `ls -a`.

**Task** (start in `/home/player/village`)
- Description: "An old map is hidden in this directory. Make its name appear."
- Check: `commandOutput`, command `ls`, includes `.old-map.txt`
- Hints: "Hidden names start with a dot, and plain `ls` does not show them." / "Type `ls -a`."

**Quiz**
1. Which file is hidden? **`.config`** / `config.txt` / `hidden.txt`
   *Only a dot at the start of the name makes a file hidden.*
2. Which command also shows hidden files? **`ls -a`** / `ls` / `pwd -a`
   *The `-a` option tells `ls` to show all names.*
3. In `ls -a`, what is `-a`? **An option** / A file / A directory
   *Options change how a command works. They usually start with a dash.*

### Stage 3: `cd`

**Learn**
1. `cd` means "change directory". It moves you into another directory.
2. `cd village` moves you into `village`, if it is inside your current directory.
3. You can move through several directories at once by joining the names with `/`.
4. `cd` prints nothing when it succeeds. Use `pwd` to see where you are.

**Practise** (start in `/home/player`): run `cd village`, then `pwd`.

**Task** (start in `/home/player`)
- Description: "Go to the `market` directory. It is inside `village`."
- Check: `currentDirectory` is `/home/player/village/market`
- Hints: "First move into `village`, then into `market`." / "Type `cd village/market`."

**Quiz**
1. You run `cd village` and nothing is printed. What happened? **It worked** / It failed / The directory is empty
   *`cd` prints a message only when there is a problem.*
2. You are in `/home/player`. Where does `cd village/well` take you? **`/home/player/village/well`** / `/village/well` / `/home/player/well`
   *The path starts from your current directory because it does not begin with `/`.*
3. What does "No such file or directory" mean after `cd`? **That name does not exist there** / The directory is empty / You are already there
   *Check the spelling, then use `ls` to see the available names.*

### Stage 4: `cd ..`

**Learn**
1. The directory that contains your current directory is called its parent.
2. `..` always means the parent directory, so `cd ..` moves you up one level.
3. You can continue the path after it. `cd ../well` goes up one level and then into `well`.
4. `cd` with nothing after it takes you to your home directory.

**Practise** (start in `/home/player/village/market`): run `cd ..`, then `pwd`.

**Task** (start in `/home/player/village/market`)
- Description: "Go to the `well` directory. It is next to `market`, inside `village`."
- Check: `currentDirectory` is `/home/player/village/well`
- Hints: "Go up to `village` first. `well` is inside it." / "Type `cd ../well`."

**Quiz**
1. You are in `/home/player/village`. Where does `cd ..` take you? **`/home/player`** / `/home` / `/home/player/village`
   *It moves up exactly one level.*
2. What does `..` mean? **The parent directory** / The home directory / The current directory
   *One dot means the current directory. Two dots mean its parent.*
3. Which command takes you home from any directory? **`cd`** / `cd ..` / `pwd`
   *With no path, `cd` goes to your home directory.*

### Stage 5: Final task, "The lost letter"

**Extra files**

```
/home/player/village/hall/chairs.txt
/home/player/village/hall/archive/records.txt
/home/player/village/hall/archive/.letter.txt
```

**Learn**
1. A letter is hidden somewhere inside the village hall.
2. Use everything you have learned to find it.

**Task** (start in `/home/player/village/market`)
- Description: "Find the hidden letter. Move into the directory that contains it, then make its name appear."
- Checks: `currentDirectory` is `/home/player/village/hall/archive`, and `commandOutput`, command `ls`, includes `.letter.txt`
- Hints: "The hall is inside `village`. Look for another directory inside it." / "Go to `../hall/archive`, then list hidden names."

## 10. Art

**Style:** top-down pixel art with a slightly tilted camera. Light green ground, one clear path and one main building per place.

- Draw each player in layers: **clothes** at the back, then the **person** (hands, face and hair), then the **hat and collar**. One outfit sheet holds the clothes, hat and collar.
- Every outfit has one sheet that fits every character, except Traveller Clothes, which have a colour for each character. All sheets must use the same frame size, order and position.
- Animations: idle and walk in 4 directions. For celebrate, move the idle image up and down in code.
- The shop and character screens show the same sprite sheets as layered images with CSS, not PixiJS.
- Version 1 has 4 character sheets, 14 outfit sheets, 1 guide, 1 world map and 8 place map backgrounds.
- The place map also needs separate images for its trees, buildings and lamps, plus small images for a leaf, bird, smoke and water movement. The lamp glow is made in code.
- Draw all images in daylight, without lamp glow. The game adds night colours itself.
- Use `image-rendering: pixelated` for sprites outside PixiJS, and scale sprites by whole numbers.
- Keep the area around stage points free of trees and buildings.
- Use a normal readable font for the terminal, dialogue and quiz.

**Build with simple placeholder images first.** Replace them after the game works. Record the source, author and licence of every image and sound in `CREDITS.md`, and show the same list on the credits screen.

## 11. Sound

| Event | Sound |
|---|---|
| Walking | Footsteps |
| Correct answer or completed step | Short success sound |
| Wrong answer | Soft error sound |
| Coins received | Coin |
| Stage unlocked | Unlock |
| Locked point clicked | Locked |
| Stage or place completed | Short victory music |
| Maps | Quiet looping music |
| Rain | Quiet looping rain |
| Day map in dry weather | Quiet birds |
| Shop purchase | Purchase |
| New level title | Short success sound |
| Buttons | Click |

### Audio files

The project owner downloads the recordings listed as "Download". The agent creates the others with `jsfxr`. Until the real files arrive, use silent MP3 files with the same names.

| File in `public/sounds/` | Source |
|---|---|
| `map-day.mp3` | Download: Town Theme RPG by cynicmusic, https://opengameart.org/content/town-theme-rpg |
| `map-night.mp3` | Download: Lonely Night by Centurion_of_war, https://opengameart.org/node/162656 |
| `victory.mp3` | Download: Kenney Music Jingles, https://kenney.nl/assets/music-jingles |
| `rain.mp3` | Download: Rain (loopable) by Ylmir, https://opengameart.org/content/rain-loopable |
| `birds.mp3` | Download: Birds and Wind - Ambient by Spring Spring, https://opengameart.org/node/93987 |
| `footstep-1.mp3` to `footstep-3.mp3` | Download: Kenney RPG Audio, https://kenney.nl/assets/rpg-audio |
| `click`, `success`, `error`, `coin`, `unlock`, `locked`, `purchase` (all `.mp3`) | Agent creates them |

All downloads were marked CC0 when checked on 28 December 2026. Check the licence again when downloading.

### Audio rules

- Convert recordings to MP3 and give them similar loudness.
- Default volume: music 30%, effects 60%.
- Fade between tracks for 1 second. Fade the end of a looping track into its start, because MP3 loops can have a short silent gap.
- Load music after the map appears.
- Stop all sound when the browser tab is hidden, and remember the mute setting.
- Choose footsteps at random and never play the same one twice in a row.
- Do not add sounds to key presses in the terminal.
- Every sound must have a matching visual signal, because many people play on mute.

Do not play the error sound for failed terminal commands. Errors are a normal part of learning. Lower the music volume inside stages.

## 12. Usability

- Everything can be used with the keyboard. On maps, this is done through the HTML stage list and an HTML list of places.
- Respect `prefers-reduced-motion`: move the character and camera directly to the destination, and turn off rain, leaves, birds, lamp flicker and confetti.
- Never show a state by colour alone; also use an icon or text.
- Support widths from 360 px. On phones, the scene becomes smaller and the terminal keeps most of the space.
- When the phone keyboard is open, the task description, the latest output and the input must all stay visible.
- On phones, show a row of buttons above the keyboard for `Tab`, `Up`, `/`, `-`, `.`, `~`, `|`, `>` and `&`. In stages with other computers, `@` and `:` take the places of `~` and `&`.
- Turn off automatic capital letters, autocorrect and spell check on the terminal input.

## 13. Folder structure

```
src/
  app/          screen switching and top bar
  screens/      one folder per screen
  terminal/     terminal component
  shell/        just-bash wrapper and custom commands
  content/      one folder per place (stages, layout, place) and the shop items
  game/         checks, rewards, stars, unlocking (plain functions)
  database/     Dexie setup and transactions
  map/          all PixiJS code: camera, layers, weather, lighting
  sprites/      sprite sheet data and the CSS character preview
  audio/        sound loading and playback
public/
  images/
  sounds/
```

### Code rules

- Prefer simple, readable code. Add an abstraction only when it is used in more than one place.
- Functions in `game/` must not use React or the database, so they can be tested directly.
- Use descriptive names and no `any`.

## 14. Build order

1. **Shell:** wrapper, custom commands and tests for `cd`, `cd -` and `cd` home.
2. **One stage:** terminal, checks and the complete flow for `pwd`, with plain styling.
3. **All Navigation stages:** content, rewards and stars.
4. **Saving:** Dexie tables and the two transactions.
5. **Basic maps:** world map, place map, HTML stage list, camera and character walking, with placeholder art.
6. **Player and shop:** character creation, inventory, buying and selecting.
7. **Map effects:** lighting first, then leaves, smoke and birds, then rain.
8. **Final art, sound and animations.**
9. **Checks:** keyboard use, phone layout, reduced motion and the Playwright test.

Play stages 1 to 5 after step 3, before spending time on art. If learning is not enjoyable at that point, fix the stages first.

## 15. Done when

- A new player can create a character and finish all stages of the Village, the Workshop, the Library, the Factory, the Castle, the Power Station, the Harbour and the Mines.
- After a page refresh, name, progress, coins, inventory and selected outfit are unchanged.
- Each task accepts different correct solutions, such as `cd village/market` or two separate `cd` commands.
- Replaying a perfect stage gives no more coins. Replaying an imperfect stage can pay only the missing rewards.
- An item cannot be bought twice or with too few coins.
- An automated test runs the solution of every stage and confirms that its checks pass.
- The camera never shows an area outside the map, at 360 px and 1920 px widths.
- Stage points are readable in day, night and rain.
- Maps run at about 60 frames per second on a normal laptop and a recent phone.
- Opening and closing a map 20 times does not keep increasing memory use.
- The production build works from a static file server and makes no requests to other servers.
