/* Mbogi game modes and question pools, shared by the website and the game server. */
(function (root) {
function buildModes(Q, MEME, BEI) {
const MODES={
likely:{name:'Most Likely To',kind:'people',blurb:'Vote which friend fits each line.',lead:'Who is most likely to…',qs:[
'get a supp and still act like nothing happened','finish their whole HELB in one week','sleep through a CAT',
'become class rep and then disappear','create the group-assignment WhatsApp group and do nothing','graduate with First Class Honours',
'still be in campus in 2032','become a millionaire first','borrow 200 bob and never pay back','start a new side hustle every month',
'be on Fuliza by the 10th','be in a situationship right now','get married first','leave you on "seen"','go viral on TikTok',
'cry at a wedding','fight a matatu tout over 20 bob change','survive alone in Tsavo','say "niko njiani" while still in bed',
'become a pastor or a politician','move abroad and come back with an accent','finish a whole kilo of nyama choma alone',
'forget their own birthday party','argue with the lecturer and win','be late to their own wedding','hijack the aux and play gengetone all night'],
spicy:['have a secret situationship inside this group','send a risky text after 2 a.m.','get caught sneaking someone into the hostel',
'lie about their body count','hook up at a campus party and pretend it never happened','still be texting their ex',
'have the most dangerous search history','show up to a family function with a hickey','date two people from the same class',
'kiss someone at a wedding','leave the club with someone they just met','catch feelings for a friend\'s ex',
'flirt their way out of a fine','get walked in on','have a hidden folder on their phone','be the loudest neighbour at night',
'fall for someone on a dating app in one day','marry their situationship'],
wild:['have had sex in a public place','have a secret OnlyFans','have done it in the hostel with a roommate asleep','be the wildest in bed',
'have a threesome first','send nudes to the wrong person','have done it in a car','be into a kink they would never admit',
'hook up with someone in this group','have a friends-with-benefits right now','get caught in the act','have the highest body count',
'fake it just to finish','have a booty call on speed dial','sleep with an ex "one last time"','join the mile-high club',
'own a drawer full of toys','have a sex playlist ready']},
wyr:{name:'Would You Rather',kind:'choice',blurb:'Pick a side. See who agrees.',lead:'Would you rather…',qs:[
['Live in Nairobi with no car','Live in Diani with no WiFi'],['Eat only ugali for a month','Eat only chapati for a month'],
['Ride a silent matatu','Ride a matatu with music at full blast for 3 hours'],['Have no data bundles for a week','Have no electricity for a week'],
['Sit in Thika Road traffic every day','Wake up at 4 a.m. every day'],['Get HELB twice a year','Eat free at the mess forever'],
['Have your mum read your WhatsApp','Have your lecturer read your WhatsApp'],['Be famous on TikTok','Be rich but unknown'],
['Only listen to gengetone forever','Only listen to Lingala forever'],['Sit a CAT with zero preparation','Present a group assignment alone'],
['Travel to Mombasa by bus','Travel to Kisumu by boda'],['Never eat nyama choma again','Never drink chai again'],
['Share a hostel room with 6 people','Live alone with water only 3 days a week'],['Text your ex by mistake','Send a voice note to the class group by mistake'],
['Be class rep','Be treasurer of a chama'],['Watch every Gor Mahia match','Never watch football again'],
['Work at a bank in Upper Hill','Run your own kibanda'],['Have unlimited Safaricom data','Have unlimited KPLC tokens']],
spicy:[['Kiss your ex','Kiss your crush\'s best friend'],['Have your mum see your search history','Have your crush see your chats about them'],
['Date someone broke with great vibes','Date someone rich and boring'],['Show up to a family harusi with a hickey','Forget your date\'s name mid-kiss'],
['Read your partner\'s DMs','Let them read yours'],['Be in a situationship forever','Stay single for 5 years'],
['Go on a blind date set up by your mum','Go on one set up by the mbogi'],['Have your ex at your wedding','Have your crush there as someone else\'s plus-one'],
['Send a risky text to the wrong person','Have your risky text read out in class'],['Date someone who snores','Date someone who never replies texts'],
['Kiss in a packed matatu','Kiss in front of your parents'],['Have your partner be your ex\'s cousin','Have your partner be your lecturer\'s kid']],
wild:[['Have sex with the lights on forever','Have sex with the lights off forever'],['Get caught by your parents','Get caught by your landlord'],
['Hook up with your ex','Hook up with your crush\'s sibling'],['Only make out for a year','Only have quickies for a year'],
['Have your partner moan your ex\'s name','Moan your ex\'s name yourself'],['Do it in a car','Do it on the beach in Diani'],
['Date a great kisser who is bad in bed','Date a bad kisser who is great in bed'],['Have your mum find your toys','Have your pastor read your search history'],
['Be blindfolded','Be the one holding the handcuffs'],['Hook up in a club bathroom','Hook up in a hostel shower'],
['One wild one-night stand','A boring year-long relationship'],['Morning sex every day','Midnight sex every day'],
['Have a threesome','Watch your partner in one'],['Never have sex again','Only have sex in a single bed in a hostel forever']]},
nhie:{name:'Never Have I Ever',kind:'nhie',blurb:'Confess. Names are revealed.',lead:'Never have I ever…',qs:[
'been late to a CAT','slept in a lecture','used Fuliza to buy lunch','borrowed money and "forgot" to pay back',
'pretended to be on a call to avoid someone','missed my stop in a matatu','argued with a matatu conductor',
'eaten someone else\'s food in the hostel','copied an assignment','said "niko njiani" when I hadn\'t left',
'survived a whole day on chai and mandazi','left a group chat out of anger','stalked my crush\'s WhatsApp status',
'cried over a result slip','forgotten my M-Pesa PIN','fallen asleep in a matatu and drooled','sent a message to the wrong person',
'skipped class to watch a football match','spent all my HELB in one week','been chased by a dog in the village'],
spicy:['kissed someone in this group','sent a risky photo','snuck someone into the hostel','hooked up and never texted back',
'had a crush on a friend\'s partner','kissed a stranger at a party','been in a situationship for over 3 months','lied about my body count',
'been caught making out','had a one-night stand','dated two people at the same time','stalked my ex\'s new partner',
'flirted to get free drinks','had a crush on a lecturer','slid into someone\'s DMs drunk','used a dating app on campus',
'woken up not knowing where I was','gone skinny dipping','kissed someone and regretted it immediately','had a "friends with benefits" arrangement'],
wild:['had sex in a public place','had a threesome','sent nudes','had sex in a car','done it with a roommate in the room',
'faked an orgasm','had a booty call','slept with an ex after the breakup','hooked up with someone in this group','been caught having sex',
'had sex on a first date','used handcuffs or a blindfold','had a one-night stand without knowing their name','bought a sex toy',
'watched porn with a partner','been someone\'s side piece','had a sex dream about someone in this group','hooked up in a club bathroom',
'had sex in a hostel shower','done the walk of shame across campus']},
takes:{name:'Hot Takes',kind:'take',blurb:'Agree or disagree. Find the rebels.',lead:'Hot take:',qs:[
'Pilau is better than biryani','Chapati is better than ugali','Nairobi is overrated','Gengetone is dead','Mutura is the best street food',
'Matatus should play music at full blast','Kenyan weddings are too long','Tea without milk is not tea','Campus is more about connections than grades',
'Fuliza is a trap','Smocha is a full meal','Diani is better than Watamu','Group assignments should be banned','8 a.m. classes should be illegal',
'Sukuma wiki is the most underrated food','EPL is more fun to watch than the Kenyan league','WhatsApp status is the new Facebook','Mandazi beats doughnuts'],
spicy:['Body count matters','Situationships are better than relationships','You can stay friends with your ex','Kissing on the first date is fine',
'Couples should share phone passwords','The guy should always pay on the first date','Long-distance relationships never work',
'Flirting while in a relationship is cheating','A friend\'s ex is off-limits forever','Sliding into DMs is romantic',
'You should meet the parents within 6 months','Dating someone in your class is a bad idea','Checking your partner\'s phone is never okay'],
wild:['Size matters','Sex on the first date is fine','Threesomes ruin relationships','Faking it is sometimes necessary',
'Morning sex beats night sex','Porn ruins expectations','Open relationships can work','Sexting is cheating',
'Toys belong in every relationship','Your body count is nobody\'s business','Make-up sex is the best sex',
'Friends with benefits never stays casual','Sleeping with an ex is always a mistake','Quickies are underrated']},
rate:{name:'Rate It',kind:'rate',blurb:'Score things 1 to 5. Who is hardest to please?',lead:'Rate it, 1 to 5:',qs:[
'Mess food','Nairobi nightlife','Matatu art','Gengetone','8 a.m. classes','Campus WiFi','Nyama choma at a roadside joint',
'Kenyan weddings','Safaricom customer care','Diani beach','Chai and mandazi','Kenyan TikTok','Lecturers who post notes on WhatsApp',
'Free food at church events','Thika Road at rush hour','Chapati from the kibanda','Group assignments','Campus parties'],
spicy:['Your own flirting skills','Your love life right now','Kissing in public','Dating someone from your class','Situationships',
'Dating apps','Your rizz on a scale of 1 to 5','Your ex (be honest)','Sliding into DMs','First dates at a nyama choma joint',
'Your texting game','Long-distance relationships'],
wild:['Your skills in bed (be honest)','Morning sex','Quickies','Sexting','Shower sex','Your kissing game','Dirty talk',
'One-night stands','Friends with benefits','Make-up sex','Car hookups','Being on top','Hostel single beds for two','Your last hookup']}
};

MODES.meme={name:'Cap It!',kind:'meme',blurb:'Kenyan What Do You Meme. One judge, best caption wins.',lead:'Cap it:',qs:['When the matatu plays gospel at 7 a.m.'],spicy:['When your ex texts "hey stranger"'],wild:['When the hostel walls are too thin']};
MODES.trivia={name:'Kenya Trivia Rush',kind:'trivia',blurb:'Fastest right answer scores most.',lead:'',qs:[['In which year did Kenya gain independence?','1963','1960','1965','1957']]};
MODES.wst={name:'Who Said That?',kind:'wst',blurb:'Answer about yourself. Then guess who wrote what.',lead:'Answer honestly:',qs:["What was your childhood nickname?", "What's the first thing you'd buy with KSh 1 million?", "Which food could you eat every day for a year?", "What job did you want when you were 8?", "What's your go-to karaoke song?", "What's a skill you have that nobody would guess?", "Which celebrity would you want to have chai with?", "What's the worst haircut you've ever had?", "Which Kenyan town would you move to tomorrow?", "What's your most-used emoji?", "What's the last thing that made you laugh out loud?", "Which matatu name would you give your life story?", "What's a smell that takes you straight back to childhood?", "What's the weirdest thing you believed as a kid?", "What would your walk-out song be?", "What's your hidden talent at a wedding?", "Which subject did you secretly love in high school?", "What's your comfort movie or show?", "What's the best gift you've ever been given?", "Which animal best describes your morning mood?", "What's one thing on your bucket list?", "What would you name your first boat?", "What's the most useless thing you're really good at?", "What's your go-to order at a nyama choma joint?", "Who was your first celebrity crush?", "What's a song you know every word to?", "What's the scariest thing you've ever done?", "Which fictional character are you most like?", "What's your favourite way to spend a Sunday?", "What's a hill you'd die on?", "What would you do with an extra hour every day?", "What's the longest you've gone without your phone?", "What's the best advice your mum or dad gave you?", "What's a word you always spell wrong?", "Which country would you visit tomorrow if it were free?", "What was your first phone?", "What's your most-played song this year?", "What's something small that makes your day?", "What's your WhatsApp status right now?", "What would your autobiography be called?"],spicy:["What's the worst pick-up line you've actually used?", "What's your biggest green flag in a partner?", "What's the worst date you've been on, in five words?", "What's your biggest red flag?", "Who in this room would survive longest on a desert island?", "What's your type, in three words?", "What's the most embarrassing thing in your search history?", "What's the pettiest thing you've ever done?", "What's the most awkward place you've fallen asleep?", "What's a lie you told that got way out of hand?", "What's the worst text you've sent to the wrong person?", "What's your biggest ick?", "What would your dating profile bio say?", "What's the most money you've spent trying to impress someone?", "What was your first kiss like, in three words?", "What's the weirdest thing you've done to get someone's attention?", "What's a secret talent you'd only show on a third date?", "What's your toxic trait?", "What's the last lie you told?", "What's the longest it's taken you to get over an ex?"],wild:["What's your wildest night out, in five words?", "What's the most daring place you've kissed someone?", "What's your biggest turn-on?", "What's the boldest DM you've ever sent?", "What's the craziest thing on your bucket list after dark?", "What's your most embarrassing hookup story, in five words?", "Where's the riskiest place you've hooked up?", "What's your guilty pleasure in bed?", "What's the wildest thing you've done for love?", "What's a fantasy you've never told anyone?", "What's the worst excuse you've used to leave someone's place?", "What's your body count, give or take?", "What's the most scandalous thing in your camera roll?", "What's the shortest relationship you've had?", "Who here would you trust to plan a wild night?"]};
MODES.mole={name:'Mbogi Mole',kind:'mole',blurb:'Everyone knows the word except the Mole. Find them.',lead:'',qs:[['Kenyan food','Chapati']],spicy:[['Dating and romance','First date']],wild:[['After dark','Walk of shame']]};
const CAPS={qs:['Wueh.','Niko njiani.','Hii ni Kenya.','Ata mimi sijui.','Pole kwa hiyo.','Sawa basi.','Haiya!','Tulia.'],spicy:[],wild:[]};
if(MEME){const M=MEME;for(const p of ['qs','spicy','wild']){if(M.sit&&Array.isArray(M.sit[p])&&M.sit[p].length)MODES.meme[p]=M.sit[p];if(M.cap&&Array.isArray(M.cap[p]))CAPS[p]=M.cap[p]}}
MODES.mole.hidden=true;   // off the menus for now; set to false to bring Mole back
MODES.bible={name:'Holier than Thou',kind:'trivia',award:'Holier than thou',roast:'Back to Sunday school',blurb:'Bible trivia. Fastest right answer scores most.',lead:'',qs:[]};
MODES.bei={name:'Bei Gani?',kind:'price',award:'Bei Master',roast:'Hajawahi enda sokoni',blurb:'Guess what everyday Kenyan things cost. Closest wins.',lead:'Bei gani?',qs:[['A 2 kg packet of unga (maize flour)',173,'KNBS average, November 2026']]};
if(Array.isArray(BEI)&&BEI.length)MODES.bei.qs=BEI.filter(q=>Array.isArray(q)&&q[0]&&+q[1]>0);
MODES.awards={name:'Mbogi Awards',kind:'award',min:4,award:'Golden Child wa Mbogi',roast:'Problem Child wa Mbogi',blurb:'Hand out good awards and roasts. No voting for yourself.',lead:'Most likely to…',qs:[
['First Millionaire','make their first million bob, legally','good'],['Plot Owner','be the first to buy a plot shagz','good'],
['Harusi ya Kwanza','be the first to get married','good'],['Mheshimiwa','win an election one day','good'],
['CEO wa Mbogi','run a company with actual staff','good'],['Rescue Squad','come and get you at 2 a.m., no questions asked','good'],
['Glow-Up of the Year','have the biggest glow-up by 2030','good'],['Chama Chair','grow the chama money instead of eating it','good'],
['Mkulima Bora','retire to a farm with 50 cows','good'],['Christmas Host','host the whole mbogi every December','good'],
['Diaspora Ticket','land a job abroad first','good'],['Main Character','end up on TV for something good','good'],
['First Class Honours','graduate with First Class Honours','good'],['Hustle Mogul','turn a small kibanda into a chain of shops','good'],
['Life Coach','give advice that actually works','good'],['Marathon Finisher','finish a full marathon','good'],
['Money Smart','still have money left on the 25th','good'],['Peacemaker','end every mbogi fight before it starts','good'],
['Birthday Diary','never forget anyone\'s birthday','good'],['Cool Parent','be the coolest parent at sports day','good'],
['Niko Njiani','say "niko njiani" while still in bed','roast'],['Fuliza Royalty','be on Fuliza by the 10th','roast'],
['Bank of Mbogi Defaulter','borrow 200 bob and never pay it back','roast'],['Ghost Mode','leave the group chat on "seen" for a week','roast'],
['Side Hustle Graveyard','start a new hustle every month and finish none','roast'],['Accent ya Airport','come back from two weeks abroad with an accent','roast'],
['Aux Hijacker','play gengetone until 4 a.m. at someone else\'s party','roast'],['Harusi Plate Warrior','go back for thirds at every wedding','roast'],
['Group Assignment Passenger','put their name on the group work and do none of it','roast'],['Lost Phone Champion','lose their phone at the next party','roast'],
['Late to Their Own Wedding','be late to their own wedding','roast'],['Voice Note Podcaster','send a 7-minute voice note that could have been a text','roast'],
['Matatu Fighter','fight a tout over 20 bob change','roast'],['Business Opportunity','try to sign the mbogi up for a pyramid scheme','roast'],
['Fake Gym Member','pay for a gym and go twice','roast'],['Deadline Sprinter','start the assignment one hour before the deadline','roast'],
['Forwarded Many Times','believe and forward every WhatsApp rumour','roast'],['Data Beggar','ask everyone for hotspot','roast'],
['Sleeper Cell','fall asleep at the party before 10 p.m.','roast'],['Cart Collector','fill a shopping cart online and never check out','roast']]};
MODES.tod={name:'Truth or Dare',kind:'tod',blurb:'Your turn: spill it or do it. The mbogi judges.',lead:'Truth or dare?',qs:[],spicy:[],wild:[]};
MODES.tod.forfeits=['Do 15 push-ups','Let the mbogi post one thing on your WhatsApp status','Speak only Sheng until your next turn','Sing the chorus of any song, loudly','Do your best matatu tout call for passengers','No phone until your next turn','Let the mbogi pick your new nickname for the night','Do 20 squats','Answer the next truth the mbogi asks you, no dodging','Compliment everyone here, one by one'];
const RULES={likely:'Read the line and vote for the friend it fits best. Votes stay secret until the reveal.',
wyr:'Pick one of two options. The reveal shows who picked what.',
nhie:'Tap "I have" or "Never". Names are shown at the reveal, so be honest.',
takes:'Agree or disagree with each hot take. The reveal shows who the rebels are.',
rate:'Score each thing from 1 to 5. The reveal shows the group average.',
meme:'A random judge reads each situation. Everyone else plays their funniest caption, and the judge picks the winner. The judge can hand over judging any time.',
wst:'Everyone answers the prompt about themselves. Then the answers come up one at a time, with no names, and you guess who wrote each one. 1 point for a right guess; the writer gets 1 point for each person they fool.',
mole:'Everyone gets the same secret word, except one player: the Mole. 1) Everyone types a one-word clue about the word. 2) Everyone votes on who they think is the Mole. 3) If the Mole is caught, they get one guess at the word to still win.',
trivia:'Answer before the timer runs out. Right answers score more the faster you tap.',
bible:'Bible trivia, Old and New Testament. Answer before the timer runs out; faster right answers score more.',
bei:'Everyone guesses the price in shillings. Spot on (within 5%) scores 1,000; the further off, the fewer points, down to 0 at three times too high or too low. The closest guess each round gets a 200-point Bei poa bonus.',
awards:'Each round is an award, some good and some roasts. Vote for the friend who deserves it. You can\'t vote for yourself, and nobody sees who voted for whom. Needs 4 players.',
tod:'Players take turns in the hot seat. Pick truth (1 point) or dare (2 points), but no more than 2 truths in a row. Everyone else votes on whether you really did it. Chicken out and you get a forfeit instead.'};
if(Q)for(const k in MODES){const q=Q[k];if(q)for(const p of ['qs','spicy','wild','hard'])if(Array.isArray(q[p])&&q[p].length)MODES[k][p]=q[p]}

return { MODES, CAPS, RULES };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { buildModes };
else root.MbogiModes = { buildModes };
})(typeof self !== 'undefined' ? self : this);
