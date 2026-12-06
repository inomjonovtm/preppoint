/** CEFR Multilevel — Listening mashqlari (PrepPoint v2). Barcha matnlar original. Audio admin TTS orqali yasaladi (draft). */
import type { SeedQuestion, SeedTest } from '../types';
import { CEFR_TOPICS } from '../../catalog';

/*
 * 6 qism x 3 daraja (B1 = 1, B2 = 2, C1 = 3) = 18 ta mashq testi. Har test bitta Listening bo'limi:
 * `transcript` — TTS uchun ssenariy (har qator «NARRATOR:», «A:», «B:» … belgisi bilan), `audioPlays: 2` (CEFR da audio
 * ikki marta eshittiriladi). Seed bilan audio kelmaydi, shuning uchun check-content qoidasi bo'yicha har bir Listening
 * testi `draft: true`: admin transkriptdan TTS audio yasagach nashr qiladi.
 */

const L = CEFR_TOPICS.listening; // L[0] = 1-qism ... L[5] = 6-qism
type Lv = 1 | 2 | 3;
const LEVEL = { 1: 'B1', 2: 'B2', 3: 'C1' } as const;
const MINUTES = { 1: 8, 2: 8, 3: 8, 4: 9, 5: 10, 6: 10 } as const;

const GAP_RULE = 'Write ONE WORD and/or A NUMBER for each answer.';

const mc = (prompt: string, options: string[], correct: string, explanation: string): SeedQuestion => ({ type: 'single', prompt, options, correct, explanation });
const gap = (note: string, correct: string[], explanation: string): SeedQuestion => ({ type: 'short', prompt: `${GAP_RULE}\n\n${note}`, correct, explanation });
/** Umumiy variantli moslash (3- va 4-qism): har band alohida `single` savol. items: [band nomi, to'g'ri harf, izoh]. */
const match = (instruction: string, options: string[], items: [string, string, string][]): SeedQuestion[] =>
  items.map(([label, correct, explanation]) => ({ type: 'single', prompt: `${instruction}\n\n**${label}**`, options, correct, explanation }));

function test(n: 1 | 2 | 3 | 4 | 5 | 6, d: Lv, transcript: string, questions: SeedQuestion[]): SeedTest {
  return {
    exam: 'cefr',
    subject: 'ingliz-tili',
    kind: 'practice',
    title: `CEFR Listening ${n}-qism: ${LEVEL[d]} mashq`,
    topic: L[n - 1],
    minutes: MINUTES[n],
    draft: true,
    sections: [{ title: `Listening ${n}-qism`, skill: 'listening', audioPlays: 2, transcript: transcript.trim(), questions: questions.map((q) => ({ ...q, difficulty: d })) }],
  };
}

const P1_INTRO = `NARRATOR: Part 1. You will hear eight short conversations. For each question, choose the correct answer A, B or C. You will hear the recording twice.`;

// ═════════════════════════════ 1-qism: qisqa dialoglar ═════════════════════════════

const p1b1 = test(
  1,
  1,
  `
${P1_INTRO}
NARRATOR: Number 1.
B: Are you driving to work tomorrow, Emma?
A: I was going to, but the car's still at the garage. I thought about walking, but it's too far, so I'll catch the number twelve bus.
NARRATOR: Number 2.
A: Shall we meet at the café before the film?
B: It's closed on Mondays, remember? And the library's miles away from the cinema. Let's just meet outside the cinema at seven.
A: OK, see you there.
NARRATOR: Number 3.
A: Does the train to Bristol still leave at nine fifteen?
B: No, that was last month's timetable. It leaves at nine fifty now, so we've got time for breakfast.
NARRATOR: Number 4.
A: Can I help you?
B: Yes, I'm looking for a jacket. Not a coat, it's much too warm for that. Just something light for the evenings.
A: And would you like a scarf to go with it?
B: No thanks, I've got plenty of those.
NARRATOR: Number 5.
B: I love your shoes! Were they expensive?
A: Well, the price on the box was forty pounds, but there was a sale on, so I only paid half. Twenty pounds!
NARRATOR: Number 6.
A: Did you see the forecast? I heard it's going to rain all weekend.
B: That was yesterday's forecast. Now they're saying it'll be sunny on Saturday. Sunday morning might be a bit windy, though.
NARRATOR: Number 7.
A: You're late again, Tom.
B: Sorry, Miss. The bus was actually on time today, but I got to the bus stop and realised I'd left my homework on the kitchen table. So I ran back home to get it.
NARRATOR: Number 8.
B: I'm so tired of studying. I've been at it all afternoon.
A: Why don't you go for a short walk? Another coffee won't help. You've already had three cups.
B: You're right. Some fresh air is probably what I need.
`,
  [
    mc(`How will the woman travel to work tomorrow?`, [`by car`, `by bus`, `on foot`], 'b', `Ayol: «I'll catch the number twelve bus». Mashina ustaxonada, piyoda borish esa juda uzoq — shuning uchun avtobus.`),
    mc(`Where will the speakers meet?`, [`at the library`, `at the café`, `outside the cinema`], 'c', `Kafe dushanba kuni yopiq, kutubxona esa uzoq: «Let's just meet outside the cinema at seven».`),
    mc(`What time does the train leave now?`, [`9.15`, `9.50`, `9.05`], 'b', `«It leaves at nine fifty now». 9.15 — o'tgan oyning jadvali, ya'ni chalg'ituvchi.`),
    mc(`What does the man want to buy?`, [`a light jacket`, `a warm coat`, `a scarf`], 'a', `Erkak: «I'm looking for a jacket. Not a coat». Sharf taklif qilinadi, lekin u rad etadi.`),
    mc(`How much did the woman pay for her shoes?`, [`£14`, `£20`, `£40`], 'b', `Narx 40 funt edi, lekin chegirmada yarmini to'lagan: «I only paid half. Twenty pounds!»`),
    mc(`What will the weather be like on Saturday?`, [`windy`, `rainy`, `sunny`], 'c', `Yangi prognoz: «it'll be sunny on Saturday». Yomg'ir — kechagi prognoz, shamol esa yakshanba ertalabga tegishli.`),
    mc(`Why was the boy late?`, [`He woke up late.`, `He missed the bus.`, `He went home for his homework.`], 'c', `Avtobus o'z vaqtida kelgan; u uy vazifasini olish uchun uyga qaytgan: «I ran back home to get it».`),
    mc(`What does the woman suggest?`, [`going for a walk`, `having a coffee`, `going to bed early`], 'a', `«Why don't you go for a short walk?» Qahva haqida esa «won't help» deydi.`),
  ],
);

