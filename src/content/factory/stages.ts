import type { Stage } from "../types.ts";
import { stagePositions } from "./layout.ts";

const root = "/home/player/factory";

const text = (...lines: string[]) => `${lines.join("\n")}\n`;

const files: Record<string, string> = {
  [`${root}/office/orders.txt`]: text(
    "Anna,apples,12", "Tom,pears,9", "Mei,apples,4", "Omar,plums,20", "Lena,cherries,3", "Ravi,pears,7", "Sofia,pears,15",
    "Noor,apples,10", "Jonas,plums,2", "Ida,cherries,6", "Ben,apples,11", "Edda,plums,8", "Tom,pears,5", "Lena,apples,6",
  ),
  [`${root}/office/workers.txt`]: text("Pavel", "Greta", "Yusuf", "Clara", "Milo"),
  [`${root}/labels/pears.txt`]: text("Pears", "Handle with care"),
  [`${root}/boxes/apples-1.box`]: text("Red apples"),
  [`${root}/boxes/apples-2.box`]: text("Green apples"),
  [`${root}/boxes/cherries-1.box`]: text("Dark cherries"),
  [`${root}/boxes/pears-1.box`]: text("Soft pears"),
  [`${root}/boxes/pears-2.box`]: text("Hard pears"),
  [`${root}/boxes/plums-1.box`]: text("Blue plums"),
  [`${root}/scales/shelves.txt`]: text("10 jam", "9 honey", "100 tea", "1 salt"),
  [`${root}/scales/weights.txt`]: text("9 pears", "120 melons", "10 apples", "3 cherries", "25 plums"),
  [`${root}/belt/today.txt`]: text("apples", "apples", "pears", "plums", "apples", "pears", "pears", "cherries", "plums", "apples", "plums", "pears", "cherries", "apples"),
  [`${root}/reports/cutter.txt`]: text("cutter: ready"),
  [`${root}/reports/packer.txt`]: text("packer: ready"),
};

