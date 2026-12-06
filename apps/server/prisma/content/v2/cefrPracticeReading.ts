/** CEFR Multilevel — Reading mashqlari (PrepPoint v2). Barcha matnlar original. */
import type { SeedQuestion, SeedTest } from '../types';
import { CEFR_TOPICS } from '../../catalog';

const R = CEFR_TOPICS.reading; // R[0] = 1-qism ... R[4] = 5-qism
type Lv = 1 | 2 | 3;
const LEVEL = { 1: 'B1', 2: 'B2', 3: 'C1' } as const;

/** Rasmiy uslubdagi ko'rsatmalar (passage.body birinchi qatori). */
const INSTR = {
  1: 'Read the text. Fill in each gap with ONE word.',
  2: 'Read the texts (A–J) and the statements. Which text does each statement describe? Choose the correct letter. There are TWO extra texts which you do not need to use.',
  3: 'Read the text. Choose the correct heading for each paragraph (A–F) from the list of headings. There are TWO extra headings which you do not need to use.',
  4: 'Read the text. For the first four questions, choose the correct answer A, B, C or D. For the remaining questions, decide if the statements are TRUE, FALSE or NOT GIVEN.',
  5: 'Read the text. Complete the summary with ONE WORD and/or A NUMBER from the text. Then choose the correct answer A, B, C or D.',
} as const;

function test(n: 1 | 2 | 3 | 4 | 5, d: Lv, minutes: number, passageTitle: string, body: string, questions: SeedQuestion[]): SeedTest {
  return {
    exam: 'cefr',
    subject: 'ingliz-tili',
    kind: 'practice',
    title: `CEFR Reading ${n}-qism: ${LEVEL[d]} mashq`,
    topic: R[n - 1],
    minutes,
    sections: [
      {
        title: `Reading ${n}-qism`,
        skill: 'reading',
        passage: { title: passageTitle, body: `*${INSTR[n]}*\n\n${body.trim()}` },
        questions: questions.map((q) => ({ ...q, difficulty: d })),
      },
    ],
  };
}

const gap = (prompt: string, correct: string | string[], explanation: string): SeedQuestion => ({ type: 'short', prompt, correct, explanation });
const mc = (prompt: string, options: string[], correct: string, explanation: string): SeedQuestion => ({ type: 'single', prompt, options, correct, explanation });
const tf = (prompt: string, correct: 'true' | 'false' | 'not_given', explanation: string): SeedQuestion => ({ type: 'tfng', prompt, correct, explanation });
/** Umumiy variantlar ro'yxati bilan moslash (2- va 3-qism). */
const pick = (options: string[]) => (prompt: string, correct: string, explanation: string): SeedQuestion => mc(prompt, options, correct, explanation);

const ONE = 'Write ONE word.';
const SUM = 'Complete the summary. Write ONE WORD and/or A NUMBER from the text.';

// ═════════════════════════════ 1-qism: gap to'ldirish (bitta so'z) ═════════════════════════════

const p1b1 = test(
  1,
  1,
  8,
  'A Library That Never Sleeps',
  `
Last year the city library in our neighbourhood started opening **(1) ______** weekends, and it has quickly become one of the most popular places in town. On Saturday mornings you can see families sitting together, students preparing **(2) ______** exams and older people reading the newspapers. The library also lends out board games, so many teenagers come in the afternoon instead **(3) ______** staying at home.

Membership is free, but you need to show an identity card **(4) ______** you join. Visitors say the best thing about the library is the quiet garden at the back, **(5) ______** you can read in the shade during the summer. The manager, who has worked there for **(6) ______** than twenty years, says she has never seen it so busy.
`,
  [
    gap(`${ONE}\n\n(1) Last year the city library in our neighbourhood started opening ______ weekends.`, ['at', 'on'], "«at weekends» — Britaniya ingliz tilida, «on weekends» — Amerika variantida ishlatiladi; ikkalasi ham to'g'ri. Hafta kunlari uchun «at/on» predlogi kerak, «in» bu yerda mos emas."),
    gap(`${ONE}\n\n(2) You can see families sitting together, students preparing ______ exams and older people reading the newspapers.`, 'for', "«prepare for something» — biror narsaga tayyorlanmoq. Fe'l doimo «for» predlogi bilan keladi."),
    gap(`${ONE}\n\n(3) Many teenagers come in the afternoon instead ______ staying at home.`, 'of', "«instead of + -ing» — «...ning o'rniga» degan turg'un birikma. «Staying» -ing shaklida bo'lgani ham «of» ni talab qiladi."),
    gap(`${ONE}\n\n(4) Membership is free, but you need to show an identity card ______ you join.`, ['when', 'before', 'if', 'as'], "Bu yerda vaqt bog'lovchisi kerak: «when you join» (a'zo bo'lganingizda) yoki «before you join». Ma'no bo'yicha bir nechta bog'lovchi mos keladi."),
    gap(`${ONE}\n\n(5) The best thing about the library is the quiet garden at the back, ______ you can read in the shade during the summer.`, 'where', "Joyni («garden») izohlovchi nisbiy olmosh — «where». «Which» bo'lmaydi, chunki gapda «in it» yo'q: «where you can read» = «in which you can read»."),
    gap(`${ONE}\n\n(6) The manager, who has worked there for ______ than twenty years, says she has never seen it so busy.`, 'more', "«more than twenty years» — yigirma yildan ortiq. Keyingi «than» so'zi qiyosiy daraja («more» yoki «less») kerakligini ko'rsatadi; mantiqan «more» mos."),
  ],
);

const p1b2 = test(
  1,
  2,
  10,
  'Second-Hand, First Choice',
  `
Buying second-hand clothes used to be something people did only **(1) ______** they could not afford anything new. Today, **(2) ______**, it has become a lifestyle choice, especially among young people. Online platforms make it easy to sell a jacket you no longer wear and buy one that someone else has **(3) ______** rid of.

Supporters argue that the habit reduces waste, since the fashion industry is responsible **(4) ______** a huge amount of pollution. Critics, on the other hand, point out that cheap second-hand items encourage people to buy even more than they need, **(5) ______** means the problem does not really disappear.

Whatever your view, it is hard to deny that attitudes have changed. A decade ago, few people would have admitted to wearing someone else's clothes; now many are proud of **(6) ______**. As one student put it, "A good find is worth far more than a label." It remains to be **(7) ______** whether the trend will last.
`,
  [
    gap(`${ONE}\n\n(1) Buying second-hand clothes used to be something people did only ______ they could not afford anything new.`, ['if', 'when', 'because'], "Shart yoki sabab bog'lovchisi kerak: «only if/when they could not afford» — faqat yangisiga puli yetmaganda. Uchala variant ham ma'noni saqlaydi."),
    gap(`${ONE}\n\n(2) Today, ______, it has become a lifestyle choice, especially among young people.`, 'however', "Vergullar orasidagi bog'lovchi oldingi gapga qarama-qarshilikni bildiradi: avval — majburiyat, endi — tanlov. Shu holatda «however» ishlatiladi; «but» vergullar orasida turmaydi."),
    gap(`${ONE}\n\n(3) Buy one that someone else has ______ rid of.`, ['got', 'gotten'], "«get rid of» — biror narsadan qutulmoq. Present Perfect da «has got rid of» (Amerika variantida «has gotten»)."),
    gap(`${ONE}\n\n(4) The fashion industry is responsible ______ a huge amount of pollution.`, 'for', "«be responsible for something» — biror narsa uchun javobgar bo'lmoq. Sifat doimo «for» predlogi bilan keladi."),
    gap(`${ONE}\n\n(5) Cheap second-hand items encourage people to buy even more than they need, ______ means the problem does not really disappear.`, 'which', "Vergul bilan butun oldingi fikrga ishora qiluvchi nisbiy olmosh — «which». «That» vergul bilan ishlatilmaydi, «what» esa bu yerda grammatik emas."),
    gap(`${ONE}\n\n(6) Now many are proud of ______.`, 'it', "«be proud of it» — bundan faxrlanmoq; «it» ishlatilgan kiyim kiyish odatini bildiradi. Predlogdan keyin ot yoki olmosh kerak."),
    gap(`${ONE}\n\n(7) It remains to be ______ whether the trend will last.`, 'seen', "«It remains to be seen» — «hali noma'lum, vaqt ko'rsatadi» degan turg'un ibora. Passiv shakl bo'lgani uchun III shakl «seen» kerak."),
  ],
);

