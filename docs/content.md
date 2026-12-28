# Shellwood: Modules and Commands

This is the full list of what the game teaches: 8 modules, 57 stages. Each module is one place on the world map. Each stage teaches one idea and uses only commands that were taught earlier.

45 stages are built. The 12 others are marked **New**: 5 in the built places and 7 in the Mines.

| # | Place | Module | Stages | Commands | Status |
|---|---|---|---|---|---|
| 1 | Village | Navigation | 5 | `pwd` `ls` `cd` | **Built** |
| 2 | Workshop | File System | 8 | `mkdir` `touch` `nano` `cp` `mv` `rm` `rmdir` and `*` | **Built**, 1 new stage |
| 3 | Library | Reading and Searching | 8 | `cat` `head` `tail` `less` `grep` `find` `man` `whatis` `apropos` | **Built**, 1 new stage |
| 4 | Factory | Pipes and Text | 9 | `echo` `>` `>>` `<` `\|` `wc` `history` `!!` `sort` `uniq` `cut` | **Built**, 1 new stage |
| 5 | Castle | Permissions | 6 | `ls -l` `chmod` `whoami` `groups` `chown` `sudo` | **Built** |
| 6 | Power Station | Processes | 8 | `ps` `top` `&` `jobs` `fg` `bg` `kill` `env` `export` `alias` `source` | **Built**, 2 new stages |
| 7 | Harbour | Networking | 6 | `hostname` `ip` `ping` `curl` `wget` `ssh` `who` `scp` | **Built**, 2 stages grow |
| 8 | Mines | Storage and Archives | 7 | `df` `du` `free` `gzip` `gunzip` `file` `tar` | **New** |

**Shell support** says whether the simulated shell (`just-bash` 3.6.5) can already run the commands:

- **Ready:** the real command works. Every command in modules 1 to 4 was run and checked, except `man`, which the game adds itself.
- **Simulate:** we must write a small version of the command.

The last stage of each module is a final task. It teaches nothing new, has no practise step and no quiz, and needs several commands together.

---

## 1. Village: Navigation

**Problem:** A letter is lost, and the explorer must learn to find the way around.
**After this module the player can** say where they are, see what is there, and move anywhere.
**Shell support:** Ready

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Where am I? | `pwd` | Directories and paths | Show the full path of an unknown directory |
| 2. Look around | `ls`, `ls -a` | Listing, hidden names, options, `~`, `.` and `..` | Make a hidden map appear |
| 3. Start walking | `cd name`, `cd a/b` | Moving down, joining names with `/` | Go to the market |
| 4. The way back | `cd ..`, `cd ../name`, `cd` | Parent directory, going home | Go from the market to the well |
| 5. The lost letter | Final task | | Find the hidden letter in the village hall |

---

## 2. Workshop: File System

**Problem:** The workshop's files are in the wrong places.
**After this module the player can** create, edit, copy, move, rename and delete files and directories.
**Shell support:** Ready, except `nano`: **Simulate**. It fills the terminal, as `top` does, and the phone gets buttons for its keys.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Build a shelf | `mkdir name`, `mkdir a b`, `mkdir -p a/b/c` | Creating directories, and several levels at once | Make a shelf inside a new directory |
| 2. Blank labels | `touch name`, `touch a b` | Creating empty files. File endings are only part of the name. | Make two label files in one directory |
| 3. Write on the label (**New**) | `nano file`, `Ctrl+O`, `Ctrl+X` | Changing the text in a file. `Ctrl+O` saves, `Ctrl+X` leaves. | Correct a wrong word on a label, and save it |
| 4. Make a copy | `cp file copy`, `cp file directory/`, `cp -r directory copy` | Source first, then destination. Directories need `-r`. | Copy the whole tools directory and keep the original |
| 5. Move and rename | `mv file directory/`, `mv old new` | One command does both jobs | Put a tool in the right place and correct a wrong name |
| 6. Clear the floor | `rm file`, `rmdir directory`, `rm -r directory` | Deleting is permanent: there is no recycle bin | Remove the rubbish and keep the good files |
| 7. Many at once | `*.txt`, `name*` with `ls`, `cp`, `mv`, `rm` | The shell replaces `*` with matching names. Run `ls` with a pattern before `rm`. | Move every plan with one command |
| 8. The tidy workshop | Final task | | Do four jobs that use `mkdir`, `mv`, `cp -r`, `rm -r` and `*` |