const p1b2 = test(
  1,
  2,
  `
${P1_INTRO}
NARRATOR: Number 1.
A: Is the budget meeting still in Room 4 this afternoon?
B: Haven't you seen the email? Nobody's cancelled it, but Sarah can't make it today, so it's been pushed back to Thursday. Same room, same time.
NARRATOR: Number 2.
A: So, did you see that new thriller everyone's talking about?
B: I did. Everyone said it was absolutely terrifying, but honestly, I spent most of it checking my watch. The acting was decent enough, I suppose.
NARRATOR: Number 3.
B: Good afternoon, Grand Hotel, reception.
A: Hello, I've booked a double room for the fourteenth. I don't need to change anything, I'd just like to know whether I could check in early. My flight lands at seven in the morning.
NARRATOR: Number 4.
A: Professor Lane, is there any chance of more time for the essay?
B: I'm afraid the deadline stays as Friday. But if you send me a plan by tomorrow, I'll give you some feedback before you write the full thing.
A: Thank you, I'll do that tonight.
NARRATOR: Number 5.
A: How's the new job going?
B: Well, the salary's a big step up, and I can't complain about my colleagues. But the journey is killing me. Two hours each way. I'm starting to wonder if it's really worth it.
NARRATOR: Number 6.
A: Could you put the bag on the scale for me, please?
B: Sure. It's mostly books, I'm afraid.
A: It's three kilos over the limit. You can either pay the extra charge or move some things into your hand luggage. And the gate closes forty minutes before departure.
NARRATOR: Number 7.
B: Are you coming hiking with us on Saturday?
A: I'd love to, but my sister's moving flat and I promised I'd help her carry everything.
B: That's a shame. We're going again on the twentieth, if that's any better.
A: Count me in for that one.
NARRATOR: Number 8.
A: Is your laptop working again?
B: Partly. They replaced the screen, so that's fine now, and the keyboard was never the problem. But the battery only lasts about twenty minutes, so I have to keep it plugged in.
`,
  [
    mc(`What has happened to the meeting?`, [`It has been cancelled.`, `It has moved to another room.`, `It has been postponed.`], 'c', `«It's been pushed back to Thursday» — ya'ni keyinga surilgan. «Nobody's cancelled it» va «Same room» qolgan variantlarni inkor etadi.`),
    mc(`What does the man think of the film?`, [`It was frightening.`, `It was boring.`, `The acting was poor.`], 'b', `«I spent most of it checking my watch» — film zerikarli bo'lgan. Aktyorlik haqida «decent enough» deydi, qo'rqinchli ekanini esa boshqalar aytgan.`),
    mc(`Why is the woman calling the hotel?`, [`to cancel her booking`, `to change her room`, `to ask about arriving early`], 'c', `«I'd just like to know whether I could check in early». U hech narsani o'zgartirmoqchi emas.`),
    mc(`What will the student do next?`, [`ask for an extension`, `send a plan of the essay`, `rewrite the essay`], 'b', `Muddat o'zgarmaydi, ammo professor reja yuborishni taklif qiladi; talaba «I'll do that tonight» deydi.`),
    mc(`How does the man feel about his new job?`, [`He is happy with every aspect of it.`, `He dislikes the people he works with.`, `He is unsure because of the journey.`], 'c', `Maosh va hamkasblar yaxshi, lekin yo'l ikki soat: «I'm starting to wonder if it's really worth it».`),
    mc(`Where are the speakers?`, [`at a post office`, `at an airport check-in desk`, `in a bookshop`], 'b', `«hand luggage», «the gate closes forty minutes before departure» — bu aeroportdagi ro'yxatdan o'tish joyi. Tarozi va to'lov pochtani eslatadi, lekin «gate» va «departure» buni inkor etadi.`),
    mc(`What will the woman do on Saturday?`, [`help her sister move`, `go hiking`, `visit her sister's new flat`], 'a', `«my sister's moving flat and I promised I'd help her». Sayrga esa 20-sanada boradi.`),
    mc(`What is wrong with the laptop now?`, [`the keyboard`, `the battery`, `the screen`], 'b', `Ekran almashtirilgan, klaviatura hech qachon muammo bo'lmagan; «the battery only lasts about twenty minutes».`),
  ],
);

const p1c1 = test(
  1,
  3,
  `
${P1_INTRO}
NARRATOR: Number 1.
B: So what did you make of Mark's proposal to move the whole office to a four-day week?
A: Well, on paper it's very appealing. I just wonder whether our clients would see it that way, and as far as I can tell, nobody's thought to ask them.
NARRATOR: Number 2.
A: Have you been to that new place on Mill Street yet?
B: Once. Let's just say the décor is the most memorable thing about it. I won't be rushing back for the food.
NARRATOR: Number 3.
B: I heard you turned down the regional manager post. Was it the money?
A: Oh, the money was fine. It's more that I'd have spent half my week on trains, and with my father not being well at the moment, that just wasn't something I could take on.
NARRATOR: Number 4.
A: The report's due tomorrow and the data section still looks rather thin.
B: Rather than padding it out with yet more figures, why not cut it down to the three findings that actually matter and say so right at the start?
NARRATOR: Number 5.
A: I thought the crowds at the exhibition were bearable, actually.
B: Really? I found them unbearable. Still, the photography room more than made up for it.
A: Oh, absolutely. That room alone was worth the ticket price.
NARRATOR: Number 6.
A: Do you think the online version of the course worked better than the classroom one?
B: For the lectures, undoubtedly. I could pause them and go back over the difficult parts. But the seminars fell flat. You can't really argue a point properly through a screen.
NARRATOR: Number 7.
B: You look pleased with yourself.
A: I've just heard back from the journal. They haven't accepted the article as it stands, but they'd like to see it again once I've made some revisions.
B: Well, that's practically a yes.
NARRATOR: Number 8.
A: Hello, Linda speaking.
B: Hi Linda, it's Paul from the lettings agency. Nothing to worry about. The landlord's simply asked us to arrange the annual gas safety check, and I need to know which morning next week would suit you.
`,
  [
    mc(`What is the woman's attitude to the proposal?`, [`She rejects it outright.`, `She has doubts about how clients would react.`, `She is enthusiastic about it.`], 'b', `«on paper it's very appealing», lekin «I just wonder whether our clients would see it that way» — u taklifni rad etmaydi, ammo shubhasi bor.`),
    mc(`What does the man imply about the restaurant?`, [`The food is excellent.`, `It is overpriced.`, `The food is disappointing.`], 'c', `«the décor is the most memorable thing about it» va «I won't be rushing back for the food» — ovqat ko'ngildagidek emas, bu bilvosita aytilgan.`),
    mc(`Why did the woman turn down the promotion?`, [`because of her family situation`, `because the salary was too low`, `because she did not want to manage people`], 'a', `Pul masalasini «the money was fine» deb inkor etadi; sabab — otasining kasalligi va ko'p safar: «with my father not being well».`),
    mc(`What does the man recommend doing with the report?`, [`adding more data`, `making it more focused`, `asking for a later deadline`], 'b', `«cut it down to the three findings that actually matter» — hisobotni qisqartirib, asosiy xulosalarga qaratish. Ko'proq raqam qo'shishni u aynan rad etadi.`),
    mc(`What do the two speakers agree about?`, [`The crowds were acceptable.`, `The photography room was the highlight.`, `The ticket was too expensive.`], 'b', `Olomon haqida fikrlari farq qiladi, lekin ikkalasi ham fotografiya xonasini maqtaydi: «That room alone was worth the ticket price».`),
    mc(`What is the man's opinion of the online course?`, [`It was worse in every respect.`, `It was better overall.`, `It suited some activities better than others.`], 'c', `Ma'ruzalar uchun yaxshi («undoubtedly»), seminarlar uchun yomon («the seminars fell flat») — ya'ni faoliyat turiga bog'liq.`),
    mc(`What has the woman just found out?`, [`Her article may be published after changes.`, `Her article has been rejected.`, `Her article has been accepted as it is.`], 'a', `«They haven't accepted the article as it stands, but they'd like to see it again once I've made some revisions» — tuzatishlardan keyin qabul qilinishi mumkin.`),
    mc(`Why is the man calling?`, [`to discuss an increase in rent`, `to report a problem with the flat`, `to arrange a time for a visit`], 'c', `«Nothing to worry about» — muammo yo'q; u gaz tekshiruvi uchun qulay vaqtni so'raydi: «which morning next week would suit you».`),
  ],
);

// ═════════════════════════════ 2-qism: monolog, gap to'ldirish ═════════════════════════════