const p1b3 = test(
  1,
  3,
  10,
  'In Praise of Boredom',
  `
Few of us would describe boredom as a pleasant experience, yet a growing body of research suggests that it may be **(1) ______** more useful than we assume. When the mind has nothing to hold **(2) ______** attention, it begins to wander, and it is precisely in these moments that people tend to come up with original ideas.

The problem is that we rarely allow ourselves to be bored any **(3) ______**. The moment a queue slows down or a bus is late, most of us reach for our phones, filling every empty minute with messages, videos or news. **(4) ______** this may feel harmless, some psychologists warn that constant stimulation leaves little room for reflection. If we **(5) ______** to put our devices away more often, they argue, we might find that our thinking becomes clearer and our moods more stable.

None of this means that boredom should be sought out for **(6) ______** own sake. Rather, it should be accepted as a normal part of life **(7) ______** than something to be avoided at all costs. After all, as one researcher puts it, a mind that is never idle is a mind that never has the chance to catch **(8) ______** with itself.
`,
  [
    gap(`${ONE}\n\n(1) A growing body of research suggests that it may be ______ more useful than we assume.`, ['far', 'much', 'considerably', 'rather'], "Qiyosiy darajani («more useful») kuchaytiruvchi so'z kerak: «far / much more useful». «Very more» degan birikma noto'g'ri."),
    gap(`${ONE}\n\n(2) When the mind has nothing to hold ______ attention, it begins to wander.`, 'its', "«hold its attention» — uning (ongning) diqqatini ushlab turmoq. Egalik olmoshi «the mind» ga qaytadi, shuning uchun «its» (apostrofsiz)."),
    gap(`${ONE}\n\n(3) We rarely allow ourselves to be bored any ______.`, ['longer', 'more'], "«not ... any longer / any more» — endi ...maydi. «Rarely» inkor ma'nosini beradi, shuning uchun «any longer» birikmasi qo'llanadi."),
    gap(`${ONE}\n\n(4) ______ this may feel harmless, some psychologists warn that constant stimulation leaves little room for reflection.`, ['although', 'while', 'though', 'whilst'], "Ikki qarama-qarshi fikrni bog'lovchi to'siqsiz bog'lovchi kerak: «Although this may feel harmless, ...». «However» gap boshida vergulsiz ergash gap yasay olmaydi."),
    gap(`${ONE}\n\n(5) If we ______ to put our devices away more often, they argue, we might find that our thinking becomes clearer.`, 'were', "«If we were to + fe'l» — gipotetik shart (2-tur shart gapning rasmiyroq shakli). Bosh gapdagi «might find» ham shuni tasdiqlaydi."),
    gap(`${ONE}\n\n(6) None of this means that boredom should be sought out for ______ own sake.`, 'its', "«for its own sake» — o'zi uchun, boshqa maqsadsiz. Egalik olmoshi «boredom» ga qaytadi."),
    gap(`${ONE}\n\n(7) It should be accepted as a normal part of life ______ than something to be avoided at all costs.`, 'rather', "«rather than» — «...dan ko'ra, ...ning o'rniga». Keyingi «than» so'zi va ikki narsaning qarshilantirilishi «rather» ni talab qiladi."),
    gap(`${ONE}\n\n(8) A mind that is never idle is a mind that never has the chance to catch ______ with itself.`, 'up', "«catch up with» — yetib olmoq, orqada qolgan narsani to'ldirmoq. Frazali fe'l «up» yuklamasisiz to'liq bo'lmaydi."),
  ],
);

// ═════════════════════════════ 2-qism: e'lonlarni moslash ═════════════════════════════

const CLUBS = [
  'A — Sunrise Swimming Club',
  'B — Pixel Coding School',
  'C — Green Hands Volunteers',
  'D — Chess Corner',
  'E — Lens and Light Photography',
  'F — Silk Road Cooking Studio',
  'G — Talk Time English',
  'H — Mountain Path Hiking',
  'I — Brush Up Art Class',
  'J — Fast Feet Dance School',
];
const club = pick(CLUBS);

const p2b1 = test(
  2,
  1,
  12,
  'Summer Activities for Young People',
  `
**A — Sunrise Swimming Club**
Lessons for beginners and improvers aged 10–16. Groups have no more than eight swimmers, so every child gets attention from the coach. Tuesdays and Thursdays, 5–6 pm. Bring your own towel; caps are provided free.

**B — Pixel Coding School**
Learn to build simple computer games in ten weeks. All classes are online, so you can join from any town in the country. You only need a laptop and a good internet connection.

**C — Green Hands Volunteers**
Help us plant trees in city parks every Sunday morning. No experience is needed, and gloves and tools are provided. Volunteers receive an official certificate after twenty hours of work.

**D — Chess Corner**
A weekly club at the central library for players of all levels. Members play friendly games on Saturdays and can enter the city tournament every spring. Membership costs nothing.

**E — Lens and Light Photography**
A six-week course for anyone who wants to take better pictures with a phone. Each class ends with a walk around the old town so that you can practise what you have learned.

**F — Silk Road Cooking Studio**
Cook traditional dishes with a professional chef. Every class finishes with everyone sitting down to enjoy the meal together. All ingredients are included in the price. Weekend classes only.

**G — Talk Time English**
Improve your speaking in small conversation groups led by university students. Meetings take place in a café near the metro, and your first session is free.

**H — Mountain Path Hiking**
Day trips to the hills outside the city every other Saturday. The bus leaves at 7 am. Suitable for fit walkers over 14; anyone under 16 must come with a parent.

**I — Brush Up Art Class**
Painting and drawing for complete beginners. We provide all the paper, paints and brushes, so you do not need to buy anything. Evening classes on Mondays.

**J — Fast Feet Dance School**
Modern dance for teenagers, three times a week. At the end of every term, students perform in a show in front of their families and friends.
`,
  [
    club('Nadia wants to learn a new skill without leaving her home.', 'b', "B matnida: «All classes are online, so you can join from any town». Uydan chiqmasdan o'rganish faqat shu yerda mumkin."),
    club('Timur would like to do something useful for his city and receive a document to prove it.', 'c', "C matni: daraxt ekish — shahar uchun foydali ish, va «Volunteers receive an official certificate». Hujjat (certificate) aynan shu yerda tilga olingan."),
    club('Lola wants to try a creative hobby but does not want to spend money on equipment.', 'i', "I matni: «We provide all the paper, paints and brushes, so you do not need to buy anything». C da ham asboblar beriladi, lekin u ijodiy mashg'ulot emas."),
    club('Sardor enjoys competing against other people but cannot afford to pay a fee.', 'd', "D matnida shahar turniri («city tournament») bor va «Membership costs nothing». Musobaqa va bepullik birga faqat shu yerda."),
    club('Malika would like to eat what she has prepared at the end of each session.', 'f', "F matni: «Every class finishes with everyone sitting down to enjoy the meal together». Tayyorlangan taomni yeyish aynan shu yerda."),
    club('Bekzod, who is 15, wants to spend a day in the countryside with his father.', 'h', "H matni: shahar tashqarisidagi tepaliklarga sayohat va «anyone under 16 must come with a parent». 15 yoshli Bekzod otasi bilan borishi kerak va mumkin."),
    club('Dilnoza loves performing in front of an audience.', 'j', "J matni: «students perform in a show in front of their families and friends». Tomoshabinlar oldida chiqish faqat shu e'londa bor."),
    club('Aziz wants to improve at a sport and prefers to be taught in a small group.', 'a', "A matni: suzish — sport, va «Groups have no more than eight swimmers». G da ham kichik guruh bor, lekin u sport emas, ingliz tili."),
  ],
);

