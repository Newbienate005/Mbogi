# Google Play data safety answers for Mbogi

These answers match the code as of 23 December 2026 (`server/index.js`, `index.html`, `config.js`) and `privacy.html`. If the app starts collecting something new, update both this file and the privacy policy.

## Data collection and security

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes**. The app talks to `wss://mbogi-production.up.railway.app`, and the site uses HTTPS. |
| Which of the following methods of account creation does your app support? | **My app does not allow users to create an account** |
| Do you provide a way for users to request that their data is deleted? | **Yes**. Link: `https://github.com/Newbienate005/Mbogi/issues/new`, as in the privacy policy. |

## Data types

Leave every type that isn't listed below unticked: location, contacts, photos, financial info, health, messages, audio, files, calendar, web browsing, device or other IDs, and crash logs or diagnostics.

### Personal info → Name
- **Collected:** yes. **Shared:** no.
- **Processed ephemerally:** no. Names stay in the room for 6 hours and in a group's season leaderboard.
- **Required or optional:** **required**. You can't start or join a game without one (`index.html`: "Add your name first.").
- **Purpose:** **App functionality**.

### App activity → Other user-generated content
Suggested questions, and the answers and votes players send during a game.
- **Collected:** yes. **Shared:** no.
- **Processed ephemerally:** no. Suggestions are kept until an admin reviews them.
- **Required or optional:** **optional**. Suggesting a question is up to the player.
- **Purpose:** **App functionality**.

### App activity → App interactions
Likes and flops on questions, which questions a group has played, and a daily count of games started in each mode. None of these are stored with a name.
- **Collected:** yes. **Shared:** no.
- **Processed ephemerally:** no.
- **Required or optional:** **required**. Game starts are counted automatically.
- **Purpose:** **App functionality** and **Analytics**.

## Why some things aren't declared

- **Sharing:** none. Railway hosts the server and only processes data for Mbogi, so it counts as a service provider, not a third party. Players seeing each other's names in a room is a transfer the user starts themselves, which Google exempts from the sharing section.
- **IP addresses:** held in memory for 60 seconds to limit spam, never written to disk, and not one of the form's data types.
- **Everything else on the phone:** your own questions, your name and your settings sit in the phone's local storage, and so do Charades and Pass the Bomb. Data that never leaves the device doesn't count as collected.
- **Public relay (`broker.emqx.io`):** only used when `MBOGI_SERVER` is empty. `config.js` sets it, so the store build never uses the relay.
- **Fonts:** Bungee and Rubik are served from the site itself (`fonts/`), so the app makes no requests to Google Fonts.

## Other Play Console forms

- **Target audience:** pick **18 and over** only. Every room starts on Clean, and the host has to confirm "Everyone here is 18+" before Spicy or Wild can be picked (the server refuses them otherwise; Charades and Pass the Bomb have the same tick box). That is one person's word, not an age check, and Google says to tick an age group only if the app is appropriate for it. To list Mbogi for 13+, take the Spicy and Wild decks out of the store build. Picking under-13 brings in the Families policy.
- **Ads:** no ads.
- **Content rating (IARC):** answer yes to user interaction (players in the same room see each other's names and answers) and yes to crude humour or sexual references: the Spicy and Wild decks contain them.