const p2b1 = test(
  2,
  1,
  `
NARRATOR: Part 2. You will hear a man giving information about a summer sports camp. For each question, write ONE WORD and/or A NUMBER. You will hear the recording twice. You now have twenty seconds to look at the questions.
B: Good morning, everyone, and thank you for coming to this short information session about the Riverside Summer Sports Camp. I'm Dan, and I'll be running the camp again this year.
B: First of all, who can come? The camp is open to children aged eight to fourteen. Last year it was only up to twelve, but so many parents asked us about older children that we've decided to extend it.
B: The camp runs for three weeks, starting on the twenty-first of July. Each day begins at nine o'clock and finishes at three. If you need to drop your children off earlier, we have a breakfast club, which starts at eight. That costs an extra two pounds a day.
B: Now, the activities. We'll have football and basketball as usual, but the new thing this year is climbing. We've built a climbing wall in the main hall, and all our instructors are fully trained. Swimming takes place on Wednesdays only, I'm afraid, because the local school uses the pool for the rest of the week.
B: What do the children need to bring? We don't provide meals, so every child needs a packed lunch and a water bottle. And please, please write your child's name on everything. Last year we ended up with a whole box of lost property.
B: Finally, prices. One week costs eighty-five pounds. If you book all three weeks, it's two hundred and thirty pounds, which saves you a bit of money. You can book on our website or at reception, but please do it before the end of June, as places are limited. Thank you.
`,
  [
    gap(`Riverside Summer Sports Camp\n\nAge range: 8 to ______`, ['14', 'fourteen'], `«aged eight to fourteen». 12 — o'tgan yilgi chegara, chalg'ituvchi.`),
    gap(`Start date: ______ July`, ['21', '21st', 'twenty-first', 'twenty first'], `«starting on the twenty-first of July».`),
    gap(`Breakfast club starts at ______ a.m.`, ['8', 'eight', '8.00', '8:00'], `«a breakfast club, which starts at eight». 9 — kunning asosiy boshlanishi.`),
    gap(`New activity this year: ______`, ['climbing'], `«the new thing this year is climbing». Futbol va basketbol avvaldan bor edi.`),
    gap(`Swimming: on ______ only`, ['Wednesday', 'Wednesdays'], `«Swimming takes place on Wednesdays only».`),
    gap(`Every child must bring a packed ______ and a water bottle`, ['lunch'], `«every child needs a packed lunch and a water bottle».`),
    gap(`Price for all three weeks: £______`, ['230'], `Bir hafta 85 funt, uch hafta birga — «two hundred and thirty pounds».`),
  ],
);

const p2b2 = test(
  2,
  2,
  `
NARRATOR: Part 2. You will hear a woman talking to new volunteers at a nature reserve. For each question, write ONE WORD and/or A NUMBER. You will hear the recording twice. You now have twenty seconds to look at the questions.
A: Hello, and welcome to Marsh End Nature Reserve. My name's Helen, and I coordinate our volunteers. I'll keep this short, because I know you're keen to get outside.
A: Let me start with the time commitment. We used to ask volunteers to come in once a week, but we found that put a lot of people off. So now we simply ask for one day a fortnight, and of course you're welcome to come more often if you can.
A: Most of the work is outdoors. In winter there's hedge planting and repairing the paths, which get very muddy. But the area where we're really short of people is bird surveys. We count the birds on the lakes twice a month, and frankly, we can't do it without more help. You don't need to be an expert; we'll show you what to look for.
A: Training sessions are held on Saturday mornings. There was a Sunday session last year, but hardly anyone came, so we've dropped it.
A: As for equipment, we provide gloves, tools and binoculars. What we can't provide is footwear, so please bring your own waterproof boots. Trainers really won't survive the marsh.
A: Getting here isn't easy without a car, so there's a minibus from the railway station. It leaves at eight forty, not eight thirty as it says on the old leaflet, so please make a note of that. If you drive, we'll pay your travel costs. We've just increased the rate from twenty to twenty-five pence a mile.
A: Last thing. To sign up for your first session, please speak to our office manager, Mrs Thornley. That's T-H-O-R-N-L-E-Y. She's in the visitor centre every weekday.
`,
  [
    gap(`Marsh End Nature Reserve: volunteer information\n\nMinimum commitment: one day every ______`, ['fortnight', '2 weeks', 'two weeks'], `«we simply ask for one day a fortnight». Haftada bir marta — eski talab.`),
    gap(`Volunteers are most needed for ______ surveys`, ['bird', 'birds'], `«the area where we're really short of people is bird surveys». To'siq ekish va yo'l ta'miri ham tilga olinadi, lekin odam eng ko'p kerak bo'lgan ish — qushlarni sanash.`),
    gap(`Training sessions: ______ mornings`, ['Saturday', 'Saturdays'], `«Training sessions are held on Saturday mornings»; yakshanbadagi mashg'ulot bekor qilingan.`),
    gap(`Volunteers must bring their own waterproof ______`, ['boots'], `Qo'lqop, asbob va durbin beriladi; «please bring your own waterproof boots».`),
    gap(`Minibus leaves the station at ______`, ['8.40', '8:40', '840', 'eight forty'], `«It leaves at eight forty, not eight thirty» — 8.30 eski varaqadagi xato vaqt.`),
    gap(`Drivers are paid ______ pence per mile`, ['25', 'twenty-five', 'twenty five'], `Stavka 20 dan 25 pensga oshirilgan: «from twenty to twenty-five pence a mile».`),
    gap(`To sign up, speak to Mrs ______`, ['Thornley'], `Familiya harflab aytiladi: T-H-O-R-N-L-E-Y. Bunday savollarda imlo to'g'ri bo'lishi shart.`),
  ],
);

const p2c1 = test(
  2,
  3,
  `
NARRATOR: Part 2. You will hear a woman giving a talk about a community repair project. For each question, write ONE WORD and/or A NUMBER. You will hear the recording twice. You now have twenty seconds to look at the questions.
A: Thank you for having me. I'd like to tell you how a rather modest idea, fixing things instead of throwing them away, turned into a network of more than forty repair cafés across the region.
A: People often assume our first café opened in a library, and I can see why, since we now hold sessions in several of them. In fact, it started in a former bakery on the high street, which had been empty for two years. The ovens were long gone, but the smell of bread, oddly, lingered for months.
A: What do people bring? If you'd asked me at the start, I'd have said mobile phones. Phones do come up, but they're a distant second. By far the most common item is the humble lamp: table lamps, reading lamps, lamps people inherited from their grandparents and simply can't bear to throw out.
A: And how often do we succeed? We keep careful records, and over the past three years the figure has settled at sixty-eight per cent. So roughly two in every three items leave the café working again, which is far better than most people expect.
A: The repairs are done by volunteers, many of them retired engineers and electricians. We call them fixers, a name the volunteers chose themselves, and they're very proud of it.
A: The main obstacle we face is not, as you might think, a shortage of spare parts. Parts can usually be found, or even made. The real problem is that many manufacturers refuse to publish repair manuals, so our fixers are often working blind.
A: We charge nothing for repairs. We've had small grants from the council, but the vast majority of our income comes from donations, usually a few coins dropped into a jar by the door.
A: As for the future, our next aim is to bring repair sessions into young people's lives. We'd like to see a repair café in every secondary school in the region within five years, so that fixing things becomes normal rather than eccentric.
`,
  [
    gap(`Community repair cafés\n\nThe first café opened in a former ______`, ['bakery'], `«it started in a former bakery». Kutubxona — keng tarqalgan taxmin, lekin noto'g'ri.`),
    gap(`The item brought in most often: the ______`, ['lamp', 'lamps'], `Telefonlar «a distant second»; eng ko'p — «the humble lamp».`),
    gap(`Success rate of repairs: ______ %`, ['68', 'sixty-eight', 'sixty eight'], `«the figure has settled at sixty-eight per cent». «Two in every three» — xuddi shu raqamning taxminiy ifodasi, javob raqam bo'lishi kerak.`),
    gap(`Volunteers who carry out repairs are known as ______`, ['fixers'], `«We call them fixers». Muhandis va elektriklar — ularning kasbi, nomi emas.`),
    gap(`Main obstacle: manufacturers do not publish repair ______`, ['manuals', 'manual'], `Ehtiyot qismlar muammo emas; «many manufacturers refuse to publish repair manuals».`),
    gap(`Most income comes from ______`, ['donations', 'donation'], `Kengash grantlari kichik, «the vast majority of our income comes from donations».`),
    gap(`Future aim: a repair café in every secondary ______`, ['school', 'schools'], `«a repair café in every secondary school in the region within five years».`),
  ],
);