export const factoryStages: Stage[] = [
  {
    id: "fac-echo",
    title: "Write the labels",
    command: "echo, >, >>",
    kind: "normal",
    mapPosition: stagePositions["fac-echo"],
    storyLine: "The Moon festival is in three days, {name}, and every machine in the Factory has stopped. Let's start them, one by one. First, the boxes need labels.",
    files,
    learn: {
      lines: [
        "`echo` prints the text you give it. `echo Hello` prints `Hello`.",
        "Add `>` and a file name, and the text goes into the file instead of the screen: `echo Plums > plums.txt`.",
        "Be careful: `>` replaces everything that was in the file before.",
        "`>>` adds a new line to the end and keeps the rest: `echo Keep dry >> plums.txt`.",
        "`>` and `>>` work with every command that prints something, not only with `echo`.",
      ],
      example: { command: "echo Hello, factory", output: "Hello, factory", directory: `${root}/labels` },
    },
    practice: {
      startDirectory: `${root}/labels`,
      steps: [
        { instruction: "Write a label into a new file: `echo Plums > plums.txt`.", command: "echo Plums > plums.txt" },
        { instruction: "Add a second line with two arrows: `echo Keep dry >> plums.txt`.", command: "echo Keep dry >> plums.txt" },
        { instruction: "Look at the label: `cat plums.txt`.", command: "cat plums.txt" },
      ],
    },
    task: {
      startDirectory: `${root}/labels`,
      description: "Make a label called `apples.txt`. Its first line is `Apples`, and its second line is `Keep cool`.",
      discovery: "A perfect label. The label room can open again.",
      hints: ["Write the first line with `>`. Which arrow adds a line and keeps the first one?", "Type `echo Apples > apples.txt`, then `echo Keep cool >> apples.txt`."],
      checks: [{ type: "file", path: `${root}/labels/apples.txt`, exactly: "Apples\nKeep cool" }],
      solution: ["echo Apples > apples.txt", "echo Keep cool >> apples.txt"],
    },
    quiz: [
      {
        id: "q1", question: "`list.txt` has 5 lines. What is in it after `echo Tea > list.txt`?",
        options: ["Only `Tea`", "The 5 lines and `Tea`", "The same 5 lines"], correctIndex: 0,
        explanation: "`>` replaces the whole file. `>>` would keep the 5 lines.",
      },
      {
        id: "q2", question: "How do you add a line to the end of `list.txt`?",
        options: ["`echo Milk >> list.txt`", "`echo Milk > list.txt`", "`echo Milk list.txt`"], correctIndex: 0,
        explanation: "Two arrows add to the end of the file.",
      },
      {
        id: "q3", question: "What does `ls > names.txt` do?",
        options: ["It saves the list of names in `names.txt`", "It lists `names.txt`", "It moves every file into `names.txt`"], correctIndex: 0,
        explanation: "`>` works with any command. What `ls` would print goes into the file.",
      },
    ],
  },
  {
    id: "fac-pipe",
    title: "Connect the machines",
    command: "|",
    kind: "normal",
    mapPosition: stagePositions["fac-pipe"],
    storyLine: "These two machines are fine, but the pipe between them is gone. Commands can be connected with a pipe too.",
    files,
    learn: {
      lines: [
        "The sign `|` is called a pipe. It sends the output of the command on its left into the command on its right.",
        "`ls boxes | grep pears` works like this: `ls` prints the names, and `grep` keeps only the ones with `pears`.",
        "`grep` needs no file name here, because its text comes through the pipe.",
        "You can connect as many commands as you like: `a | b | c`.",
        "On many keyboards, you type `|` with Shift and the `\\` key.",
      ],
      example: { command: "ls boxes | grep pears", output: "pears-1.box\npears-2.box", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Find the boxes with apples: `ls boxes | grep apples`.", command: "ls boxes | grep apples" },
        { instruction: "Now show only the first 2 boxes: `ls boxes | head -n 2`.", command: "ls boxes | head -n 2" },
      ],
    },
    task: {
      startDirectory: root,
      description: "The newest orders are at the end of `office/orders.txt`. From the last 5 orders, show only the ones for `apples`.",
      discovery: "Two new orders for apples, from Ben and Lena. And listen, the pipe is humming!",
      hints: ["One command prints the last 5 lines, and another keeps the lines with a word. Put a pipe between them.", "Type `tail -n 5 office/orders.txt | grep apples`."],
      checks: [{ type: "output", includes: ["Ben,apples,11", "Lena,apples,6"], excludes: ["Noor", "Ida", "Edda"] }],
      solution: ["tail -n 5 office/orders.txt | grep apples"],
    },
    quiz: [
      {
        id: "q1", question: "What does the pipe do in `cat list.txt | grep tea`?",
        options: ["It gives the output of `cat` to `grep`", "It saves the output in a file called `grep`", "It runs `grep` first"], correctIndex: 0,
        explanation: "The text goes from left to right, from one command to the next.",
      },
      {
        id: "q2", question: "What is the difference between `|` and `>`?",
        options: ["`|` sends text to a command, `>` sends it to a file", "There is no difference", "`|` is only for `grep`"], correctIndex: 0,
        explanation: "After `|` comes a command. After `>` comes a file name.",
      },
      {
        id: "q3", question: "Which command shows the first 3 names in a directory?",
        options: ["`ls | head -n 3`", "`head -n 3 | ls`", "`ls > head -n 3`"], correctIndex: 0,
        explanation: "`ls` makes the names, so it comes first. Then `head` keeps 3 of them.",
      },
    ],
  },
  {
    id: "fac-count",
    title: "Count the goods",
    command: "wc",
    kind: "normal",
    mapPosition: stagePositions["fac-count"],
    storyLine: "The counting machine wants a number before it starts. Counting by hand would take all day.",
    files,
    learn: {
      lines: [
        "`wc` counts what is in a file. It prints the number of lines, words and characters.",
        "Usually you want only one number. `wc -l` counts the lines, and `wc -w` counts the words.",
        "`wc` is very useful at the end of a pipe: `ls boxes | wc -l` counts the boxes, because `ls` sends one name on each line.",
      ],
      example: { command: "wc -l office/orders.txt", output: "14 office/orders.txt", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Count the workers: `wc -l office/workers.txt`.", command: "wc -l office/workers.txt" },
        { instruction: "Now count the boxes: `ls boxes | wc -l`.", command: "ls boxes | wc -l" },
      ],
    },
    task: {
      startDirectory: root,
      description: "How many orders in `office/orders.txt` are for `apples`? Print only the number.",
      discovery: "Five! The counting machine is awake, and there is light in the first windows.",
      hints: ["First keep only the lines with `apples`. Then send them to the command that counts lines.", "Type `grep apples office/orders.txt | wc -l`."],
      checks: [{ type: "output", exactly: "5" }],
      solution: ["grep apples office/orders.txt | wc -l"],
    },
    quiz: [
      {
        id: "q1", question: "What does `wc -l book.txt` count?",
        options: ["Lines", "Letters", "Files"], correctIndex: 0,
        explanation: "`-l` is for lines, and `-w` is for words.",
      },
      {
        id: "q2", question: "How do you count the lines with `tea` in `menu.txt`?",
        options: ["`grep tea menu.txt | wc -l`", "`wc -l tea menu.txt`", "`wc -l menu.txt | grep tea`"], correctIndex: 0,
        explanation: "First `grep` keeps the right lines, then `wc` counts them.",
      },
      {
        id: "q3", question: "What does `ls | wc -l` tell you?",
        options: ["How many names are in this directory", "How long the names are", "How many directories you have"], correctIndex: 0,
        explanation: "Through a pipe, `ls` sends one name on each line, so the number of lines is the number of names.",
      },
    ],
  },
  {
    id: "fac-history",
    title: "Do it again",
    command: "history",
    kind: "normal",
    mapPosition: stagePositions["fac-history"],
    storyLine: "The stamp machine ran all night. Greta started it with one long command, and now Greta is asleep. Nobody else remembers the command, {name}, but the computer does.",
    files: { ...files, [`${root}/stamps/switches.txt`]: text("switch 4: ready", "switch 7: broken", "switch 1: ready", "switch 9: ready", "switch 2: broken", "switch 3: ready", "switch 8: ready") },
    history: [
      "cd factory", "ls", "ls boxes", "cat office/workers.txt", "wc -l office/workers.txt", "ls stamps", "cat stamps/switches.txt", "grep broken stamps/switches.txt",
      "grep broken stamps/switches.txt | wc -l", "man head", "grep -v broken stamps/switches.txt", "grep -v broken stamps/switches.txt | wc -l", "grep -v broken stamps/switches.txt | head -n 3 > stamps/start.txt",
      "cat stamps/start.txt", "ls reports", "cat reports/cutter.txt", "tail -n 3 office/orders.txt", "wc -l office/orders.txt", "echo Good night, machines",
    ],
    learn: {
      lines: [
        "The shell remembers what was typed. `history` prints all these commands, and each one has a number.",
        "The list can be long, so send it through a pipe: `history | grep wc` shows only the commands with `wc`.",
        "`!` and a number runs a command again. `!5` runs number 5. The shell first shows you the whole command.",
        "`!!` runs the last command again. The Up arrow also brings it back, and then you can change it first.",
        "With `!` the command runs at once, so look at the list before you use it.",
      ],
      example: { command: "history | grep reports", output: "   15  ls reports\n   16  cat reports/cutter.txt\n   20  history | grep reports", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Look at all the commands: `history`.", command: "history" },
        { instruction: "Show only those that count something: `history | grep wc`.", command: "history | grep wc" },
        { instruction: "Run number 5 again: `!5`.", command: "!5" },
        { instruction: "And once more, without a number: `!!`.", command: "!!" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Greta's command saved its result in `stamps/start.txt`, but the file is gone now. Find the command in the history, and run it again by its number.",
      discovery: "Switches 4, 1 and 9! The stamp machine wakes up. Sleep well, Greta.",
      hints: ["Send the history to `grep`, and look for the name of the file. Which of the commands writes into it?", "Type `history | grep start.txt`, and then `!13`."],
      checks: [{ type: "file", path: `${root}/stamps/start.txt`, exactly: "switch 4: ready\nswitch 1: ready\nswitch 9: ready" }],
      solution: ["history | grep start.txt", "!13"],
    },
    quiz: [
      {
        id: "q1", question: "What does `history` print?",
        options: ["The commands that were typed before", "The oldest files", "The names of old users"], correctIndex: 0,
        explanation: "Each command has a number, so you can use it again.",
      },
      {
        id: "q2", question: "What does `!!` do?",
        options: ["It runs the last command again", "It runs a command two times", "It deletes the history"], correctIndex: 0,
        explanation: "It is the quickest way to repeat a command.",
      },
      {
        id: "q3", question: "Last week you typed a long command with `sort`. How do you find it?",
        options: ["`history | grep sort`", "`sort history`", "`!sort | history`"], correctIndex: 0,
        explanation: "`history` prints the commands, and `grep` keeps only the lines with `sort`.",
      },
    ],
  },
  {
    id: "fac-sort",
    title: "Put them in order",
    command: "sort",
    kind: "normal",
    mapPosition: stagePositions["fac-sort"],
    storyLine: "Look at this pile! The heavy boxes must go into the train first, and the light ones on top.",
    files,
    learn: {
      lines: [
        "`sort` prints the lines of a file in alphabetical order. The file itself does not change.",
        "`sort -r` prints them in reverse order.",
        "Numbers are a surprise: `sort` compares them letter by letter, so 10 comes before 9, because 1 comes before 9.",
        "`sort -n` understands numbers, and puts 9 before 10.",
        "You can join options. `-r` and `-n` together are `-rn`.",
      ],
      example: { command: "sort office/workers.txt", output: "Clara\nGreta\nMilo\nPavel\nYusuf", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Run `sort scales/shelves.txt` and look at the numbers.", command: "sort scales/shelves.txt" },
        { instruction: "The 9 came last! Now try `sort -n scales/shelves.txt`.", command: "sort -n scales/shelves.txt" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Print `scales/weights.txt` with the heaviest box first and the lightest box last.",
      discovery: "Melons at the bottom, cherries on top. Nobody likes flat cherries.",
      hints: ["These are numbers, and the biggest must come first. You need two options.", "Type `sort -rn scales/weights.txt`."],
      checks: [{ type: "output", exactly: "120 melons\n25 plums\n10 apples\n9 pears\n3 cherries" }],
      solution: ["sort -rn scales/weights.txt"],
    },
    quiz: [
      {
        id: "q1", question: "A file has the lines 2, 10 and 1. What does `sort` print, without options?",
        options: ["1, 10, 2", "1, 2, 10", "10, 2, 1"], correctIndex: 0,
        explanation: "Without `-n`, the lines are compared like words, and 10 starts with 1.",
      },
      {
        id: "q2", question: "What happens to `names.txt` when you run `sort names.txt`?",
        options: ["Nothing, only the printed text is sorted", "Its lines are sorted for ever", "It is deleted"], correctIndex: 0,
        explanation: "`sort` only prints. To keep the result, save it in a new file: `sort names.txt > sorted.txt`.",
      },
      {
        id: "q3", question: "Which command puts the biggest number first?",
        options: ["`sort -rn`", "`sort -n`", "`sort -r -w`"], correctIndex: 0,
        explanation: "`-n` sorts by number, and `-r` turns the order around.",
      },
    ],
  },
  {
    id: "fac-uniq",
    title: "Remove the doubles",
    command: "uniq",
    kind: "normal",
    mapPosition: stagePositions["fac-uniq"],
    storyLine: "The belt wrote down every fruit that passed. How many of each kind were there?",
    files,
    learn: {
      lines: [
        "`uniq` removes a line when it is the same as the line just before it.",
        "It only sees lines that are next to each other, so sort first: `sort belt/today.txt | uniq`.",
        "`uniq -c` also counts. It prints how many times each line was there.",
      ],
      example: { command: "sort belt/today.txt | uniq", output: "apples\ncherries\npears\nplums", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Try it without sorting: `uniq belt/today.txt`. Some fruits still appear many times.", command: "uniq belt/today.txt" },
        { instruction: "Now sort first: `sort belt/today.txt | uniq`.", command: "sort belt/today.txt | uniq" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Count how many there are of each fruit in `belt/today.txt`, with one line of connected commands.",
      discovery: "Five apples, four pears, three plums and two cherries. The belt is moving again!",
      hints: ["Sort the lines first, then use `uniq` with the option that counts.", "Type `sort belt/today.txt | uniq -c`."],
      checks: [{ type: "output", includes: ["5 apples", "2 cherries", "4 pears", "3 plums"] }],
      solution: ["sort belt/today.txt | uniq -c"],
    },
    quiz: [
      {
        id: "q1", question: "Why do we use `sort` before `uniq`?",
        options: ["`uniq` only sees equal lines that are next to each other", "`uniq` is slow", "`uniq` cannot read files"], correctIndex: 0,
        explanation: "Sorting puts equal lines together, so `uniq` can find them.",
      },
      {
        id: "q2", question: "The lines are `tea`, `milk`, `tea`. What does `uniq` print?",
        options: ["`tea`, `milk`, `tea`", "`tea`, `milk`", "`milk`"], correctIndex: 0,
        explanation: "The two `tea` lines are not next to each other, so both stay.",
      },
      {
        id: "q3", question: "What does the 3 mean in `3 plums`, printed by `uniq -c`?",
        options: ["The line `plums` was there 3 times", "`plums` is on line 3", "There are 3 kinds of plums"], correctIndex: 0,
        explanation: "`-c` means count.",
      },
    ],
  },
  {
    id: "fac-cut",
    title: "Take one column",
    command: "cut",
    kind: "normal",
    mapPosition: stagePositions["fac-cut"],
    storyLine: "The cutting machine cuts paper, and today it cuts text. We need the names for some of the boxes.",
    files,
    learn: {
      lines: [
        "Each order has three parts with commas between them: the name, the fruit and the number of boxes.",
        "`cut` takes one part of every line. `-d ,` says that a comma separates the parts, and `-f 2` asks for the second part.",
        "So `cut -d , -f 2 office/orders.txt` prints only the fruits.",
        "You can take more than one part: `-f 1,3` prints the names and the numbers.",
      ],
      example: { command: "head -n 3 office/orders.txt | cut -d , -f 2", output: "apples\npears\napples", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Print every fruit: `cut -d , -f 2 office/orders.txt`.", command: "cut -d , -f 2 office/orders.txt" },
        { instruction: "Now print each fruit once: `cut -d , -f 2 office/orders.txt | sort | uniq`.", command: "cut -d , -f 2 office/orders.txt | sort | uniq" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Who ordered `plums`? Use `office/orders.txt`, and print only the names.",
      discovery: "Omar, Jonas and Edda. Now we can write their names on the plum boxes.",
      hints: ["First keep only the lines with `plums`. The name is the first part of each line.", "Type `grep plums office/orders.txt | cut -d , -f 1`."],
      checks: [{ type: "output", includes: ["Omar", "Jonas", "Edda"], excludes: [",", "plums", "Anna", "Tom"] }],
      solution: ["grep plums office/orders.txt | cut -d , -f 1"],
    },
    quiz: [
      {
        id: "q1", question: "What does `-d ,` tell `cut`?",
        options: ["A comma separates the parts", "Delete every comma", "Print a comma after each line"], correctIndex: 0,
        explanation: "`cut` needs to know where one part ends and the next one begins.",
      },
      {
        id: "q2", question: "A line is `Mei,tea,2`. What does `cut -d , -f 3` print?",
        options: ["`2`", "`tea`", "`Mei`"], correctIndex: 0,
        explanation: "`-f 3` is the third part.",
      },
      {
        id: "q3", question: "In `/home/player/map.txt`, which sign separates the directories? You could give it to `-d`.",
        options: ["`/`", "`,`", "`.`"], correctIndex: 0,
        explanation: "`-d` can be any single character, such as `-d /` or `-d :`.",
      },
    ],
  },
  {
    id: "fac-errors",
    title: "Catch the errors",
    command: "2>, <",
    kind: "normal",
    mapPosition: stagePositions["fac-errors"],
    storyLine: "One of these machines makes a terrible noise. Let's find out which one, and write down what is wrong.",
    files,
    learn: {
      lines: [
        "A command has two outputs: one for normal text, and one for errors. Usually you see both on the screen.",
        "`>` catches only the normal text. An error still appears on the screen.",
        "`2>` catches only the errors: `cat cutter.txt oven.txt 2> errors.txt`. The errors are output number 2.",
        "You can use both together: `command > good.txt 2> errors.txt`.",
        "A third arrow points the other way. `sort < names.txt` gives the file to `sort` as its input.",
      ],
      example: { command: "cat cutter.txt oven.txt 2> errors.txt", output: "cutter: ready", directory: `${root}/reports` },
    },
    practice: {
      startDirectory: `${root}/reports`,
      steps: [
        { instruction: "There is no report from the oven. See what happens: `cat cutter.txt oven.txt`.", command: "cat cutter.txt oven.txt", fails: true },
        { instruction: "Now catch the error: `cat cutter.txt oven.txt 2> errors.txt`.", command: "cat cutter.txt oven.txt 2> errors.txt", fails: true },
        { instruction: "The error is in the file. Look: `cat errors.txt`.", command: "cat errors.txt" },
        { instruction: "Now the third arrow: `wc -l < errors.txt`. `wc` gets only the text, so it prints the number without a name.", command: "wc -l < errors.txt" },
      ],
    },
    task: {
      startDirectory: `${root}/reports`,
      description: "Print the reports `cutter.txt`, `washer.txt` and `packer.txt` with one `cat`. Save the normal text in `good.txt` and the errors in `errors.txt`.",
      discovery: "There is no report from the washer! It was the washer all along. One loose screw, and it runs again.",
      hints: ["Write the `cat` command first. Then add `>` with one file, and `2>` with the other.", "Type `cat cutter.txt washer.txt packer.txt > good.txt 2> errors.txt`."],
      checks: [
        { type: "file", path: `${root}/reports/good.txt`, exactly: "cutter: ready\npacker: ready" },
        { type: "file", path: `${root}/reports/errors.txt`, includes: ["washer.txt: No such file or directory"], excludes: ["ready"] },
      ],
      solution: ["cat cutter.txt washer.txt packer.txt > good.txt 2> errors.txt"],
    },
    quiz: [
      {
        id: "q1", question: "You run `cat a.txt b.txt > all.txt`, but `b.txt` does not exist. Where does the error go?",
        options: ["To the screen", "Into `all.txt`", "Nowhere"], correctIndex: 0,
        explanation: "`>` catches only normal text, so the error still appears on the screen.",
      },
      {
        id: "q2", question: "What does `2>` do?",
        options: ["It saves the errors in a file", "It writes the file two times", "It saves two files"], correctIndex: 0,
        explanation: "Output number 2 is the one for errors.",
      },
      {
        id: "q3", question: "What does `sort < names.txt` do?",
        options: ["It sorts the lines that come from `names.txt`", "It writes the sorted lines into `names.txt`", "It compares two files"], correctIndex: 0,
        explanation: "The arrow points to the command, so the file is the input.",
      },
    ],
  },
  {
    id: "fac-best",
    title: "The festival train",
    command: "final task",
    kind: "final",
    mapPosition: stagePositions["fac-best"],
    storyLine: "All the machines are running! Now the train must leave, but which fruit does it need most?",
    closingLine: "You joined small commands into one big machine, {name}. The next boxes are for the Castle. I hear that nobody there can open the right doors.",
    files: {
      ...files,
      [`${root}/office/festival.txt`]: text(
        "Anna,apples,3", "Omar,cherries,8", "Lena,plums,2", "Tom,cherries,5", "Mei,apples,6", "Sofia,cherries,4", "Ravi,pears,30", "Noor,cherries,9",
        "Ida,apples,2", "Ben,plums,7", "Edda,cherries,1", "Jonas,apples,5", "Clara,cherries,6", "Milo,pears,4", "Greta,plums,3", "Yusuf,apples,8",
      ),
    },
    learn: {
      lines: ["The festival orders are in `office/festival.txt`. Each line has a name, a fruit and a number of boxes.", "Build your line slowly. Add one command, look at the result, and then add the next."],
      recap: [
        { command: "> and >>", meaning: "save to a file, or add to its end" },
        { command: "|", meaning: "send the output to the next command" },
        { command: "history", meaning: "show earlier commands, ! to run one again" },
        { command: "wc", meaning: "count, -l for lines" },
        { command: "sort", meaning: "put lines in order, -n for numbers, -r for reverse" },
        { command: "uniq", meaning: "join equal lines, -c to count them" },
        { command: "cut", meaning: "take one part of each line, -d and -f" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Which fruit is on the most lines of `office/festival.txt`?\n1. Take the second part of each line.\n2. Count each fruit.\n3. Put the biggest number first.\n4. Save only the first line in `best.txt`.",
      discovery: "Cherries, on six orders! Fill the wagons, light the lanterns, and let the train go!",
      hints: ["Connect `cut`, `sort`, `uniq -c`, `sort -rn` and `head`, in this order.", "Type `cut -d , -f 2 office/festival.txt | sort | uniq -c | sort -rn | head -n 1 > best.txt`."],
      checks: [{ type: "file", path: `${root}/best.txt`, includes: ["6 cherries"], excludes: ["apples", "pears", "plums"] }],
      solution: ["cut -d , -f 2 office/festival.txt | sort | uniq -c", "cut -d , -f 2 office/festival.txt | sort | uniq -c | sort -rn | head -n 1 > best.txt"],
    },
    quiz: [],
  },
];
