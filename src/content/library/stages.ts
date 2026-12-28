import type { Stage } from "../types.ts";
import { stagePositions } from "./layout.ts";

const root = "/home/player/library";

const text = (...lines: string[]) => `${lines.join("\n")}\n`;

const books: Record<string, string> = {
  [`${root}/shelves/history/kings.txt`]: text("The first king built a bridge.", "The second king built a taller bridge."),
  [`${root}/shelves/history/maps.txt`]: text("Old maps show the sea in the wrong place.", "Always carry a new one."),
  [`${root}/shelves/nature/birds.txt`]: text("Owls hunt at night.", "Swallows fly south in autumn."),
  [`${root}/shelves/nature/trees.txt`]: text("A birch has white bark.", "An oak can live for hundreds of years."),
  [`${root}/shelves/stars/comets.txt`]: text("A comet is made of ice and dust.", "Its tail points away from the sun."),
  [`${root}/shelves/stars/planets.txt`]: text("Some planets have a ring.", "Our planet has one moon."),
  [`${root}/shelves/travel/roads.txt`]: text("The road to the Factory goes over the hill."),
};

const oldHouse = { [`${root}/shelves/history/old-house.txt`]: text("This library is older than the village.", "There is a secret room behind the great clock.", "Its lock needs a number, and the moon diary knows it.") };

const moonDiary = text(
  "Night 1: A thin moon above the trees.",
  "Night 2: Clouds. I saw nothing.",
  "Night 3: The moon is wider now.",
  "Night 4: Rain all night.",
  "Night 5: Half a moon, and one bright star.",
  "Night 6: The moon was so bright that I could read by the light of the moon.",
  "Night 7: Fog.",
  "Night 8: A full moon at last!",
  "Night 9: The moon rose late.",
  "Night 10: I slept.",
  "Night 11: A small moon in the morning sky.",
  "Night 12: Dark. Tomorrow I start again.",
);

const deskFiles: Record<string, string> = {
  [`${root}/desk/rules.txt`]: text("Please be quiet.", "Please bring the books back."),
  [`${root}/desk/hours.txt`]: text("Monday: open", "Tuesday: open", "Wednesday: open", "Thursday: open", "Friday: open", "Saturday: open until noon", "Sunday: closed", "New Year: closed", "Spring festival: closed", "Moon festival: open all night", "Snow days: closed", "Rainy days: open, and there is tea"),
  [`${root}/desk/visitors.txt`]: text(
    "1 May: Anna read birds.txt", "3 May: Tom read kings.txt", "4 May: Mei read comets.txt", "7 May: Omar read maps.txt",
    "9 May: Lena read trees.txt", "12 May: Ravi read roads.txt", "15 May: Sofia read birds.txt", "18 May: Tom read trees.txt",
    "20 May: Noor read planets.txt", "21 May: Jonas read kings.txt", "23 May: Anna read comets.txt",
    "26 May: Mei returned everything", "27 May: Omar fixed the great clock", "28 May: Edda read The Book of Lights and lost a key",
  ),
};

/** The doorkeeper writes one line every day of the year. */
const houseBook = (() => {
  const months = [["January", 31], ["February", 28], ["March", 31], ["April", 30], ["May", 31], ["June", 30], ["July", 31], ["August", 31], ["September", 30], ["October", 31], ["November", 30], ["December", 31]] as const;
  const usual = ["A quiet day.", "Rain all day. Many visitors, and many wet shoes.", "Tom fell asleep by the fireplace.", "Nobody came.", "Omar cleaned the windows.", "Two owls sat on the roof.", "Mei read all day, and forgot to eat.", "I found a feather between two books.", "A storm in the night. One window broke.", "Lena brought cake."];
  const special: Record<string, string> = { "3 May": "Edda came for the first time, and sat by the window.", "17 May": "Edda sat on the stairs, and asked about the moon.", "28 May": "Edda sat by the clock, and left in a great hurry." };
  return text("The house book of the library", "", ...months.flatMap(([month, days], m) => Array.from({ length: days }, (_, d) => `${d + 1} ${month}: ${special[`${d + 1} ${month}`] ?? usual[(d * 7 + m * 3) % usual.length]}`)));
})();
const corners = Object.fromEntries(["window", "fireplace", "clock", "stairs", "fountain"].map((name) => [`${root}/corners/${name}/chair.txt`, text(`A soft chair by the ${name}.`)]));