// ═════════════════════════════ 3-qism: qisqa monologlarni moslash ═════════════════════════════

const p3b1Intro = `You will hear six people talking about learning a new skill. Match each speaker (1–6) to what they say (A–H). There are two extra options.`;
const p3b1 = test(
  3,
  1,
  `
NARRATOR: Part 3. ${p3b1Intro} You will hear the recording twice.
NARRATOR: Speaker 1.
A: My grandmother tried to teach me to cook when I was little, but I just wasn't interested. Then, a few years ago, I was stuck at home for months, and I started watching cooking videos online. Hundreds of them! That's really how I learned. Now I cook dinner for my whole family every Friday.
NARRATOR: Speaker 2.
B: I bought a cheap guitar last spring. I thought it would be easy, because my brother plays and he makes it look so simple. But my fingers hurt for weeks, and I nearly gave up trying to learn the chords. It was much more difficult than I imagined. I can play a few songs now, though.
NARRATOR: Speaker 3.
C: I started taking photographs because my company needed pictures for our new website, and I was the only one who offered to try. The camera was expensive, but the company paid for it, luckily. Now I take photos at the weekend too, just for fun.
NARRATOR: Speaker 4.
D: When I moved to this city, I didn't know a single person. So I joined a salsa class on Tuesday evenings. I wasn't a very good dancer, but that didn't matter. Now half of my friends are people I met in that class.
NARRATOR: Speaker 5.
E: I taught myself to knit from a book when I was a teenager. Then I went to university and completely stopped for about five years. I only started again last winter. People sometimes ask me to teach them, but honestly, I'm not patient enough.
NARRATOR: Speaker 6.
F: My uncle taught me to fish when I was about ten. We used to go to the river every Sunday morning. I thought it would be an expensive hobby, but really, all you need is a rod and a lot of patience.
`,
  match(
    p3b1Intro,
    [`I learned it from a family member.`, `I found it harder than I expected.`, `I learned it mainly online.`, `It helped me make new friends.`, `I would like to teach it to other people.`, `I started because of my job.`, `It cost more than I expected.`, `I stopped doing it for a while.`],
    [
      ['Speaker 1', 'c', `«I started watching cooking videos online... That's really how I learned». Buvisi o'rgatmoqchi bo'lgan, lekin u qiziqmagan — A chalg'ituvchi.`],
      ['Speaker 2', 'b', `«It was much more difficult than I imagined». Akasi gitara chaladi, lekin uni u o'rgatmagan.`],
      ['Speaker 3', 'f', `«my company needed pictures for our new website» — ish sababli boshlagan. Kamera qimmat, lekin kompaniya to'lagan, shuning uchun G emas.`],
      ['Speaker 4', 'd', `«Now half of my friends are people I met in that class».`],
      ['Speaker 5', 'h', `«completely stopped for about five years». Boshqalarga o'rgatishni xohlamaydi: «I'm not patient enough» — E emas.`],
      ['Speaker 6', 'a', `«My uncle taught me to fish». Qimmat bo'ladi deb o'ylagan, aslida arzon — G emas.`],
    ],
  ),
);

const p3b2Intro = `You will hear six people talking about moving to a new city. Match each speaker (1–6) to what they say (A–H). There are two extra options.`;
const p3b2 = test(
  3,
  2,
  `
NARRATOR: Part 3. ${p3b2Intro} You will hear the recording twice.
NARRATOR: Speaker 1.
A: Everyone warned me that I'd be spending all my money on rent, but actually, prices turned out to be quite reasonable, especially compared with back home. What really got to me was the sky. It was grey for six months straight. I bought one of those special lamps in the end, and it helped a little.
NARRATOR: Speaker 2.
B: I spent years thinking about leaving my home town. I'd look at job adverts, plan everything, and then find a reason to stay. Now that I'm here, I honestly wonder why I waited so long. I feel like I wasted most of my twenties being careful.
NARRATOR: Speaker 3.
C: People told me it was a really friendly place, and on the surface it is. My colleagues were always polite, and the food here was a lovely surprise. But for the first few months, nobody invited me anywhere, and the weekends felt very long.
NARRATOR: Speaker 4.
D: It was never my plan to live abroad. My wife was offered a research post at the university here, and it was too good an opportunity for her to turn down, so we packed up and came together. We've settled in well, and I'm not planning to go anywhere else.
NARRATOR: Speaker 5.
E: I sold my car before I came, and I was sure I'd regret it within a week. I couldn't have been more wrong. There's a tram every five minutes, the buses run all night, and I can get anywhere in the city for less than I used to spend on petrol.
NARRATOR: Speaker 6.
F: People assume I must miss my mum's cooking, but you can get almost everything here if you know where to look. It's fine for now, but I'm not someone who stays put. In a couple of years, I'd quite like to try living somewhere in South America.
`,
  match(
    p3b2Intro,
    [`The cost of living was higher than I had been told.`, `It was difficult to make friends at first.`, `I moved because of my partner's career.`, `I would like to move somewhere else one day.`, `The weather took some getting used to.`, `I regret not moving sooner.`, `Getting around was easier than I expected.`, `I miss the food from home.`],
    [
      ['Speaker 1', 'e', `Ijara qimmat emas ekan (A inkor etiladi); asosiy qiyinchilik — «It was grey for six months straight», ya'ni ob-havo.`],
      ['Speaker 2', 'f', `«I honestly wonder why I waited so long» — erta ko'chmaganidan afsuslanadi.`],
      ['Speaker 3', 'b', `«for the first few months, nobody invited me anywhere» — do'st topish qiyin bo'lgan. Ovqat haqida ijobiy gapiradi, H emas.`],
      ['Speaker 4', 'c', `«My wife was offered a research post» — turmush o'rtog'ining ishi sababli. «I'm not planning to go anywhere else» D ni inkor etadi.`],
      ['Speaker 5', 'g', `Mashinasiz qiynalaman deb o'ylagan, lekin «There's a tram every five minutes» — transport kutganidan qulay.`],
      ['Speaker 6', 'd', `«In a couple of years, I'd quite like to try living somewhere in South America». Uydagi ovqatni sog'inmaydi — H chalg'ituvchi.`],
    ],
  ),
);

