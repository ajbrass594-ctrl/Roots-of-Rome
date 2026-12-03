# Roots of Rome

A multiplayer, first-person 3D Latin root word adventure for 7th grade. Each student gets a random role in ancient Rome: senator, merchant, legionary, priest, scribe, engineer, baker or charioteer. Someone has stopped the city's water. Students walk through a 3D Rome, talk to people who need help, use Latin roots to make the right choices, collect tesserae and clues, and track down the water thief.

Classmates appear in the world as they walk around. Every right answer in the class fills a shared **Class Aqueduct**. As it fills, water returns to the Forum fountain, the bath pool and the city water tower.

- **Student page:** `https://YOUR-APP.onrender.com/`
- **Teacher dashboard:** `https://YOUR-APP.onrender.com/teacher`
- **Classic (2D) mode for slow computers:** `https://YOUR-APP.onrender.com/classic`. Progress carries over between the two modes.

## What's in it

- **A 3D city:** the Forum, Senate House, Temple of Saturn, Temple of Vesta, Arch of Titus, Trajan's Market, the Library and Trajan's Column, the Colosseum, the Baths of Trajan, the Circus Maximus, the Subura apartment blocks, a house on the Palatine, the harbor with ships, the city gate, and the aqueduct running out to the hills.
- **26 Latin roots** in 43 story challenges, each with a real history fact.
- **Word Forge:** a mini-game where students build words from prefix, root and suffix pieces.
- **Final Exam:** 10 questions at the end.
- **Codex:** a notebook of every root the student has found.

## Controls (students)

`W A S D` or arrow keys to walk, the mouse to look, `Shift` to run, `E` or click to talk, `M` for the map, `C` for the Codex, `R` to go back to the starting point, and `Esc` to free the mouse. On touch screens, students drag the joystick to walk and drag the screen to look.

## Graphics settings

The ⚙️ button has three levels: **Pretty**, **Balanced** and **Fast**. The game picks one based on the computer. If the game runs slowly, it drops to a lower level by itself. On very old computers, use Classic mode.

All graphics are generated in code, and everything the game needs is in this folder. Nothing loads from outside sites, so school web filters only need to allow your Render address.

## Teacher dashboard

- Make a 4-letter code for each class period and put the join screen on the projector.
- See each student's role, location, accuracy, exam score and the roots they need to review, live.
- See a chart of the roots the whole class is missing.
- Pause everyone, send everyone to the Final Exam, lock joining, turn the leaderboard on or off, and choose how many places students must visit before the finale (fewer places means a shorter game).
- Download results as a CSV file that opens in Excel or Google Sheets.

## Put it online with Render

These steps are the same as for the Mesopotamia game.

1. Create a new GitHub repository, for example `roots-of-rome`, and upload everything in this folder. Keep the folders as they are: `public/js`, `public/vendor`, and so on.
2. In Render, choose **New → Web Service** and connect the repository.
   - Build command: `npm install`
   - Start command: `node server.js`
   - Instance type: Free works.
3. Optional: under **Environment**, add `TEACHER_PASSWORD` so only people who know it can create class codes.
4. When it's live, open `/teacher` on your Render address to make your first class code.

**Uploading on GitHub's website:** dragging the `public` folder into the upload box keeps its subfolders. Afterward, check that the repo has `public/js/world.js` and `public/vendor/three.module.min.js`.

## About Render's free plan

A free Render server goes to sleep after about 15 minutes without visitors, and the first visit after that can take up to a minute. Open the student page a few minutes before class.

When the server sleeps, it forgets its data. The game rebuilds itself from the students' browsers and your dashboard as they reconnect. Download the CSV at the end of each period as a backup.

## Changing the words or story

All the story text is in `public/js/content.js` (`ROOTS`, `ROLES`, `LOCS`, `FINALE`, `FORGE`). In each challenge, the **first** answer is the correct one, because the game shuffles the answers on screen. Characters' names and where they stand are at the top of `public/js/game3d.js`.

## Practice mode

If the game is opened without the server, it runs in practice mode: it's fully playable, but no results are sent to a teacher.

## Credits

3D engine: [three.js](https://threejs.org) (MIT license, included in `public/vendor`).
