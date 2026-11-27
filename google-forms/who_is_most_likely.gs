/**
 * "Who Is Most Likely To…?" — Kenyan campus edition, Google Forms voting game
 *
 * STEP 1: Put your friends' names in FRIENDS below (as many as you want).
 *         Add, delete or edit any questions in QUESTIONS.
 *
 * STEP 2: Build the form.
 *   1. Go to https://script.google.com → New project.
 *   2. Delete the placeholder code, paste this whole file in.
 *   3. Save, then Run "createMostLikelyGame".
 *   4. Approve the Google permissions (Advanced → Go to project, if warned).
 *   5. Open the Execution log → drop the SHARE link in the group chat.
 *
 * HOW THE REVEAL WORKS:
 *   Voting is anonymous. After submitting, everyone taps "See previous responses"
 *   to see the vote charts for each question. Or open the form's Responses tab
 *   on a call / at the hangout and reveal them one by one.
 */

var FRIENDS = ['Nathan', 'Friend 2', 'Friend 3', 'Friend 4', 'Friend 5', 'Friend 6'];  // ✏️ EDIT

var QUESTIONS = [
  // Campus life
  'Who is most likely to get a supp and still act like nothing happened?',
  'Who is most likely to finish their whole HELB in one week?',
  'Who is most likely to sleep through a CAT?',
  'Who is most likely to become class rep and then disappear?',
  'Who is most likely to create the group-assignment WhatsApp group and do nothing?',
  'Who is most likely to graduate with First Class Honours?',
  'Who is most likely to still be in campus in 2032?',

  // Money & hustle
  'Who is most likely to become a millionaire first?',
  'Who is most likely to borrow 200 bob and never pay back?',
  'Who is most likely to start a side hustle every month?',
  'Who is most likely to be found on Fuliza by the 10th?',

  // Social & love
  'Who is most likely to be in a situationship right now?',
  'Who is most likely to get married first?',
  'Who is most likely to reply "seen" and never text back?',
  'Who is most likely to go viral on TikTok?',
  'Who is most likely to cry at a wedding?',

  // Pure chaos
  'Who is most likely to fight a matatu tout over 20 bob change?',
  'Who is most likely to survive alone in the wild?',
  'Who is most likely to say "niko njiani" while still in bed?',
  'Who is most likely to become a pastor or politician?',
  'Who is most likely to move abroad and come back with an accent?',
  'Who is most likely to finish a whole kilo of nyama choma alone?'
];

function createMostLikelyGame() {
  var form = FormApp.create('😂 Who Is Most Likely To…? — Mbogi Edition');
  form.setDescription(
    'Anonymous voting — be honest, nobody will know it was you 👀\n' +
    'Pick ONE friend per question. Yes, you can vote for yourself.\n' +
    'Results revealed after everyone votes.'
  );
  form.setCollectEmail(false);
  form.setProgressBar(true);
  form.setShuffleQuestions(true);
  form.setPublishingSummary(true);   // lets voters see the vote charts after submitting
  form.setConfirmationMessage('Votes in! Tap "See previous responses" to see who the mbogi picked 😂');

  QUESTIONS.forEach(function (q) {
    form.addMultipleChoiceItem()
      .setTitle(q)
      .setChoiceValues(FRIENDS)
      .setRequired(true);
  });

  form.addParagraphTextItem()
    .setTitle('Bonus: Drop one anonymous roast or compliment for anyone 🔥 (optional)');

  var sheet = SpreadsheetApp.create('Who Is Most Likely To — Votes');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  Logger.log('SHARE this link with friends: ' + form.getPublishedUrl());
  Logger.log('EDIT / see results (Responses tab): ' + form.getEditUrl());
  Logger.log('Raw votes sheet: ' + sheet.getUrl());
}
