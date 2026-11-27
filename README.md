# Mbogi 🇰🇪

Party games for the mbogi: Kenyan campus edition.

## 1. Who's Most Likely To…? (web game)

`index.html` is a pass-the-phone voting game. It's a single file with no install.

- Add your friends' names (3 or more).
- Pick 8, 12, 16 or all 26 questions.
- Each person votes in secret, then you reveal the results one question at a time and finish with the **Mbogi awards**.
- **Group mode:** everyone shouts the answer and one person taps it.

Votes stay on the device and are never sent anywhere.

To play, open `index.html` in any browser, or turn on GitHub Pages (Settings → Pages → Deploy from branch → `main` / root) and use the link it gives you.

## 2. Google Forms games (`google-forms/`)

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
