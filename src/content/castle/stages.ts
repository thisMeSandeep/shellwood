import type { Stage } from "../types.ts";
import { stagePositions } from "./layout.ts";

const root = "/home/player/castle";

const text = (...lines: string[]) => `${lines.join("\n")}\n`;

const files: Record<string, string> = {
  [`${root}/hall/carpet.txt`]: text("Red. Please wipe your boots."),
  [`${root}/hall/clock.txt`]: text("Ten minutes late since last winter."),
  [`${root}/hall/candles.txt`]: text("Forty candles.", "P.S. The gate opens with a script, but nobody may run it. Iris"),
  [`${root}/hall/paintings.txt`]: text("Nine kings and one very good dog."),
  [`${root}/gate/bell.sh`]: text("#!/bin/bash", "echo \"Ding dong!\""),
  [`${root}/gate/gate.sh`]: text("#!/bin/bash", "word=open", "echo \"Creak... The gate is $word.\""),
  [`${root}/letters/plan.txt`]: text("Clean the moat in spring."),
  [`${root}/letters/secret.txt`]: text("Dear Queen, your birthday cake will have four floors."),
  [`${root}/tower/diary.txt`]: text("Today I counted the stairs again."),
  [`${root}/tower/news.txt`]: text("The festival boxes are here!"),
  [`${root}/tower/music.sh`]: text("#!/bin/bash", "echo \"La la la!\""),
  [`${root}/tower/flag.txt`]: text("Up"),
  [`${root}/garden/roses.txt`]: text("Water them in the morning."),
  [`${root}/kitchen/cake.txt`]: text("Cherries, flour, butter, and more cherries."),
};

const locks: Record<string, string> = {
  [`${root}/hall`]: "iris:helpers rwxr-xr-x",
  [`${root}/hall/carpet.txt`]: "iris:helpers rw-r--r--",
  [`${root}/hall/clock.txt`]: "iris:helpers rw-rw-r--",
  [`${root}/hall/candles.txt`]: "iris:helpers rw-rw-rw-",
  [`${root}/hall/paintings.txt`]: "iris:helpers r--r--r--",
  [`${root}/letters/plan.txt`]: "player:helpers rw-r--r--",
  [`${root}/letters/secret.txt`]: "player:helpers rw-rw-r--",
  [`${root}/tower/flag.txt`]: "player:player rw-------",
  [`${root}/tower/diary.txt`]: "player:player ---------",
  [`${root}/tower/news.txt`]: "player:player ---------",
  [`${root}/tower/music.sh`]: "player:player ---------",
  [`${root}/kitchen`]: "root:root rwx------",
  [`${root}/kitchen/cake.txt`]: "rosa:cooks rw-r-----",
};

