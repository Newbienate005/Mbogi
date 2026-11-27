# Mbogi 🇰🇪

Party games for the mbogi: Kenyan campus edition.

## 1. Who's Most Likely To…? (online multiplayer)

`index.html`: everyone plays at the same time, each on their own phone.

1. The host enters their name, taps **Create room**, and shares the 4-letter code or the WhatsApp link.
2. Friends open the link, or enter the code, and join.
3. The host picks 8, 12, 16 or all 26 questions and starts.
4. Everyone votes in secret. Results appear on every phone once all votes are in, or when the host taps **Reveal now**.
5. The game ends with the **Mbogi awards**.

Live at **https://newbienate005.github.io/Mbogi/** once GitHub Pages is on (Settings → Pages → Deploy from branch → `main` / root).

How it works: the host's phone runs the game. Messages pass through the free public MQTT relay `broker.emqx.io`, using the bundled `mqtt.min.js` (mqtt.js 5.10.1). Only first names and votes are sent, and the relay is public, so don't type anything private. The host should keep the page open. If the host refreshes, the game picks up where it left off.

## 2. Who's Most Likely To…? (one phone)

`local.html`: a pass-the-phone version for when you're all in one room. It works offline, and votes never leave the device.

## 3. Google Forms games (`google-forms/`)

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