const PODCASTS = [
  'A — The Long Answer',
  'B — Money Matters Monday',
  'C — Overheard',
  "D — The Founders' Table",
  'E — Quiet Hour',
  'F — Past Lives',
  'G — Pitch Side',
  'H — Brain Gym',
  'I — Second Language, First Class',
  'J — Green Shift',
];
const pod = pick(PODCASTS);

const p2b2 = test(
  2,
  2,
  12,
  'Podcasts Worth a Listen',
  `
**A — The Long Answer**
Each episode takes one big question — Why do we dream? Can we slow down ageing? — and spends an hour exploring it with two scientists who frequently disagree. Not one for a quick listen on the bus.

**B — Money Matters Monday**
A weekly fifteen-minute show for students and young workers dealing with their first salary or grant. The hosts answer listeners' questions about saving, budgeting and staying out of debt.

**C — Overheard**
Real conversations recorded in markets, taxis and cafés around the world, followed by short notes on slang and pronunciation. Popular with learners who want to hear English as people actually speak it.

**D — The Founders' Table**
Interviews with people who built businesses from nothing. Guests are refreshingly honest about the decisions they regret, and every episode ends with one practical tip.

**E — Quiet Hour**
Calm stories read slowly over soft music. There is no real plot to follow, which is exactly the point: the show is designed to help you switch off at the end of the day and drift away.

**F — Past Lives**
Historians bring forgotten people back to life, from medieval merchants to factory workers. Episodes are released as series of six, and each one builds on the last.

**G — Pitch Side**
Two former footballers discuss the weekend's matches. Expect strong opinions and plenty of jokes. Listeners can phone in during the Sunday evening recording, which goes out live.

**H — Brain Gym**
Every episode sets three puzzles, from logic problems to word games. You pause the recording, work out your answer, then hear the solution explained step by step.

**I — Second Language, First Class**
A teacher and her students talk about preparing for international English exams. Each week includes a practice interview recorded in the studio, followed by detailed feedback.

**J — Green Shift**
Reports on small projects that are making a real difference to the environment, such as a village that recycles all of its plastic. Every episode suggests ways listeners can get involved.
`,
  [
    pod('This would suit someone who has difficulty getting to sleep.', 'e', "E matni: «designed to help you switch off at the end of the day and drift away». «Drift away» — uyquga ketmoq ma'nosida."),
    pod('Listeners can take part while the programme is being recorded.', 'g', "G matni: «Listeners can phone in during the Sunday evening recording, which goes out live». Jonli efirda qatnashish faqat shu yerda."),
    pod('You will understand it best if you start from the first episode.', 'f', "F matni: «Episodes are released as series of six, and each one builds on the last». Har epizod oldingisiga tayanadi, demak boshidan tinglash kerak."),
    pod('It features experts who do not always share the same view.', 'a', "A matni: «two scientists who frequently disagree». G dagi futbolchilar ham fikr bildiradi, lekin ular bir-biriga qarshi chiqishi aytilmagan va ular olim emas."),
    pod('It would be useful for someone who has just started earning money.', 'b', "B matni: «young workers dealing with their first salary» — birinchi maoshni boshqarish. Shu sababli yangi ish boshlagan odamga mos."),
    pod('It gives listeners a chance to test their own thinking.', 'h', "H matni: «You pause the recording, work out your answer» — tinglovchi o'zi topishmoqni yechadi. Bu o'z fikrlashini sinash degani."),
    pod('Guests speak openly about choices that did not work out.', 'd', "D matni: «Guests are refreshingly honest about the decisions they regret». «Regret» — afsuslanish, ya'ni muvaffaqiyatsiz qarorlar."),
    pod('It could help a candidate prepare for the speaking part of a test.', 'i', "I matni: imtihonga tayyorlanish va «a practice interview recorded in the studio». C ham til o'rganuvchilarga mos, lekin u imtihon yoki gapirishni mashq qilish haqida emas."),
  ],
);

const BOOKS = [
  'A — The Borrowed Hour',
  'B — Thin Air',
  'C — Small Worlds',
  'D — Paper Cities',
  'E — The Listening Cure',
  'F — Salt and Silver',
  'G — Against Efficiency',
  'H — Ordinary Genius',
  'I — The Second Draft',
  'J — Weathered',
];
const book = pick(BOOKS);

const p2b3 = test(
  2,
  3,
  14,
  'New Non-Fiction: Our Pick of the Season',
  `
**A — The Borrowed Hour**
A cultural history of the clock. The author argues that factory time did not merely measure work; it quietly reshaped how people thought about leisure, punctuality and even moral character.

**B — Thin Air**
Part memoir, part science, this account of a failed mountain expedition examines how altitude affects judgement. It is the author's refusal to excuse his own errors that gives the book its unusual force.

**C — Small Worlds**
An introduction to microbes for the general reader. Despite the occasional technical passage, the author's infectious enthusiasm turns even the chemistry of soil into something of an adventure.

**D — Paper Cities**
Why did so many planned capitals fail to become the places their designers imagined? Comparing six examples, the book suggests that cities are shaped far more by daily habit than by any official blueprint.

**E — The Listening Cure**
A former journalist investigates why public debate has grown so hostile. Her conclusion — that people change their minds only when they feel genuinely heard — is modest but persuasive.

**F — Salt and Silver**
Following the caravan routes of Central Asia, this vividly written study traces how merchants, rather than rulers, carried techniques such as papermaking from one civilisation to the next.

**G — Against Efficiency**
A deliberately provocative essay claiming that our obsession with saving time has drained work of meaning. Readers may not accept every point, but few will finish it with their views unchanged.

**H — Ordinary Genius**
Profiles of ten inventors who never became famous. The book takes apart the myth of the lone genius, showing that most breakthroughs emerged from collaboration, borrowed ideas and a good deal of luck.

**I — The Second Draft**
A practical guide to rewriting. Drawing on the manuscripts of well-known novels, the author shows that fine writing is almost never produced in a single attempt.

**J — Weathered**
Conversations with farmers on four continents reveal how communities have adapted to increasingly unpredictable seasons, often relying on knowledge handed down through generations rather than on new technology.
`,
  [
    book('The writer accepts responsibility for what went wrong.', 'b', "B matni: «the author's refusal to excuse his own errors» — muallif o'z xatolarini oqlamaydi, ya'ni javobgarlikni bo'yniga oladi."),
    book('The book challenges a widely held belief about how discoveries are made.', 'h', "H matni: «takes apart the myth of the lone genius» — kashfiyotlar yolg'iz daho tufayli degan keng tarqalgan fikrni rad etadi."),
    book('It claims that a way of organising time influenced people\'s values.', 'a', "A matni: «factory time ... reshaped how people thought about ... moral character». G ham vaqt haqida, lekin u qadriyatlar emas, ishning ma'nosi haqida gapiradi."),
    book('It shows that traditional understanding can be as valuable as innovation.', 'j', "J matni: dehqonlar «knowledge handed down through generations rather than ... new technology» ga tayanadi. Bu an'anaviy bilimning qadrini ko'rsatadi."),
    book('Its author sets out to provoke disagreement.', 'g', "G matni: «A deliberately provocative essay» va «Readers may not accept every point». Muallif ataylab bahs uyg'otadi."),
    book('It suggests that everyday behaviour matters more than official planning.', 'd', "D matni: «cities are shaped far more by daily habit than by any official blueprint». «Blueprint» — rasmiy reja."),
    book('It gives credit to traders for spreading knowledge.', 'f', "F matni: «merchants, rather than rulers, carried techniques such as papermaking». «Merchants» = «traders»."),
    book('Some parts may be demanding, but the writer\'s energy makes up for this.', 'c', "C matni: «Despite the occasional technical passage, the author's infectious enthusiasm...». Qiyin joylar muallif ishtiyoqi bilan qoplanadi."),
  ],
);