const p3c1Intro = `You will hear six people talking about changing their career. Match each speaker (1–6) to the statement (A–H) that best reflects their experience. There are two extra options.`;
const p3c1 = test(
  3,
  3,
  `
NARRATOR: Part 3. ${p3c1Intro} You will hear the recording twice.
NARRATOR: Speaker 1.
A: People always want a dramatic story, the moment I stood up in a meeting and walked out of the law firm. It wasn't like that at all. I started tutoring one evening a week, then two, then I cut my hours at the firm, and by the time I actually resigned, it felt like little more than a formality.
NARRATOR: Speaker 2.
B: I'd love to claim it was a bold, carefully considered choice, but the truth is the factory closed and my options narrowed overnight. Money was tight for a while, though I'd put enough aside to see me through. Retraining as an electrician was simply the most sensible thing on a fairly short list.
NARRATOR: Speaker 3.
C: When I told people I was leaving journalism to train as a chef at forty-two, the reaction was almost universal: I'd lost my mind. My own parents asked if I was having some kind of crisis. And frankly, every raised eyebrow only hardened my resolve. I think I'd have given up in the first month otherwise.
NARRATOR: Speaker 4.
D: I assumed that nothing from fifteen years of accountancy would be of any use to a gardener. How wrong I was. The digging is the easy part. What keeps my business afloat is knowing how to price a job, read a contract and keep tidy accounts, all of which I'd been doing for years without thinking about it.
NARRATOR: Speaker 5.
E: I was a nurse for twelve years and perfectly content. Then I happened to sit next to a software developer on a long-haul flight, and she spent hours showing me what she was working on. By the time we landed, I'd more or less made up my mind. I've never looked back.
NARRATOR: Speaker 6.
F: The drop in income I'd planned for meticulously, so that hasn't been the issue. It's more that some days I'm convinced I did the right thing, leaving the bank to paint full-time, and other days I lie awake wondering whether I've thrown away a perfectly good career. Ask me again in five years.
`,
  match(
    p3c1Intro,
    [`I underestimated the financial consequences.`, `Other people's scepticism made me more determined.`, `The change happened gradually rather than all at once.`, `Circumstances beyond my control forced the change.`, `My previous experience proved more relevant than I had thought.`, `I am still uncertain whether I made the right decision.`, `A chance meeting led to the change.`, `I wish I had taken more advice beforehand.`],
    [
      ['Speaker 1', 'c', `«one evening a week, then two, then I cut my hours» — o'zgarish bosqichma-bosqich bo'lgan; iste'fo «little more than a formality».`],
      ['Speaker 2', 'd', `«the factory closed and my options narrowed overnight» — o'z ixtiyoridan tashqari holat. Pul masalasini oldindan hal qilgan, shuning uchun A emas.`],
      ['Speaker 3', 'b', `Atrofdagilar uni aqldan ozgan deb hisoblagan, «every raised eyebrow only hardened my resolve» — shubhalar uni yanada qat'iy qilgan.`],
      ['Speaker 4', 'e', `Buxgalteriya foyda bermaydi deb o'ylagan, lekin narx belgilash va hisob yuritish biznesini saqlab turibdi — oldingi tajriba kutilganidan foydali.`],
      ['Speaker 5', 'g', `Samolyotda tasodifan dasturchi bilan yonma-yon o'tirgan: «I happened to sit next to a software developer». «I've never looked back» F ni inkor etadi.`],
      ['Speaker 6', 'f', `«some days I'm convinced... other days I lie awake wondering» — hali ham ikkilanadi. Daromad pasayishini puxta rejalashtirgan, A emas.`],
    ],
  ),
);

// ═════════════════════════════ 4-qism: xarita / reja, moslash ═════════════════════════════

const p4b1Intro = `You will hear a guide talking about the plan of a community centre. Where are the following places? Choose the correct location (A–H). There are two extra options.`;
const p4b1 = test(
  4,
  1,
  `
NARRATOR: Part 4. ${p4b1Intro} You will hear the recording twice. You now have twenty seconds to look at the questions.
A: Good morning, and welcome to the new Greenfield Community Centre. My name's Ruth. Before we walk round, let me explain where everything is, using the plan on the wall here. We're standing just inside the main entrance.
A: Right next to us, on your left as you come in, is the café. It opens at eight every morning and does very good soup. On your right, by the way, are the toilets and the cloakroom.
A: Some people expect to find the information desk near the entrance, but it's actually straight ahead of us, opposite the lifts. If you have any questions, that's where you'll find a member of staff.
A: Now, the computer room. It used to be on the ground floor, next to the sports hall, but it was far too noisy there, so it's moved upstairs to the first floor, right at the back of the building, where it's nice and quiet. The reading room is also on the first floor, but at the front, next to the stairs.
A: If you go down the corridor on this floor, all the way to the end, past the sports hall, you'll find the changing rooms. There are lockers there too, but bring your own padlock.
A: Lost property is kept in the basement, next to the boiler room. It isn't open to the public, so just ask at the information desk and someone will take you down.
A: And finally, for families: the children's play area is outside. It isn't at the front of the building, because of the busy road. It's behind the car park, which is much safer.
`,
  match(
    p4b1Intro,
    [`to the left of the main entrance`, `to the right of the main entrance`, `opposite the lifts`, `at the end of the ground-floor corridor`, `on the first floor, next to the stairs`, `on the first floor, at the back of the building`, `in the basement`, `outside, behind the car park`],
    [
      ['Café', 'a', `«on your left as you come in, is the café». O'ng tomonda hojatxona va kiyimxona joylashgan.`],
      ['Information desk', 'c', `Kirish yonida emas: «it's actually straight ahead of us, opposite the lifts».`],
      ['Computer room', 'f', `Sport zali yonidan ko'chirilgan: «upstairs to the first floor, right at the back of the building». Zinapoya yonida — o'qish zali.`],
      ['Changing rooms', 'd', `«down the corridor on this floor, all the way to the end, past the sports hall».`],
      ['Lost property', 'g', `«Lost property is kept in the basement». Ma'lumot stoli faqat u yerga olib boruvchi joy.`],
      ["Children's play area", 'h', `Yo'l sababli oldida emas: «It's behind the car park».`],
    ],
  ),
);

const p4b2Intro = `You will hear a festival manager explaining the site layout to a new steward. Where will the following be? Choose the correct location (A–I). There are three extra options.`;
const p4b2 = test(
  4,
  2,
  `
NARRATOR: Part 4. ${p4b2Intro} You will hear the recording twice. You now have twenty seconds to look at the questions.
A: Right, Sam, let's go through the layout before the gates open. You know the main gate is on the north side, by the road.
B: Yes, I came in that way. Is the first aid tent near there?
A: It used to be right beside the main gate, but last year the ambulances couldn't get through the crowds. So we've moved it to the second entrance on Mill Lane, where vehicles have direct access from the road.
B: Makes sense. And what about lost children? Is that with first aid?
A: No, that's inside the big white marquee, where the information team is based. Parents always head there first anyway, so it's the obvious place.
B: OK. Where should I send people with rubbish?
A: There are bins everywhere, but the main recycling station is between the two food areas, since that's where most of the waste comes from.
B: And the camping area? I assumed it'd be down by the lake.
A: Everyone assumes that. But the lake's off limits after dark for safety reasons, so the campsite is at the top of the hill. It's a good ten-minute walk from the main stage, which also means people can actually sleep.
B: What about cash machines? People always ask.
A: Last year we put them behind the main stage, and it was a disaster, huge queues in the middle of the crowd. This year they're beside the main gate, so people can get cash as soon as they arrive.
B: Right. And is there anywhere quiet, for people who need a break from the noise?
A: Yes, the quiet zone. Some people suggested putting it next to the car park, but cars come and go all day. So it's down by the lake. That's fine during the day, and it's the furthest point from the speakers. It closes at sunset, of course.
`,
  match(
    p4b2Intro,
    [`beside the main gate`, `opposite the main stage`, `behind the main stage`, `next to the car park`, `by the lake`, `at the top of the hill`, `between the two food areas`, `at the second entrance on Mill Lane`, `inside the big white marquee`],
    [
      ['First aid tent', 'h', `Asosiy darvoza yonidan ko'chirilgan: «we've moved it to the second entrance on Mill Lane».`],
      ['Lost children point', 'i', `«that's inside the big white marquee, where the information team is based».`],
      ['Recycling station', 'g', `«the main recycling station is between the two food areas».`],
      ['Camping area', 'f', `Ko'l yonida emas (tunda yopiq): «the campsite is at the top of the hill».`],
      ['Cash machines', 'a', `O'tgan yili sahna ortida edi; bu yil «they're beside the main gate».`],
      ['Quiet zone', 'e', `Avtoturargoh yonidagi taklif rad etilgan: «So it's down by the lake».`],
    ],
  ),
);

