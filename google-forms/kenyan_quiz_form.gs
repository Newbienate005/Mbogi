/**
 * "How Kenyan Are You?" — Google Forms quiz builder
 *
 * HOW TO USE (laptop browser works best):
 * 1. Go to https://script.google.com and click "New project".
 * 2. Delete the placeholder code, paste this whole file in.
 * 3. Click Save (disk icon), then click Run (make sure "createKenyanQuiz" is selected).
 * 4. Approve the Google permissions pop-up (Advanced > Go to project if it warns you).
 * 5. Open "Execution log" — copy the SHARE link and send it to your friends.
 */

function createKenyanQuiz() {
  var form = FormApp.create('🇰🇪 How Kenyan Are You? The Ultimate Quiz');
  form.setIsQuiz(true);
  form.setDescription(
    'Sheng, history, food, sports and places. 15 questions, 1 point each. ' +
    'No Googling — we trust you (kidogo). Highest score wins bragging rights!'
  );
  form.setShuffleQuestions(true);
  form.setProgressBar(true);
  form.setConfirmationMessage('Umejaribu! Click "View score" to see how Kenyan you really are.');

  form.addTextItem()
    .setTitle('Your name / nickname')
    .setRequired(true);

  var questions = [
    // [question, [choices], indexOfCorrectChoice, explanation]
    ['In Sheng, "Niaje" means…', ['Goodbye', 'What\'s up / Hi', 'Thank you', 'Hurry up'], 1,
     '"Niaje" is the classic Sheng greeting.'],
    ['In Sheng, "doh" refers to…', ['Food', 'Money', 'A car', 'Trouble'], 1,
     '"Doh" = money. Hakuna doh, hakuna party.'],
    ['Your "mbogi" is your…', ['Landlord', 'Crew / squad', 'Phone', 'Vegetables'], 1,
     'Mbogi = your group of friends.'],
    ['"Pole pole" means…', ['Quickly', 'Slowly', 'Sorry sorry', 'Hello'], 1,
     'Pole pole ndio mwendo — slowly is the way.'],
    ['In what year did Kenya gain independence?', ['1957', '1960', '1963', '1965'], 2,
     'Kenya became independent on 12 December 1963.'],
    ['Who was Kenya\'s first president?', ['Daniel arap Moi', 'Jomo Kenyatta', 'Mwai Kibaki', 'Tom Mboya'], 1,
     'Jomo Kenyatta led Kenya after independence.'],
    ['Madaraka Day is celebrated on…', ['1 June', '20 October', '12 December', '1 May'], 0,
     '1 June marks self-rule in 1963.'],
    ['What is the national motto on Kenya\'s coat of arms?', ['Uhuru', 'Harambee', 'Jambo', 'Umoja'], 1,
     'Harambee — "let us all pull together".'],
    ['Ugali is mainly made from…', ['Cassava flour', 'Wheat flour', 'Maize flour', 'Rice flour'], 2,
     'Sima/ugali is maize flour and water — the national plate.'],
    ['Mursik (fermented milk) is a traditional drink of which community?', ['Kalenjin', 'Luo', 'Kikuyu', 'Mijikenda'], 0,
     'Mursik is a Kalenjin staple — runners\' fuel!'],
    ['Which Kenyan became the first person to run a marathon distance in under 2 hours?',
     ['Paul Tergat', 'Eliud Kipchoge', 'Kelvin Kiptum', 'Wilson Kipsang'], 1,
     'Eliud Kipchoge ran 1:59:40 in Vienna in 2019.'],
    ['What is the highest mountain in Kenya?', ['Mt. Elgon', 'Mt. Longonot', 'Mt. Kenya', 'Mt. Kilimanjaro'], 2,
     'Mt. Kenya. (Kilimanjaro is in Tanzania — sorry!)'],
    ['Before Nairobi, which town was the capital of British East Africa?', ['Kisumu', 'Mombasa', 'Nakuru', 'Machakos'], 1,
     'Mombasa was the capital until it moved to Nairobi in the early 1900s.'],
    ['Lake Turkana is famous as the world\'s largest…', ['Freshwater lake', 'Crater lake', 'Permanent desert lake', 'Man-made lake'], 2,
     'Lake Turkana is the world\'s largest permanent desert lake.'],
    ['M-Pesa was launched in Kenya by which company?', ['Airtel', 'Equity Bank', 'Safaricom', 'Telkom'], 2,
     'Safaricom launched M-Pesa in 2007.']
  ];

  questions.forEach(function (q) {
    var item = form.addMultipleChoiceItem();
    var choices = q[1].map(function (text, i) {
      return item.createChoice(text, i === q[2]);
    });
    item.setTitle(q[0])
      .setChoices(choices)
      .setPoints(1)
      .setRequired(true)
      .setFeedbackForCorrect(FormApp.createFeedback().setText('Sawa sawa! ' + q[3]).build())
      .setFeedbackForIncorrect(FormApp.createFeedback().setText('Aii! ' + q[3]).build());
  });

  // Responses go to a Google Sheet so you can rank everyone for a leaderboard.
  var sheet = SpreadsheetApp.create('Kenyan Quiz — Responses');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  Logger.log('SHARE this link with friends: ' + form.getPublishedUrl());
  Logger.log('EDIT the form here: ' + form.getEditUrl());
  Logger.log('LEADERBOARD sheet: ' + sheet.getUrl());
}