// ═════════════════════════════ 3-qism: sarlavhalarni moslash ═════════════════════════════

const CYCLE_HEADS = [
  'Learning to repair bicycles',
  'Not a popular change with everyone',
  'A big change in a short time',
  'What the city intends to do next',
  'Feeling better in body and mind',
  'Safer routes across the city',
  'Making new friends at college',
  'Cheaper than other ways to travel',
];
const cyc = pick(CYCLE_HEADS);

const p3b1 = test(
  3,
  1,
  12,
  'Why More Young People Are Cycling',
  `
**A**
Ten years ago, very few people in our city rode bicycles. The roads were busy, there were no special lanes, and parents worried about their children's safety. Most students took the bus to school or were driven by their parents. Today the picture is very different. On a weekday morning you can see hundreds of young cyclists on their way to schools, colleges and offices, and the number seems to grow every year.

**B**
The biggest reason for the change is the new network of cycle lanes. The city council built the first lane along the river five years ago as an experiment. It was so popular that more lanes followed, and now they connect most of the main districts. Because the lanes are separated from cars by a low wall, even nervous riders feel comfortable using them, and accidents involving cyclists have become much less common.

**C**
Money is another important factor. A monthly bus pass costs about the same as a cheap second-hand bicycle, and a bicycle can last for years. Repairs are not expensive either, especially since several free workshops have opened where volunteers show people how to fix their own bikes. For a family with two or three teenagers, the savings over a year can be considerable.

**D**
Many riders also say that cycling has improved their health. Nilufar, a nineteen-year-old student, started cycling to college last September. "I used to feel tired all the time," she says, "but now I have more energy and I sleep much better. I feel less stressed before exams, too." She has also got to know other students who ride the same way, though she says the biggest difference is how she feels every day.

**E**
Not everyone is pleased, however. Some shop owners complain that the new lanes have taken away parking spaces in front of their businesses, and drivers say that the roads are now more crowded at rush hour. A few pedestrians have also complained about cyclists riding on the pavement, which is not allowed.

**F**
In spite of these complaints, the council plans to build another forty kilometres of lanes over the next three years and to open bicycle parking next to every metro station. If the plans succeed, officials hope that one in five journeys in the city will soon be made by bicycle.
`,
  [
    cyc('Paragraph A', 'c', "A xatboshi o'n yil oldingi va hozirgi holatni solishtiradi: «Ten years ago, very few...», «Today the picture is very different». Asosiy g'oya — qisqa vaqtda katta o'zgarish."),
    cyc('Paragraph B', 'f', "B xatboshida velosiped yo'laklari devor bilan ajratilgani va «accidents ... have become much less common» deyilgan. Asosiy g'oya — xavfsiz yo'nalishlar."),
    cyc('Paragraph C', 'h', "C xatboshi pul haqida: «A monthly bus pass costs about the same as a cheap second-hand bicycle». Velosiped ta'mirlash faqat bir detal, shuning uchun «Learning to repair bicycles» to'g'ri emas."),
    cyc('Paragraph D', 'e', "D xatboshida Nilufar ko'proq kuch, yaxshi uyqu va kam stress haqida gapiradi. Do'stlar tilga olinadi, lekin «the biggest difference is how she feels» — asosiy g'oya sog'liq."),
    cyc('Paragraph E', 'b', "E xatboshi «Not everyone is pleased» bilan boshlanadi: do'kon egalari, haydovchilar va piyodalarning shikoyatlari. Bu o'zgarishni hamma ham yoqtirmasligini ko'rsatadi."),
    cyc('Paragraph F', 'd', "F xatboshi kengashning rejalari haqida: «plans to build another forty kilometres of lanes over the next three years». Bu kelajakdagi niyatlar."),
  ],
);

const GAP_HEADS = [
  'Travelling the world on a budget',
  'Winning over the family',
  'From setback to deliberate choice',
  'Making the year count',
  "It doesn't have to be expensive",
  'Why universities reject applicants',
  'The danger of drifting',
  'Discovering what you really want',
];
const gy = pick(GAP_HEADS);

const p3b2 = test(
  3,
  2,
  14,
  'A Year Between School and University',
  `
**A**
In many countries it has long been common for young people to take a year off between leaving school and starting university. In Uzbekistan the idea is still relatively unfamiliar, and for a long time a year without study was seen as something that happened to you rather than something you chose — usually because you had not got into the university you wanted. Recently, however, a small but growing number of school leavers have begun to take a year out on purpose, and they describe it not as a failure but as a decision.

**B**
Those who have done it say the main benefit is clarity. Shahzoda, who spent her year working in a pharmacy, had intended to study medicine but realised after a few months that what she really enjoyed was talking to customers and solving their problems. She is now studying business management. "If I had gone straight to university, I would have spent six years on a course that wasn't right for me," she says. Admissions tutors agree that students who arrive after a year away often seem more certain about why they are there.

**C**
A gap year is often associated with long trips abroad, and for some families that alone is enough to rule it out. In reality, most of the young people who take one stay close to home. Many work full-time, putting money aside for their studies and easing the burden on their parents; others combine part-time jobs with volunteering or short courses. A well-planned year can leave a student better off financially, not worse.

**D**
There are real risks, though. After twelve months away from the classroom, some students find it hard to get back into the habit of studying, and a few never return to education at all. Teachers warn that a year without a clear plan can easily turn into a year of sleeping late and scrolling through social media. The difference between a productive gap year and a wasted one, they say, is structure.

**E**
For many students, the hardest part is persuading the people closest to them. Parents worry that their child will fall behind friends or lose interest in education, and relatives tend to ask awkward questions at family gatherings. Bobur, who spent his year teaching English to children in his neighbourhood, says his parents only agreed after he showed them a written plan setting out exactly what he would do each month and when he would apply to university.

**F**
Those who have been through the experience offer similar advice. Decide in advance what you want to achieve, whether that is saving a certain amount of money, gaining work experience or improving your English. Set a firm date for your university applications and stick to it. And keep your mind active: even an hour of reading or study a day makes the return to education far easier.
`,
  [
    gy('Paragraph A', 'c', "A xatboshi: ilgari bo'sh yil «something that happened to you» (omadsizlik) edi, endi esa «take a year out on purpose». «Why universities reject applicants» — faqat bitta so'zni takrorlaydi, asosiy g'oya emas."),
    gy('Paragraph B', 'h', "B xatboshi: Shahzoda tibbiyot emas, biznes unga yoqishini tushundi; «the main benefit is clarity». Asosiy g'oya — o'zi nimani xohlashini anglash."),
    gy('Paragraph C', 'e', "C xatboshi: bo'sh yil qimmat sayohat degan fikr noto'g'ri, ko'pchilik uyda qolib ishlaydi va pul yig'adi. «Travelling the world on a budget» — chalg'ituvchi, chunki matn sayohat haqida emas."),
    gy('Paragraph D', 'g', "D xatboshi xavflar haqida: rejasiz yil «sleeping late and scrolling through social media» ga aylanishi mumkin. Bu maqsadsiz o'tib ketish (drifting) xavfi."),
    gy('Paragraph E', 'b', "E xatboshi: eng qiyini — ota-onani ko'ndirish; Bobur yozma reja ko'rsatgandan keyingina ular rozi bo'ldi. Asosiy g'oya — oilani ishontirish."),
    gy('Paragraph F', 'd', "F xatboshi maslahatlar beradi: maqsad qo'yish, muddatni belgilash, o'qishni to'xtatmaslik. Bularning barchasi yildan unumli foydalanish haqida."),
  ],
);

