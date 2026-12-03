# Roots of Rome

A multiplayer Latin root word adventure for 7th grade. Each student gets a random role in ancient Rome (senator, merchant, legionary, priest, scribe, engineer, baker or charioteer). Someone has stopped the city's water. Students explore Rome, use Latin roots to make the right choices, collect tesserae and clues, and track down the water thief. Every right answer in the class fills a shared **Class Aqueduct** meter.

- **Student page:** `https://YOUR-APP.onrender.com/`
- **Teacher dashboard:** `https://YOUR-APP.onrender.com/teacher`

## What's in it

- 26 Latin roots: aqua, aud, civ, cred, dict, duc/duct, fac/fact, ject, jud/jus, man/manu, mar, mit/miss, mort, ped, pop/pub, port, rupt, scrib/script, spect, struct, temp, terr, tract, ven/vent, vid/vis, voc/vok
- 43 story challenges: 8 role openings, 8 places around Rome (Forum, Senate House, Trajan's Market, Colosseum, Baths of Trajan, Temple of Saturn, Harbor at Ostia, Library), and a finale at the aqueduct source. Each place ends with a real history fact.
- **Word Forge** mini-game: build words from prefix, root and suffix tiles (34 words).
- **Final Exam:** 10 questions at the end, made from the roots the student has seen.
- **Codex:** a notebook of every root the student has discovered. Hints show other words with the same root.

## Teacher dashboard

- Make a 4-letter code for each class period and put the join screen on the projector.
- See each student's role, location, accuracy, exam score and the roots they need to review, live.
- See a chart of the roots the whole class is missing.
- Pause everyone, send everyone to the Final Exam, lock joining, turn the student leaderboard on or off, and choose how many places students must visit before the finale (fewer places means a shorter game).
- Download results as a CSV file that opens in Excel or Google Sheets.
- Students who refresh, or switch to another computer and type the same name, pick up where they left off.

## Put it online with Render

These steps are the same as for the Mesopotamia game.

1. Create a new GitHub repository, for example `roots-of-rome`, and upload everything in this folder: `server.js`, `package.json`, `render.yaml`, `README.md` and the `public` folder.
2. In Render, choose **New → Web Service** and connect the repository.
   - Build command: `npm install`
   - Start command: `node server.js`
   - Instance type: Free works.
3. Optional: under **Environment**, add `TEACHER_PASSWORD`. If you set it, only people who know the password can create class codes.
4. When it's live, open `/teacher` on your Render address to make your first class code.

The game uses no npm packages, so there is nothing to install or update.

**Adding it to the Mesopotamia repo instead:** put this folder inside that repo, for example as `roots-of-rome/`. Then create a second Render web service from the same repo and set its **Root Directory** to `roots-of-rome`. Each game keeps its own address.

## About Render's free plan

A free Render server goes to sleep after about 15 minutes without visitors. The first visit after that can take up to a minute to load, so open the student page a few minutes before class.

When it sleeps, the server forgets its data. The game rebuilds itself from the browsers: each student's progress is saved on their computer, and your dashboard holds the class key. Everything comes back as soon as students and your dashboard reconnect. Two things reset: the Rome News feed, and your settings (such as the number of places). As a backup, download the CSV at the end of each period.

## Changing the words or story

Everything students read is at the top of `public/index.html`, in the `ROOTS`, `ROLES`, `LOCS`, `FINALE` and `FORGE` sections. In each challenge, the **first** answer is the correct one, because the game shuffles the answers on screen. A word wrapped in `*stars*` gets highlighted. After you edit the file, upload it to GitHub again and Render redeploys automatically.

## Practice mode

If `index.html` is opened without the server, for example as a plain file, the game runs in practice mode: it's fully playable, but no results are sent to a teacher.