export const libraryStages: Stage[] = [
  {
    id: "lib-cat",
    title: "Open a book",
    command: "cat",
    kind: "normal",
    mapPosition: stagePositions["lib-cat"],
    storyLine: "This library is dark, {name}. A page is missing from its most important book, and nobody can light the great lamp without it.",
    files: {
      ...books, ...deskFiles,
      [`${root}/desk/note.txt`]: text("To anyone who can help:", "A page is missing from The Book of Lights.", "The last reader wrote a name in the visitor list."),
    },
    learn: {
      lines: [
        "`cat` prints everything that is inside a file. `cat rules.txt` shows the text of `rules.txt`.",
        "You can print several files, one after the other: `cat rules.txt hours.txt`.",
        "A path works too: `cat desk/rules.txt`.",
        "`ls` shows the names of files, and `cat` shows what is in them. `cat` does not work on a directory.",
      ],
      example: { command: "cat rules.txt", output: "Please be quiet.\nPlease bring the books back.", directory: `${root}/desk` },
    },
    practice: {
      startDirectory: `${root}/desk`,
      steps: [
        { instruction: "You are at the `desk`. Run `cat rules.txt`.", command: "cat rules.txt" },
        { instruction: "Now print two files with `cat rules.txt hours.txt`.", command: "cat rules.txt hours.txt" },
      ],
    },
    task: {
      startDirectory: root,
      description: "The librarian left a note in the `desk` directory. Find it and read it.",
      discovery: "\"The last reader wrote a name in the visitor list.\" That is our first clue.",
      hints: ["First look at the names in `desk`. Then print the file that looks like a note.", "Type `cat desk/note.txt`."],
      checks: [{ type: "output", includes: ["The last reader wrote a name in the visitor list."] }],
      solution: ["ls desk", "cat desk/note.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What does `cat plan.txt` do?",
        options: ["It prints what is in `plan.txt`", "It copies `plan.txt`", "It lists every file"], correctIndex: 0,
        explanation: "`cat` prints the contents of a file.",
      },
      {
        id: "q2", question: "What does `cat a.txt b.txt` print?",
        options: ["First `a.txt`, then `b.txt`", "Only `b.txt`", "Only the names of the files"], correctIndex: 0,
        explanation: "`cat` prints the files in the order you wrote them.",
      },
      {
        id: "q3", question: "Why does `cat shelves` fail when `shelves` is a directory?",
        options: ["`cat` prints files, not directories", "The directory is empty", "The name is too long"], correctIndex: 0,
        explanation: "Use `ls` to see what is in a directory, and `cat` to see what is in a file.",
      },
    ],
  },
  {
    id: "lib-head",
    title: "First and last pages",
    command: "head, tail",
    kind: "normal",
    mapPosition: stagePositions["lib-head"],
    storyLine: "The visitor list is long, but only the end of it matters.",
    files: { ...books, ...deskFiles },
    learn: {
      lines: [
        "`head` prints the first 10 lines of a file, and `tail` prints the last 10.",
        "Use `-n` to choose how many lines: `head -n 3 hours.txt` prints the first 3.",
        "`tail -n 3 hours.txt` prints the last 3. New lines are usually added at the end of a list, so `tail` shows the newest.",
        "This helps with long files, where `cat` would fill the whole screen.",
      ],
      example: { command: "head -n 3 hours.txt", output: "Monday: open\nTuesday: open\nWednesday: open", directory: `${root}/desk` },
    },
    practice: {
      startDirectory: `${root}/desk`,
      steps: [
        { instruction: "Print the start of the opening hours: `head hours.txt`.", command: "head hours.txt" },
        { instruction: "Now print only the last line: `tail -n 1 hours.txt`.", command: "tail -n 1 hours.txt" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Show only the last 3 lines of `desk/visitors.txt`.",
      discovery: "Edda read The Book of Lights last, and lost a key. Perhaps someone found it.",
      hints: ["Which command prints the end of a file? Add `-n` and a number.", "Type `tail -n 3 desk/visitors.txt`."],
      checks: [{ type: "output", includes: ["26 May: Mei", "27 May: Omar", "28 May: Edda"], excludes: ["23 May: Anna"] }],
      solution: ["tail -n 3 desk/visitors.txt"],
    },
    quiz: [
      {
        id: "q1", question: "How many lines does `head story.txt` print, if the file is long?",
        options: ["10", "1", "All of them"], correctIndex: 0,
        explanation: "Without `-n`, both `head` and `tail` print 10 lines.",
      },
      {
        id: "q2", question: "Which command prints the last 5 lines of `log.txt`?",
        options: ["`tail -n 5 log.txt`", "`head -n 5 log.txt`", "`cat -n 5 log.txt`"], correctIndex: 0,
        explanation: "`tail` reads from the end, and `-n 5` asks for 5 lines.",
      },
      {
        id: "q3", question: "A program adds a new line to the end of a file every minute. How do you see the newest lines?",
        options: ["With `tail`", "With `head`", "With `ls`"], correctIndex: 0,
        explanation: "The newest lines are at the end, and `tail` prints the end.",
      },
    ],
  },
  {
    id: "lib-less",
    title: "A very long book",
    command: "less",
    kind: "normal",
    mapPosition: stagePositions["lib-less"],
    storyLine: "The doorkeeper writes a line in the house book every day. Perhaps it says where Edda sat. But what a long book!",
    files: { ...books, ...deskFiles, ...corners, [`${root}/stand/house-book.txt`]: houseBook },
    learn: {
      lines: [
        "`cat` prints a whole book at once, and its start runs away. `less` shows one page at a time.",
        "`less house-book.txt` opens the book. `Space` goes to the next page, `b` goes back, and the arrow keys move one line.",
        "To search, type `/` and a word, such as `/storm`, and press `Enter`. Then `n` jumps to the next line with this word.",
        "Press `q` to leave. `less` only shows the file, so you cannot change anything by accident.",
      ],
      example: { command: "head -n 5 house-book.txt", output: "The house book of the library\n\n1 January: A quiet day.\n2 January: I found a feather between two books.\n3 January: Omar cleaned the windows.", directory: `${root}/stand` },
    },
    practice: {
      startDirectory: `${root}/stand`,
      steps: [
        { instruction: "Open the book with `less house-book.txt`. Look at a few pages with `Space`, and leave with `q`.", command: "less house-book.txt", key: "q" },
        { instruction: "Open it again with `less house-book.txt`. Search with `/storm` and `Enter`, press `n` a few times, and leave with `q`.", command: "less house-book.txt", key: "q" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Where did Edda sit on 28 May? Look in `stand/house-book.txt`. Then go to this place in the directory `corners`.",
      discovery: "By the clock! Edda left in a hurry, and lost the key somewhere around here.",
      hints: ["Open the book with `less`, and search for `Edda`. The name is there more than once, so press `n` until you see 28 May.", "Type `less stand/house-book.txt`, search with `/28 May`, and leave with `q`. Then type `cd corners/clock`."],
      checks: [{ type: "currentDirectory", path: `${root}/corners/clock` }],
      solution: ["less stand/house-book.txt", "q", "cd corners/clock"],
    },
    quiz: [
      {
        id: "q1", question: "Why is `less` better than `cat` for a long file?",
        options: ["It shows one page at a time", "It makes the file shorter", "It prints fewer words"], correctIndex: 0,
        explanation: "You read at your own speed, and you can go back.",
      },
      {
        id: "q2", question: "You are in `less`. How do you look for the word `moon`?",
        options: ["Type `/moon` and press `Enter`", "Type `grep moon`", "Press `m`"], correctIndex: 0,
        explanation: "The `/` starts a search. After that, `n` goes to the next place.",
      },
      {
        id: "q3", question: "How do you leave `less`?",
        options: ["Press `q`", "Type `exit`", "Close the terminal"], correctIndex: 0,
        explanation: "The `q` is for \"quit\". It works in many programs that fill the terminal.",
      },
    ],
  },
  {
    id: "lib-grep",
    title: "Find the words",
    command: "grep",
    kind: "normal",
    mapPosition: stagePositions["lib-grep"],
    storyLine: "Everything that is found in the library goes on a list. Is Edda's key on it?",
    files: {
      ...books, ...deskFiles,
      [`${root}/desk/lost-and-found.txt`]: text(
        "Blue umbrella, found near the door", "One left glove, found in the garden", "Tea cup, found on a shelf", "Red scarf, found on a chair",
        "Reading glasses, found inside a book", "Straw hat, found on the owl", "Key with a small moon on it, found beside the great clock",
        "One right glove, found in the fountain", "Blue pencil, found behind an ear", "Half a sandwich, found by a bird",
      ),
    },
    learn: {
      lines: [
        "`grep` prints only the lines that contain a word. `grep Sunday hours.txt` prints the line about Sunday.",
        "Capital letters matter. Add `-i` to ignore them: `grep -i sunday hours.txt` works too.",
        "`-n` also shows the number of each line.",
        "Put quotes around text with a space in it: `grep \"until noon\" hours.txt`.",
      ],
      example: { command: "grep -n Sunday hours.txt", output: "7:Sunday: closed", directory: `${root}/desk` },
    },
    practice: {
      startDirectory: `${root}/desk`,
      steps: [
        { instruction: "Find every closed day: `grep closed hours.txt`.", command: "grep closed hours.txt" },
        { instruction: "Now ignore capital letters: `grep -i moon hours.txt`.", command: "grep -i moon hours.txt" },
      ],
    },
    task: {
      startDirectory: root,
      description: "The list is in `desk/lost-and-found.txt`. Print only the line about a key.",
      discovery: "A key with a small moon on it, found beside the great clock. But what does it open?",
      hints: ["Search for the word. If nothing appears, think about capital letters.", "Type `grep -i key desk/lost-and-found.txt`."],
      checks: [{ type: "output", includes: ["Key with a small moon on it"], excludes: ["umbrella", "glove", "sandwich"] }],
      solution: ["grep -i key desk/lost-and-found.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What does `grep tea menu.txt` print?",
        options: ["Every line of `menu.txt` that contains `tea`", "Only the word `tea`", "The whole of `menu.txt`"], correctIndex: 0,
        explanation: "`grep` prints whole lines, but only the ones that match.",
      },
      {
        id: "q2", question: "The file contains \"Moon\", but `grep moon file.txt` prints nothing. What helps?",
        options: ["Adding `-i`", "Adding `-n`", "Using `cat` twice"], correctIndex: 0,
        explanation: "`-i` ignores the difference between capital and small letters.",
      },
      {
        id: "q3", question: "Which command finds the words `great clock`?",
        options: ["`grep \"great clock\" book.txt`", "`grep great clock book.txt`", "`grep book.txt great clock`"], correctIndex: 0,
        explanation: "Without quotes, `grep` looks for `great` in a file called `clock`.",
      },
    ],
  },
  {
    id: "lib-shelves",
    title: "Search every shelf",
    command: "grep -r",
    kind: "normal",
    mapPosition: stagePositions["lib-shelves"],
    storyLine: "A key needs a door. One of these books may know where the door is, but there are too many to read.",
    files: {
      ...books, ...deskFiles, ...oldHouse,
      [`${root}/desk/loans.txt`]: text("Anna: birds.txt, returned", "Tom: kings.txt, returned", "Mei: comets.txt, still reading", "Omar: maps.txt, returned", "Lena: trees.txt, still reading"),
    },
    learn: {
      lines: [
        "`grep -r word directory` searches every file in a directory, and in all the directories inside it.",
        "Each result starts with the path of the file, then `:`, and then the line.",
        "`-v` turns the search around: `grep -v returned loans.txt` prints the lines that do *not* contain `returned`.",
      ],
      example: { command: "grep -r planet shelves", output: "shelves/stars/planets.txt:Some planets have a ring.\nshelves/stars/planets.txt:Our planet has one moon.", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Search every shelf: `grep -r bridge shelves`.", command: "grep -r bridge shelves" },
        { instruction: "Which books are not back yet? Run `grep -v returned desk/loans.txt`.", command: "grep -v returned desk/loans.txt" },
      ],
    },
    task: {
      startDirectory: root,
      description: "One book in `shelves` mentions a `secret room`. Make its file name appear.",
      discovery: "The room is behind the great clock! The key fits, but the lock also needs a number. The moon diary knows it.",
      hints: ["Search all of `shelves` at once. The text has a space in it.", "Type `grep -r \"secret room\" shelves`."],
      checks: [{ type: "output", includes: ["old-house.txt"], excludes: ["kings.txt", "maps.txt"] }],
      solution: ["grep -r \"secret room\" shelves"],
    },
    quiz: [
      {
        id: "q1", question: "What does `-r` add to `grep`?",
        options: ["It searches all files inside a directory", "It searches from right to left", "It removes the lines it finds"], correctIndex: 0,
        explanation: "`-r` means recursive: `grep` goes into every directory it meets.",
      },
      {
        id: "q2", question: "`grep -r` prints `nature/birds.txt:Owls hunt at night.` What is `nature/birds.txt`?",
        options: ["The file that contains the line", "A new file", "The word you searched for"], correctIndex: 0,
        explanation: "The path comes first, so you know which file to open.",
      },
      {
        id: "q3", question: "What does `grep -v done list.txt` print?",
        options: ["The lines without `done`", "The lines with `done`", "The number of lines"], correctIndex: 0,
        explanation: "`-v` prints the lines that do not match.",
      },
    ],
  },
  {
    id: "lib-find",
    title: "Find the book",
    command: "find",
    kind: "normal",
    mapPosition: stagePositions["lib-find"],
    storyLine: "The moon diary belongs with the books about stars. Of course, it is not there.",
    files: {
      ...books, ...deskFiles, ...oldHouse,
      [`${root}/shelves/travel/boats/sails.txt`]: text("A big sail needs a strong rope."),
      [`${root}/shelves/travel/boats/moon-diary.txt`]: moonDiary,
    },
    learn: {
      lines: [
        "`find` looks for files by name. `find . -name \"maps.txt\"` starts here and looks in every directory below. `.` means here.",
        "You can use `*`: `find . -name \"*.txt\"`. Keep the quotes, so that `find` gets the `*` and not the shell.",
        "`-type d` finds only directories, and `-type f` finds only files.",
        "Remember: `find` looks at names, and `grep` looks inside files.",
      ],
      example: { command: "find . -name \"maps.txt\"", output: "./shelves/history/maps.txt", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Find a book: `find . -name \"comets.txt\"`.", command: "find . -name \"comets.txt\"" },
        { instruction: "Now list only the directories: `find shelves -type d`.", command: "find shelves -type d" },
      ],
    },
    task: {
      startDirectory: root,
      description: "`moon-diary.txt` is on the wrong shelf. Find it, then move it into `shelves/stars`.",
      discovery: "It was between the boats! Now let's read it, and look for that number.",
      hints: ["First find the file by its name. Then use the command that moves files.", "Type `find . -name \"moon-diary.txt\"`, then `mv shelves/travel/boats/moon-diary.txt shelves/stars/`."],
      checks: [
        { type: "exists", path: `${root}/shelves/stars/moon-diary.txt`, kind: "file" },
        { type: "missing", path: `${root}/shelves/travel/boats/moon-diary.txt` },
      ],
      solution: ["find . -name \"moon-diary.txt\"", "mv shelves/travel/boats/moon-diary.txt shelves/stars/"],
    },
    quiz: [
      {
        id: "q1", question: "What does the `.` mean in `find . -name \"a.txt\"`?",
        options: ["Start in the current directory", "Look for hidden files only", "Stop after one result"], correctIndex: 0,
        explanation: "The first word after `find` says where to start, and `.` means here.",
      },
      {
        id: "q2", question: "You know a sentence from a file, but not its name. What do you use?",
        options: ["`grep -r`", "`find -name`", "`ls`"], correctIndex: 0,
        explanation: "`grep` looks inside files. `find` looks at their names.",
      },
      {
        id: "q3", question: "Which command finds every file that ends in `.jpg`?",
        options: ["`find . -name \"*.jpg\"`", "`find . -type d`", "`grep .jpg`"], correctIndex: 0,
        explanation: "`*` stands for any text, so `*.jpg` matches every name that ends in `.jpg`.",
      },
    ],
  },
  {
    id: "lib-man",
    title: "Ask for help",
    command: "man, whatis",
    kind: "normal",
    mapPosition: stagePositions["lib-man"],
    storyLine: "The great clock has a lock with numbers. We can count, but the computer counts faster, {name}. Let's find out how to ask it.",
    files: { ...books, ...deskFiles, ...oldHouse, [`${root}/shelves/stars/moon-diary.txt`]: moonDiary },
    learn: {
      lines: [
        "`man` means \"manual\". `man tail` explains the `tail` command and lists its options.",
        "Most commands also explain themselves with `--help`, such as `tail --help`.",
        "The text can be long. Scroll up to its start, and look for the word you need. On a real computer, press `q` to leave `man`.",
        "`whatis tail` says in one line what `tail` does.",
        "And if you do not know the name of a command? `apropos copy` lists the commands that have something to do with copying.",
      ],
      example: {
        command: "head --help", directory: root,
        output: "head - output the first part of files\n\nUsage: head [OPTION]... [FILE]...\n\nOptions:\n  -c, --bytes=NUM    print the first NUM bytes\n  -n, --lines=NUM    print the first NUM lines (default 10)\n  -q, --quiet        never print headers giving file names\n  -v, --verbose      always print headers giving file names\n      --help         display this help and exit",
      },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Open the manual for `tail`: `man tail`.", command: "man tail" },
        { instruction: "Get only one line about it: `whatis tail`.", command: "whatis tail" },
        { instruction: "Now look for commands that copy something: `apropos copy`.", command: "apropos copy" },
      ],
    },
    task: {
      startDirectory: root,
      description: "The number for the lock is the number of lines with the word `moon` in `shelves/stars/moon-diary.txt`. `grep` has an option that prints only this count. Look it up in the manual, then use it.",
      discovery: "Seven! The lock turns, and the clock swings open like a door.",
      hints: ["Run `man grep` and look for the word \"count\".", "Type `grep -c moon shelves/stars/moon-diary.txt`."],
      checks: [{ type: "output", exactly: "7" }],
      solution: ["man grep", "grep -c moon shelves/stars/moon-diary.txt"],
    },
    quiz: [
      {
        id: "q1", question: "You forgot the options of `cp`. What do you run?",
        options: ["`man cp`", "`find cp`", "`cat cp`"], correctIndex: 0,
        explanation: "`man` shows the manual of a command.",
      },
      {
        id: "q2", question: "What does `sort --help` do?",
        options: ["It explains how to use `sort`", "It sorts a file called `help`", "It repairs `sort`"], correctIndex: 0,
        explanation: "Most commands print a short explanation when you add `--help`.",
      },
      {
        id: "q3", question: "You want to sort a file, but you do not know the command. What helps?",
        options: ["`apropos sort`", "`whatis file`", "`cat sort`"], correctIndex: 0,
        explanation: "`apropos` looks for your word in the descriptions of all commands.",
      },
    ],
  },
  {
    id: "lib-page",
    title: "The missing page",
    command: "final task",
    kind: "final",
    mapPosition: stagePositions["lib-page"],
    storyLine: "The secret room is open. The missing page must be close now.",
    closingLine: "The Book of Lights is whole again. You can now find anything, in any file. The Factory will need you next.",
    files: {
      ...books, ...oldHouse,
      [`${root}/shelves/stars/moon-diary.txt`]: moonDiary,
      [`${root}/shelves/nature/blue.page`]: text("How to feed an owl:", "Quietly."),
      [`${root}/shelves/travel/boats/green.page`]: text("How to dry a wet map:", "Slowly, and never near a candle."),
      [`${root}/secret-room/chest/silver.page`]: text("How to light the great lamp:", "Open the roof, and let the moon in."),
      [`${root}/secret-room/letter.txt`]: text(
        "Dear reader,", "You found my secret room.", "I like to hide things, but I do not like to lose them.", "So I will tell you what I did.",
        "First I hid the key.", "Then I hid the diary.", "Then I had some tea.", "It rained for a week.", "I read forty books.", "Two of them were good.",
        "Then I tore a page out of The Book of Lights.", "I am sorry about that.", "The name of the page ends in .page, and it is not the only one.",
      ),
      [`${root}/book-of-lights/chapter-1.txt`]: text("The history of light.", "(The next page is missing.)"),
    },
    learn: {
      lines: ["Someone hid the page, and left a letter in the secret room.", "Follow the clues, one at a time."],
      recap: [
        { command: "cat", meaning: "print a file" },
        { command: "head", meaning: "print the first lines, -n for how many" },
        { command: "tail", meaning: "print the last lines, -n for how many" },
        { command: "less", meaning: "read a long file, q to leave" },
        { command: "grep", meaning: "print matching lines, -r for a directory" },
        { command: "find", meaning: "find files by name" },
        { command: "man", meaning: "explain a command" },
      ],
    },
    task: {
      startDirectory: root,
      description: "1. Read the last line of `secret-room/letter.txt`.\n2. Find the files it talks about.\n3. Only one of them contains the words `great lamp`. Move that file into `book-of-lights`.",
      discovery: "Mira reads the page: \"Open the roof, and let the moon in.\" High above you, the great lamp begins to glow.",
      hints: ["Find the files whose names end in `.page`. Then search for the words, or print each file.", "Type `find . -name \"*.page\"`, then `grep -r \"great lamp\" .`, and then `mv secret-room/chest/silver.page book-of-lights/`."],
      checks: [
        { type: "exists", path: `${root}/book-of-lights/silver.page`, kind: "file" },
        { type: "missing", path: `${root}/secret-room/chest/silver.page` },
        { type: "missing", path: `${root}/book-of-lights/blue.page` },
        { type: "missing", path: `${root}/book-of-lights/green.page` },
      ],
      solution: ["tail -n 1 secret-room/letter.txt", "find . -name \"*.page\"", "grep -r \"great lamp\" .", "mv secret-room/chest/silver.page book-of-lights/"],
    },
    quiz: [],
  },
];