The map changes after every stage: shelves appear, labels are added, a cart is packed, tools are hung up, rubbish goes, plans are pinned up, and at the end the lamps, the saw and the gate come to life.

---

## 3. Library: Reading and Searching

**Problem:** Important information is hidden in many books.
**After this module the player can** read files, search inside them, find files by name, and look up help.
**Shell support:** Ready. `man` is added by the game and shows the same text as `--help`. `less`, `whatis` and `apropos`: **Simulate**.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Open a book | `cat file`, `cat a b` | Printing one or more files | Find the librarian's note and read it |
| 2. First and last pages | `head file`, `tail file`, `-n 3` | Reading part of a long file. The default is 10 lines. | Read the last 3 lines of a visitor list |
| 3. A very long book (**New**) | `less file`, `Space`, `/word`, `q` | Reading a long file page by page, searching in it, and leaving | Find the chapter about the lamp in a book of 300 lines |
| 4. Find the words | `grep word file`, `grep -i`, `grep -n` | Searching in a file, ignoring capital letters, line numbers | Find the line about a key in a long list |
| 5. Search every shelf | `grep -r word directory`, `grep -v word file` | Searching a whole directory, and showing lines that do *not* match | Find which book mentions the secret room |
| 6. Find the book | `find . -name "name"`, `find . -name "*.txt"`, `-type f`, `-type d` | Finding files by name. `find` looks at names, `grep` looks at contents. | Find a book on the wrong shelf and move it back |
| 7. Ask for help | `man command`, `command --help`; **new:** `whatis command`, `apropos word` | Looking up an option instead of remembering it, and finding a command when you do not know its name | Look up the option of `grep` that counts lines, and use it |
| 8. The missing page | Final task | | Follow the clues to the missing page and put it back |

The stages tell one mystery: a note leads to a reader, a lost key, a secret room, a diary and a number. The map gets brighter on the way, until the great lamp burns again.

---

## 4. Factory: Pipes and Text

**Problem:** The machines must be connected to sort the goods.
**After this module the player can** save output to files, join small commands to answer a question, and use an earlier command again.
**Shell support:** Ready, except `!!` and `!number`: **Simulate**.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Write the labels | `echo text`, `>`, `>>` | Saving output. `>` replaces the file, `>>` adds to the end. | Write a label, then add a second line |
| 2. Connect the machines | `command \| command` | The output of one command becomes the input of the next | From the last 5 orders, show only the ones for apples |
| 3. Count the goods | `wc file`, `wc -l`, `wc -w` | Counting lines and words | Count the orders for apples |
| 4. Do it again (**New**) | `history`, `history \| grep word`, `!!`, `!number` | The shell remembers your commands, and can run one again | Find the long command that starts the belt in the history, and run it again by its number |
| 5. Put them in order | `sort`, `sort -r`, `sort -n` | Sorting by letter, in reverse, and by number. Without `-n`, 10 comes before 9. | Print the boxes from the heaviest to the lightest |
| 6. Remove the doubles | `sort \| uniq`, `uniq -c` | `uniq` only joins lines that are next to each other, so sort first | Count how many there are of each fruit |
| 7. Take one column | `cut -d , -f 2` | Taking one part of each line | Print only the names of the people who ordered plums |
| 8. Catch the errors | `2> file`; **new:** `command < file` | Normal output and errors are separate. `<` gives a file to a command as its input. | Save the good reports in one file and the errors in another |
| 9. The festival train | Final task | | Find the most ordered fruit with joined commands, and save it in a file |

The Moon festival is close and every machine stands still. Each stage starts one of them, and at the end the train is loaded and the lanterns are lit.

---

## 5. Castle: Permissions

