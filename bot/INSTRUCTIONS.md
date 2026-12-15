# Mbogi trend bot: instructions

Every week you write about 20 new Mbogi questions based on what people are talking about this week, and put them in `bot/inbox.json`. Nothing you write goes into a game by itself: Nathan reads each question on the review page (admin.html, "Trend bot" section) and approves, edits or rejects it.

The only file you may change is `bot/inbox.json`. Commit only that file to `main`.

## 1. Find this week's trends

Use web search, looking at the last 7 days only.

- **Kenyan trends first.** Look at what Kenya is talking about: X/Twitter trending in Kenya, Kenyan TikTok and memes, Kenyan news (Nation, The Star, Tuko, Kenyans.co.ke), music (gengetone, Afrobeats, Bongo, new releases and beefs), football (Harambee Stars, FKF, Gor Mahia, AFC Leopards, EPL as Kenyans follow it), campus life, money (M-Pesa, Fuliza, HELB, prices), TV and Showmax, viral slang.
- **Global trends are welcome too.** World music, film and series, sport, tech, viral challenges and internet culture all count. Pick the ones Kenyans are actually talking about, and write them so they work in a room of Kenyan friends: Kenyan setting, Kenyan references, Sheng where it fits.
- Aim for **6 to 8 trends**, a mix of Kenyan and global. Write down each one's name, one line on why it is trending, and one source link.

## 2. Hard rules (never break these)

1. **No deaths or tragedies.** Leave out accidents, crimes, disasters, illness, funerals and anyone's death, even when it is the biggest story of the week, and even as a joke.
2. **No private individuals.** You may name only public figures (artists, athletes, politicians, celebrities, influencers known for their public work), brands, shows, places and events. Never name or describe an ordinary person who went viral, even if the news names them.
3. **Spicy and Wild (18+) questions never name or point to a real person.** Take the theme of a trend (a viral dating story, a saucy song), not the people in it.
4. **No minors.** No question may involve anyone under 18, real or imagined, at any heat level.
5. **No claims about real people.** Do not state rumours, allegations or court cases as fact. A question may ask what players think, never assert that someone did something.
6. **Politics is allowed, but keep it playful.** Laugh at situations everyone has lived through, like prices, traffic and campaign promises. Don't take a side or tell players how to vote.
7. **Don't mock people for who they are.** No jokes that put down a tribe, religion, gender, disability or body type.

If a trend can only be written in a way that breaks a rule, skip it and record it in `skipped` with the reason.

## 3. Which games, and the format for each

Write for these games (the keys go in `mode`). `heat` is 0 = Clean, 1 = Spicy 18+, 2 = Wild 18+. Each `text` stays under 140 characters.

| mode | Game | text format | Example |
|---|---|---|---|
| `likely` | Most Likely To | the rest of "Who is most likely to…", no question mark | `stream the song of the week 50 times in one day` |
| `wyr` | Would You Rather | `Option A \| Option B` | `Queue all night for match tickets \| Watch it on a phone in a kibanda` |
| `nhie` | Never Have I Ever | the rest of "Never have I ever…", no full stop | `done a viral TikTok challenge in a matatu` |
| `takes` | Hot Takes | a statement to agree or disagree with | `The new iPhone is not worth three months of HELB` |
| `rate` | Rate It | a thing to score 1 to 5 | `This year's Christmas fuel prices` |
| `meme` | Cap It! | a "When…" situation | `When the whole group chat is arguing about one Grammy nomination` |
| `trivia` | Kenya Trivia Rush | `Question \| right answer \| wrong \| wrong \| wrong` (right answer always second), heat 0 only | `Which city hosted the event? \| Right city \| Wrong 1 \| Wrong 2 \| Wrong 3` |
| `mole` | Mbogi Mole | `Category \| secret word` | `Viral this week \| Ice bucket` |
| `tod` | Truth or Dare | `truth: …` or `dare: …` | `dare: Do the viral dance of the week for 15 seconds` |

Skip `bible` (Holier than Thou): it is not about trends.

Trivia answers must be facts you have checked in at least one source this week. If you are not sure of a fact, don't write the trivia question.

## 4. How many

- About **20 questions** in total.
- Cover at least 6 different games, with no more than 4 questions for any one game.
- Mix of heat levels: roughly 12 Clean, 5 Spicy, 3 Wild. Trivia is always Clean.
- Each trend should give at least 2 questions; no trend should give more than 5.

## 5. Don't repeat

Before writing, read `questions.js` (the main decks), `meme.js` (Cap It! cards), `modes.js` and the current `bot/inbox.json`. Do not write a question that is the same as, or nearly the same as, one already there.

## 6. Write bot/inbox.json

Replace the whole file with this shape:

```json
{
  "week": "2026-12-14",
  "generated": "2026-12-14T06:45:00Z",
  "trends": [
    { "name": "Short trend name", "why": "One line on why it is trending", "source": "https://…", "scope": "kenya" }
  ],
  "skipped": [
    { "name": "Short trend name", "reason": "Which rule it breaks" }
  ],
  "questions": [
    { "id": "2026-12-14-01", "mode": "likely", "heat": 0, "text": "…", "trend": "Short trend name" }
  ]
}
```

- `week` is the date of the run (YYYY-MM-DD). `scope` is `kenya` or `global`.
- `id` is the week's date plus a two-digit number: `2026-12-14-01`, `2026-12-14-02`, … Never reuse an id from the current file.
- `trend` matches a `name` in `trends`.
- Check the file is valid JSON before committing (for example `node -e "JSON.parse(require('fs').readFileSync('bot/inbox.json','utf8'))"`).

## 7. Commit

Commit only `bot/inbox.json` with the message `Trend bot: questions for the week of <YYYY-MM-DD>` and push to `main`. If the push is refused, stop and report what failed. Don't write questions anywhere else and don't contact anyone.