const REPAIR_HEADS = [
  'A shortage of trained technicians',
  'Who stands to gain?',
  'An old habit rediscovered',
  'A change of mindset, not a cure',
  'Manufacturers win the argument',
  'Products that resist being opened',
  'More than a technical exchange',
  'When lawmakers step in',
];
const rp = pick(REPAIR_HEADS);

const p3b3 = test(
  3,
  3,
  15,
  'The Return of Repair',
  `
**A**
For most of human history, mending things was simply what people did. Clothes were patched, shoes resoled, pots riveted when they cracked. It was only in the second half of the twentieth century, as mass production made goods cheaper than the labour needed to fix them, that repair began to seem eccentric — a habit associated with poverty or old age. Yet in recent years something curious has happened. Repair cafés, where volunteers help visitors fix broken appliances, have appeared in cities across the world, and online tutorials on mending everything from jeans to laptops attract enormous audiences.

**B**
Anyone who has tried to open a modern smartphone will understand why repair fell out of fashion. Batteries are glued in place, cases are sealed with unusual screws, and manufacturers have often declined to sell spare parts or diagnostic software to independent repairers. Companies defend these practices on the grounds of safety and design: a thinner, waterproof device, they argue, cannot easily be taken apart. Critics suspect a less innocent motive — a product that cannot be fixed must eventually be replaced.

**C**
In response, a number of governments have begun to legislate. Some now require manufacturers to keep spare parts available for a set period after a product goes off sale, and to supply repair manuals to anyone who asks. Industry groups warned that such rules would push up prices and stifle innovation, but early evidence suggests that, once faced with regulation, designers have proved remarkably capable of producing devices that are both elegant and repairable.

**D**
Repair cafés, however, are about more than broken toasters. Volunteers frequently report that the most valuable part of a visit is not the fix itself but the conversation that accompanies it: a retired electrician explaining a circuit to a teenager, or two strangers discovering a shared interest while they wait for glue to dry. In neighbourhoods where people rarely speak to those living next door, the café becomes a place of informal teaching and unexpected connection.

**E**
The economic picture is more ambiguous. For consumers, repair is usually cheaper than replacement, at least in the short term. For manufacturers, longer-lasting products mean fewer sales, and some economists warn of job losses in factories. Others counter that repair creates employment of its own — skilled, local work that, unlike manufacturing, cannot easily be moved to another country. Which effect will prove stronger is far from settled.

**F**
It would be naive to imagine that repair alone can solve the problem of overconsumption. Most of the environmental damage associated with a product occurs when it is made, not when it is thrown away, and a repaired phone is still a phone that was manufactured. The real significance of the movement may lie elsewhere — in the attitude it encourages. To repair something is to pay attention to it, to understand how it works and to value durability over novelty. That shift in outlook, rather than any single mended object, may prove to be its most lasting contribution.
`,
  [
    rp('Paragraph A', 'c', "A xatboshi: tuzatish asrlar davomida odatiy ish bo'lgan, keyin «eccentric» tuyula boshlagan, endi esa «Repair cafés ... have appeared in cities across the world». Ya'ni eski odat qayta kashf etilmoqda."),
    rp('Paragraph B', 'f', "B xatboshi: batareyalar yopishtirilgan, g'alati vintlar, ehtiyot qismlar sotilmaydi. Asosiy g'oya — ochilishiga «qarshilik qiladigan» mahsulotlar."),
    rp('Paragraph C', 'h', "C xatboshi: «a number of governments have begun to legislate». Ishlab chiqaruvchilar e'tiroz bildirgan, lekin dalillar ularning qo'rquvi asossiz ekanini ko'rsatadi — shuning uchun «Manufacturers win the argument» noto'g'ri."),
    rp('Paragraph D', 'g', "D xatboshi: eng qimmatli narsa «not the fix itself but the conversation» — ijtimoiy aloqa. Elektrik tilga olinadi, lekin mutaxassislar yetishmasligi haqida gap yo'q."),
    rp('Paragraph E', 'b', "E xatboshi iqtisodiy foyda va zararni tortadi: iste'molchi yutadi, zavodlar yutqazishi mumkin, mahalliy ish o'rinlari paydo bo'ladi. «Which effect will prove stronger is far from settled» — kim yutishi savol ostida."),
    rp('Paragraph F', 'd', "F xatboshi: tuzatish isrofgarchilik muammosini yolg'iz hal qilmaydi («naive to imagine»), lekin uning ahamiyati «the attitude it encourages» da. Ya'ni yechim emas, fikrlash tarzining o'zgarishi."),
  ],
);

// ═════════════════════════════ 4-qism: variantli savollar va True / False / Not Given ═════════════════════════════

const p4b1 = test(
  4,
  1,
  14,
  'My First Summer Job',
  `
When I finished my second-to-last year at school, I had no plans for the summer. My older cousin, who had worked at a children's camp in the mountains the year before, told me they were looking for assistant leaders. I wasn't sure at first. I had never looked after children, and I had never spent more than a few nights away from home. But the pay was reasonable, and my parents thought it would be good for me, so I sent off an application.

Two weeks later I was sitting on a bus with forty excited ten-year-olds. The camp was beautiful: wooden cabins under tall trees, a cold, fast river and a large field for games. I shared a cabin with another assistant, Javlon, who was training to become a teacher. He had worked at the camp for three summers and seemed to know everything, from the best way to light a fire to the names of all the birds.

The first week was much harder than I had expected. The day started at seven, when we woke the children, and finished long after they had gone to bed, when the leaders met to plan the next day. I was responsible for a group of eight boys, and two of them were homesick. One cried every evening and asked to phone his mother. I didn't know what to do, so I asked Javlon. He told me not to stop the boy from talking about home, but to give him small jobs to keep him busy — collecting wood, carrying the football, ringing the bell for dinner. By the end of the week the boy had stopped crying and had become the most enthusiastic member of the group.

What surprised me most was how much I enjoyed the work. I had expected to spend my free time reading or sleeping, but I usually ended up playing football with the children or helping out in the kitchen. I also learned to stay calm when things went wrong, like the day it rained so heavily that our walking trip had to be cancelled and we had to keep forty children entertained indoors for six hours.

On the last evening, the children performed songs and short plays for their parents. My group did a funny play about a leader who gets lost in the forest. Everybody knew it was about me: on the second day I had taken the group down the wrong path, and we had arrived at lunch an hour late. I laughed as loudly as anyone.

I have gone back to the camp every summer since then. This year I will be a senior leader, which means I will be training the new assistants. I already know what my first piece of advice will be: listen to the children, and don't be afraid to ask for help.
`,
  [
    mc('Why did the writer apply for the job?', ['He had experience of looking after children.', 'His cousin offered to pay him.', 'His family encouraged him and the money was acceptable.', 'He wanted to spend more time in the mountains.'], 'c', "Matnda: «the pay was reasonable, and my parents thought it would be good for me». A noto'g'ri — u hech qachon bolalarga qaramagan."),
    mc('What do we learn about Javlon?', ['He was in charge of the whole camp.', 'He knew the camp better than the writer did.', 'He was studying birds at university.', 'He had trained the writer before the summer.'], 'b', "«He had worked at the camp for three summers and seemed to know everything» — u tajribaliroq edi. U o'qituvchilikka o'qiydi, qushlarni o'rganmaydi."),
    mc('What did Javlon advise the writer to do about the homesick boy?', ['Let him phone his mother every evening.', 'Stop him from talking about his family.', 'Give him tasks to keep him occupied.', 'Send him home before the end of the week.'], 'c', "Javlon: «give him small jobs to keep him busy». U bolani uy haqida gapirishdan to'xtatmaslikni aytgan, ya'ni B buning teskarisi."),
    mc("Why did everyone know who the children's play was about?", ['The writer had made a similar mistake during the camp.', 'The writer played the main part in it.', 'The play was performed in the forest.', 'The children had told their parents about it.'], 'a', "«Everybody knew it was about me: on the second day I had taken the group down the wrong path». Spektakl muallifning haqiqiy xatosiga asoslangan."),
    tf('Before the camp, the writer had often spent long periods away from home.', 'false', "Matnda aksincha: «I had never spent more than a few nights away from home». Demak gap matnga zid."),
    tf("The leaders' working day ended when the children went to sleep.", 'false', "Kun «finished long after they had gone to bed, when the leaders met to plan the next day». Bolalar uxlagandan keyin ham ish davom etgan."),
    tf('The writer had not expected to enjoy the job so much.', 'true', "«What surprised me most was how much I enjoyed the work» — muallif ishni bunchalik yoqtirishini kutmagan."),
    tf('The kitchen staff asked the writer to help them every day.', 'not_given', "Muallif oshxonada yordam berganini aytadi, lekin oshxona xodimlari har kuni so'ragani haqida ma'lumot yo'q."),
    tf('This year the writer will be responsible for training new staff.', 'true', "«This year I will be a senior leader, which means I will be training the new assistants». Yangi yordamchilarni o'qitish — uning vazifasi."),
  ],
);

