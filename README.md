# Mbogi 🇰🇪

Party games for the mbogi: Kenyan campus edition.

## Own game server (Railway)

`server/index.js` is a small WebSocket server. When it's switched on, it replaces the public relay:

- The Mole never receives the secret word, and other players never learn who the Mole is.
- In Who Said That?, nobody learns who wrote an answer until it is revealed, not even in the data the server sends. Only the writer's phone is told the answer is theirs.
- In Cap It!, each player only receives their own hand.
- Answers go to the host only, and anyone who isn't in the game sees nothing secret.
- Only the host can change the game. Handover and takeover still work.

**Deploy on Railway**
1. On railway.com, create a **New Project → Deploy from GitHub repo → Newbienate005/Mbogi**. Railway finds `package.json` and runs `npm start`.
2. Open the service, go to **Settings → Networking → Generate Domain**, and copy the domain (e.g. `mbogi-production.up.railway.app`).
3. Check that `https://<domain>/health` says "Mbogi game server is up".
4. In `config.js`, set `window.MBOGI_SERVER = 'wss://<domain>';`, then commit. GitHub Pages redeploys the site.

Leave `MBOGI_SERVER` empty to go back to the free public relay. On Railway's Free plan the server sleeps when idle, so the first person into a room waits a few seconds while it wakes up.

## How it fits together

- `index.html`: the game on each phone. `tv.html` is the big-screen view, and `charades.html`, `bomb.html` and `local.html` are the one-phone games.
- `engine.js`: the game rules, in one place. The game server runs every room with it. If `config.js` has no server, the host's phone runs it instead and the game uses the free public relay.
- `modes.js`, `questions.js`, `meme.js`: the modes and question banks.
- `server/index.js`: the game server (Railway). It runs the rooms, sends each player only what they're allowed to see, and passes hosting on if the host disappears. It also saves question ratings, crew season leaderboards, which questions each crew has played, and daily counts of rooms, players and games, in `DATA_DIR`.

**Server settings (Railway variables)**

- `DATA_DIR`: where to save data. Point it at a Railway volume, e.g. `/data`, so the data survives restarts.
- `ADMIN_KEY`: a secret that unlocks `admin.html` and the admin endpoints (`/feedback`, `/stats`, `/suggestions`, `/bot`, `/backup`).
- `STATS_TZ` (optional): the time zone the player counter's days run on. Defaults to `Africa/Nairobi`.

**Tests**

Run `npm install` once, then `npm test`. It starts a local game server and plays full games with simulated phones in every mode, over both the server and the public relay. GitHub runs the same tests on every push (`.github/workflows/test.yml`).

## Using the app

- **Install it**: open the site in Chrome on Android and tap **Install the Mbogi app** on the home screen, or tap Share → **Add to Home Screen** on iPhone. It gets an icon and opens full screen. Charades and Pass the Bomb then work fully offline.
- **Joining**: friends scan the QR code in the lobby, tap the WhatsApp link, or type the 4-letter code.
- **Screen stays on** during games, so the host's phone doesn't lock and freeze everyone.
- **Your own questions**: in the lobby, open *Your own questions* for the selected mode. You can mix them in with the built-in questions or play only yours. They're saved on the host's phone.
- **Season leaderboard**: set a *Crew name* in the lobby. Every finished game adds points (3 for 1st, 2 for 2nd, 1 for 3rd), and the standings show on the awards screen.
- **TV mode**: open `tv.html` on a laptop or smart TV and enter the room code. It shows the questions, results and awards big, with who's still answering along the bottom.
- **Rate questions**: tap *Good one* or *Flop* under any question.
- **Bored mid-game?** The host taps **Switch game** at the bottom of any screen and picks another mode. Everyone stays in the room and the new game starts straight away. **Back to lobby** is there too.
- **Host left?** The host can hand over hosting in the lobby. If the host goes quiet for about 35 seconds, everyone else sees a **Take over hosting** button, and the game carries on from where it stopped.
- The green or red dot in the header shows whether your phone is connected.
- After an update, close and reopen the app to get the newest version. Developers: bump `VERSION` in `sw.js` when files change.

## 1. Mbogi party games (online multiplayer)

`index.html`: everyone plays at the same time, each on their own phone. The modes:

| Mode | How it plays | Awards |
|---|---|---|
| **Most Likely To** | Vote which friend fits each line | Titles won by each person, ranked |
| **Mbogi Awards** | Each round is an award: 20 good ones (*First Millionaire*, *Plot Owner*, *Rescue Squad*) and 20 roasts (*Niko Njiani*, *Fuliza Royalty*, *Ghost Mode*). Everyone votes for the friend who deserves it, and you can't vote for yourself (the server refuses it too). Good awards and roasts take turns, and the host can switch roasts off. The reveal shows the winner and vote counts only, never who voted for whom; a tie shares the award. Needs 4 players, because with 3 the counts give the votes away | *Golden Child wa Mbogi* (most good awards) and *Problem Child wa Mbogi* (most roasts) |
| **Would You Rather** | Pick one of two Kenyan dilemmas | *Mbogi mind* (always with the crowd) and *Lone wolf* |
| **Never Have I Ever** | Answer "I have" or "Never". Names are revealed | *Has done it all* and *Certified innocent (allegedly)* |
| **Hot Takes** | Agree or disagree with Kenyan hot takes | *Mbogi mind* and *Lone wolf* |
| **Rate It** | Score things from 1 to 5 | *Hardest to impress* and *Easiest to please* |
| **Kenya Trivia Rush** | Kahoot-style. Everyone answers the same multiple-choice question against a 10–30 s timer. Right answers score 500–1,000 points, faster scores more. Live leaderboard, and it moves on automatically. 139 questions, including 24 on what Sheng words mean | *Trivia champion* |
| **Holier than Thou** | Bible trivia on the Trivia Rush engine: 147 Normal and 124 Hard questions across the Old and New Testament, with a Normal / Hard / Mixed difficulty picker, timer, faster right answers score more | *Holier than thou* (last place: *Back to Sunday school*) |
| **Truth or Dare** | Players take turns in the hot seat and pick truth (1 point) or dare (2 points), with no more than 2 truths in a row. Everyone else votes on whether it counts. Chicken out and you get a random forfeit. Clean 60+60, Spicy 50+50, Wild 50+50 | *Fearless* (most chickens: *Kuku wa mbogi*) |
| **Who Said That?** | An icebreaker. Everyone types a short answer to a prompt about themselves (first phone, childhood nickname, go-to karaoke song). The answers then come up one at a time with no names, and everyone except the writer guesses who wrote it. 1 point for a right guess; the writer gets 1 point for each person they fool. Needs 3 players. The award goes to whoever *reads the room* best. |
| **Mbogi Mole** *(hidden from the menus for now; set `MODES.mole.hidden` to `false` in `modes.js` to bring it back)* | Everyone gets the same secret word except one random Mole. You tap to see your secret (hidden by default, so neighbours can't peek). Each player types a one-word clue; clues show up together once all are in (1–3 rounds). Then everyone votes on who the Mole is. If the Mole is caught, they get one guess at the word to steal the win. 3+ players, 285 words (Clean 165, Spicy 60, Wild 60) | *Top detective* and *Got away as the Mole* |
| **Bei Gani?** | Guess what everyday Kenyan things cost: unga, fare, a goat, a bundle, a passport. Everyone types a price in shillings. Spot on (within 5%) scores 1,000, and points drop the further off you are, down to 0 at three times too high or too low. The closest guess each round gets a 200-point *Bei poa* bonus. Each answer shows where the price came from and when. 32 prices in `prices.js` | *Bei Master* (last place: *Hajawahi enda sokoni*) |
| **Cap It!** | Kenyan *What Do You Meme*. A random player becomes the judge, and can hand judging to someone else (or a random player) at any point. The host can change the judge too. Every round, the judge reveals a situation, everyone else gets a fresh random hand of 7 captions and plays their funniest, and the judge picks the winner. The next round starts automatically 3 seconds later. 3+ players | *Cap Lord* and *Needs more data bundles* |

**Heat level**: the host picks **Clean**, **Spicy 18+** (flirty questions about dating, exes and hookups) or **Wild 18+** (frank questions about sex). Spicy and Wild are only for groups where everyone is 18 or older: the first time a host picks one in a room, they have to confirm "Everyone here is 18+", and the game server refuses both decks until they do. A new host has to confirm again. Sharing the awards is switched off for Wild games.

1. The host taps **Create room** and shares the 4-letter code or the WhatsApp link.
2. The host picks a mode and a number of questions, then starts.
3. Everyone answers in secret. Results appear on every phone once all answers are in, or when the host taps **Reveal now**.
4. At the end you get the **Mbogi awards**, which you can share:
   - **Share as image**: a 1080×1350 card for WhatsApp status or Instagram stories (it downloads instead on browsers that can't share files)
   - **WhatsApp**: a text summary with a link
   - **Copy link**: opens a read-only awards page for anyone, no game needed

Live at **https://newbienate005.github.io/Mbogi/**

How it works: the host's phone runs the game. Messages pass through the free public MQTT relay `broker.emqx.io`, using the bundled `mqtt.min.js` (mqtt.js 5.10.1). Only first names and answers are sent, and the relay is public. The host should keep the page open. If the host refreshes, the game picks up where it left off.

**Cap It! cards:** `meme.js` has 303 situation cards and 352 caption cards in Kenyan Gen Z and millennial slang across the three heat levels. Spicy and Wild games also mix in the Clean captions.

**Bei Gani? prices:** `prices.js` has one line per item: what it is, the price in shillings, and where the price comes from. Prices change, so update the number and the source note now and then (the KNBS monthly inflation release and EPRA's fuel review on the 14th are good places to check). Players can add their own in *Your own questions* as `Thing | Price`.

**Questions:** there are 1,600+ in `questions.js`, with at least 100 for every mode at every heat level. Each round picks new ones at random. The host's phone remembers which questions have been played and avoids them until the list runs out. To add your own, add lines to the matching list in `questions.js` (`qs` = Clean, `spicy` = Spicy 18+, `wild` = Wild 18+).

## 2. Charades (one phone)

`charades.html`: Heads Up-style charades. Hold the phone on your forehead while friends act out or describe the word. **Tilt down** (screen to the floor) for correct, **tilt up** (screen to the sky) to pass. If tilting doesn't work, tap the right side for correct and the left side to pass.

There are 9 categories with 1007 words, each one to three words long: Kenyan Food, Sheng & Slang, Places in Kenya, Kenyan Life: Act It, Campus Life, Kenyan Stars, Animals & Safari, Spicy 18+ and Wild 18+. Rounds last 45, 60, 90 or 120 seconds. Words don't repeat until a category runs low. On iPhone, allow "Motion & Orientation" when asked.

## 3. Pass the Bomb (one phone)

`bomb.html`: a Kenyan hot-potato game. A ticking bomb with a hidden fuse gives prompts like "Name a Kenyan county". Shout an answer, tap **Pass**, and hand the phone on. The ticking speeds up, and whoever holds it when it explodes loses the round. Fuse length is Short, Normal, Long or a Custom time.

- Fuse lengths: Short 10–25 s, Normal 20–45 s, Long 35–70 s
- **Letter twist**: adds a starting letter ("a Kenyan food starting with M")
- New prompt on every pass, or one prompt per round
- 680 prompts: Clean (359), Spicy 18+ (181), Wild 18+ (140), with lots of Sheng ones
- Optional player names to track strikes

## 4. Who's Most Likely To…? (one phone)

`local.html`: a pass-the-phone version for when you're all in one room. It works offline, and votes never leave the device.

## 5. Google Forms games (`google-forms/`)

These are Apps Script files. Each one builds a Google Form for you automatically.

| File | Game |
|---|---|
| `who_is_most_likely.gs` | Anonymous "who is most likely to" voting. Edit `FRIENDS` first. |
| `how_well_do_you_know_nathan_campus.gs` | "How well do you know me", campus edition. Set your real answers. |
| `how_well_do_you_know_nathan.gs` | "How well do you know me", general edition. |
| `kenyan_quiz_form.gs` | "How Kenyan are you?" trivia. Works as is. |

**To run one:**
1. Go to script.google.com and click **New project**.
2. Paste the file in, then edit the top section.
3. Click **Save**, then **Run**, then approve the permissions.
4. Copy the share link from the **Execution log**.


## Installing on iPhone

iPhones never show an install prompt for websites, so the home screen shows an **Install on iPhone** button that walks people through Share → Add to Home Screen. It detects Safari, Chrome/Edge and Firefox, and tells people stuck in Instagram, TikTok or Facebook's built-in browser to open the page in Safari first. Send friends `https://newbienate005.github.io/Mbogi/#install` to open the steps straight away.

## Player counter

The server counts, per day: rooms opened, players joining a room (a phone in two rooms counts twice), different phones, and games started per game. A phone reconnecting to the same room doesn't count again. Only numbers are kept: no names or IP addresses. To tell phones apart within a day, the server keeps a one-way hash of each phone's random game id, salted with a value it throws away when the day ends.

Read the counts on `admin.html` (the **Players** section, 7, 14 or 30 days), or as JSON at `GET /stats?key=ADMIN_KEY&days=30` (up to 400 days). The counts live in the data file, so they survive redeploys as long as `DATA_DIR` is on a Railway volume.

## Restarts and redeploys

The server saves every live room to `DATA_DIR/mbogi-rooms.json` a few seconds after each change and again when Railway stops it. On startup it restores rooms touched in the last 6 hours. Phones see "The game server is updating. Your game is saved" and reconnect on their own, back on the same question with the votes already cast.

## Backups

Railway volume backups need the paid Pro plan, so the server makes its own: one copy of the data file per day in `/data/backups` (newest 14 kept). For a copy off the server, open `https://mbogi-production.up.railway.app/backup?key=ADMIN_KEY` now and then and keep the downloaded file.

Season tables treat names that differ only by capitals or spacing as one player.
