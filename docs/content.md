# Shellwood: Modules and Commands

This is the full list of what the game teaches: 7 modules, 45 stages. Each module is one place on the world map. Each stage teaches one idea and uses only commands that were taught earlier.

| # | Place | Module | Stages | Commands | Status |
|---|---|---|---|---|---|
| 1 | Village | Navigation | 5 | `pwd` `ls` `cd` | **Built** |
| 2 | Workshop | File System | 7 | `mkdir` `touch` `cp` `mv` `rm` `rmdir` and `*` | **Built** |
| 3 | Library | Reading and Searching | 7 | `cat` `head` `tail` `grep` `find` `man` | **Built** |
| 4 | Factory | Pipes and Text | 8 | `echo` `>` `>>` `\|` `wc` `sort` `uniq` `cut` | **Built** |
| 5 | Castle | Permissions | 6 | `ls -l` `chmod` `whoami` `groups` `chown` `sudo` | **Built** |
| 6 | Power Station | Processes | 6 | `ps` `top` `&` `jobs` `fg` `bg` `kill` | **Built** |
| 7 | Harbour | Networking | 6 | `hostname` `ip` `ping` `curl` `ssh` `scp` | **Built** |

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
**After this module the player can** create, copy, move, rename and delete files and directories.
**Shell support:** Ready

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Build a shelf | `mkdir name`, `mkdir a b`, `mkdir -p a/b/c` | Creating directories, and several levels at once | Make a shelf inside a new directory |
| 2. Blank labels | `touch name`, `touch a b` | Creating empty files. File endings are only part of the name. | Make two label files in one directory |
| 3. Make a copy | `cp file copy`, `cp file directory/`, `cp -r directory copy` | Source first, then destination. Directories need `-r`. | Copy the whole tools directory and keep the original |
| 4. Move and rename | `mv file directory/`, `mv old new` | One command does both jobs | Put a tool in the right place and correct a wrong name |
| 5. Clear the floor | `rm file`, `rmdir directory`, `rm -r directory` | Deleting is permanent: there is no recycle bin | Remove the rubbish and keep the good files |
| 6. Many at once | `*.txt`, `name*` with `ls`, `cp`, `mv`, `rm` | The shell replaces `*` with matching names. Run `ls` with a pattern before `rm`. | Move every plan with one command |
| 7. The tidy workshop | Final task | | Do four jobs that use `mkdir`, `mv`, `cp -r`, `rm -r` and `*` |

The map changes after every stage: shelves appear, labels are added, a cart is packed, tools are hung up, rubbish goes, plans are pinned up, and at the end the lamps, the saw and the gate come to life.

---

## 3. Library: Reading and Searching

**Problem:** Important information is hidden in many books.
**After this module the player can** read files, search inside them, find files by name, and look up help.
**Shell support:** Ready. `man` is added by the game and shows the same text as `--help`.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Open a book | `cat file`, `cat a b` | Printing one or more files | Find the librarian's note and read it |
| 2. First and last pages | `head file`, `tail file`, `-n 3` | Reading part of a long file. The default is 10 lines. | Read the last 3 lines of a visitor list |
| 3. Find the words | `grep word file`, `grep -i`, `grep -n` | Searching in a file, ignoring capital letters, line numbers | Find the line about a key in a long list |
| 4. Search every shelf | `grep -r word directory`, `grep -v word file` | Searching a whole directory, and showing lines that do *not* match | Find which book mentions the secret room |
| 5. Find the book | `find . -name "name"`, `find . -name "*.txt"`, `-type f`, `-type d` | Finding files by name. `find` looks at names, `grep` looks at contents. | Find a book on the wrong shelf and move it back |
| 6. Ask for help | `man command`, `command --help` | Looking up an option instead of remembering it | Look up the option of `grep` that counts lines, and use it |
| 7. The missing page | Final task | | Follow the clues to the missing page and put it back |

The stages tell one mystery: a note leads to a reader, a lost key, a secret room, a diary and a number. The map gets brighter on the way, until the great lamp burns again.

---

## 4. Factory: Pipes and Text

