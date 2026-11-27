/**
 * "How Well Do You Know Nathan?" — Kenyan edition, Google Forms quiz builder
 *
 * STEP 1: Edit the CONFIG below.
 *   - For every question, change `answer` to YOUR real answer.
 *     It must match one of the choices exactly (same spelling).
 *   - Questions marked  // ✏️ SET ME  are guesses — you MUST change them.
 *   - Feel free to change choices, delete questions, or add your own.
 *
 * STEP 2: Build the form.
 *   1. Go to https://script.google.com → New project.
 *   2. Delete the placeholder code, paste this whole file in.
 *   3. Save, then Run "createKnowMeQuiz".
 *   4. Approve the Google permissions (Advanced → Go to project, if warned).
 *   5. Open the Execution log → copy the SHARE link to your friends' group chat.
 */

var YOUR_NAME = 'Nathan';

var QUESTIONS = [
  { q: 'What is ' + YOUR_NAME + '\'s go-to food?',
    choices: ['Ugali na sukuma', 'Chapati na beans', 'Pilau', 'Nyama choma', 'Smocha'],
    answer: 'Chapati na beans' },                                   // ✏️ SET ME

  { q: 'Chai or coffee?',
    choices: ['Chai ya maziwa, always', 'Coffee, I\'m a corporate guy now', 'Both', 'Neither — just water'],
    answer: 'Chai ya maziwa, always' },                              // ✏️ SET ME

  { q: 'Which Kenyan artist is ' + YOUR_NAME + ' most likely blasting right now?',
    choices: ['Sauti Sol / Bien', 'Nyashinski', 'Wakadinali', 'Bensoul', 'Gengetone mix'],
    answer: 'Nyashinski' },                                          // ✏️ SET ME

  { q: 'Gor Mahia or AFC Leopards?',
    choices: ['Gor Mahia — K\'Ogalo!', 'AFC Leopards — Ingwe!', 'Neither, I watch EPL', 'What is football?'],
    answer: 'Neither, I watch EPL' },                                // ✏️ SET ME

  { q: 'If ' + YOUR_NAME + ' got KSh 1 million tomorrow, what would he do first?',
    choices: ['Buy a new laptop / gadgets', 'Invest it (MMF, shares)', 'Plot ushago', 'Take the mbogi to Diani', 'Start a business'],
    answer: 'Invest it (MMF, shares)' },                             // ✏️ SET ME

  { q: 'Which Sheng word does ' + YOUR_NAME + ' say the most?',
    choices: ['Sasa', 'Niaje', 'Form ni gani?', 'Wueh', 'Si ni poa'],
    answer: 'Wueh' },                                                // ✏️ SET ME

  { q: 'Dream weekend getaway?',
    choices: ['Diani / Watamu', 'Naivasha', 'Maasai Mara', 'Nanyuki', 'Stay home and sleep'],
    answer: 'Diani / Watamu' },                                      // ✏️ SET ME

  { q: 'What would ' + YOUR_NAME + ' most likely be late for?',
    choices: ['Class', 'Work', 'A date', 'Church', 'He\'s never late (lies)'],
    answer: 'Class' },                                               // ✏️ SET ME

  { q: 'Which university does ' + YOUR_NAME + ' attend?',
    choices: ['UoN', 'JKUAT', 'South Eastern Kenya University (SEKU)', 'Kenyatta University', 'Strathmore'],
    answer: 'South Eastern Kenya University (SEKU)' },

  { q: 'What does ' + YOUR_NAME + ' study?',
    choices: ['Medicine', 'Law', 'Information Technology', 'Business', 'Engineering'],
    answer: 'Information Technology' },

  { q: 'Biggest pet peeve?',
    choices: ['Slow WiFi', 'People who don\'t reply texts', 'Matatu touts', 'Loud chewing', 'Being woken up'],
    answer: 'Slow WiFi' },                                           // ✏️ SET ME

  { q: 'Pick ' + YOUR_NAME + '\'s matatu energy:',
    choices: ['Front seat, quiet, earphones in', 'Back seat, loud music, full vibe', 'Window seat, sleeping', 'Prefers Uber/boda, no mats'],
    answer: 'Front seat, quiet, earphones in' }                      // ✏️ SET ME
];

function createKnowMeQuiz() {
  var form = FormApp.create('🇰🇪 How Well Do You Know ' + YOUR_NAME + '?');
  form.setIsQuiz(true);
  form.setDescription(
    'Unajua ' + YOUR_NAME + ' kweli? ' + QUESTIONS.length + ' questions, 1 point each. ' +
    'Lowest score buys the next round. No asking ' + YOUR_NAME + ' for answers!'
  );
  form.setShuffleQuestions(true);
  form.setProgressBar(true);
  form.setConfirmationMessage('Done! Tap "View score" — then check the group chat leaderboard 👀');

  form.addTextItem().setTitle('Your name').setRequired(true);

  QUESTIONS.forEach(function (item, n) {
    if (item.choices.indexOf(item.answer) === -1) {
      throw new Error('Question ' + (n + 1) + ': answer "' + item.answer +
        '" does not exactly match any choice. Fix the spelling in CONFIG.');
    }
    var mc = form.addMultipleChoiceItem();
    mc.setTitle(item.q)
      .setChoices(item.choices.map(function (c) { return mc.createChoice(c, c === item.answer); }))
      .setPoints(1)
      .setRequired(true)
      .setFeedbackForCorrect(FormApp.createFeedback().setText('Sawa! Unamjua 🔥').build())
      .setFeedbackForIncorrect(FormApp.createFeedback().setText('Aii, wewe humjui 😂 Answer: ' + item.answer).build());
  });

  var sheet = SpreadsheetApp.create('How Well Do You Know ' + YOUR_NAME + ' — Leaderboard');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  Logger.log('SHARE this link with friends: ' + form.getPublishedUrl());
  Logger.log('EDIT the form here: ' + form.getEditUrl());
  Logger.log('LEADERBOARD sheet (sort by Score): ' + sheet.getUrl());
}
