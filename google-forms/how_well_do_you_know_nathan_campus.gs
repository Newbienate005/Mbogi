/**
 * "How Well Do You Know Nathan? — CAMPUS EDITION" — Google Forms quiz builder
 *
 * STEP 1: Edit the CONFIG below.
 *   - Change every `answer` to YOUR real answer (must match a choice exactly).
 *   - Lines marked  // ✏️ SET ME  are guesses — change them.
 *   - Swap in inside jokes, lecturer nicknames, hostel names, etc.
 *
 * STEP 2: Build the form.
 *   1. Go to https://script.google.com → New project.
 *   2. Delete the placeholder code, paste this whole file in.
 *   3. Save, then Run "createCampusQuiz".
 *   4. Approve the Google permissions (Advanced → Go to project, if warned).
 *   5. Open the Execution log → share the link with the comrades.
 */

var YOUR_NAME = 'Nathan';

var QUESTIONS = [
  { q: 'Which campus does ' + YOUR_NAME + ' call home?',
    choices: ['UoN', 'JKUAT', 'SEKU', 'Kenyatta University', 'Moi University'],
    answer: 'SEKU' },

  { q: 'What course is ' + YOUR_NAME + ' doing?',
    choices: ['Bachelor of Education', 'Information Technology', 'Actuarial Science', 'Agriculture', 'Commerce'],
    answer: 'Information Technology' },

  { q: 'The day HELB lands, ' + YOUR_NAME + ' first…',
    choices: ['Pays fees / rent like an adult', 'Buys a new phone or gadget', 'Takes the mbogi out', 'Sends some home', 'HELB? Ni nini?'],
    answer: 'Pays fees / rent like an adult' },                      // ✏️ SET ME

  { q: 'Where would you find ' + YOUR_NAME + ' at 8 a.m. on a class day?',
    choices: ['Front row, notebook open', 'Back row, half asleep', 'Still in bed', 'Mess queue', 'Working on a laptop somewhere'],
    answer: 'Working on a laptop somewhere' },                      // ✏️ SET ME

  { q: ' ' + YOUR_NAME + '\'s CAT strategy is…',
    choices: ['Reads from week 1', 'Night-before reading with strong chai', 'Group discussion the morning of', 'Pure faith and prayer', 'Asks the class rep for "materials"'],
    answer: 'Night-before reading with strong chai' },              // ✏️ SET ME

  { q: 'Hostel life or living out?',
    choices: ['Hostel — I love the noise', 'Bedsitter off-campus', 'Sharing a room with a comrade', 'Commutes from home'],
    answer: 'Bedsitter off-campus' },                               // ✏️ SET ME

  { q: 'Go-to comrade meal when money is low?',
    choices: ['Smocha', 'Indomie + egg', 'Githeri', 'Ugali mayai', 'Chips funga'],
    answer: 'Indomie + egg' },                                       // ✏️ SET ME

  { q: 'At a campus party, ' + YOUR_NAME + ' is…',
    choices: ['On the aux cord', 'In the corner on his phone', 'Dancing the whole night', 'Not there — sleeping', 'The one taking photos'],
    answer: 'On the aux cord' },                                     // ✏️ SET ME

  { q: 'Which campus role fits ' + YOUR_NAME + ' best?',
    choices: ['Student leader / club lead', 'Class rep', 'The guy who fixes everyone\'s laptop', 'Campus comedian', 'Chief "comrade power" activist'],
    answer: 'Student leader / club lead' },

  { q: 'Most likely to get a "supp" in…',
    choices: ['Never — he\'s too sharp', 'A maths / stats unit', 'A common unit nobody attends', 'A unit with a strict lecturer', 'Only if WiFi fails during the exam'],
    answer: 'A common unit nobody attends' },                       // ✏️ SET ME

  { q: 'Group assignment: ' + YOUR_NAME + ' is the one who…',
    choices: ['Does the whole thing', 'Does the slides / formatting', 'Presents', 'Disappears until submission day', 'Creates the WhatsApp group then goes silent'],
    answer: 'Does the slides / formatting' },                       // ✏️ SET ME

  { q: 'After graduation (Oct 2027), ' + YOUR_NAME + ' plans to…',
    choices: ['Work in tech / cloud', 'Start a company', 'Do a Masters', 'Move abroad', 'Rest for a full year'],
    answer: 'Work in tech / cloud' }                                 // ✏️ SET ME
];

function createCampusQuiz() {
  var form = FormApp.create('🎓 How Well Do You Know ' + YOUR_NAME + '? — Campus Edition');
  form.setIsQuiz(true);
  form.setDescription(
    'Comrades, this is your CAT. ' + QUESTIONS.length + ' questions, 1 mark each. ' +
    'No discussion, no "materials". Lowest score gets a supp — and buys smocha for everyone.'
  );
  form.setShuffleQuestions(true);
  form.setProgressBar(true);
  form.setConfirmationMessage('Paper submitted! Tap "View score" to see if you passed or got a supp 📚');

  form.addTextItem().setTitle('Your name').setRequired(true);
  form.addTextItem().setTitle('Your course / year (optional)');

  QUESTIONS.forEach(function (item, n) {
    if (item.choices.indexOf(item.answer) === -1) {
      throw new Error('Question ' + (n + 1) + ': answer "' + item.answer +
        '" does not exactly match any choice. Fix the spelling in CONFIG.');
    }
    var mc = form.addMultipleChoiceItem();
    mc.setTitle(item.q.trim())
      .setChoices(item.choices.map(function (c) { return mc.createChoice(c, c === item.answer); }))
      .setPoints(1)
      .setRequired(true)
      .setFeedbackForCorrect(FormApp.createFeedback().setText('Correct! Uko na A 🔥').build())
      .setFeedbackForIncorrect(FormApp.createFeedback().setText('Supp! 😂 Answer: ' + item.answer).build());
  });

  var sheet = SpreadsheetApp.create('Campus Edition — ' + YOUR_NAME + ' Quiz Results');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  Logger.log('SHARE this link with comrades: ' + form.getPublishedUrl());
  Logger.log('EDIT the form here: ' + form.getEditUrl());
  Logger.log('RESULTS sheet (sort by Score): ' + sheet.getUrl());
}