**Problem:** The machines must be connected to sort the goods.
**After this module the player can** save output to files and join small commands to answer a question.
**Shell support:** Ready

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. Write the labels | `echo text`, `>`, `>>` | Saving output. `>` replaces the file, `>>` adds to the end. | Write a label, then add a second line |
| 2. Connect the machines | `command \| command` | The output of one command becomes the input of the next | From the last 5 orders, show only the ones for apples |
| 3. Count the goods | `wc file`, `wc -l`, `wc -w` | Counting lines and words | Count the orders for apples |
| 4. Put them in order | `sort`, `sort -r`, `sort -n` | Sorting by letter, in reverse, and by number. Without `-n`, 10 comes before 9. | Print the boxes from the heaviest to the lightest |
| 5. Remove the doubles | `sort \| uniq`, `uniq -c` | `uniq` only joins lines that are next to each other, so sort first | Count how many there are of each fruit |
| 6. Take one column | `cut -d , -f 2` | Taking one part of each line | Print only the names of the people who ordered plums |
| 7. Catch the errors | `2> file` | Normal output and errors are separate | Save the good reports in one file and the errors in another |
| 8. The festival train | Final task | | Find the most ordered fruit with joined commands, and save it in a file |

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
**After this module the player can** see what is running, use the background, and stop a program.
**Shell support:** Built. The game has its own list of processes, which `ps`, `top`, `jobs`, `kill`, `pgrep`, `pkill` and `killall` read and change. Programs print while they run, `Ctrl+C` stops them, and `Ctrl+Z` pauses them. A user can stop only their own processes, except with `sudo`.

| Stage | Commands | What the player learns | Task |
|---|---|---|---|
| 1. What is running? | `ps`, `ps aux` | A process is a running program. Each has a number, the PID. | Find the PID of the water pump, and write it into a file |
| 2. Watch the power | `top`, `q` to leave | Which process uses the most processor time and memory | Write the name of the machine that uses the most processor time |
| 3. Stop it now | `Ctrl+C` | Stopping the program in front of you | Run three tests, find the one that never ends, and stop it |
| 4. Work in the background | `command &`, `jobs`, `Ctrl+Z`, `fg`, `bg` | Running something while you keep working | Run two windmills in the background at the same time |
| 5. Send a stop signal | `kill PID`, `kill -9 PID` | `kill` asks politely. `-9` forces the program to stop, so use it last. | Stop a steam whistle that ignores a polite request |
| 6. The runaway wheel | Final task | | Stop the right one of two wheels without stopping the lights, then start the generator in the background |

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
| 3. Fetch a message | `curl address`, `curl -o file address` | Getting something from a server, and saving it | Download tomorrow's weather report |
| 4. Visit another harbour | `ssh user@name`, `exit` | Working on another computer. The prompt shows which computer you are on. | Find a code word on the lighthouse computer, and write it into a file at home |
| 5. Send the cargo | `scp file user@name:path`, `scp user@name:file .` | Copying files between computers, in both directions | Send the ship list to the north harbour, and bring its cargo list back |
| 6. Reconnect the harbours | Final task | | Find the silent harbour, read the help page, repair a file on the lighthouse and confirm that the harbour answers |

On the map, the sign shows the address, the tower sends signals, the storm sign becomes a sun, the lighthouse shines, the ship is loaded, and at the end the harbour hall and the other islands light up. Then Mira says goodbye on the world map.

---

## Small helpers

These do not have their own stage. Mira mentions each one once.

| Helper | What it does | Mentioned in |
|---|---|---|
| `Tab` | Finishes a file or directory name | Workshop, stage 7 |
| Up and Down arrows | Bring back earlier commands | Workshop, stage 7 |
| `clear` or `Ctrl+L` | Clears the terminal | Workshop, stage 7 |
| `cd -` | Goes back to the previous directory | Workshop, stage 7 |
| `history` | Lists earlier commands. The game adds it. | Library, stage 6 |

All of them work from the first stage.

## Not taught

- **Text editors** (`nano`, `vim`): the terminal cannot edit text on the full screen. `top` is the only program that fills it.
- **Installing software** (`apt`, `dnf`): it differs between Linux systems.
- **Shell scripting, `sed` and `awk`**: these fit a later advanced course.