const p4b2 = test(
  4,
  2,
  15,
  'Five Stars and a Pinch of Salt',
  `
Before choosing a restaurant, booking a hotel or buying a new phone, most of us now check what other customers have said. Online reviews seem to offer something no advertisement can: the honest opinions of thousands of ordinary people. But how far should we trust them?

The first problem is that not all reviews are genuine. Some businesses pay people to write glowing comments about their products, and a few go further, arranging for negative reviews to appear on their competitors' pages. Review platforms say they remove large numbers of fake posts, but detection is becoming harder because the people producing them are increasingly skilful. Some now use writing tools that generate text which sounds entirely natural, complete with small spelling mistakes.

Even genuine reviews can give a misleading picture. People who have had an extreme experience — wonderful or terrible — are far more likely to write about it than those who were simply satisfied. As a result, the average rating tends to reflect the loudest voices rather than the typical customer. A hotel guest whose room was noisy for a single night may leave a one-star review, while dozens of contented guests never write anything at all.

I learned this lesson myself last year. A café near my office had an almost perfect rating, so I went there for lunch with high expectations. The food was average and the service slow. A few weeks later, a friend who used to work there explained that the owner had offered customers a free dessert in exchange for a review. This is not illegal in many places, but it clearly distorts the result: a free dessert is a powerful reason to be generous.

So how should we read reviews? Firstly, it is worth looking at the middle of the range. Three-star reviews are often the most balanced, because their writers have noticed both strengths and weaknesses. Secondly, details matter: a comment that describes a particular dish or a specific problem is more believable than one that simply says "Amazing!" Thirdly, check the dates. A restaurant that was excellent three years ago may have changed its chef or its owner since then. Finally, be suspicious if a large number of reviews with similar wording appear within a few days.

None of this means that reviews are useless. They remain a helpful starting point, especially in an unfamiliar city. But they should be one source of information among several, alongside recommendations from people we know. And if we want ratings to become more accurate, we could all help by writing reviews more often — particularly after experiences that were perfectly good but not remarkable.
`,
  [
    mc('According to the writer, why is it becoming harder to remove fake reviews?', ['Platforms are not interested in the problem.', 'The people who write them are getting better at it.', 'There are too many new businesses online.', 'Customers report them too late.'], 'b', "«detection is becoming harder because the people producing them are increasingly skilful». Platformalar ko'p soxta sharhni o'chirishini aytadi, demak A noto'g'ri."),
    mc('What is the main point of the third paragraph?', ['Most customers are unhappy with the service they receive.', 'Hotels receive more reviews than restaurants.', 'Ratings are shaped mainly by people with very good or very bad experiences.', 'Noise is the most common reason for complaints.'], 'c', "«the average rating tends to reflect the loudest voices rather than the typical customer». Shovqinli xona faqat misol, asosiy fikr emas."),
    mc('What did the writer find out about the café?', ['It had recently changed its owner.', 'Its high rating was partly the result of a reward.', 'It had been fined for breaking the law.', 'Its desserts were better than its main dishes.'], 'b', "Egasi «had offered customers a free dessert in exchange for a review» — yuqori reyting mukofot evaziga olingan. Muallif bu ko'p joyda noqonuniy emasligini aytadi."),
    mc('What does the writer recommend readers do?', ['Ignore five-star reviews completely.', 'Trust only reviews written by friends.', 'Pay attention to reviews that give a moderate score.', 'Read only reviews written in the last week.'], 'c', "«it is worth looking at the middle of the range. Three-star reviews are often the most balanced». D — sanalarga qarash maslahat beriladi, lekin faqat bir haftalik sharhlarni o'qish aytilmagan."),
    tf('Some businesses arrange for bad reviews to be posted about their rivals.', 'true', "«a few go further, arranging for negative reviews to appear on their competitors' pages». «Rivals» = «competitors»."),
    tf('Most review platforms now use computer programs to identify fake reviews.', 'not_given', "Matnda soxta sharh yozuvchilar yozish vositalaridan foydalanishi aytilgan, platformalar qanday aniqlashi haqida esa ma'lumot yo'q."),
    tf('Offering customers a reward for a review is illegal everywhere.', 'false', "«This is not illegal in many places» — ko'p joyda qonuniy. Demak «hamma joyda noqonuniy» degan gap matnga zid."),
    tf('Many similar reviews appearing within a short time may be a warning sign.', 'true', "«be suspicious if a large number of reviews with similar wording appear within a few days». «Suspicious» — ogohlantiruvchi belgi."),
    tf('The writer believes people should only write reviews after an unusual experience.', 'false', "Muallif aksincha: «writing reviews more often — particularly after experiences that were perfectly good but not remarkable»."),
  ],
);