const p4c1Intro = `You will hear an architect describing the redesign of a university library. Where will each facility be located? Choose the correct location (A–I). There are three extra options.`;
const p4c1 = test(
  4,
  3,
  `
NARRATOR: Part 4. ${p4c1Intro} You will hear the recording twice. You now have twenty seconds to look at the questions.
A: Good evening. I've been asked to talk you through the final plans for the Central Library, and in particular to explain some decisions that may not be immediately obvious.
A: Let me begin with silent study, since that generated the most debate. The obvious candidate was the top floor, with its views of the river. Unfortunately, the plant machinery on the roof produces a constant low hum, which our acoustic tests picked up on every reading. So silent study will occupy the mezzanine overlooking the main reading room, which, perhaps surprisingly, turned out to be the most acoustically isolated space in the building.
A: Group study rooms were a different problem. They need walls, and you can't easily add partitions to a listed interior. So they've gone into the new extension to the east, where we could design the rooms from scratch.
A: The café has to remain open after the library itself closes, so it needs its own street door. It will therefore be on the ground floor, facing the main square, which should also bring some life to that side of the building.
A: The digitisation laboratory needs a stable temperature and no daylight whatsoever. The basement was the natural choice. Some colleagues suggested placing it alongside the rare books store, but fire regulations ruled that out. Instead, it will occupy what was formerly the newspaper archive, which conveniently already has climate control.
A: For the exhibition space, the dome might seem the grander setting, but light levels beneath it would damage paper exhibits within weeks. We have therefore enclosed the old courtyard, and that is where exhibitions will be held.
A: Finally, the twenty-four-hour study zone. Security was the deciding factor here. It will be adjacent to the staff entrance, because that door can be secured separately at night and opened with a student card, without our having to keep the whole building unlocked.
`,
  match(
    p4c1Intro,
    [`on the ground floor, facing the main square`, `in the former newspaper archive`, `beneath the central dome`, `in the new extension to the east`, `on the mezzanine overlooking the reading room`, `in the basement, alongside the rare books store`, `adjacent to the staff entrance`, `on the top floor, with views of the river`, `in the former courtyard, now enclosed`],
    [
      ['Silent study area', 'e', `Yuqori qavat tomdagi uskunalar shovqini sababli rad etilgan; jim o'qish joyi — «the mezzanine overlooking the main reading room».`],
      ['Group study rooms', 'd', `Devorlar kerak, shuning uchun «they've gone into the new extension to the east».`],
      ['Café', 'a', `Alohida ko'cha eshigi kerak: «on the ground floor, facing the main square».`],
      ['Digitisation laboratory', 'b', `Noyob kitoblar yonida emas (yong'in qoidalari): «what was formerly the newspaper archive».`],
      ['Exhibition space', 'i', `Gumbaz ostida yorug'lik eksponatlarga zarar beradi; «we have therefore enclosed the old courtyard».`],
      ['24-hour study zone', 'g', `Xavfsizlik sababli: «adjacent to the staff entrance», chunki bu eshik alohida qulflanadi.`],
    ],
  ),
);

// ═════════════════════════════ 5-qism: dialoglar, variantli savollar ═════════════════════════════

const P5_INTRO = `NARRATOR: Part 5. You will hear three conversations. For each question, choose the correct answer A, B or C. You will hear the recording twice.`;

const p5b1 = test(
  5,
  1,
  `
${P5_INTRO}
NARRATOR: Conversation 1. You will hear two friends talking about a birthday present.
A: It's Kate's birthday on Friday. Have you got any ideas for a present?
B: I thought about a book, but she reads everything on her tablet these days.
A: True. What about tickets for that concert in town? She loves that band.
B: They're sold out. I checked yesterday. Hmm, she's always complaining that she's cold in the office. What about a nice warm scarf?
A: Perfect! There's a lovely one at the market for thirty pounds.
B: Thirty? If we ask Tom to join us, that's only ten each.
A: Tom's away this week, though. Let's just split it between the two of us.
B: Fine. Fifteen each, then.
NARRATOR: Conversation 2. You will hear a student talking to his teacher.
B: Mr Collins, can I talk to you about the museum trip next week?
D: Of course, Ali. Have you lost the letter for your parents?
B: No, my parents have already signed it. The problem is that I've got a dentist's appointment that morning, and it took two months to get it.
D: I see. Well, the group will be at the museum until about one, and we're back at school at two. Why don't you come and meet us at the museum after your appointment? I'll tell the guide.
B: My dad could drive me there. That would be great, thanks.
NARRATOR: Conversation 3. You will hear a boy talking to his mother about a job.
B: Mum, the café on the corner is looking for weekend staff. I'd really like to apply.
A: Hmm. I'm not against it, but what about your exams?
B: It's only Sunday mornings, from eight till twelve. I'd still have all of Saturday to study.
A: Well, it would be good for you to earn your own money. As long as your marks don't go down, I'm happy for you to do it.
B: Thanks, Mum! I'll go and ask them this afternoon.
`,
  [
    mc(`Conversation 1. What will the friends buy for Kate?`, [`a book`, `concert tickets`, `a scarf`], 'c', `Kitob kerak emas (planshetda o'qiydi), chiptalar sotilib bo'lgan; «What about a nice warm scarf?» — «Perfect!»`),
    mc(`Conversation 1. How much will each friend pay?`, [`£10`, `£15`, `£30`], 'b', `Tom qatnasha olmaydi, shuning uchun 30 funt ikkiga bo'linadi: «Fifteen each, then».`),
    mc(`Conversation 2. Why might Ali miss part of the trip?`, [`He has lost the letter.`, `He has a medical appointment.`, `His parents have not agreed.`], 'b', `«I've got a dentist's appointment that morning». Xatni ota-onasi allaqachon imzolagan.`),
    mc(`Conversation 2. What does the teacher suggest?`, [`joining the group at the museum later`, `going on the next trip instead`, `meeting the group at school at two`], 'a', `«Why don't you come and meet us at the museum after your appointment?» Soat ikki — guruhning maktabga qaytish vaqti.`),
    mc(`Conversation 3. How does the mother feel about the job?`, [`She is against the idea.`, `She is worried about his safety.`, `She agrees on one condition.`], 'c', `«As long as your marks don't go down, I'm happy» — shart bilan rozi bo'ladi.`),
    mc(`Conversation 3. When would the boy work?`, [`on Sunday mornings`, `on Saturday mornings`, `every weekend afternoon`], 'a', `«It's only Sunday mornings, from eight till twelve». Shanba — dars qilish uchun.`),
  ],
);