**Problem:** People cannot open the rooms they need.
**After this module the player can** read permissions, change them safely, and explain what `sudo` does.
**Shell support:** Built. The game adds owners, groups and permissions to the shell, and every command obeys them: a closed file cannot be read, a closed directory cannot be entered, only the owner can use `chmod`, and only `root` can use `chown`. `sudo` gives full power to one command and never asks for a password.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Read the lock | `ls -l` | What `-rw-r--r--` means: read, write, run, for the user, the group and others | Find the file that everyone can change, and read the note in it |
| 2. Open the gate | `chmod +x file`, `./file` | Making a script runnable, and running it | Allow the gate script to run, and open the gate |
| 3. Choose who enters | `chmod u+w`, `chmod g-w`, `chmod o-r` | Changing permission for one kind of person | Make a letter private |
| 4. Locks by number | `chmod 644`, `chmod 755`, `chmod 600` | Read is 4, write is 2, run is 1 | Set the correct number on three files |
| 5. Who owns it? | `whoami`, `groups`, `sudo command`, `sudo chown user file` | Users, groups, owners. `sudo` runs one command with full power, so use it with care. | Give the kitchen back to Rosa |
| 6. A key for each room | Final task | | Repair the permissions so that each person can enter only their own room, then open the great door |

The locks of the castle are all wrong. On the map, the bridge comes down, the pigeons return, the chests open, the kitchen lights up, and at the end the flags go up.

---

## 6. Power Station: Processes

**Problem:** Some machines will not stop.
**After this module the player can** see what is running, use the background, stop a program, and keep their own settings.
**Shell support:** Built. The game has its own list of processes, which `ps`, `top`, `jobs`, `kill`, `pgrep`, `pkill` and `killall` read and change. Programs print while they run, `Ctrl+C` stops them, and `Ctrl+Z` pauses them. A user can stop only their own processes, except with `sudo`. Variables, `env`, `export` and `source` already work in the shell. `alias`: **Simulate**.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. What is running? | `ps`, `ps aux` | A process is a running program. Each has a number, the PID. | Find the PID of the water pump, and write it into a file |
| 2. Watch the power | `top`, `q` to leave | Which process uses the most processor time and memory | Write the name of the machine that uses the most processor time |
| 3. Stop it now | `Ctrl+C` | Stopping the program in front of you | Run three tests, find the one that never ends, and stop it |
| 4. Work in the background | `command &`, `jobs`, `Ctrl+Z`, `fg`, `bg` | Running something while you keep working | Run two windmills in the background at the same time |
| 5. Send a stop signal | `kill PID`, `kill -9 PID` | `kill` asks politely. `-9` forces the program to stop, so use it last. | Stop a steam whistle that ignores a polite request |
| 6. What every program knows (**New**) | `echo $HOME`, `echo $PATH`, `env`, `NAME=value`, `export NAME=value` | Variables. A program gets the exported ones when it starts. `PATH` says where the shell looks for commands. | Set the variable that the lamp program reads, and start it |
| 7. Settings that stay (**New**) | `alias name='command'`, `nano ~/.bashrc`, `source ~/.bashrc` | The shell reads `~/.bashrc` each time it starts, so settings there are not lost | Save a short name for a long command, and load it |
| 8. The runaway wheel | Final task | | Stop the right one of two wheels without stopping the lights, then start the generator in the background |

On the map, the control board wakes up, the meter falls to green, the bell stops ringing, the windmills turn, the boiler calms down, and at the end the big hall and the power lines light up.

---

## 7. Harbour: Networking