const p4b3 = test(
  4,
  3,
  15,
  'In Defence of Nostalgia',
  `
For a long time, nostalgia was regarded not as a feeling but as an illness. The term was coined in the late seventeenth century by a physician describing a condition that afflicted people living far from home, and its symptoms were said to include sleeplessness, loss of appetite and even fever. Long after doctors abandoned that diagnosis, the reputation lingered. Nostalgia came to be seen as a weakness of character: sentimental, backward-looking, a refusal to accept the present on its own terms.

Research over the past two decades has complicated this picture considerably. Psychologists who asked volunteers to recall a nostalgic memory found that, far from becoming gloomy, participants subsequently reported feeling more connected to other people and more optimistic about the future. Nostalgia, it emerged, tends to be triggered by loneliness, uncertainty or a sense that life has lost its meaning. It functions less as a symptom than as a remedy — a resource the mind draws upon to restore a sense of continuity when the present feels unstable.

It would be naive, however, to conclude that all nostalgia is benign. A distinction is commonly drawn between personal nostalgia — affection for one's own past — and collective nostalgia for a golden age that one never actually lived through. The latter is easily exploited. Advertisers have long understood that an idealised past sells, and so, less innocently, have politicians. The past on offer in such cases rarely existed in the form presented; it has been edited, cleaned and stripped of anything inconvenient.

The problem, then, is not nostalgia itself but the uses to which it is put. Personal memories, however fond, remain anchored in experience, and they tend to retain the awkward detail: the freezing classroom as well as the friendships formed in it, the long journey as well as the arrival. Collective versions smooth such details away. The difference, I would argue, is the difference between remembering and imagining.

Some critics worry that digital technology has intensified our appetite for the past. We carry vast archives of photographs in our pockets, and our devices helpfully remind us of what we were doing on this day five years ago. Yet one might equally argue that such records make it harder, not easier, to idealise the past, since evidence of its awkwardness is always close at hand. Whether this protects us from sentimental distortion or simply traps us in a permanent review of our former selves is a question that, as yet, nobody can answer with confidence.

What does seem clear is that nostalgia, properly understood, is not a retreat from the present but a way of carrying the past into it. The danger lies not in looking back, but in mistaking the view for a destination.
`,
  [
    mc('What does the writer say about how nostalgia was first understood?', ['It was considered a medical condition.', 'It was thought to affect only older people.', 'It was seen as a source of optimism.', 'It was studied mainly by psychologists.'], 'a', "Birinchi gap: «nostalgia was regarded not as a feeling but as an illness», alomatlari «sleeplessness, loss of appetite and even fever». Demak u kasallik deb hisoblangan."),
    mc('According to the second paragraph, research suggests that nostalgia', ['makes lonely people feel even more isolated.', 'tends to arise when people feel insecure, and helps them recover.', 'is experienced mainly by people who are already optimistic.', 'prevents people from forming new relationships.'], 'b', "Nostalgiya «triggered by loneliness, uncertainty» va «functions less as a symptom than as a remedy». Ya'ni beqarorlikda paydo bo'lib, tiklanishga yordam beradi."),
    mc('Why does the writer mention advertisers and politicians?', ['To show that collective nostalgia can be manipulated.', 'To prove that personal memories are unreliable.', 'To suggest that the past was better than the present.', 'To argue that nostalgia is a modern invention.'], 'a', "«The latter is easily exploited. Advertisers ... and so, less innocently, have politicians.» Ular jamoaviy nostalgiyadan foydalanish (manipulyatsiya) misoli."),
    mc("What is the writer's attitude towards the effect of digital technology on nostalgia?", ['Convinced that it makes nostalgia more dangerous.', 'Confident that it stops people idealising the past.', 'Uncertain about what its overall effect will be.', 'Dismissive of the concerns that critics have raised.'], 'c', "Muallif ikkala fikrni keltirib, «a question that, as yet, nobody can answer with confidence» deydi. Bu ishonchsizlik, qat'iy pozitsiya emas."),
    tf('When the term was first used, nostalgia was associated with physical symptoms.', 'true', "«its symptoms were said to include sleeplessness, loss of appetite and even fever» — bular jismoniy alomatlar."),
    tf('Participants in the studies felt less hopeful after recalling a nostalgic memory.', 'false', "Aksincha: «participants subsequently reported feeling ... more optimistic about the future»."),
    tf('Collective nostalgia usually concerns a period that people remember personally.', 'false', "Jamoaviy nostalgiya — «a golden age that one never actually lived through», ya'ni shaxsan boshdan kechirilmagan davr."),
    tf('Most people find personal nostalgia more satisfying than collective nostalgia.', 'not_given', "Matnda ikki tur farqlanadi, lekin odamlarning qaysi birini afzal ko'rishi haqida hech qanday ma'lumot yo'q."),
    tf('The writer suggests that personal memories tend to keep unpleasant details.', 'true', "«they tend to retain the awkward detail: the freezing classroom as well as the friendships». «Retain» = «keep»."),
  ],
);

// ═════════════════════════════ 5-qism: gap to'ldirish va variantli savollar ═════════════════════════════

const p5b1 = test(
  5,
  1,
  14,
  'The School That Grows Its Own Lunch',
  `
Three years ago, the teachers at a secondary school in a small town decided to turn an empty piece of land behind the sports hall into a vegetable garden. The idea came from the biology teacher, Mrs Karimova, who was tired of teaching her students about plants using only pictures in a textbook. "Most of my pupils had never grown anything," she explains. "I wanted them to see a seed turn into food."

The first year was not easy. The soil was hard and full of stones, and the students spent most of the autumn clearing it. Parents donated tools, and a local farmer gave the school a small pump so that the garden could be watered from a nearby canal. In spring the students planted tomatoes, cucumbers, onions and herbs. By June they had harvested more than 300 kilograms of vegetables.

Today the garden covers about 600 square metres and is looked after by a club of 45 students, who meet three afternoons a week. Each class is responsible for its own section, and there is friendly competition to see which class can grow the biggest pumpkin. The vegetables are used in the school canteen, where lunch is now cheaper and, according to the students, much tastier. Anything the canteen cannot use is sold at a stall outside the school gate on Fridays, and the money is spent on seeds and equipment.

The garden has also changed the way some subjects are taught. Maths teachers use it to set problems about area and weight, and in geography lessons students record rainfall and temperature with a small weather station they built themselves. "Students remember things better when they have done them with their own hands," says the head teacher.

Not everything has gone smoothly. Last summer, while the school was closed, nobody watered the garden for two weeks and many plants died. Now parents and students take turns to look after it during the holidays, following a timetable on the school website.

Other schools in the region have started to show interest, and Mrs Karimova has been invited to give a talk to teachers in the regional capital next month. Her advice is simple: "Start small. One bed of herbs is enough to begin with. The most important thing is that the children do the work themselves."
`,
  [
    gap(`${SUM}\n\nThe garden was the idea of the school's ______ teacher.`, 'biology', "«The idea came from the biology teacher, Mrs Karimova». Bo'shliqqa fan nomi kerak — biology."),
    gap(`${SUM}\n\nA local farmer gave the school a small ______ so that water could be brought from a canal.`, 'pump', "«a local farmer gave the school a small pump so that the garden could be watered from a nearby canal». Bitta so'z — pump."),
    gap(`${SUM}\n\nBy June of the first year, the students had collected more than ______ kilograms of vegetables.`, ['300', 'three hundred'], "«By June they had harvested more than 300 kilograms of vegetables». 600 — bog' maydoni (kvadrat metr), u chalg'ituvchi raqam."),
    gap(`${SUM}\n\nVegetables that the canteen does not need are sold outside the school every ______.`, ['Friday', 'Fridays'], "«Anything the canteen cannot use is sold at a stall outside the school gate on Fridays». Javob — Friday (Fridays ham qabul qilinadi)."),
    mc('What happened last summer?', ['Students sold vegetables at the school gate.', 'Many plants died because nobody looked after them.', 'Parents built a weather station in the garden.', 'The garden was made twice as big.'], 'b', "«nobody watered the garden for two weeks and many plants died». Ob-havo stansiyasini o'quvchilarning o'zi qurgan, ota-onalar emas."),
    mc("What is Mrs Karimova's main advice to other schools?", ['Buy good tools before you start.', 'Ask local farmers to run the garden.', 'Begin with a small project in which pupils do the work.', 'Organise competitions between classes.'], 'c', "«Start small. One bed of herbs is enough... The most important thing is that the children do the work themselves». Bu C variantining aynan mazmuni."),
  ],
);