const p5b2 = test(
  5,
  2,
  `
${P5_INTRO}
NARRATOR: Conversation 1. You will hear two colleagues talking about their new office.
B: So, how are you finding the new open-plan layout?
A: Honestly? I thought the noise would be the worst part, but you get used to it surprisingly quickly. What I can't stand is having to make calls to clients with half the department listening in. Some of those conversations are confidential.
B: You could always book one of the small meeting rooms.
A: I've tried. They're booked solid by nine o'clock every day.
B: Then how about asking Diane if you can work from home on the days you've got the most client calls? She's quite flexible about that kind of thing.
A: That's not a bad idea, actually. I'll see how next week goes first.
NARRATOR: Conversation 2. You will hear a radio presenter interviewing a young chess player.
B: You became national champion at sixteen. Is it simply natural talent?
A: People like to think so, but I'd say it's mostly hours. I played four or five hours a day for years. My coach was great, of course, but talent helps you start. It doesn't keep you going.
B: Many young players now train with computer programs. Do you?
A: I do, but carefully. The engines tell you the best move, but not why it's the best move. If you rely on them too much, you stop thinking for yourself. So I only use them to check my games afterwards, never while I'm preparing.
NARRATOR: Conversation 3. You will hear two friends talking about a documentary.
A: Did you watch that documentary about cheap clothing last night?
B: I did. I knew the factory workers were badly paid, but I had no idea how much ends up in landfill. They said most items are worn fewer than ten times before they're thrown away.
A: It made me feel so guilty. I'm thinking of not buying any new clothes for a whole year.
B: A whole year? You'd never manage it. You bought three jackets last month.
A: Hmm, maybe not. But I could at least buy second-hand from now on.
B: Now that sounds more realistic.
`,
  [
    mc(`Conversation 1. What does the woman dislike most about the new office?`, [`the level of noise`, `the lack of privacy for phone calls`, `the shortage of desks`], 'b', `Shovqinga ko'nikkan; «What I can't stand is having to make calls to clients with half the department listening in».`),
    mc(`Conversation 1. What does the man finally suggest?`, [`booking a meeting room in advance`, `complaining to the manager about the layout`, `working from home on certain days`], 'c', `Majlis xonalari doim band; oxirgi taklif: «work from home on the days you've got the most client calls».`),
    mc(`Conversation 2. What does the chess player believe was the main reason for her success?`, [`hard work`, `natural talent`, `her coach`], 'a', `«I'd say it's mostly hours» — ko'p soatlik mehnat. Iste'dod faqat «helps you start».`),
    mc(`Conversation 2. What is her attitude to chess software?`, [`It is essential for modern players.`, `It is harmful and should be avoided.`, `It is useful if used in a limited way.`], 'c', `«I do, but carefully» — dasturdan faqat o'yinlardan keyin tekshirish uchun foydalanadi.`),
    mc(`Conversation 3. What surprised the man in the documentary?`, [`how little factory workers earn`, `how much clothing is thrown away`, `how cheap the clothes are`], 'b', `Kam maoshni bilgan («I knew»); hayratlantirgani — «how much ends up in landfill».`),
    mc(`Conversation 3. What is the woman likely to do?`, [`buy used clothes instead of new ones`, `stop buying clothes for a year`, `return the jackets she bought`], 'a', `Bir yillik rejadan voz kechadi: «I could at least buy second-hand from now on», do'sti buni «more realistic» deydi.`),
  ],
);

const p5c1 = test(
  5,
  3,
  `
${P5_INTRO}
NARRATOR: Conversation 1. You will hear two academics discussing a new book.
A: Have you read Harper's new book on rural migration?
B: I have. The research is meticulous, as you'd expect from her. But the conclusions seem to me to go well beyond what the data can support. She more or less claims to have found the cause of rural decline.
A: I read it more charitably, I think. She's offering a hypothesis, and she's quite open about the limitations in the final chapter.
B: Which most readers will never reach. The reviewers certainly didn't.
A: Fair point. And the way it's being reported in the press is unhelpful, whatever she intended. One headline called it the final word on the subject.
NARRATOR: Conversation 2. You will hear an employee talking to her manager.
A: I've been leading the client team informally for over a year now, and I'd like that to be recognised.
B: Nobody's questioning the work you've done, Rachel. The issue is timing. There's a restructure coming in the spring, and I'd rather not create a role that might disappear four months later.
A: So I'm just supposed to wait?
B: Not entirely. I can put through a pay adjustment now that reflects the extra responsibility, and I'll make sure your name is on the table when the new structure is agreed.
A: Well, I suppose that's something. It isn't what I was hoping for, though.
NARRATOR: Conversation 3. You will hear two friends talking about a school reunion.
B: Are you going to the school reunion next month?
A: I keep changing my mind. It's not that I've got anything against anyone. It's more that everyone will want to talk about what they've achieved, and I'm between jobs at the moment. I'd rather not spend the whole evening explaining myself.
B: You know, half the people in that room will be feeling exactly the same way. Nobody's life is quite what it looks like online.
A: Maybe. I'll decide nearer the time.
`,
  [
    mc(`Conversation 1. What is the man's main criticism of the book?`, [`It is poorly researched.`, `Its conclusions are overstated.`, `It ignores the views of rural people.`], 'b', `Tadqiqot «meticulous», ammo «the conclusions... go well beyond what the data can support» — xulosalar bo'rttirilgan.`),
    mc(`Conversation 1. What do the two speakers agree about?`, [`The press coverage has been misleading.`, `The final chapter is the weakest part.`, `The data are insufficient.`], 'a', `Ayol «Fair point» deydi va matbuot yoritishini «unhelpful» deb ataydi; erkak ham sharhlovchilarni tanqid qiladi. Ma'lumotlar yetarliligi bo'yicha fikrlari farq qiladi.`),
    mc(`Conversation 2. Why is the manager reluctant to promote Rachel now?`, [`He doubts her ability to lead.`, `There is no money for a new role.`, `The organisation is about to change.`], 'c', `«There's a restructure coming in the spring» — lavozim to'rt oydan keyin yo'qolishi mumkin. Uning ishiga shubha yo'q: «Nobody's questioning the work».`),
    mc(`Conversation 2. How does Rachel feel about the manager's offer?`, [`delighted`, `partly satisfied`, `insulted`], 'b', `«I suppose that's something. It isn't what I was hoping for» — qisman qoniqqan, xursand ham, xafa ham emas.`),
    mc(`Conversation 3. Why is the woman unsure about going to the reunion?`, [`She feels self-conscious about her current situation.`, `She did not get on with her classmates.`, `She is too busy looking for work.`], 'a', `«I'm between jobs at the moment. I'd rather not spend the whole evening explaining myself» — hozirgi holatidan noqulay his qiladi. Hech kimga qarshi emas.`),
    mc(`Conversation 3. What does the man imply?`, [`She would be wise to stay at home.`, `Other people may be less successful than they appear.`, `Social media is a waste of time.`], 'b', `«Nobody's life is quite what it looks like online» — boshqalar ham ko'rinishidagidek muvaffaqiyatli emas, degan ishora.`),
  ],
);

// ═════════════════════════════ 6-qism: ma'ruza, gap to'ldirish ═════════════════════════════

