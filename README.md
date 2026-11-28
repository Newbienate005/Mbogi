# Mbogi 🇰🇪

Party games for the mbogi: Kenyan campus edition.

## Own game server (Railway)

`server/index.js` is a small WebSocket server. When it's switched on, it replaces the public relay:

- The Mole never receives the secret word, and other players never learn who the Mole is.
- In Cap It!, each player only receives their own hand.
- Answers go to the host only, and anyone who isn't in the game sees nothing secret.
- Only the host can change the game. Handover and takeover still work.

**Deploy on Railway**
1. On railway.com, create a **New Project → Deploy from GitHub repo → Newbienate005/Mbogi**. Railway finds `package.json` and runs `npm start`.
2. Open the service, go to **Settings → Networking → Generate Domain**, and copy the domain (e.g. `mbogi-production.up.railway.app`).
3. Check that `https://<domain>/health` says "Mbogi game server is up".
4. In `config.js`, set `window.MBOGI_SERVER = 'wss://<domain>';`, then commit. GitHub Pages redeploys the site.

Leave `MBOGI_SERVER` empty to go back to the free public relay. On Railway's Free plan the server sleeps when idle, so the first person into a room waits a few seconds while it wakes up.

## Using the app

- **Install it**: open the site in Chrome on Android and tap **Install the Mbogi app** on the home screen, or tap Share → **Add to Home Screen** on iPhone. It gets an icon and opens full screen. Charades and Pass the Bomb then work fully offline.
- **Joining**: friends scan the QR code in the lobby, tap the WhatsApp link, or type the 4-letter code.
- **Screen stays on** during games, so the host's phone doesn't lock and freeze everyone.
- **Bored mid-game?** The host taps **Switch game** at the bottom of any screen and picks another mode. Everyone stays in the room and the new game starts straight away. **Back to lobby** is there too.
- **Host left?** The host can hand over hosting in the lobby. If the host goes quiet for about 35 seconds, everyone else sees a **Take over hosting** button, and the game carries on from where it stopped.
- The green or red dot in the header shows whether your phone is connected.
- After an update, close and reopen the app to get the newest version. Developers: bump `VERSION` in `sw.js` when files change.

## 1. Mbogi party games (online multiplayer)

`index.html`: everyone plays at the same time, each on their own phone. There are eight modes:

| Mode | How it plays | Awards |
|---|---|---|
| **Most Likely To** | Vote which friend fits each line | Titles won by each person, ranked |
| **Would You Rather** | Pick one of two Kenyan dilemmas | *Mbogi mind* (always with the crowd) and *Lone wolf* |
| **Never Have I Ever** | Answer "I have" or "Never". Names are revealed | *Has done it all* and *Certified innocent (allegedly)* |
| **Hot Takes** | Agree or disagree with Kenyan hot takes | *Mbogi mind* and *Lone wolf* |
| **Rate It** | Score things from 1 to 5 | *Hardest to impress* and *Easiest to please* |
| **Kenya Trivia Rush** | Kahoot-style. Everyone answers the same multiple-choice question against a 10–30 s timer. Right answers score 500–1,000 points, faster scores more. Live leaderboard, and it moves on automatically. 117 questions | *Trivia champion* |
| **Mbogi Mole** | Everyone sees the secret word except one random Mole. Each player types a clue (1–3 clue rounds), then everyone votes on who the Mole is. If the Mole is caught, they get one guess at the word to steal the win. 3+ players, 623 words | *Top detective* and *Got away as the Mole* |
| **Cap It!** | Kenyan *What Do You Meme*. A random player becomes the judge for the whole session. Every round, the judge reveals a situation, everyone else gets a fresh random hand of 7 captions and plays their funniest, and the judge picks the winner. The next round starts automatically 3 seconds later. 3+ players | *Cap Lord* and *Needs more data bundles* |

**Heat level**: the host picks **Clean**, **Spicy 18+** (flirty questions about dating, exes and hookups) or **Wild 18+** (frank questions about sex). Spicy and Wild are only for groups where everyone is 18 or older. Sharing the awards is switched off for Wild games.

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

**Questions:** there are 1,534 in `questions.js`, with at least 100 for every mode at every heat level. Each round picks new ones at random. The host's phone remembers which questions have been played and avoids them until the list runs out. To add your own, add lines to the matching list in `questions.js` (`qs` = Clean, `spicy` = Spicy 18+, `wild` = Wild 18+).

## 2. Charades (one phone)

`charades.html`: Heads Up-style charades. Hold the phone on your forehead while friends act out or describe the word. **Tilt down** (screen to the floor) for correct, **tilt up** (screen to the sky) to pass. If tilting doesn't work, tap the right side for correct and the left side to pass.

There are 9 categories with 938 words: Kenyan Food, Sheng & Slang, Places in Kenya, Kenyan Life: Act It, Campus Life, Kenyan Stars, Animals & Safari, Spicy 18+ and Wild 18+. Rounds last 45, 60, 90 or 120 seconds. Words don't repeat until a category runs low. On iPhone, allow "Motion & Orientation" when asked.

## 3. Pass the Bomb (one phone)

`bomb.html`: a Kenyan hot-potato game. A ticking bomb with a hidden fuse gives prompts like "Name a Kenyan county". Shout an answer, tap **Pass**, and hand the phone on. The ticking speeds up, and whoever holds it when it explodes takes a strike.

- Fuse lengths: Short 10–25 s, Normal 20–45 s, Long 35–70 s
- **Letter twist**: adds a starting letter ("a Kenyan food starting with M")
- New prompt on every pass, or one prompt per round
- 310 prompts: Clean (110), Spicy 18+ (100), Wild 18+ (100)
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