export const castleStages: Stage[] = [
  {
    id: "cas-read",
    title: "Read the lock",
    command: "ls -l",
    kind: "normal",
    mapPosition: stagePositions["cas-read"],
    storyLine: "The festival boxes are waiting outside, {name}, but every lock in this castle is wrong. Before we change a lock, we must learn to read one.",
    files, locks,
    learn: {
      lines: [
        "`ls -l` prints a long list, with one line for each file. The lock comes first: `-rw-r--r--`.",
        "The first sign says what it is: `-` for a file, and `d` for a directory.",
        "Then come three groups of three: first for the owner, then for the group, and last for everyone else.",
        "`r` means read, `w` means write, which is changing the file, and `x` means run. A `-` means no.",
        "So `-rw-r--r--` says: the owner can read and change the file, and all the others can only read it.",
        "After the lock you see two names. The first is the owner, and the second is the group.",
      ],
      example: { command: "ls -l clock.txt", output: "-rw-rw-r-- 1 iris helpers    36 Dec 28 09:00 clock.txt", directory: `${root}/hall` },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Look at the locks of these rooms: `ls -l`. Each line starts with `d`, so they are directories.", command: "ls -l" },
        { instruction: "Now read the lock of one file: `ls -l garden/roses.txt`.", command: "ls -l garden/roses.txt" },
      ],
    },
    task: {
      startDirectory: root,
      description: "In `hall` there is one file that everyone can change. Find it, and print that file with `cat`.",
      discovery: "Someone wrote a note in it: the gate opens with a script, but nobody may run it. We can repair that!",
      hints: ["Use `ls -l hall`. Look at the last three signs of each lock, and find a `w` there.", "Type `ls -l hall`, then `cat hall/candles.txt`."],
      checks: [{ type: "output", includes: ["The gate opens with a script"], excludes: ["boots", "winter", "kings"] }],
      solution: ["ls -l hall", "cat hall/candles.txt"],
    },
    quiz: [
      {
        id: "q1", question: "A lock says `-rw-r-----`. What can the group do?",
        options: ["Only read the file", "Read and change the file", "Nothing"], correctIndex: 0,
        explanation: "The second three signs are for the group. They are `r--`, so the group can only read.",
      },
      {
        id: "q2", question: "What does the `d` at the start of `drwxr-xr-x` mean?",
        options: ["It is a directory", "It can be deleted", "It is damaged"], correctIndex: 0,
        explanation: "`d` is for a directory, and `-` is for a file.",
      },
      {
        id: "q3", question: "Which file can everyone change?",
        options: ["`-rw-rw-rw-`", "`-rw-r--r--`", "`-rwxr-xr-x`"], correctIndex: 0,
        explanation: "The last three signs are for everyone else, and they contain a `w`.",
      },
    ],
  },
  {
    id: "cas-run",
    title: "Open the gate",
    command: "chmod +x",
    kind: "normal",
    mapPosition: stagePositions["cas-run"],
    storyLine: "The bridge is up and the gate is shut. There is a script that opens it, but it is not allowed to run.",
    files, locks,
    learn: {
      lines: [
        "A script is a file with commands in it. The computer can run them all, one after the other.",
        "To run a script in this directory, write `./` before its name: `./bell.sh`. The `.` means here.",
        "A script runs only if its lock has an `x`. Without it, you see `Permission denied`.",
        "`chmod` changes a lock. `chmod +x bell.sh` adds the `x`, and `chmod -x bell.sh` takes it away.",
      ],
      example: { command: "cat gate/bell.sh", output: "#!/bin/bash\necho \"Ding dong!\"", directory: root },
    },
    practice: {
      startDirectory: `${root}/gate`,
      steps: [
        { instruction: "Try to ring the bell: `./bell.sh`. It will not work yet.", command: "./bell.sh", fails: true },
        { instruction: "Allow the script to run: `chmod +x bell.sh`.", command: "chmod +x bell.sh" },
        { instruction: "Ring it again: `./bell.sh`.", command: "./bell.sh" },
      ],
    },
    task: {
      startDirectory: `${root}/gate`,
      description: "Open the gate. Allow `gate.sh` to run, and then run it.",
      discovery: "The bridge comes down! Let's bring the boxes inside.",
      hints: ["Do the same as you did with the bell: first the lock, then the script.", "Type `chmod +x gate.sh`, then `./gate.sh`."],
      checks: [
        { type: "lock", path: `${root}/gate/gate.sh`, letters: "??x??????" },
        { type: "output", includes: ["Creak... The gate is open."] },
      ],
      solution: ["chmod +x gate.sh", "./gate.sh"],
    },
    quiz: [
      {
        id: "q1", question: "You run `./hello.sh` and see `Permission denied`. What is the usual reason?",
        options: ["The file has no `x` in its lock", "The file is empty", "The name is too short"], correctIndex: 0,
        explanation: "Without `x`, a file cannot run. `chmod +x hello.sh` repairs that.",
      },
      {
        id: "q2", question: "What does `./` mean in `./bell.sh`?",
        options: ["The file is in the current directory", "The file is hidden", "Run the file two times"], correctIndex: 0,
        explanation: "`.` is the current directory, so `./bell.sh` is the path to `bell.sh` here.",
      },
      {
        id: "q3", question: "What does `chmod -x bell.sh` do?",
        options: ["It stops the script from running", "It deletes the script", "It runs the script quietly"], correctIndex: 0,
        explanation: "`-x` takes the permission to run away. The file stays the same.",
      },
    ],
  },
  {
    id: "cas-who",
    title: "Choose who enters",
    command: "chmod u g o",
    kind: "normal",
    mapPosition: stagePositions["cas-who"],
    storyLine: "The pigeons carry letters for the Queen, but anybody can open them. A secret needs a better lock.",
    files, locks,
    learn: {
      lines: [
        "You can change the lock for one kind of person. `u` is the owner, `g` is the group, `o` is the others, and `a` is all of them.",
        "Then write `+` to give or `-` to take, and the letter: `r`, `w` or `x`.",
        "`chmod g+w plan.txt` lets the group change the file. `chmod o-r plan.txt` stops the others from reading it.",
        "You can join them: `chmod go-rw plan.txt` takes reading and writing away from the group and the others.",
      ],
      example: { command: "ls -l plan.txt", output: "-rw-r--r-- 1 player helpers    26 Dec 28 09:00 plan.txt", directory: `${root}/letters` },
    },
    practice: {
      startDirectory: `${root}/letters`,
      steps: [
        { instruction: "Let the group change the plan: `chmod g+w plan.txt`.", command: "chmod g+w plan.txt" },
        { instruction: "Stop the others from reading it: `chmod o-r plan.txt`.", command: "chmod o-r plan.txt" },
        { instruction: "Look at the new lock: `ls -l plan.txt`.", command: "ls -l plan.txt" },
      ],
    },
    task: {
      startDirectory: `${root}/letters`,
      description: "`secret.txt` must be private. Only you, the owner, can read it and change it. The group and the others can do nothing.",
      discovery: "Closed and safe. The Queen will never know about the cake.",
      hints: ["Run `ls -l secret.txt` and see what the group and the others can do now. Then take it away.", "Type `chmod go-rw secret.txt`."],
      checks: [{ type: "lock", path: `${root}/letters/secret.txt`, owner: "player", letters: "rw-------" }],
      solution: ["ls -l secret.txt", "chmod go-rw secret.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What does `chmod g+w list.txt` do?",
        options: ["The group can now change the file", "Everyone can now read the file", "The owner cannot change the file any more"], correctIndex: 0,
        explanation: "`g` is the group, `+` gives, and `w` is write.",
      },
      {
        id: "q2", question: "Who is `o` in `chmod o-r list.txt`?",
        options: ["The others, who are not the owner and not in the group", "The owner", "Only you"], correctIndex: 0,
        explanation: "Be careful here: the owner is `u`, for user, and `o` is for others.",
      },
      {
        id: "q3", question: "The lock is `-rw-rw-r--`. What is it after `chmod g-w`?",
        options: ["`-rw-r--r--`", "`-r--rw-r--`", "`-rw-rw----`"], correctIndex: 0,
        explanation: "Only the group loses its `w`. The other parts stay the same.",
      },
    ],
  },
  {
    id: "cas-number",
    title: "Locks by number",
    command: "chmod 644",
    kind: "normal",
    mapPosition: stagePositions["cas-number"],
    storyLine: "These three chests are locked so well that not even their owner can open them. There is a quick way to set a whole lock at once.",
    files, locks,
    learn: {
      lines: [
        "A lock can also be a number. Read is 4, write is 2, and run is 1. Add them together.",
        "So 6 is read and write, because 4 + 2 = 6. 7 is everything, 5 is read and run, and 0 is nothing.",
        "`chmod` takes three numbers: for the owner, the group and the others. `chmod 644 news.txt` makes `-rw-r--r--`.",
        "Three locks are used very often: `644` for normal files, `600` for private files, and `755` for scripts.",
        "Directories have locks too. There, `x` means that you can enter, so `755` is also normal for a directory.",
      ],
      example: { command: "ls -l flag.txt", output: "-rw------- 1 player player     3 Dec 28 09:00 flag.txt", directory: `${root}/tower` },
    },
    practice: {
      startDirectory: `${root}/tower`,
      steps: [
        { instruction: "The lock of `flag.txt` is `600`. Let everyone read it: `chmod 644 flag.txt`.", command: "chmod 644 flag.txt" },
        { instruction: "Now look at every lock here: `ls -l`.", command: "ls -l" },
      ],
    },
    task: {
      startDirectory: `${root}/tower`,
      description: "Set three locks, with numbers:\n1. `diary.txt`: only the owner can read and write.\n2. `news.txt`: the owner can read and write, everyone else can only read.\n3. `music.sh`: the owner can do everything, everyone else can read and run.",
      discovery: "Click, click, click! Three locks, and all of them are right.",
      hints: ["Add the numbers for each person: read is 4, write is 2, run is 1. The three common locks are the ones you need.", "Type `chmod 600 diary.txt`, `chmod 644 news.txt` and `chmod 755 music.sh`."],
      checks: [
        { type: "lock", path: `${root}/tower/diary.txt`, letters: "rw-------" },
        { type: "lock", path: `${root}/tower/news.txt`, letters: "rw-r--r--" },
        { type: "lock", path: `${root}/tower/music.sh`, letters: "rwxr-xr-x" },
      ],
      solution: ["chmod 600 diary.txt", "chmod 644 news.txt", "chmod 755 music.sh"],
    },
    quiz: [
      {
        id: "q1", question: "What does the number 6 mean in a lock?",
        options: ["Read and write", "Read and run", "Everything"], correctIndex: 0,
        explanation: "Read is 4 and write is 2. Together they are 6.",
      },
      {
        id: "q2", question: "Which lock does `chmod 640 list.txt` make?",
        options: ["`-rw-r-----`", "`-rw-rw----`", "`-r--rw----`"], correctIndex: 0,
        explanation: "6 is `rw-` for the owner, 4 is `r--` for the group, and 0 is nothing for the others.",
      },
      {
        id: "q3", question: "Why is `chmod 777` usually a bad idea?",
        options: ["Everyone can change the file", "Nobody can open the file", "The file becomes very big"], correctIndex: 0,
        explanation: "7 means everything, so all people can read, change and run it. Give only what is needed.",
      },
    ],
  },
  {
    id: "cas-owner",
    title: "Who owns it?",
    command: "chown, sudo",
    kind: "normal",
    mapPosition: stagePositions["cas-owner"],
    storyLine: "Rosa is the cook, but she cannot enter her own kitchen. Its lock has the wrong name on it.",
    files, locks,
    learn: {
      lines: [
        "`whoami` prints your user name, and `groups` prints the groups you are in.",
        "`chown rosa cake.txt` makes Rosa the owner of a file. For safety, normal users cannot do this.",
        "Every Linux computer has one user who can do everything. Its name is `root`.",
        "`sudo` runs one command as `root`: `sudo chown rosa cake.txt`. A real computer asks for your password first.",
        "Be careful with `sudo`. `root` can also delete everything, and nobody asks twice. Read your command again before you press Enter.",
      ],
      example: { command: "groups rosa", output: "rosa : rosa cooks", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "First ask who you are: `whoami`.", command: "whoami" },
        { instruction: "Now ask as the administrator: `sudo whoami`.", command: "sudo whoami" },
        { instruction: "Try to give the roses to Iris without `sudo`: `chown iris garden/roses.txt`.", command: "chown iris garden/roses.txt", fails: true },
        { instruction: "That is not allowed. Try it with full power: `sudo chown iris garden/roses.txt`.", command: "sudo chown iris garden/roses.txt" },
      ],
    },
    task: {
      startDirectory: root,
      description: "The directory `kitchen` belongs to `root`. Make `rosa` its owner.",
      discovery: "Rosa opens the door, and a minute later the whole castle smells of cherry cake.",
      hints: ["Which command changes the owner? You need the power of `root` for it.", "Type `sudo chown rosa kitchen`."],
      checks: [{ type: "lock", path: `${root}/kitchen`, owner: "rosa" }],
      solution: ["ls -l", "sudo chown rosa kitchen"],
    },
    quiz: [
      {
        id: "q1", question: "What does `sudo` do?",
        options: ["It runs one command as `root`", "It makes a command faster", "It repeats the last command"], correctIndex: 0,
        explanation: "Only that one command gets full power. After it, you are a normal user again.",
      },
      {
        id: "q2", question: "What does `chown hugo sword.txt` change?",
        options: ["The owner of the file", "The name of the file", "The text in the file"], correctIndex: 0,
        explanation: "`chown` means change owner. `chmod` changes the permissions.",
      },
      {
        id: "q3", question: "A page on the internet tells you to run a `sudo` command that you do not understand. What do you do?",
        options: ["Find out what it does first", "Run it, because `sudo` is safe", "Run it two times"], correctIndex: 0,
        explanation: "With `sudo`, a command can change or delete everything. Run only what you understand.",
      },
    ],
  },
  {
    id: "cas-rooms",
    title: "A key for each room",
    command: "final task",
    kind: "final",
    mapPosition: stagePositions["cas-rooms"],
    storyLine: "Only the great door is left. It will open when every room belongs to the right person.",
    closingLine: "Every key fits, {name}, and every room is safe. But look, the lamps are flickering. Something is wrong at the Power Station.",
    files: {
      ...files,
      [`${root}/rooms/kitchen/soup.txt`]: text("Too much salt. Again."),
      [`${root}/rooms/guardroom/swords.txt`]: text("Six swords, one spoon."),
      [`${root}/open.sh`]: text("#!/bin/bash", "word=open", "echo \"The great door is $word!\""),
    },
    locks: {
      ...locks,
      [`${root}/kitchen`]: "rosa:root rwx------",
      [`${root}/rooms/kitchen`]: "hugo:guards rwxrwxrwx",
      [`${root}/rooms/guardroom`]: "rosa:cooks rwxrwxrwx",
      [`${root}/rooms/kitchen/soup.txt`]: "rosa:cooks rw-r--r--",
      [`${root}/rooms/guardroom/swords.txt`]: "hugo:guards rw-r--r--",
    },
    learn: {
      lines: ["Hugo, the guard, has the kitchen, and Rosa, the cook, has the guardroom. And anybody can walk in!", "Read the locks first, and then repair them."],
      recap: [
        { command: "ls -l", meaning: "show locks, owners and groups" },
        { command: "chmod +x", meaning: "allow a script to run" },
        { command: "chmod go-rw", meaning: "change the lock for some people" },
        { command: "chmod 700", meaning: "set a whole lock: read 4, write 2, run 1" },
        { command: "chown", meaning: "change the owner" },
        { command: "sudo", meaning: "run one command as root" },
      ],
    },
    task: {
      startDirectory: root,
      description: "1. `rooms/kitchen` must belong to `rosa`, and `rooms/guardroom` to `hugo`.\n2. Only the owner of a room can read, write and enter. All the others can do nothing.\n3. Then allow `open.sh` to run, and run it.",
      discovery: "Every key fits. Slowly, the great door opens, and the flags go up!",
      hints: ["You need `sudo` for the owners, and also for the locks of rooms that are not yours. Everything for the owner is 7, and nothing is 0.", "Type `sudo chown rosa rooms/kitchen`, `sudo chown hugo rooms/guardroom`, `sudo chmod 700 rooms/kitchen rooms/guardroom`, `chmod +x open.sh` and `./open.sh`."],
      checks: [
        { type: "lock", path: `${root}/rooms/kitchen`, owner: "rosa", letters: "rwx------" },
        { type: "lock", path: `${root}/rooms/guardroom`, owner: "hugo", letters: "rwx------" },
        { type: "lock", path: `${root}/open.sh`, letters: "??x??????" },
        { type: "output", includes: ["The great door is open!"] },
      ],
      solution: ["ls -l rooms", "sudo chown rosa rooms/kitchen", "sudo chown hugo rooms/guardroom", "sudo chmod 700 rooms/kitchen rooms/guardroom", "chmod +x open.sh", "./open.sh"],
    },
    quiz: [],
  },
];