const p6b1 = test(
  6,
  1,
  `
NARRATOR: Part 6. You will hear part of a talk about honey bees. For each question, write ONE WORD and/or A NUMBER. You will hear the recording twice. You now have twenty seconds to look at the questions.
A: Good afternoon, everyone. Today I'm going to talk about one of the most useful insects in the world, the honey bee.
A: Let's start with the colony, which is what we call a group of bees living together. Some books will tell you that a colony has about twenty thousand bees, and that's true in winter. But in summer, a healthy colony can contain up to fifty thousand bees.
A: Every colony has just one queen. Her main job is laying eggs, and she's very good at it. In the busy season, she can lay up to two thousand eggs a day.
A: Almost all the other bees are workers, and all the workers are female. The male bees are called drones. They don't collect food and they don't have a sting. Their only job is to mate with a queen.
A: Worker bees work extremely hard, and so their lives are short. In winter a worker can live for several months, but in summer she lives for only about six weeks.
A: One of the most amazing things about bees is how they communicate. When a bee finds a good place full of flowers, she goes back to the hive and tells the others where it is by dancing. The direction and length of the dance show the way to the food.
A: Unfortunately, bees are in trouble in many countries. There are fewer wild flowers than there used to be, but one of the biggest threats is the use of pesticides on farms, which can kill bees or confuse them so they can't find their way home.
A: So what can you do to help? Plant flowers that bees love. My favourite is lavender. It's easy to grow, it smells wonderful, and bees can't get enough of it.
`,
  [
    gap(`Honey bees\n\nIn summer, a colony can contain up to ______ bees`, ['50000', '50,000', 'fifty thousand'], `Yigirma ming — qishki raqam; «in summer, a healthy colony can contain up to fifty thousand bees».`),
    gap(`The queen can lay up to ______ eggs a day`, ['2000', '2,000', 'two thousand'], `«she can lay up to two thousand eggs a day».`),
    gap(`Male bees are called ______`, ['drones', 'drone'], `«The male bees are called drones».`),
    gap(`In summer, a worker bee lives for about six ______`, ['weeks'], `Qishda bir necha oy, yozda esa «only about six weeks».`),
    gap(`Bees show other bees where food is by ______`, ['dancing', 'dance', 'dances'], `«tells the others where it is by dancing».`),
    gap(`One of the biggest threats to bees: ______ used on farms`, ['pesticides', 'pesticide'], `Yovvoyi gullar kamaygani ham aytiladi, lekin «one of the biggest threats is the use of pesticides».`),
    gap(`Recommended plant for gardens: ______`, ['lavender'], `«My favourite is lavender».`),
  ],
);

const p6b2 = test(
  6,
  2,
  `
NARRATOR: Part 6. You will hear part of a lecture about sleep. For each question, write ONE WORD and/or A NUMBER. You will hear the recording twice. You now have twenty seconds to look at the questions.
A: Good morning. Today's lecture is about something we all do, but rarely think about: sleep. And in particular, why teenagers seem to find it so difficult to get up in the morning.
A: Let's begin with the basics. Most adults need between seven and nine hours of sleep a night. Some people claim they can manage on five or six, but research suggests that very few of them are actually functioning at their best.
A: Sleep isn't one continuous state. We move through a series of cycles, each lasting about ninety minutes. Within each cycle there are lighter and deeper stages, and then a stage known as REM, which stands for rapid eye movement. Most of our dreaming takes place during REM sleep.
A: What controls when we feel sleepy? A key role is played by a hormone called melatonin. Levels of melatonin rise in the evening as it gets dark. The problem is that blue light, the kind produced by phone and laptop screens, reduces the amount of melatonin we produce, which is one reason why scrolling in bed keeps us awake.
A: Now, teenagers. During adolescence, the body clock shifts later, by up to two hours. So a teenager who feels tired at eleven p.m. is, biologically speaking, a bit like an adult who is being asked to go to sleep at nine. It isn't laziness; it's biology.
A: Some schools have taken this seriously. One secondary school in England moved its start time from eight thirty to ten o'clock for a trial period. The results were interesting. Exam grades improved slightly, but the most dramatic change was in attendance, which rose sharply, particularly among older students.
A: Next week we'll look at what happens when sleep goes wrong, including insomnia.
`,
  [
    gap(`Sleep\n\nMost adults need between seven and ______ hours of sleep`, ['9', 'nine'], `«between seven and nine hours». Besh-olti soat — ba'zi odamlarning da'vosi.`),
    gap(`Each sleep cycle lasts about ______ minutes`, ['90', 'ninety'], `«a series of cycles, each lasting about ninety minutes».`),
    gap(`Most dreaming happens during ______ sleep`, ['REM'], `«Most of our dreaming takes place during REM sleep».`),
    gap(`Blue light from screens reduces the hormone ______`, ['melatonin'], `«blue light... reduces the amount of melatonin we produce».`),
    gap(`In adolescence, the body clock shifts later by up to ______ hours`, ['2', 'two'], `«the body clock shifts later, by up to two hours».`),
    gap(`School trial: new start time of ______ o'clock`, ['10', 'ten'], `Boshlanish vaqti 8.30 dan «ten o'clock» ga o'zgartirilgan.`),
    gap(`The biggest improvement was in students' ______`, ['attendance'], `Baholar biroz yaxshilangan, lekin «the most dramatic change was in attendance».`),
  ],
);

const p6c1 = test(
  6,
  3,
  `
NARRATOR: Part 6. You will hear part of a lecture about urban heat islands. For each question, write ONE WORD and/or A NUMBER. You will hear the recording twice. You now have twenty seconds to look at the questions.
A: Good afternoon. In today's session I want to look at a phenomenon that is becoming increasingly important as cities grow and summers become hotter: the urban heat island.
A: Put simply, a heat island is an urban area that is significantly warmer than the countryside around it. The difference can be striking. Measurements in a number of European cities have shown city centres to be up to seven degrees Celsius warmer than nearby rural areas. Interestingly, the gap is usually modest during the day. The effect is at its strongest at night, when the city releases the heat it has stored since the morning.
A: Why does this happen? Partly it's a matter of materials. Dark surfaces, such as asphalt, or tarmac as it's often called, absorb a great deal of solar energy. Scientists describe a surface's ability to reflect sunlight using a term you may not have come across: albedo. A surface with a high albedo, like fresh snow, reflects most of the light that falls on it. Dark roads and roofs have a very low albedo.
A: This suggests one obvious remedy: making surfaces lighter. In one study, painting the roofs of a group of houses white reduced indoor temperatures on hot afternoons by two and a half degrees, which may not sound like much, but it can make a considerable difference to comfort and energy use.
A: Vegetation is the other major tool. Trees cool the air in two ways. The first is obvious: they provide shade. The second is less visible. Trees release water vapour through their leaves, a process called transpiration, and this draws heat from the surrounding air, much as sweating cools the human body.
A: Why does all this matter? Because heat kills. During heatwaves, the risk is greatest for elderly people, particularly those who live alone in upper-floor flats, where heat accumulates.
A: I'd add one word of caution. Planting trees is not a simple fix. In many cities facing hotter summers, rainfall is also declining, so any planting scheme has to be considered alongside water supply. A street of dying trees cools nobody.
`,
  [
    gap(`Urban heat islands\n\nCity centres can be up to ______ °C warmer than nearby rural areas`, ['7', 'seven'], `«up to seven degrees Celsius warmer than nearby rural areas».`),
    gap(`The effect is strongest at ______`, ['night', 'nighttime', 'night-time'], `Kunduzi farq kichik; «The effect is at its strongest at night».`),
    gap(`Dark surfaces such as ______ absorb a lot of solar energy`, ['asphalt', 'tarmac'], `«Dark surfaces, such as asphalt, or tarmac as it's often called» — ikkala so'z ham qabul qilinadi.`),
    gap(`A surface's ability to reflect sunlight is called its ______`, ['albedo'], `«Scientists describe a surface's ability to reflect sunlight using... albedo».`),
    gap(`White roofs reduced indoor temperatures by ______ degrees`, ['2.5', '2,5', 'two and a half'], `«reduced indoor temperatures... by two and a half degrees».`),
    gap(`Trees also cool the air through a process called ______`, ['transpiration', 'evapotranspiration'], `Soyadan tashqari ikkinchi usul: «a process called transpiration».`),
    gap(`During heatwaves, the risk is greatest for ______ people`, ['elderly', 'older', 'old'], `«the risk is greatest for elderly people», ayniqsa yuqori qavatlarda yolg'iz yashovchilar uchun.`),
    gap(`Tree planting must be considered alongside ______ supply`, ['water'], `«any planting scheme has to be considered alongside water supply».`),
  ],
);

const tests: SeedTest[] = [p1b1, p1b2, p1c1, p2b1, p2b2, p2c1, p3b1, p3b2, p3c1, p4b1, p4b2, p4c1, p5b1, p5b2, p5c1, p6b1, p6b2, p6c1];

export default tests;