**Problem:** Ships cannot contact other harbours.
**After this module the player can** check a connection, download a file, and work on another computer.
**Shell support:** Built. The game has its own small network. Every computer in it has an address and its own files, and nothing ever leaves the game. `ping` prints while it runs, and `Ctrl+C` stops it. After `ssh`, the prompt shows the other computer, and the player walks there on the map.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Name and address | `hostname`, `ip addr` | Every computer on a network has a name and an address | Write this harbour's address on the sign |
| 2. Can you hear me? | `ping`, `ping -c 3 name` | Checking whether another computer answers, and reading the packet loss | Find the harbour that does not answer |
| 3. Fetch a message | `curl address`, `curl -o file address`; **new:** `wget address` | Getting something from a server, and saving it. `curl` prints it, `wget` saves it as a file. | Download tomorrow's weather report |
| 4. Visit another harbour | `ssh user@name`, `exit`; **new:** `who` | Working on another computer. The prompt shows which computer you are on, and `who` shows who else is logged in. | Find a code word on the lighthouse computer, and write it into a file at home |
| 5. Send the cargo | `scp file user@name:path`, `scp user@name:file .` | Copying files between computers, in both directions | Send the ship list to the north harbour, and bring its cargo list back |
| 6. Reconnect the harbours | Final task | | Find the silent harbour, read the help page, repair a file on the lighthouse and confirm that the harbour answers |

On the map, the sign shows the address, the tower sends signals, the storm sign becomes a sun, the lighthouse shines, the ship is loaded, and at the end the harbour hall and the other islands light up. A boat then leaves for the Mines.

---

## 8. Mines: Storage and Archives (New)

**Problem:** The mine is full, so nobody can work.
**After this module the player can** see how much disk space and memory is left, find what fills the disk, and pack files into one small archive.
**Shell support:** `gzip`, `gunzip` and `file` are ready. `df`, `du`, `free` and `tar`: **Simulate**. The disk of the mine has a fixed size, so `df` really shows more free space after the player packs or deletes something.

The Mines are a small rocky island, away from the rest of the world. There is no road: a boat goes there from the Harbour. The place opens after the Harbour and is the last one, so Mira says goodbye here.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. How much room is left? | `df`, `df -h` | A disk has a size. `-h` shows sizes that people can read, such as `K`, `M` and `G`. | Write on the board how full the mine is |
| 2. What fills the mine? | `du -sh directory`, `du -sh *`, `du -sh * \| sort -h` | `df` looks at the whole disk, `du` looks at directories | Find the largest tunnel, and remove the rubbish in it |
| 3. Memory is not storage | `free -h` | Memory is for running programs, the disk is for files. What is "available" matters, not what is "free". | Write down how much memory is available, so the drill can start |
| 4. Press the coal | `gzip file`, `gunzip file.gz`, `ls -lh` | Making a file smaller, and getting it back. The original is replaced. | Compress the largest report |
| 5. Open the old chest | `file name`, `tar -tf archive`, `tar -xzf archive` | What a file really is, looking inside an archive, and unpacking it | Find out what a file without an ending is, and unpack the old map from it |
| 6. Pack the cart | `tar -czf archive.tar.gz directory` | Many files become one small file. The new name comes first. | Pack a whole tunnel into one archive, and check what is in it |
| 7. Room to breathe | Final task | | Find the largest tunnel, pack it, check the archive, delete the original, and show that the mine has room again |

On the map, lamps light up deeper in the mine after each stage: the board shows the space, a tunnel is cleared, the drill turns, the coal press works, the old chest opens, the cart is loaded, and at the end the lift runs and the crystals shine.

---

## Small helpers

These do not have their own stage. Mira mentions each one once.

| Helper | What it does | Mentioned in |
|---|---|---|
| `Tab` | Finishes a file or directory name | Workshop, stage 8 |
| Up and Down arrows | Bring back earlier commands | Workshop, stage 8 |
| `clear` or `Ctrl+L` | Clears the terminal | Workshop, stage 8 |
| `cd -` | Goes back to the previous directory | Workshop, stage 8 |

All of them work from the first stage.

## Not taught

- **`vim`**: it is hard for a beginner. `nano` is enough to change a file.
- **`more`**: `less` does the same and more.
- **`locate`**: many systems do not have it at first. `find` always works.
- **`quotacheck`**: a tool for administrators. **`homeusage`**: it exists only at the University of Leicester.
- **`gedit`**: it opens its own window, so it is not a terminal program.
- **Installing software** (`apt`, `dnf`): it differs between Linux systems.
- **Shell scripting, `sed` and `awk`**: these fit a later advanced course.