const p5b2 = test(
  5,
  2,
  15,
  'Why Teenagers Cannot Get Up in the Morning',
  `
Ask any parent of a teenager and you will probably hear the same story: their child stays up late, cannot get out of bed in the morning and spends the weekend sleeping until lunchtime. It is tempting to blame laziness or smartphones, but scientists say the explanation is largely biological.

During adolescence, the body's internal clock shifts. The hormone melatonin, which makes us feel sleepy, is released later in the evening than it is in children or adults — sometimes as much as two hours later. As a result, many teenagers simply do not feel tired until eleven o'clock or even midnight. Yet most still need between eight and ten hours of sleep a night, which means that a school day beginning at eight o'clock leaves them with a serious shortage.

The consequences of this "sleep debt" go well beyond yawning in class. Researchers have linked a lack of sleep to poorer memory, slower reactions and difficulty controlling emotions. Sleep is when the brain sorts and stores what it has learned during the day, so a student who revises until two in the morning before an exam may actually remember less than one who goes to bed earlier.

Some schools have responded by starting lessons later. Where this has been tried, teachers report that students are more alert in the first lessons and that fewer arrive late. Critics point out, however, that a later start creates practical problems: parents may have to leave for work before their children set off, school buses have to change their timetables, and after-school activities finish later in the evening. There is also a concern that teenagers will simply go to bed even later.

Technology undoubtedly makes matters worse. The light from phone and computer screens can delay the release of melatonin further, and messages and notifications keep the mind active when it should be winding down. Sleep specialists recommend switching off screens at least an hour before bed and keeping phones out of the bedroom altogether — advice that many teenagers find hard to accept.

Weekend lie-ins are a natural reaction, but they are not a perfect solution. Sleeping until noon on Saturday and Sunday pushes the body clock even later, which makes Monday morning harder still. Experts suggest that teenagers try to keep their weekend wake-up time within two hours of their usual school-day routine.

Ultimately, scientists argue, the aim is not to force teenagers to behave like adults but to recognise that their needs are different. Small changes — a regular routine, a dark and quiet bedroom, a later start where possible — can make a real difference to both their health and their results at school.
`,
  [
    gap(`${SUM}\n\nDuring adolescence, the body's internal ______ changes, so teenagers feel sleepy later in the evening.`, 'clock', "«During adolescence, the body's internal clock shifts». «Shifts» o'rniga xulosada «changes» ishlatilgan — parafraz."),
    gap(`${SUM}\n\nThe shortage of sleep that builds up over time is known as sleep ______.`, 'debt', "«The consequences of this \"sleep debt\"...». Uyqu yetishmovchiligi «sleep debt» deb ataladi."),
    gap(`${SUM}\n\nWhile we sleep, the brain organises and ______ the information learned during the day.`, 'stores', "«Sleep is when the brain sorts and stores what it has learned». «Sorts» xulosada «organises» bilan almashtirilgan, bo'shliqqa «stores» kerak."),
    gap(`${SUM}\n\nSpecialists advise turning off screens at least one ______ before going to bed.`, 'hour', "«switching off screens at least an hour before bed». Xulosada «one ______» — demak bitta so'z «hour»."),
    mc('What is one criticism of starting school later?', ['Students become less alert in the morning.', 'It causes practical difficulties for families and transport.', 'More students arrive late for lessons.', 'Teachers have to work longer hours.'], 'b', "Tanqidchilar: «parents may have to leave for work before their children set off, school buses have to change their timetables». A va C — aslida kechroq boshlashning foydalari sifatida aytilgan narsalarga zid."),
    mc('What do experts say about weekend lie-ins?', ['They repair the sleep debt completely.', 'They should be avoided altogether.', 'They can make the start of the week more difficult.', 'They are only a problem for younger children.'], 'c', "«Sleeping until noon ... pushes the body clock even later, which makes Monday morning harder still». Ular butunlay taqiqlanmaydi — faqat ikki soat ichida turish maslahat beriladi."),
  ],
);

const p5b3 = test(
  5,
  3,
  15,
  'Cooling the Urban Heat Island',
  `
On a still summer evening, the centre of a large city can be several degrees warmer than the countryside just a few kilometres away. This phenomenon, known as the urban heat island, was first described in the nineteenth century, when an amateur meteorologist noticed that thermometers in London consistently gave higher readings than those in the surrounding villages. What was then a scientific curiosity has become a pressing concern: as cities grow and summers become hotter, the extra warmth is no longer merely uncomfortable but, for vulnerable people, potentially dangerous.

The causes are well understood. Asphalt, concrete and brick absorb the sun's energy during the day and release it slowly after dark, which is why the difference between city and countryside is usually greatest at night rather than at midday. Tall buildings trap this heat by reducing the flow of air, and the narrow streets between them — sometimes called urban canyons — bounce radiation back and forth between walls instead of allowing it to escape into the sky. Added to this is the heat generated by human activity itself: vehicles, factories and, increasingly, air-conditioning units, which cool the inside of buildings only by pumping warm air into the street outside.

The most obvious remedy is vegetation. Trees provide shade, and through a process called transpiration, in which water evaporates from their leaves, they actively cool the air around them. Parks can be noticeably cooler than neighbouring streets, and the effect extends some distance beyond their edges. Yet planting is not as straightforward as it sounds. Trees need space for their roots, regular watering in their first years and decades to reach full size; a sapling planted today will offer little relief to the residents who need it now.

For this reason, many cities are also experimenting with materials. Roofs painted white or covered with reflective coatings can send back much of the sunlight that would otherwise be absorbed, and some authorities have trialled lighter-coloured road surfaces. The results have been encouraging, though not without complications: a reflective pavement may cool the ground but increase the glare experienced by pedestrians, and reflected heat can end up warming the walls of nearby buildings.

Traditional architecture offers lessons too. In the old quarters of many Central Asian and Middle Eastern cities, houses were built around shaded courtyards, with thick walls, small windows facing the street and narrow lanes positioned to catch the breeze. Such designs kept interiors bearable through intense summers without any mechanical cooling at all. Architects are now studying them not out of nostalgia but because they demonstrate principles — shade, thermal mass, ventilation — that modern buildings often abandoned in favour of glass and air-conditioning.

Perhaps the greatest obstacle, however, is not technical but social. The neighbourhoods that suffer most from heat are frequently the poorest: densely built, with few trees, and home to residents who cannot afford air-conditioning. Wealthier districts, by contrast, tend to enjoy gardens, parks and tree-lined avenues. Tackling the heat island therefore raises questions of fairness as well as engineering, and the cities that succeed will be those that direct their efforts towards the streets where the need is greatest, rather than those where residents complain most loudly.
`,
  [
    gap(`${SUM}\n\nThe urban heat island was first described in the ______ century.`, ['nineteenth', '19th'], "«was first described in the nineteenth century». Raqamli shakl (19th) ham qabul qilinadi."),
    gap(`${SUM}\n\nThe temperature difference between city and countryside is usually greatest at ______.`, 'night', "«the difference ... is usually greatest at night rather than at midday». «Midday» — chalg'ituvchi, u inkor qilingan."),
    gap(`${SUM}\n\nThe narrow streets between tall buildings are sometimes referred to as urban ______.`, 'canyons', "«the narrow streets between them — sometimes called urban canyons». Bo'shliqqa ko'plik shakli kerak — canyons."),
    gap(`${SUM}\n\nTrees cool the air through ______, in which water evaporates from their leaves.`, 'transpiration', "«through a process called transpiration, in which water evaporates from their leaves». Xulosa matnni deyarli aynan takrorlaydi."),
    gap(`${SUM}\n\nLighter road surfaces can create problems with ______ for people on foot.`, 'glare', "«a reflective pavement may ... increase the glare experienced by pedestrians». «People on foot» = «pedestrians»."),
    mc('Why does the writer mention air-conditioning units in the second paragraph?', ['They are the main cause of the heat island effect.', 'They make the outdoor environment hotter while cooling indoor spaces.', 'They are found mostly in poorer neighbourhoods.', 'They have replaced trees in many cities.'], 'b', "Ular binolarni «only by pumping warm air into the street outside» sovutadi — ichkarini sovutib, tashqarini isitadi. Oxirgi xatboshida kambag'al hududlarda konditsioner yo'qligi aytilgan, shuning uchun C noto'g'ri."),
    mc("What is the writer's main point about planting trees?", ['It is the cheapest way to cool a city.', 'Its benefits take a long time to appear.', 'It should replace the use of reflective roofs.', 'It cools only the area directly beneath each tree.'], 'b', "«decades to reach full size; a sapling planted today will offer little relief to the residents who need it now». D noto'g'ri: ta'sir «extends some distance beyond their edges»."),
    mc('According to the final paragraph, which cities are likely to succeed?', ['Those with the most advanced technology.', 'Those that respond to the loudest complaints.', 'Those that focus resources where they are most needed.', 'Those that copy traditional architecture exactly.'], 'c', "«the cities that succeed will be those that direct their efforts towards the streets where the need is greatest, rather than those where residents complain most loudly». B — aynan inkor qilingan variant."),
  ],
);

const tests: SeedTest[] = [p1b1, p1b2, p1b3, p2b1, p2b2, p2b3, p3b1, p3b2, p3b3, p4b1, p4b2, p4b3, p5b1, p5b2, p5b3];

export default tests;
