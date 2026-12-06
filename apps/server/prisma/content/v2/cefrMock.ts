/**
 * CEFR Multilevel — 3 ta to'liq mock (PrepPoint v2). Barcha matnlar, audio ssenariylari va topshiriqlar original.
 *
 * Tuzilma docs/EXAM_FORMATS.md §4 va prisma/content/blueprints.ts (CEFR_BLUEPRINT) bo'yicha, format 'sequential':
 *  1-bosqich Listening 45 daq.: 6 qism, 35 savol (8/6/4/5/6/6), har audio ikki marta (audioPlays: 2);
 *  2-bosqich Reading 60 daq.: 5 qism, 35 savol (6/8/6/9/6);
 *  3-bosqich Writing 60 daq.: Task 1.1 (~50 so'z) va 1.2 (120–150) bitta kiruvchi xat asosida, Task 2 — onlayn post (180–200);
 *  4-bosqich Speaking: 8 savol (1–3: 30 s; 4: 45 s; 5–6: 30 s; 7: 60 + 120 s, rasm + 3 savol; 8: 60 + 120 s, FOR / AGAINST).
 * Qiyinlik har mock ichida B1 → C1: Listening 1–2 va Reading 1–2 qism — 1, o'rta qismlar — 2, oxirgi qismlar — 3.
 *
 * draft: true — Listening audiosi seed bilan kelmaydi: admin `transcript` dan TTS bilan audio yasaydi, keyin nashr qiladi.
 * Speaking 4- va 7-savollar: rasmlar hali yo'q, shuning uchun prompt ichida «Rasm tavsifi» bloki bor va `images: []`.
 * Transkript ovozlari: A — ayol, B — erkak (savollardagi «the woman / the man» shunga mos), C / D — 3-qismdagi qo'shimcha
 * so'zlovchilar (C ayol, D erkak), NARRATOR — ko'rsatmalar. TTS sozlamasida shu belgilarga mos ovozlar tanlansin.
 * Blueprint (CEFR_BLUEPRINT.speaking) 4-savolga 2 ta, 7-savolga 1 ta rasm talab qiladi — admin rasmlarni yuklagach
 * `images` ga media id lar qo'shiladi; shu paytgacha check-content bu ikki savolni xato sifatida ko'rsatadi.
 */
import type { SeedQuestion, SeedSection, SeedTest } from '../types';
import { CEFR_TOPICS } from '../../catalog';

const [L1, L2, L3, L4, L5, L6] = CEFR_TOPICS.listening;
const [R1, R2, R3, R4, R5] = CEFR_TOPICS.reading;
const [W11, W12, W2] = CEFR_TOPICS.writing;
const [S11, S12, S2, S3] = CEFR_TOPICS.speaking;
type Lv = 1 | 2 | 3;

const GAP_L = 'Write ONE WORD and/or A NUMBER for each answer.';
const GAP_R1 = 'Write ONE word only.';
const GAP_R5 = 'Complete the summary. Write ONE WORD and/or A NUMBER from the text for each answer.';

const mc = (topic: string, d: Lv, prompt: string, options: string[], correct: string, explanation: string): SeedQuestion => ({
  type: 'single',
  prompt,
  options,
  correct,
  explanation,
  topic,
  difficulty: d,
});
const gap = (topic: string, d: Lv, rule: string, prompt: string, correct: string[], explanation: string): SeedQuestion => ({
  type: 'short',
  prompt: `${rule}\n\n${prompt}`,
  correct,
  explanation,
  topic,
  difficulty: d,
});
/** Umumiy variantli moslash: har band alohida `single` savol. items: [band, to'g'ri harf, izoh]. */
const match = (topic: string, d: Lv, instruction: string, options: string[], items: [string, string, string][]): SeedQuestion[] =>
  items.map(([label, correct, explanation]) => mc(topic, d, `${instruction}\n\n**${label}**`, options, correct, explanation));
const tf = (prompt: string, correct: 'true' | 'false' | 'not_given', explanation: string): SeedQuestion => ({
  type: 'tfng',
  prompt,
  correct,
  explanation,
  topic: R4,
  difficulty: 3,
});

// ───────────────────────────── Bo'lim quruvchilari ─────────────────────────────

const LMIN = [6, 7, 6, 8, 8, 10]; // = 45 (javob varag'i bilan)
const RMIN = [8, 12, 13, 14, 13]; // = 60

interface LPart {
  transcript: string;
  questions: SeedQuestion[];
}
interface RPart {
  title: string;
  body: string;
  questions: SeedQuestion[];
}
const listening = (parts: LPart[]): SeedSection[] =>
  parts.map((p, i) => ({
    title: `Listening ${i + 1}-qism`,
    stage: 1,
    skill: 'listening',
    audioPlays: 2,
    minutes: LMIN[i],
    transcript: p.transcript.trim(),
    questions: p.questions,
  }));
const reading = (parts: RPart[]): SeedSection[] =>
  parts.map((p, i) => ({
    title: `Reading ${i + 1}-qism`,
    stage: 2,
    skill: 'reading',
    minutes: RMIN[i],
    passage: { title: p.title, body: p.body.trim() },
    questions: p.questions,
  }));

const TIP11 =
  "Task 1.1 — do'stga norasmiy xat (~50 so'z). Xatdagi o'zgarishlarni qisqa aytib, o'z munosabatingizni bildiring; «Hi …,», «Guess what?», «See you soon,» kabi norasmiy iboralar va qisqartmalar (I'm, it's) mos keladi.";
const TIP12 =
  "Task 1.2 — rasmiy xat (120–150 so'z). «Dear Ms …,» bilan boshlang, birinchi gapda maqsadni ayting, har bir band uchun alohida xatboshi va aniq taklif bering, «Yours sincerely,» bilan yakunlang; qisqartma va so'zlashuv iboralaridan qoching.";
const TIP2 =
  "Task 2 — onlayn post (180–200 so'z, C1). Qiziqarli sarlavha va o'quvchiga murojaat qiluvchi kirish yozing, ikki tomonni misollar bilan 2–3 xatboshida muhokama qiling va aniq shaxsiy fikr bilan yakunlang. «On the one hand», «What is more», «That said», «All things considered» kabi bog'lovchilar izchillikni ko'rsatadi.";

interface WritingSet {
  /** Kiruvchi xat: Task 1.1 va 1.2 uchun umumiy matn (bo'lim passage'i). */
  email: { title: string; body: string };
  task11: string;
  task12: string;
  task2: string;
}
const writing = (w: WritingSet): SeedSection[] => [
  {
    title: 'Writing 1-qism (Task 1.1 va 1.2)',
    stage: 3,
    skill: 'writing',
    minutes: 25,
    passage: { title: w.email.title, body: w.email.body.trim() },
    questions: [
      { type: 'writing', prompt: w.task11.trim(), options: { task: '1.1', minWords: 50, maxWords: 50 }, explanation: TIP11, topic: W11, difficulty: 1 },
      { type: 'writing', prompt: w.task12.trim(), options: { task: '1.2', minWords: 120, maxWords: 150 }, explanation: TIP12, topic: W12, difficulty: 2 },
    ],
  },
  {
    title: 'Writing 2-qism (Task 2)',
    stage: 3,
    skill: 'writing',
    minutes: 35,
    breakAfter: 10,
    questions: [{ type: 'writing', prompt: w.task2.trim(), options: { task: '2', minWords: 180, maxWords: 200 }, explanation: TIP2, topic: W2, difficulty: 3 }],
  },
];

const TIP_S11 = "30 soniyada 2–4 gap: javob + sabab yoki misol. Yodlangan matn emas, tabiiy javob bering; «Well, …», «To be honest, …» kabi boshlanmalar vaqt yutishga yordam beradi.";
const TIP_S4 =
  "45 soniya: avval umumiy mavzuni ayting, keyin ikki rasmni taqqoslang (o'xshashlik va farq). «In the first picture …, whereas in the second …», «Both pictures show …» kabi tuzilmalardan foydalaning.";
const TIP_S56 = "30 soniya: fikringizni birinchi gapda ayting, so'ng bitta sabab va bitta misol keltiring. Rasmlarni qayta tasvirlash shart emas.";
const TIP_S7 =
  "1 daqiqa tayyorgarlikda har savol uchun 2–3 kalit so'z yozing. Rasmni tasvirlash shart emas — uchala savolga ham javob bering (ikkitasiga javob bersangiz, ball pasayadi), har biriga ~40 soniya ajrating.";
const TIP_S8 =
  "Jadvaldan har tomondan kamida ikkita fikrni tanlang, ularni o'z so'zlaringiz bilan kengaytiring va misol keltiring. Oxirida «Having considered both sides, I believe …» kabi aniq xulosa ayting — faqat bir tomonni gapirish B2 dan yuqori ball bermaydi.";

interface SpeakingSet {
  /** 1–3-savollar (1.1). */
  personal: [string, string, string];
  /** 4-savol: ikki rasmni taqqoslash (prompt ichida «Rasm tavsifi» bloklari). */
  compare: string;
  /** 5–6-savollar. */
  opinion: [string, string];
  /** 7-savol: rasm + 3 savol. */
  picture: string;
  /** 8-savol: bayonot va jadval. */
  debate: { statement: string; for: [string, string, string]; against: [string, string, string] };
}
const speaking = (s: SpeakingSet): SeedSection[] => [
  {
    title: 'Speaking 1.1',
    stage: 4,
    skill: 'speaking',
    minutes: 2,
    questions: s.personal.map((p) => ({ type: 'speaking' as const, prompt: p, options: { part: '1.1', prepSec: 0, speakSec: 30 }, explanation: TIP_S11, topic: S11, difficulty: 1 as Lv })),
  },
  {
    title: 'Speaking 1.2',
    stage: 4,
    skill: 'speaking',
    minutes: 3,
    questions: [
      { type: 'speaking', prompt: s.compare.trim(), options: { part: '1.2', prepSec: 0, speakSec: 45, images: [] }, explanation: TIP_S4, topic: S12, difficulty: 1 },
      ...s.opinion.map((p) => ({ type: 'speaking' as const, prompt: p, options: { part: '1.2', prepSec: 0, speakSec: 30 }, explanation: TIP_S56, topic: S12, difficulty: 1 as Lv })),
    ],
  },
  {
    title: 'Speaking 2',
    stage: 4,
    skill: 'speaking',
    minutes: 4,
    questions: [{ type: 'speaking', prompt: s.picture.trim(), options: { part: '2', prepSec: 60, speakSec: 120, images: [] }, explanation: TIP_S7, topic: S2, difficulty: 2 }],
  },
  {
    title: 'Speaking 3',
    stage: 4,
    skill: 'speaking',
    minutes: 4,
    questions: [
      {
        type: 'speaking',
        prompt: `Read the statement and the table. You have 1 minute to prepare and 2 minutes to speak. Choose at least two points from each side, explain them and give your own conclusion.\n\n**${s.debate.statement}**`,
        options: { part: '3', prepSec: 60, speakSec: 120, table: { for: [...s.debate.for], against: [...s.debate.against] } },
        explanation: TIP_S8,
        topic: S3,
        difficulty: 3,
      },
    ],
  },
];

const mock = (n: number, sections: SeedSection[]): SeedTest => ({
  exam: 'cefr',
  subject: 'ingliz-tili',
  kind: 'mock',
  title: `CEFR mock #${n}`,
  minutes: 45 + 60 + 60 + 13,
  format: 'sequential',
  draft: true,
  meta: { stageTitles: { '1': 'Listening', '2': 'Reading', '3': 'Writing', '4': 'Speaking' } },
  sections,
});

// Umumiy ko'rsatmalar
const L3_INSTR = (about: string) => `You will hear four people talking about ${about}. Which statement (A–F) matches each speaker? There are two extra statements.`;
const L4_INSTR = (about: string) => `You will hear ${about}. Match each place to its location (A–H). There are three extra locations.`;
const R2_INSTR = 'Read the texts (A–J) and the statements. Which text does each statement describe? There are two extra texts.';
const R3_INSTR = 'Read the text. Choose the correct heading for each paragraph from the list. There are two extra headings.';
const R4_MC = 'Choose the correct answer.';

// ═════════════════════════════════════════ CEFR mock #1 ═════════════════════════════════════════

const m1Listening = listening([
  // ── 1-qism: 8 ta qisqa dialog ──
  {
    transcript: `
NARRATOR: Part 1. You will hear eight short conversations. You will hear each conversation twice. For questions 1 to 8, choose the correct answer A, B or C.
NARRATOR: Number 1. Where are the speakers going to meet?
A: Shall we meet outside the cinema at half past six?
B: It's always so crowded there. How about the café across the road? We could have a drink before the film starts.
A: Fine. I'll get off the bus at the stop by the bank and walk over.
NARRATOR: Number 2. What does the man want to buy?
A: Can I help you?
B: Yes, I need something warm for the winter. I've already got a decent coat and some gloves, but my neck freezes while I'm waiting for the bus.
A: Then one of these wool scarves might be just what you need. They're on offer this week.
B: Perfect. I'll take the grey one.
NARRATOR: Number 3. Which train does the woman decide to take?
A: Excuse me, is the next train to Samarkand at nine fifteen?
B: I'm afraid that one's been cancelled. The next one is at nine forty, and there's another at five past ten.
A: I'll take the nine forty, then. I have to be there by lunchtime.
NARRATOR: Number 4. How does the woman get to work now?
B: You look fit, Malika. Do you still cycle to the office?
A: Not since they started building the new road. It's far too dangerous. I tried driving for a while, but parking was a nightmare, so now I just walk. It only takes twenty minutes.
NARRATOR: Number 5. What will the weather be like tomorrow?
A: Did you hear the forecast? I was hoping we could have a picnic tomorrow.
B: They said the rain will stop tonight, and tomorrow will be bright and sunny, though a bit cold in the morning.
A: Great. I just hope it isn't as windy as today.
B: No, the wind should drop as well.
NARRATOR: Number 6. Why is the man calling the clinic?
A: Good morning, Shifo Dental Clinic.
B: Hello. I've got an appointment on Thursday at three, but something's come up at work. Could I come in on Friday instead?
A: Let me check. Yes, Friday at four o'clock is free.
B: Wonderful, thank you.
NARRATOR: Number 7. What does the girl say about the book?
B: So, did you finish the novel I lent you?
A: Finally! The story was great, honestly, and I loved the characters. But six hundred pages! It took me a whole month to get through it.
NARRATOR: Number 8. How much does the woman pay altogether?
A: Two tickets for the museum, please. How much are they?
B: They're fifteen pounds each, but students pay half price.
A: We're both students. Here are our cards.
B: Lovely. That's fifteen pounds altogether, then.
`,
    questions: [
      mc(L1, 1, 'Where are the speakers going to meet?', ['outside the cinema', 'at the bus stop', 'in a café'], 'c', "Kino oldi juda gavjum bo'lgani uchun «How about the café across the road?» deb kafeni taklif qiladi va sherigi «Fine» deydi. Bekat faqat u yerga qanday borishini aytish uchun tilga olinadi."),
      mc(L1, 1, 'What does the man want to buy?', ['a coat', 'some gloves', 'a scarf'], 'c', "Erkakda palto va qo'lqop bor («I've already got a decent coat and some gloves»), bo'yni sovqotadi, shuning uchun sharf oladi: «I'll take the grey one»."),
      mc(L1, 1, 'Which train does the woman decide to take?', ['the 9.15', 'the 9.40', 'the 10.05'], 'b', "9:15 dagi poyezd bekor qilingan; ayol «I'll take the nine forty» deydi, chunki tushlikkacha yetib borishi kerak."),
      mc(L1, 1, 'How does the woman get to work now?', ['by bike', 'by car', 'on foot'], 'c', "Velosiped xavfli, mashinada joy topish qiyin bo'lgan; hozir «now I just walk» — piyoda boradi."),
      mc(L1, 1, 'What will the weather be like tomorrow?', ['rainy', 'sunny', 'windy'], 'b', "Prognoz bo'yicha «tomorrow will be bright and sunny». Yomg'ir bugun kechasi to'xtaydi, shamol ham pasayadi."),
      mc(L1, 1, 'Why is the man calling the clinic?', ['to cancel an appointment', 'to change an appointment', 'to make a first appointment'], 'b', "Uning payshanbaga yozilgani bor va «Could I come in on Friday instead?» deb so'raydi, ya'ni qabul vaqtini o'zgartiradi, bekor qilmaydi."),
      mc(L1, 1, 'What does the girl say about the book?', ['It was too long.', 'The characters were boring.', 'The story was hard to follow.'], 'a', "Qiz hikoya va qahramonlarni maqtaydi, lekin «six hundred pages … It took me a whole month» deb kitob juda uzunligini aytadi."),
      mc(L1, 1, 'How much does the woman pay altogether?', ['£7.50', '£15', '£30'], 'b', "Chipta 15 funt, talabalarga yarim narx: ikki talaba uchun 7.50 × 2 = 15 funt — kassir «That's fifteen pounds altogether» deydi."),
    ],
  },
  // ── 2-qism: monolog, gap to'ldirish ──
  {
    transcript: `
NARRATOR: Part 2. You will hear a woman talking about a summer course at a youth centre. For questions 9 to 14, complete the notes. Write ONE WORD and/or A NUMBER for each answer. You will hear the recording twice.
A: Hello, everyone, and thank you for coming to this information evening. My name's Dilnoza, and I'll be running our summer photography course this year.
A: Last year the course lasted four weeks, but so many of you told us that it was too short that this time we've made it six weeks long.
A: Now, the leaflet you picked up at the door says that classes are on Wednesday evenings. I'm afraid that's a printing mistake. We actually meet on Tuesday evenings, from six until eight.
A: We'll be in Room 214, on the second floor. Please don't go to the computer room on the first floor, which some of you may remember from other courses.
A: As for the price, the full fee is fifty-five pounds, but if you're a student, you pay just forty. That includes everything.
A: You don't need to buy any equipment. The centre provides cameras, and there are laptops for editing, so the only thing you need to bring is a notebook to write down your ideas.
A: And finally, at the end of the course we'll hold an exhibition of your best photos. In the past we've used the town hall, but this year the exhibition will be in the town library, where far more people will see your work.
A: If you have any questions, I'll be at the desk by the door for the next half an hour.
`,
    questions: [
      gap(L2, 1, GAP_L, 'Length of the course: ______ weeks', ['6', 'six'], "«this time we've made it six weeks long». To'rt hafta — o'tgan yilgi davomiylik, chalg'ituvchi."),
      gap(L2, 1, GAP_L, 'Classes take place on ______ evenings', ['Tuesday', 'Tuesdays'], "Varaqadagi chorshanba bosmadagi xato: «We actually meet on Tuesday evenings»."),
      gap(L2, 1, GAP_L, 'Room: ______ (second floor)', ['214'], "«We'll be in Room 214, on the second floor». Birinchi qavatdagi kompyuter xonasi emas."),
      gap(L2, 1, GAP_L, 'Price for students: £______', ['40', 'forty'], "To'liq narx 55 funt, talabalar uchun esa «you pay just forty»."),
      gap(L2, 1, GAP_L, 'Students only need to bring a ______', ['notebook', 'note book', 'note-book'], "Kamera va noutbuklarni markaz beradi: «the only thing you need to bring is a notebook»."),
      gap(L2, 1, GAP_L, 'Final exhibition: in the town ______', ['library'], "Avval shahar hokimiyati binosi (town hall) ishlatilgan, bu yil esa «the exhibition will be in the town library»."),
    ],
  },
  // ── 3-qism: 4 ta qisqa monolog, moslash ──
  {
    transcript: `
NARRATOR: Part 3. You will hear four people talking about their first job. For questions 15 to 18, choose which statement A to F matches each speaker. There are two extra statements. You will hear the recording twice.
NARRATOR: Speaker 1.
A: My first job was in a bakery near our house. I'd love to say I found it myself, but actually my uncle knew the owner and told him I was looking for weekend work. I had to start at five in the morning, but the job itself wasn't hard, mostly putting bread on the shelves. And the money? I spent every penny on books, so I can't claim I learned to save.
NARRATOR: Speaker 2.
B: I spent one summer working in a call centre. A lot of my colleagues complained about the manager, but personally I got on with everyone there. What I really took away from it was how to stay calm when someone is shouting at you down the phone. Believe it or not, I use that every single day in my job now. I'm a secondary school teacher.
NARRATOR: Speaker 3.
C: I picked fruit on a farm for two months after school finished. The pay was exactly what they'd promised in the advert, which surprised me, to be honest. But by the end of each day my back and arms ached so much that I could hardly lift a cup of tea. I slept ten hours a night that whole summer.
NARRATOR: Speaker 4.
D: I was a waiter in a hotel restaurant. When I got the job, the manager told me I'd get twelve pounds an hour, but my first payslip said nine. When I asked about it, he said the higher rate was only for experienced staff, which nobody had mentioned before. I stayed anyway, and I spent most of what I earned going out with friends.
`,
    questions: match(
      L3,
      2,
      L3_INSTR('their first job'),
      [
        'The speaker found the work physically tiring.',
        'The speaker learned how to manage money.',
        'The speaker got the job through a relative.',
        "The speaker didn't get on with a colleague.",
        'The speaker still uses a skill from that job.',
        'The speaker was paid less than expected.',
      ],
      [
        ['Speaker 1', 'c', "«my uncle knew the owner» — ishni amakisi orqali topgan. Ish og'ir bo'lmagan (A emas), pul tejashni ham o'rganmagan (B emas)."],
        ['Speaker 2', 'e', "Qo'ng'iroq markazida xotirjam qolishni o'rgangan va «I use that every single day in my job now». Hamkasblar bilan kelishgan, shuning uchun D emas."],
        ['Speaker 3', 'a', "«my back and arms ached so much» — jismoniy charchoq. Maosh va'da qilinganidek bo'lgan, demak F emas."],
        ['Speaker 4', 'f', "12 funt va'da qilingan, lekin «my first payslip said nine» — kutganidan kam olgan. Pulini ko'ngilocharga sarflagan, B emas."],
      ],
    ),
  },
  // ── 4-qism: joy va reja, moslash ──
  {
    transcript: `
NARRATOR: Part 4. You will hear a guide welcoming visitors to a city museum. For questions 19 to 23, match each place to its location A to H. There are three extra locations. You will hear the recording twice.
A: Good morning, everyone, and welcome to the City History Museum. Before you start exploring, let me tell you where everything is, because we've changed the building quite a lot since it reopened last spring.
A: Let's start with refreshments. Some of you may remember the old café at the end of the long corridor. That space is now used for temporary exhibitions. The new café is beside the garden, so on a sunny day you can take your tea outside.
A: The gift shop is the first thing you'll see, as it's right next to the main entrance. We put it there so that you pass it on your way in and out. Not very subtle, I know!
A: If you're here for this afternoon's talk on the old city walls, it'll be in the lecture theatre, which is in the basement. Take the stairs on your left, or the lift, if you prefer. By the way, the toilets are opposite the lifts on every floor.
A: Families with young children should head straight for the children's area. It's on the top floor, right above the main hall, and there are games and costumes the children can try on.
A: Finally, if you have large bags or coats, please leave them in the cloakroom. It's behind the reception desk, just here, and it's free of charge. The library, which is between the two staircases, is for researchers only, so I'm afraid it's not open to the general public today.
A: Enjoy your visit!
`,
    questions: match(
      L4,
      2,
      L4_INSTR('a guide giving information about a city museum'),
      [
        'next to the main entrance',
        'opposite the lifts',
        'at the end of the long corridor',
        'on the top floor, above the main hall',
        'behind the reception desk',
        'in the basement',
        'beside the garden',
        'between the two staircases',
      ],
      [
        ['the café', 'g', "Eski kafe uzun yo'lak oxirida edi, endi esa «The new café is beside the garden». C — chalg'ituvchi."],
        ['the gift shop', 'a', "«it's right next to the main entrance» — kirish va chiqishda shu do'kon yonidan o'tasiz."],
        ['the lecture theatre', 'f', "Shahar devorlari haqidagi ma'ruza «in the lecture theatre, which is in the basement»."],
        ["the children's area", 'd', "«It's on the top floor, right above the main hall». Liftlar qarshisida hojatxonalar joylashgan (B emas)."],
        ['the cloakroom', 'e', "Katta sumka va paltolar uchun garderob «behind the reception desk». Zinapoyalar orasida kutubxona bor (H emas)."],
      ],
    ),
  },
  // ── 5-qism: 3 ta dialog, variantli savollar ──
  {
    transcript: `
NARRATOR: Part 5. You will hear three extracts. For questions 24 to 29, choose the correct answer A, B or C. There are two questions for each extract. You will hear each extract twice.
NARRATOR: Extract 1. You will hear two friends talking about a documentary they watched.
B: So what did you make of that documentary on plastic last night?
A: Well, the filming was stunning, and I didn't find it hard to follow at all. But it kept blaming ordinary people for not recycling properly and hardly said a word about the companies that produce all that packaging in the first place.
B: I noticed that too. Although, to be fair, the part about the factory in Indonesia was pretty critical.
A: Five minutes out of ninety! That's hardly balanced.
B: True. Still, it made me think that sorting my rubbish into three bins isn't going to save the planet on its own.
A: Exactly. We need far less plastic produced, not just better recycling. Banning plastic bags is a start, I suppose, but it's a tiny part of the problem.
NARRATOR: Extract 2. You will hear a student talking to her tutor about her dissertation.
B: I've read your proposal, Zarina. Migration and the labour market across the whole of Central Asia since 1991. It's an important subject.
A: But you're going to tell me it's too much.
B: Well, there's certainly plenty of data around, that's not the issue. The issue is that you have eight thousand words. You could write a whole book on that question and still leave things out.
A: So what would you suggest? Focusing on one country?
B: One country, perhaps one sector, maybe the last ten years. Before you decide, though, have a look at what's been published recently. There are a couple of new studies that might show you where the gaps are.
A: Right. I'll do that before I start rewriting the outline.
NARRATOR: Extract 3. You will hear two neighbours talking about a plan for their area.
A: Have you seen the council's plan to turn the car park behind the school into a park?
B: I have. And look, I'm all for more green space. The kids round here have nowhere to play. But where are all those cars going to go? Into our street, I imagine.
A: The plan says there'll be a new multi-storey car park by the market.
B: Which is a fifteen-minute walk away. People won't use it. So I'm in favour, but only if they sort out the parking first.
A: Well, there's a public meeting at the community centre next Tuesday. Rather than complaining to each other, why don't we go and raise it there? A petition takes weeks to organise.
B: You're right. I'll come with you.
`,
    questions: [
      mc(L5, 3, 'What does the woman think about the documentary?', ['It was difficult to follow.', 'It did not criticise companies enough.', 'It offered realistic solutions.'], 'b', "Ayol filmni tushunish oson bo'lganini aytadi, lekin u oddiy odamlarni ayblab, qadoq ishlab chiqaruvchi kompaniyalar haqida «hardly said a word» — ya'ni bir tomonlama ekanini tanqid qiladi."),
      mc(L5, 3, 'What do the friends agree about?', ['Recycling alone will not solve the problem.', 'Plastic bags should be banned immediately.', 'Factories in Asia cause most pollution.'], 'a', "Erkak «sorting my rubbish … isn't going to save the planet on its own» deydi, ayol «Exactly» deb qo'shiladi: kamroq plastik ishlab chiqarish kerak. Sumkalarni taqiqlash «a tiny part of the problem» deb aytiladi."),
      mc(L5, 3, 'Why does the tutor want the student to change her topic?', ['There is not enough data available.', 'The topic is too broad for the word limit.', 'Another student has chosen the same topic.'], 'b', "Ma'lumot ko'p («that's not the issue»), muammo hajmda: sakkiz ming so'zga butun Markaziy Osiyo sig'maydi, «You could write a whole book on that question»."),
      mc(L5, 3, 'What will the student do next?', ['rewrite her outline', 'choose one country to study', 'read some recent studies'], 'c', "Tutor qaror qilishdan oldin yangi tadqiqotlarni ko'rishni maslahat beradi; talaba «I'll do that before I start rewriting the outline» deydi — avval o'qiydi."),
      mc(L5, 3, 'How does the man feel about the plan?', ['He supports it on one condition.', 'He thinks it is a waste of money.', 'He is against any change to the area.'], 'a', "U ko'proq yashil hudud tarafdori, lekin «I'm in favour, but only if they sort out the parking first» — shartli qo'llab-quvvatlaydi."),
      mc(L5, 3, 'What does the woman suggest doing?', ['writing to the council', 'going to a public meeting', 'starting a petition'], 'b', "«there's a public meeting … why don't we go and raise it there?» Petitsiya esa ko'p vaqt olishi aytiladi, shuning uchun C emas."),
    ],
  },
  // ── 6-qism: ma'ruza, gap to'ldirish ──
  {
    transcript: `
NARRATOR: Part 6. You will hear part of a lecture about heat in cities. For questions 30 to 35, complete the notes. Write ONE WORD and/or A NUMBER for each answer. You will hear the recording twice.
A: Good afternoon. Today I want to look at a problem that affects almost every large city in a hot climate, including our own: the so-called urban heat island.
A: The basic idea is simple. Cities are warmer than the countryside around them, and the main reason is the materials we build with. Dark surfaces, such as roads and roofs, absorb heat from the sun all day and then release it slowly at night. Grass and soil, by contrast, stay relatively cool.
A: That's why the difference is greatest after sunset. During the day a city might only be a degree or two warmer than nearby villages, but in some large cities night-time temperatures can be as much as seven degrees higher. For people without air conditioning, that can make sleep almost impossible.
A: So what can be done? The most obvious answer is trees. Trees cool the air in two ways. The first is shade, of course. The second, which people often forget, is evaporation: trees take water from the ground and release it through their leaves, and that process uses energy from the surrounding air.
A: Another approach is to change the colour of the city itself. In one project I've studied, the owners of several hundred buildings painted their roofs white, so that they reflected sunlight instead of absorbing it. The temperature inside the top floors fell noticeably.
A: Green roofs, covered with plants, work in a similar way and have an extra benefit: buildings need less cooling in summer, so owners pay lower energy bills.
A: However, none of this is free. When I talk to city planners, they rarely say the biggest problem is planting. It's maintenance. Young trees need regular watering for at least their first three years, and many of them die simply because nobody is responsible for looking after them.
`,
    questions: [
      gap(L6, 3, GAP_L, 'Dark surfaces such as roads and ______ absorb heat during the day.', ['roofs', 'rooves'], "«Dark surfaces, such as roads and roofs, absorb heat». Grass and soil — salqin qoladigan yuzalar."),
      gap(L6, 3, GAP_L, 'At night, some large cities can be up to ______ degrees warmer than the countryside.', ['7', 'seven'], "Kunduzi farq bir-ikki daraja, kechasi esa «as much as seven degrees higher»."),
      gap(L6, 3, GAP_L, 'Trees cool the air through shade and ______.', ['evaporation'], "«The second, which people often forget, is evaporation» — barglardan suv bug'lanishi havodan energiya oladi."),
      gap(L6, 3, GAP_L, 'In one project, building owners painted their roofs ______.', ['white'], "«painted their roofs white, so that they reflected sunlight» — oq rang quyosh nurini qaytaradi."),
      gap(L6, 3, GAP_L, 'Green roofs mean owners pay lower ______ bills.', ['energy'], "Yashil tomlar binoni kamroq sovutishni talab qiladi, shuning uchun «owners pay lower energy bills»."),
      gap(L6, 3, GAP_L, 'According to planners, the biggest problem is ______.', ['maintenance'], "Rejalashtiruvchilar ko'chat ekishni emas, «It's maintenance» deyishadi: yosh daraxtlarni kamida uch yil sug'orish kerak."),
    ],
  },
]);

const m1Reading = reading([
  // ── 1-qism ──
  {
    title: 'The book shelf that grew',
    body: `
*Read the text. Fill in each gap (1–6) with ONE word.*

Last spring, a small café in Namangan started a simple experiment. The owner put a shelf of second-hand books near the window and invited customers to take one home, (1) ______ long as they brought another book back in return. At first, only a few regulars joined (2) ______. Within a month, however, the shelf was so full that the owner had to buy a second one.

Now people come not only for the coffee but also to swap opinions about what they (3) ______ been reading. Students meet there after classes, and on Friday evenings a retired teacher leads a discussion group (4) ______ anyone can join for free.

"I never expected it to become so popular," the owner says. "I think people are tired (5) ______ looking at screens all day." He is now planning to open a children's corner, (6) ______ young readers will be able to sit on cushions and read with their parents.
`,
    questions: [
      gap(R1, 1, GAP_R1, 'invited customers to take one home, (1) ______ long as they brought another book back', ['as'], "«as long as» — «…sharti bilan» ma'nosidagi turg'un birikma."),
      gap(R1, 1, GAP_R1, 'At first, only a few regulars joined (2) ______.', ['in'], "«join in» — biror faoliyatga qo'shilmoq. Gap oxirida predlog bilan keladigan frazali fe'l."),
      gap(R1, 1, GAP_R1, 'to swap opinions about what they (3) ______ been reading', ['have'], "Hozirgi vaqt konteksti («Now people come…») — Present Perfect Continuous: «they have been reading»."),
      gap(R1, 1, GAP_R1, 'a retired teacher leads a discussion group (4) ______ anyone can join for free', ['that', 'which'], "Nisbiy gap: «a discussion group that/which anyone can join» — guruhni aniqlaydi."),
      gap(R1, 1, GAP_R1, 'people are tired (5) ______ looking at screens all day', ['of'], "«be tired of + -ing» — biror narsadan charchamoq, zerikmoq."),
      gap(R1, 1, GAP_R1, "a children's corner, (6) ______ young readers will be able to sit on cushions", ['where'], "Joyni bildiruvchi nisbiy so'z: «a children's corner, where young readers…»."),
    ],
  },
  // ── 2-qism ──
  {
    title: 'Summer activities for teenagers',
    body: `
*Read the texts (A–J) and the statements (7–14). Which text does each statement describe? There are two extra texts.*

**A — City Cycle Tours**
Explore the old town on two wheels. Guided tours leave every morning at nine from the central square and last three hours, including a tea stop. Bikes and helmets are included. Minimum age 14.

**B — Young Chefs Club**
Learn to cook simple, healthy meals in a professional kitchen. Saturday mornings, ages 12–16. Groups are limited to eight, so everyone gets the teacher's attention. And yes, you eat what you cook!

**C — Stage Lights Drama**
Feeling shy? Drama is the perfect way to build confidence. Our two-week summer school runs every afternoon and ends with a performance for families and friends. No experience needed.

**D — Code Camp**
Build your own mobile game in just five days. Laptops are provided, although you may bring your own. Morning sessions only. Everyone who completes the camp receives a certificate.

**E — River Adventure Centre**
Kayaking and rafting for confident swimmers, supervised by qualified instructors. Our weekend trips include a night of camping under the stars by the river. A parent must sign a permission form.

**F — Paint and Draw Studio**
Relaxed evening art classes for teenagers and adults. All materials are included. There's no need to sign up for a whole course: simply pay for each class you attend.

**G — Green Hands Volunteers**
Help us turn an empty plot of land into a community garden. The work is unpaid, but there's a free lunch every Sunday, and after twenty hours we'll write you a reference letter for your university applications.

**H — Talking Point English**
Practise your speaking with fluent and native speakers in small online groups, so you can join from anywhere. Morning and evening groups are available. Your first lesson is free.

**I — Fit Teens Gym**
Supervised gym sessions designed for 13 to 17-year-olds. Our trainers will teach you safe techniques. Monthly membership, with a discount for brothers and sisters who join together.

**J — Junior Reporters**
Write for our youth magazine! Learn how to interview people and take good photos, then see your article in print. Meetings every Thursday after school; the best articles also appear on our website.
`,
    questions: match(
      R2,
      1,
      R2_INSTR,
      ['City Cycle Tours', 'Young Chefs Club', 'Stage Lights Drama', 'Code Camp', 'River Adventure Centre', 'Paint and Draw Studio', 'Green Hands Volunteers', 'Talking Point English', 'Fit Teens Gym', 'Junior Reporters'],
      [
        ['Lena wants an activity that finishes with a show her parents can watch.', 'c', "C: «ends with a performance for families and friends». F dagi rasmlar ko'rgazmasi oylik emas, umuman bunday ko'rgazma tilga olinmagan; J da maqola chop etiladi, lekin bu tomosha emas."],
        ['Bekzod is looking for something that will help his university application.', 'g', "G: «after twenty hours we'll write you a reference letter for your university applications». D dagi sertifikat universitet bilan bog'lanmagan."],
        ["Sara is only free in the evenings and doesn't want to commit to a full course.", 'f', "F: kechki darslar va «simply pay for each class you attend». H da ham kechki guruh bor, lekin u bir martalik to'lov haqida gapirmaydi."],
        ['Timur and his sister want to exercise together and pay less.', 'i', "I: «a discount for brothers and sisters who join together»."],
        ['Nilufar would like to see her own writing published.', 'j', "J: «see your article in print» va eng yaxshi maqolalar saytda ham chiqadi."],
        ['Jasur wants to practise a foreign language without leaving home.', 'h', "H: onlayn guruhlar, «so you can join from anywhere»."],
        ['Aziza loves water sports and enjoys sleeping outdoors.', 'e', "E: kayak va rafting hamda «a night of camping under the stars by the river»."],
        ['Kamol wants to learn to prepare food in a small group.', 'b', "B: «Groups are limited to eight» va sog'lom taom tayyorlashni o'rgatadi."],
      ],
    ),
  },
  // ── 3-qism ──
  {
    title: 'In praise of boredom',
    body: `
*Read the text. Choose the correct heading for each paragraph (A–F) from the list. There are two extra headings.*

**A**
Most of us treat boredom as a problem that needs solving immediately. The moment a child says "I'm bored", a parent reaches for a tablet or suggests an activity, often feeling slightly guilty, as if a bored child were proof of bad parenting. Adults are no different: we regard an empty afternoon as wasted and an empty mind as lazy. Boredom, in short, has become something to be embarrassed about.

**B**
Yet scientists who study the brain describe a rather different picture. When we stop concentrating on a task, the brain does not simply switch off. Instead, a group of regions sometimes called the "default mode network" becomes more active. This network connects memories, imagines future situations and makes links between ideas that seemed unrelated. In other words, a mind that appears to be doing nothing may in fact be doing some of its most original work.

**C**
Researchers in Britain once tested this idea in a simple way. They asked one group of volunteers to spend fifteen minutes copying numbers from a telephone directory, a task chosen because it was deeply dull. Afterwards, both this group and a second group, who had not done the boring task, were asked to think of as many uses as possible for a pair of plastic cups. To the researchers' surprise, the people who had been bored produced more ideas, and more unusual ones.

**D**
If boredom has benefits, then our habit of avoiding it may have costs. Today a smartphone fills every gap in the day: the queue at the bank, the bus journey, the two minutes before a lesson starts. Many apps are deliberately designed to keep us scrolling, and they are very good at it. The result is that the quiet moments in which ideas used to appear have almost disappeared, and we rarely notice what we have lost.

**E**
For this reason, some psychologists argue that young people should be allowed, even encouraged, to experience a little boredom. Rather than filling every hour of a child's holiday with clubs and lessons, parents might leave some time completely unplanned. A few teachers worry that bored pupils will fall behind, but supporters say children who learn to fill empty time themselves become more independent and imaginative.

**F**
None of this means we should all throw away our phones. The suggestion is far more modest. Try leaving your phone in another room when you go for a walk, or wait for a bus without reaching into your pocket. Ten minutes a day of doing nothing in particular may feel strange at first. But it might also be the moment when your best idea finally arrives.
`,
    questions: match(
      R3,
      2,
      R3_INSTR,
      [
        'Why constant entertainment comes at a price',
        'A feeling with a bad reputation',
        'How technology companies keep us online',
        'Small steps towards a less busy mind',
        'What happens in the brain when we switch off',
        'The link between boredom and poor exam results',
        'Letting children cope with empty time',
        'A test with a surprising result',
      ],
      [
        ['Paragraph A', 'b', "Paragraf zerikish uyat va dangasalik belgisi sifatida ko'rilishi haqida: «something to be embarrassed about» — ya'ni yomon obro'ga ega tuyg'u."],
        ['Paragraph B', 'e', "Diqqat to'xtaganda miyada «default mode network» faollashadi — miya «switch off» bo'lganda nima sodir bo'lishi tasvirlanadi."],
        ['Paragraph C', 'h', "Telefon ma'lumotnomasidan raqam ko'chirish tajribasi va «To the researchers' surprise…» — kutilmagan natija."],
        ['Paragraph D', 'a', "Zerikishdan qochishning narxi: «our habit of avoiding it may have costs». Ilovalar faqat misol sifatida keladi, shuning uchun texnologiya kompaniyalari haqidagi sarlavha asosiy fikr emas."],
        ['Paragraph E', 'g', "Bolalarga rejasiz vaqt qoldirish va ular bo'sh vaqtni o'zlari to'ldirishni o'rganishi haqida. O'qituvchilarning xavotiri imtihon natijalari bilan bog'lanmagan."],
        ['Paragraph F', 'd', "Kamtarona amaliy maslahatlar: telefonni boshqa xonada qoldirish, kuniga o'n daqiqa hech narsa qilmaslik — «Small steps»."],
      ],
    ),
  },
  // ── 4-qism ──
  {
    title: 'Fixing more than toasters',
    body: `
*Read the text and answer questions 21–29.*

On the second Saturday of every month, the hall of a community centre on the edge of the city fills with broken things. There are lamps that no longer light up, a vacuum cleaner that makes a worrying noise, a child's bicycle with a bent wheel and several jackets with broken zips. Behind long tables sit a dozen volunteers with screwdrivers, sewing machines and soldering irons. This is the neighbourhood's repair café, and on a busy day it receives more than sixty visitors.

The idea is not new. The first repair café was organised in Amsterdam in 2009, and the model has since spread to thousands of towns around the world. The principle is always the same: people bring an object that has stopped working, and volunteers try to fix it, free of charge. A box for donations stands by the door, but nobody is asked to pay.

There is one rule, however, that surprises first-time visitors. You cannot simply leave your broken kettle and come back later. You have to sit with the volunteer while the repair takes place, and you are encouraged to hold the torch, pass the tools or ask questions. "We are not a cheap repair shop," explains Rustam, a retired engineer who started the café three years ago. "The whole point is that people go home knowing a little more than when they arrived. Next time, perhaps, they'll fix it themselves."

According to the volunteers' own records, roughly two out of three items leave the hall working again. The failures are revealing. Many modern products are glued rather than screwed together, so they cannot be opened without being damaged. Spare parts are often unavailable or cost almost as much as a new product. Smartphones are a particular problem: the volunteers rarely accept them, because the repairs need specialist equipment that the café does not have. Some countries have begun to introduce so-called "right to repair" laws, which require manufacturers to sell spare parts and publish repair manuals, and the volunteers follow these developments with great interest.

Yet if you ask regular visitors why they come, few of them mention money or the environment first. Malika, a widow in her seventies, comes every month, even when nothing in her flat is broken. She makes tea for the volunteers and chats to people waiting in the queue. A group of teenagers from a nearby college, who first came to get a games console repaired, now sit behind the tables themselves, learning from the older volunteers. "It's the only place I know," says Rustam, "where a sixteen-year-old and a seventy-year-old talk to each other as equals."

The café is not without its difficulties. The community centre charges a small rent, which the donations only just cover. Finding volunteers who understand electronics is a constant challenge, and the organisers worry about what would happen if a repaired heater caught fire in someone's home. For now, though, the queue is getting longer, and Rustam has bigger plans: he hopes to run repair workshops in local schools next year, so that children learn to mend things before they learn to throw them away.
`,
    questions: [
      mc(R4, 2, `${R4_MC}\n\nWhat is the main aim of the repair café, according to Rustam?`, ['to offer repairs at a lower price than shops', 'to help people learn to repair things themselves', 'to collect old objects for recycling', 'to raise money for the community centre'], 'b', "Rustam: «We are not a cheap repair shop … The whole point is that people go home knowing a little more». Asosiy maqsad — o'rgatish."),
      mc(R4, 2, `${R4_MC}\n\nWhy are many modern products difficult to repair?`, ['They are made of materials that break easily.', 'Their owners do not look after them properly.', 'They are often glued together and parts are expensive.', 'Manufacturers refuse to sell them in some countries.'], 'c', "«Many modern products are glued rather than screwed together» va «Spare parts are often unavailable or cost almost as much as a new product»."),
      mc(R4, 2, `${R4_MC}\n\nWhat does the writer suggest about Malika and the teenagers in paragraph 5?`, ['They come mainly to save money.', 'They value the social side of the café.', 'They have become skilled engineers.', 'They are worried about the environment.'], 'b', "Paragraf boshida «few of them mention money or the environment first» deyiladi; Malika hech narsa buzilmasa ham keladi, o'smirlar katta yoshdagilar bilan muloqot qiladi — ijtimoiy tomon muhim."),
      mc(R4, 2, `${R4_MC}\n\nWhich problem do the organisers worry about?`, ['the possibility that a repaired item could be dangerous', 'complaints from visitors whose items cannot be fixed', 'the community centre closing down', 'too many volunteers wanting to join'], 'a', "«the organisers worry about what would happen if a repaired heater caught fire in someone's home» — ta'mirlangan buyum xavfli bo'lib qolishi."),
      tf('The first repair café opened in Amsterdam.', 'true', "Matnda: «The first repair café was organised in Amsterdam in 2009»."),
      tf('Visitors have to pay a small fee for each repair.', 'false', "Ta'mir «free of charge», xayriya qutisi bor, lekin «nobody is asked to pay»."),
      tf('Most of the volunteers at the café are retired.', 'not_given', "Rustam nafaqadagi muhandis ekani aytiladi, lekin ko'ngillilarning ko'pchiligi nafaqada ekani haqida ma'lumot yo'q."),
      tf('Smartphones are among the items the café repairs most successfully.', 'false', "Aksincha: «the volunteers rarely accept them», chunki maxsus jihozlar yo'q."),
      tf('Rustam would like to take the repair café idea into schools.', 'true', "«he hopes to run repair workshops in local schools next year»."),
    ],
  },
  // ── 5-qism ──
  {
    title: 'The quiet disappearance of languages',
    body: `
*Read the text and answer questions 30–35.*

Somewhere in the world, perhaps as often as every few weeks, a language falls silent. Its last fluent speaker dies, and with them goes a way of describing the world that may have taken thousands of years to develop. Linguists estimate that around 7,000 languages are spoken today, yet a large share of them, perhaps as many as four in ten, are considered endangered. Most have no written form, no dictionary and no recordings, so when they disappear they leave almost no trace.

A language rarely dies suddenly. The process usually takes several generations and begins with a change that seems entirely reasonable at the time. Parents, hoping to give their children better opportunities, choose to speak to them in a more widely used language, the one used at school, in business or on television. The children grow up understanding their grandparents' language but no longer speaking it, and their own children may not understand it at all. Linguists therefore regard the moment when parents stop passing a language on at home as the clearest sign that it is in danger.

Why should anyone outside a small community care? One answer is scientific. Languages organise experience in remarkably different ways. Some have no words for "left" and "right" and describe every position using compass directions instead; others require speakers to state, in the grammar of every sentence, how they know what they are saying, whether they saw it themselves or heard it from someone else. Each language is, in this sense, a natural experiment in how the human mind can work, and every one that disappears is an experiment we can never repeat.

There is also a practical argument. Communities that have lived in the same place for centuries often hold detailed knowledge of local plants, animals and weather, and much of that knowledge exists only in their language. Names for medicinal plants, for instance, can point researchers towards substances that have never been studied. When the language goes, this knowledge tends to go with it, because it was never written down in any other form.

Not every story ends in loss, however. Over the past few decades, a number of communities have reversed the decline. The best-known method is the "language nest", a type of nursery in which young children are looked after entirely in the endangered language by older, fluent speakers. Programmes of this kind have produced a new generation of young speakers in several countries. Technology helps too: smartphone keyboards, online dictionaries and recordings made by community members themselves allow even very small languages to be used in everyday digital life.

Such efforts face real obstacles. They need money, trained teachers and, above all, the commitment of families who must choose to use the language at home when a more powerful one is always available. Revitalisation, as linguists call it, cannot be imposed from outside. It works only when a community decides that its language is worth the effort, and when the wider society treats that decision with respect rather than suspicion.
`,
    questions: [
      gap(R5, 3, GAP_R5, 'Linguists believe that about (30) ______ languages are spoken in the world today.', ['7000', '7,000', 'seven thousand'], "Matnda: «Linguists estimate that around 7,000 languages are spoken today». «four in ten» — xavf ostidagi tillar ulushi."),
      gap(R5, 3, GAP_R5, 'The most obvious sign that a language is in danger is when parents no longer pass it on at (31) ______.', ['home'], "«the moment when parents stop passing a language on at home as the clearest sign that it is in danger»."),
      gap(R5, 3, GAP_R5, 'Some languages describe positions using (32) ______ directions rather than words like "left" and "right".', ['compass'], "«describe every position using compass directions instead» — chap va o'ng so'zlari o'rniga dunyo tomonlari ishlatiladi."),
      gap(R5, 3, GAP_R5, 'In a "language nest", young children are cared for by older, (33) ______ speakers.', ['fluent'], "«young children are looked after entirely in the endangered language by older, fluent speakers»."),
      mc(R5, 3, 'Why does the writer mention names for medicinal plants?', ['to show that endangered languages are hard to learn', 'to give an example of useful knowledge stored in a language', 'to criticise researchers for ignoring small communities', 'to explain why some languages have no written form'], 'b', "Bu misol amaliy dalil uchun: «much of that knowledge exists only in their language … Names for medicinal plants … can point researchers towards substances»."),
      mc(R5, 3, 'What is the writer\'s main point in the final paragraph?', ['Technology will soon solve the problem of language loss.', 'Governments should force families to use endangered languages.', 'Saving a language depends mainly on the community itself.', 'Revitalisation programmes are too expensive to succeed.'], 'c', "«Revitalisation … cannot be imposed from outside. It works only when a community decides that its language is worth the effort» — hal qiluvchi omil jamiyatning o'zi."),
    ],
  },
]);

const m1Writing = writing({
  email: {
    title: 'Email from the book club organiser',
    body: `
*You are a member of the City Library Book Club. You have received this email from the club organiser.*

**From:** Nodira Karimova, Club Organiser
**Subject:** Changes to the book club

Dear members,

I am writing with some news about our club. From next month:

– our meetings will move from Saturday afternoons to Wednesday evenings (6.30–8 pm);
– we will meet in the small seminar room on the third floor instead of the main reading hall;
– there will be a monthly fee of 20,000 so'm to pay for tea and new books.

We would like to hear what you think about these changes and any ideas you have for the club.

Best wishes,
Nodira Karimova
`,
  },
  task11: `
**Task 1.1.** Read the email from the club organiser (see the text). Write a letter to your friend, who is also a member of the book club. Tell your friend about the changes and say how you feel about them.

Write about **50 words**.
`,
  task12: `
**Task 1.2.** Write a letter to the club organiser, Nodira Karimova. Say what you think about the changes and suggest how the club could be improved.

Write **120–150 words**.
`,
  task2: `
**Task 2.** You see this post on an online forum for young people:

*"Public libraries are a thing of the past. Everything we need to read is online now, so cities should spend the money on something more useful."*

Write a post for the forum giving your opinion. Support your ideas with reasons and examples.

Write **180–200 words**.
`,
});

const m1Speaking = speaking({
  personal: ['Where do you live, and how long have you lived there?', 'What do you like most about your neighbourhood?', 'If you could change one thing about the area where you live, what would it be?'],
  compare: `
**Question 4.** Look at the two pictures. Describe what you can see and compare the two places. How are they similar, and how are they different? You have 45 seconds.

**Rasm tavsifi (1-rasm):** A busy traditional bazaar on a sunny morning. Long wooden stalls are piled high with melons, pomegranates, grapes and bunches of fresh herbs. An elderly seller in a skullcap is weighing tomatoes on an old metal scale while a woman with a shopping bag points at the fruit and bargains with him. In the background, people squeeze past each other between the stalls, and bright fabric awnings protect them from the sun.

**Rasm tavsifi (2-rasm):** A large, modern supermarket with bright lights and wide, clean aisles. A young couple is pushing a trolley full of packaged food past neatly arranged shelves. Everything has a printed price label, and there are no sellers to talk to. At the front, a man is scanning his own shopping at a self-service checkout, looking at his phone at the same time.
`,
  opinion: ['Why do some people still prefer to shop at markets rather than in supermarkets?', 'Do you think online shopping will replace traditional shops in the future? Why or why not?'],
  picture: `
**Question 7.** Look at the picture and answer the three questions. You have 1 minute to prepare and 2 minutes to speak. You do not need to describe the picture.

**Rasm tavsifi:** A teenage boy is sitting at a cluttered desk late at night. Piles of textbooks and practice tests surround an open laptop, and an empty energy-drink can stands next to a cup of cold tea. A clock on the wall shows half past one. The boy is resting his head on one hand and staring at the screen with tired, worried eyes, while the rest of the room is dark.

1. What are the main causes of stress for young people today?
2. How can schools and families help students who feel under pressure?
3. Do you think exams are the best way to find out what students know? Why or why not?
`,
  debate: {
    statement: 'Social media does more harm than good to young people.',
    for: [
      'It makes young people compare their lives with unrealistic images.',
      'It takes time away from sleep, study and real friendships.',
      'False information spreads quickly and is hard to check.',
    ],
    against: [
      'It helps young people stay in touch with friends and relatives far away.',
      'It gives free access to educational content and new ideas.',
      'It lets young people share their talents and even start small businesses.',
    ],
  },
});

const mock1 = mock(1, [...m1Listening, ...m1Reading, ...m1Writing, ...m1Speaking]);

// ═════════════════════════════════════════ CEFR mock #2 ═════════════════════════════════════════

const m2Listening = listening([
  // ── 1-qism ──
  {
    transcript: `
NARRATOR: Part 1. You will hear eight short conversations. You will hear each conversation twice. For questions 1 to 8, choose the correct answer A, B or C.
NARRATOR: Number 1. Where did the woman leave her phone?
A: Have you seen my phone? I'm sure I had it when I got out of the car.
B: Have you looked in your bag?
A: Twice. It isn't there.
B: Wait, isn't that it, next to the kettle?
A: Oh, you're right. I must have put it down when I was making tea.
NARRATOR: Number 2. Which sport does the boy play now?
A: Do you still play football on Sundays, Akmal?
B: Not since I hurt my knee. The doctor said I should try something gentler, so I've joined a tennis club.
A: My brother plays basketball. You should come along one day.
B: Too much jumping for my knee, I'm afraid.
NARRATOR: Number 3. What are they going to buy for their mother?
A: What shall we get Mum for her birthday? A book?
B: She's got a pile she hasn't read yet. What about a scarf?
A: She got two last year. She spends all her time in the garden these days, though.
B: Then let's get her that little lemon tree she liked at the market.
A: Perfect.
NARRATOR: Number 4. How long will the speakers' journey take?
A: How long does the bus take to Bukhara?
B: The timetable says four hours, but since they opened the new road, it's more like three.
A: And the train?
B: Only two, but it's sold out today, so it'll have to be the bus.
NARRATOR: Number 5. What is the man's job?
A: You look exhausted.
B: I've been on my feet on the ward for twelve hours. Two of my patients went home today, but three new ones came in.
A: Didn't you train as a teacher?
B: I did, but I prefer this. Now I just have to go home and cook dinner.
NARRATOR: Number 6. When is the team meeting now?
A: Is the team meeting still on Monday?
B: It was moved to Wednesday because the manager was away, but she's come back early, so it's on Tuesday now.
A: Tuesday. Got it.
NARRATOR: Number 7. What does the woman order?
B: Are you ready to order?
A: I'll have the soup, please. Oh, actually, it's quite hot today. I think I'll have the salad instead.
B: Would you like some pasta with that?
A: No, thanks. Just the salad.
NARRATOR: Number 8. What does the man say about the film?
A: How was the film? Everyone says it's a comedy.
B: Well, I didn't laugh once. To be honest, I had to cover my eyes in a couple of scenes.
A: Really? And it's quite long, isn't it?
B: No, it's only ninety minutes. It just felt longer.
`,
    questions: [
      mc(L1, 1, 'Where did the woman leave her phone?', ['in the car', 'in her bag', 'in the kitchen'], 'c', "Telefon choynak yonida topiladi: «isn't that it, next to the kettle?» — ayol choy qilayotganda qo'ygan. Mashina va sumka — chalg'ituvchi."),
      mc(L1, 1, 'Which sport does the boy play now?', ['tennis', 'football', 'basketball'], 'a', "Tizzasi jarohatlangandan keyin futbolni tashlagan: «I've joined a tennis club». Basketbol tizzasi uchun og'ir."),
      mc(L1, 1, 'What are they going to buy for their mother?', ['a book', 'a scarf', 'a plant'], 'c', "Onasi bog'da ko'p vaqt o'tkazadi, shuning uchun «that little lemon tree» — limon ko'chati olishadi."),
      mc(L1, 1, "How long will the speakers' journey take?", ['four hours', 'three hours', 'two hours'], 'b', "Avtobus jadvalda 4 soat, yangi yo'l bilan «more like three». Poyezd 2 soat, lekin chiptalar sotilib bo'lgan."),
      mc(L1, 1, "What is the man's job?", ['a nurse', 'a teacher', 'a cook'], 'a', "«on the ward», «my patients» — u hamshira. O'qituvchilikka o'qigan, lekin hozir bu ishni afzal ko'radi."),
      mc(L1, 1, 'When is the team meeting now?', ['on Monday', 'on Wednesday', 'on Tuesday'], 'c', "Majlis avval chorshanbaga ko'chirilgan, keyin rahbar erta qaytgani uchun «it's on Tuesday now»."),
      mc(L1, 1, 'What does the woman order?', ['soup', 'pasta', 'salad'], 'c', "Avval sho'rva deydi, keyin havo issiqligi uchun «I'll have the salad instead» va makaronni rad etadi."),
      mc(L1, 1, 'What does the man say about the film?', ['It was very funny.', 'It was quite frightening.', 'It was far too long.'], 'b', "«I had to cover my eyes in a couple of scenes» — film qo'rqinchli bo'lgan. U bir marta ham kulmagan, film esa atigi 90 daqiqa."),
    ],
  },
  // ── 2-qism ──
  {
    transcript: `
NARRATOR: Part 2. You will hear an announcement on local radio about a charity run. For questions 9 to 14, complete the notes. Write ONE WORD and/or A NUMBER for each answer. You will hear the recording twice.
A: And now some news for all you runners out there. The city's annual charity run will take place on Sunday the fourteenth of April. Please note that it's not the twenty-first, as some websites are still saying.
A: This year the race will start outside the stadium, not in Central Park as in previous years, because the park is being renovated.
A: There are two routes to choose from. The long route is ten kilometres and goes along the river. The short route is five kilometres, and it's ideal for families and beginners.
A: If you've already registered online, you'll need to collect your running number from the sports centre on Friday afternoon. Numbers will not be available on the day of the race.
A: All the money raised this year will go to the children's hospital, which needs new equipment for its heart unit.
A: And here's something new: every runner who finishes, whether you walk, jog or sprint, will receive a medal. There'll also be free water at the finish line, so you won't need to carry a bottle.
A: Good luck, everyone, and see you on the fourteenth!
`,
    questions: [
      gap(L2, 1, GAP_L, 'Date of the run: Sunday ______ April', ['14', '14th', 'fourteenth', 'the 14th', 'the fourteenth'], "«on Sunday the fourteenth of April». 21-sana — ba'zi saytlardagi xato ma'lumot."),
      gap(L2, 1, GAP_L, 'Start: outside the ______', ['stadium'], "«the race will start outside the stadium, not in Central Park» — park ta'mirda."),
      gap(L2, 1, GAP_L, 'Length of the short route: ______ kilometres', ['5', 'five'], "Uzun yo'nalish 10 km, «The short route is five kilometres»."),
      gap(L2, 1, GAP_L, 'Collect your running number from the sports ______ on Friday.', ['centre', 'center'], "«collect your running number from the sports centre on Friday afternoon». Amerikacha «center» imlosi ham qabul qilinadi."),
      gap(L2, 1, GAP_L, "The money will go to the children's ______.", ['hospital'], "«All the money raised this year will go to the children's hospital»."),
      gap(L2, 1, GAP_L, 'Every runner who finishes will receive a ______.', ['medal'], "«every runner who finishes … will receive a medal». Suv ham bepul, lekin u hamma uchun marra chizig'ida beriladi."),
    ],
  },
  // ── 3-qism ──
  {
    transcript: `
NARRATOR: Part 3. You will hear four people talking about moving to a new city. For questions 15 to 18, choose which statement A to F matches each speaker. There are two extra statements. You will hear the recording twice.
NARRATOR: Speaker 1.
A: When I moved to the capital for university, I was expecting the noise and the crowds, and they didn't bother me at all. What shocked me was the rent. A tiny room cost almost as much as my parents' whole flat back home, so I ended up sharing with three other students. Food was fine, actually. I thought I'd miss my mum's cooking, but there's a great canteen near the campus.
NARRATOR: Speaker 2.
B: Everyone assumes I moved here for work, but the truth is that my grandmother needed someone to look after her after her operation, and I was the only grandchild without children of my own. I'd planned to stay for six months. That was three years ago, and I'm still here, although I wouldn't say I like it more than my hometown.
NARRATOR: Speaker 3.
C: People were friendly from day one. My neighbours invited me for dinner in my very first week, and I've never felt lonely. My real headache was getting from A to B. The buses didn't seem to follow any timetable I could understand, and you simply couldn't find a taxi in the rush hour. In the end I bought a bike, and I've used it ever since.
NARRATOR: Speaker 4.
D: The job was great and my flat was cheap, but the evenings were long. Everyone at the office went home to their families, and I had no idea where people my age went to relax. It was nearly a year before I had a group of people I could really call friends. Things are better now, but I still go back home whenever I can. That's where my heart is.
`,
    questions: match(
      L3,
      2,
      L3_INSTR('moving to a new city'),
      [
        'The speaker found it hard to make friends at first.',
        'The speaker was shocked by the cost of living.',
        'The speaker moved for a family reason.',
        'The speaker now prefers the new city to their hometown.',
        'The speaker missed the food from home.',
        'The speaker had difficulty getting around.',
      ],
      [
        ['Speaker 1', 'b', "«What shocked me was the rent» — xona narxi ota-onasining butun kvartirasi bilan deyarli teng. Ovqatni sog'inmagan (E emas)."],
        ['Speaker 2', 'c', "Buvisiga operatsiyadan keyin qarash uchun ko'chib kelgan. Yangi shaharni ona shahridan ko'proq yoqtirmaydi, shuning uchun D emas."],
        ['Speaker 3', 'f', "«My real headache was getting from A to B» — avtobus va taksi bilan muammo. Qo'shnilar birinchi haftadanoq do'st bo'lgan (A emas)."],
        ['Speaker 4', 'a', "«It was nearly a year before I had a group of people I could really call friends». Hali ham ona shahrini afzal ko'radi (D emas)."],
      ],
    ),
  },
  // ── 4-qism ──
  {
    transcript: `
NARRATOR: Part 4. You will hear a ranger giving information to visitors at a campsite. For questions 19 to 23, match each place to its location A to H. There are three extra locations. You will hear the recording twice.
A: Welcome to Green Valley Campsite. I'm Shahnoza, one of the rangers, and I'd like to explain where everything is before you put up your tents.
A: You've just driven in through the main gate. The shop is right there, near the main gate, so you can pick up bread and milk on your way in and out. It opens at seven every morning.
A: If anyone gets hurt, the first-aid point is opposite the reception building. You'll see a green cross on the door. Reception itself is the wooden building in the middle of the site.
A: The shower block was rebuilt over the winter, and it's now at the edge of the forest, a short walk from the tent field. There's hot water all day.
A: I know many of you will want to cook outside. For safety reasons, fires aren't allowed anywhere near the trees, so the barbecue area is next to the lake. Please never leave a fire burning.
A: Bicycle hire is beside the car park, and you can take bikes out from nine until six. If you cycle across the wooden bridge, you'll come to the start of the nature trail, which is lovely early in the morning.
A: Finally, the recycling bins are behind the playground, and if you want the best view of the valley, climb to the top of the hill at sunset. Enjoy your stay!
`,
    questions: match(
      L4,
      2,
      L4_INSTR('a ranger giving information about a campsite'),
      [
        'beside the car park',
        'next to the lake',
        'at the top of the hill',
        'opposite the reception building',
        'behind the playground',
        'near the main gate',
        'at the edge of the forest',
        'across the wooden bridge',
      ],
      [
        ['the first-aid point', 'd', "«the first-aid point is opposite the reception building» — eshigida yashil xoch bor."],
        ['the shower block', 'g', "Qayta qurilgan dush binosi «now at the edge of the forest»."],
        ['the shop', 'f', "«The shop is right there, near the main gate»."],
        ['the barbecue area', 'b', "Daraxtlar yonida olov yoqish mumkin emas, shuning uchun «the barbecue area is next to the lake»."],
        ['bicycle hire', 'a', "«Bicycle hire is beside the car park». Yog'och ko'prik orqasida tabiat so'qmog'i boshlanadi (H — chalg'ituvchi)."],
      ],
    ),
  },
  // ── 5-qism ──
  {
    transcript: `
NARRATOR: Part 5. You will hear three extracts. For questions 24 to 29, choose the correct answer A, B or C. There are two questions for each extract. You will hear each extract twice.
NARRATOR: Extract 1. You will hear two friends talking about plans after school.
B: Have you sent off your university application yet, Kamila?
A: Not yet. I'm actually thinking about taking a year off first.
B: Really? I thought your parents were against the idea.
A: They were at first, but they've come round to it. The thing is, I honestly don't know whether I want to do economics or something completely different, like design. I don't want to spend four years on the wrong subject.
B: That makes sense. But a year can drift away very easily, you know. If I were you, I'd find some work experience in both areas: a few months in an office, then a few months in a design studio. Then you'd actually know.
A: That's not a bad idea. It's certainly better than sitting at home thinking about it.
NARRATOR: Extract 2. You will hear part of a radio interview with a chef.
A: Your restaurant has become famous for producing almost no food waste. Where do you start?
B: With the menu, in a way, but not by making it shorter, as people often assume. Most restaurants serve portions that are far too big, because they think customers expect it. We reduced ours by about a fifth, and almost nobody noticed, except that the plates started coming back empty.
A: And what about customers who can't finish their meals? Some restaurants offer boxes so people can take food home.
B: We do too, and I'm all for it. In fact, I'd like it to become completely normal. In some places people still feel embarrassed to ask, which I find strange. You've paid for that food, after all.
NARRATOR: Extract 3. You will hear two colleagues talking about a talk they attended.
A: So, was the time management talk worth missing lunch for?
B: Mostly. A lot of it was obvious, to be honest: make lists, don't check your email every five minutes. But the part about doing the hardest task first thing in the morning, before you even open your inbox, really changed how I think about my day.
A: I'm not so sure about that one. My brain doesn't work before ten. I'd rather start with the easy jobs and build up.
B: Fair enough, but the speaker's point was that you have the most energy at the start of your working day, whatever time that is.
A: Maybe for some people. I still think it depends on the person.
`,
    questions: [
      mc(L5, 3, 'Why is Kamila thinking about taking a year off?', ['Her parents have suggested it.', 'She is not sure what to study.', 'She needs to earn money for university.'], 'b', "«I honestly don't know whether I want to do economics or something completely different» — nima o'qishni bilmaydi. Ota-onasi avval qarshi bo'lgan, taklif qilmagan."),
      mc(L5, 3, 'What does her friend advise her to do?', ['apply to university now anyway', 'get experience in different kinds of work', 'discuss the idea with her parents again'], 'b', "«I'd find some work experience in both areas: a few months in an office, then … a design studio»."),
      mc(L5, 3, 'How did the chef reduce food waste?', ['by shortening the menu', 'by serving smaller portions', 'by charging customers for leftovers'], 'b', "Menyuni qisqartirmagan («not by making it shorter»), balki «We reduced ours by about a fifth» — porsiyalarni kichraytirgan."),
      mc(L5, 3, 'How does the chef feel about customers taking food home?', ['He strongly supports it.', 'He thinks it should be limited.', 'He finds it rather embarrassing.'], 'a', "«I'm all for it … I'd like it to become completely normal». Uyalish — ba'zi mijozlarning hissi, oshpaz buni g'alati deb hisoblaydi."),
      mc(L5, 3, 'What did the man find most useful in the talk?', ['advice about checking email', 'the idea of making daily lists', 'doing the most difficult task first'], 'c', "Ro'yxat va email haqidagi maslahatlar «obvious» bo'lgan; uni o'zgartirgan narsa — «doing the hardest task first thing in the morning»."),
      mc(L5, 3, 'What do the colleagues disagree about?', ['whether the talk was worth attending', 'whether everyone should start with the hardest task', 'how often people should check their email'], 'b', "Ayol «My brain doesn't work before ten … it depends on the person» deydi — eng qiyin ishni birinchi qilish hamma uchun to'g'ri ekaniga qo'shilmaydi."),
    ],
  },
  // ── 6-qism ──
  {
    transcript: `
NARRATOR: Part 6. You will hear part of a lecture about how honeybees communicate. For questions 30 to 35, complete the notes. Write ONE WORD and/or A NUMBER for each answer. You will hear the recording twice.
A: In today's lecture I'd like to look at one of the most remarkable communication systems in the animal world: the dance of the honeybee.
A: When a worker bee, which we call a scout, finds a good source of food, she returns to the hive and performs what is known as the waggle dance. She runs in a straight line while shaking her body from side to side, then circles back and repeats the movement, sometimes dozens of times.
A: The dance contains two key pieces of information. First, direction. Inside the dark hive, the bee dances on a vertical surface, and the angle of the straight run compared with straight up shows the angle between the food and the sun. So if the food is directly towards the sun, she runs straight upwards.
A: Second, distance. The longer the waggle part of the dance lasts, the further away the food is. Other bees follow the dancer closely, and they're able to fly directly to a source several kilometres away.
A: This system was decoded by the Austrian scientist Karl von Frisch, who spent decades studying bees and was awarded the Nobel Prize in 1973 for this work, which he shared with two other researchers.
A: Von Frisch also showed that bees see colours differently from us. They can't see red very well, but they can see ultraviolet light, which is invisible to humans. Many flowers have ultraviolet patterns that guide bees towards the nectar.
A: Sadly, bee populations in many regions are under pressure. Diseases and the loss of wild flowers both play a part, but the threat I want to focus on next week is the use of pesticides in farming, which can affect bees' ability to find their way home.
`,
    questions: [
      gap(L6, 3, GAP_L, 'A scout bee tells others about food by performing the ______ dance.', ['waggle'], "«she returns to the hive and performs what is known as the waggle dance»."),
      gap(L6, 3, GAP_L, 'The angle of the straight run shows the direction of the food compared with the ______.', ['sun'], "«the angle between the food and the sun» — yo'nalish quyoshga nisbatan ko'rsatiladi."),
      gap(L6, 3, GAP_L, 'The length of the waggle part shows the ______ to the food.', ['distance'], "«Second, distance. The longer the waggle part … lasts, the further away the food is»."),
      gap(L6, 3, GAP_L, 'Karl von Frisch received the Nobel Prize in ______.', ['1973'], "«was awarded the Nobel Prize in 1973 for this work»."),
      gap(L6, 3, GAP_L, 'Bees can see ______ light, which humans cannot see.', ['ultraviolet', 'UV', 'ultra-violet'], "Asalarilar qizil rangni yaxshi ko'rmaydi, lekin «they can see ultraviolet light, which is invisible to humans»."),
      gap(L6, 3, GAP_L, 'Next week\'s topic: the effect of ______ used in farming.', ['pesticides', 'pesticide'], "Kasalliklar va yovvoyi gullarning kamayishi ham tilga olinadi, lekin keyingi hafta mavzusi — «the use of pesticides in farming»."),
    ],
  },
]);

const m2Reading = reading([
  // ── 1-qism ──
  {
    title: 'A museum underground',
    body: `
*Read the text. Fill in each gap (1–6) with ONE word.*

The Tashkent metro is (1) ______ of the most beautiful underground systems in the world. When it opened in 1977, it was the first metro in Central Asia, and each station was designed (2) ______ a different theme. Kosmonavtlar station, for example, celebrates space travel, (3) ______ Alisher Navoiy station is decorated with scenes from the great poet's works.

For many years, visitors were not allowed to take photographs, because the stations were also intended to serve (4) ______ shelters in an emergency. Since this rule was removed in 2018, the metro has become a popular attraction (5) ______ tourists, who often spend hours travelling from one station to the next.

Many locals, however, hardly notice the decorations. For them the metro is simply the fastest way to get to work, especially in summer, (6) ______ the temperature above ground can reach forty degrees.
`,
    questions: [
      gap(R1, 1, GAP_R1, 'The Tashkent metro is (1) ______ of the most beautiful underground systems in the world.', ['one'], "«one of the most + sifat + ko'plik ot» — «eng … lardan biri» qolipi."),
      gap(R1, 1, GAP_R1, 'each station was designed (2) ______ a different theme', ['around', 'with'], "«designed around a theme» — biror g'oya atrofida loyihalangan; «with a different theme» ham to'g'ri."),
      gap(R1, 1, GAP_R1, 'Kosmonavtlar station celebrates space travel, (3) ______ Alisher Navoiy station is decorated with scenes from the poet\'s works', ['while', 'whereas', 'whilst', 'and'], "Ikki bekatni qiyoslovchi bog'lovchi: «while / whereas»."),
      gap(R1, 1, GAP_R1, 'the stations were also intended to serve (4) ______ shelters in an emergency', ['as'], "«serve as» — vazifasini bajarmoq."),
      gap(R1, 1, GAP_R1, 'the metro has become a popular attraction (5) ______ tourists', ['for', 'with', 'among'], "«popular with/among/for somebody» — kimlar orasida mashhur ekanini bildiradi."),
      gap(R1, 1, GAP_R1, 'especially in summer, (6) ______ the temperature above ground can reach forty degrees', ['when'], "Vaqtni bildiruvchi nisbiy so'z: «in summer, when …»."),
    ],
  },
  // ── 2-qism ──
  {
    title: 'Weekend trips',
    body: `
*Read the texts (A–J) and the statements (7–14). Which text does each statement describe? There are two extra texts.*

**A — Mountain Air Retreat**
Wooden cabins in the hills above Chimgan, two hours from the city. Guided hikes every morning, family rooms with space for up to five, and a playground. There's no Wi-Fi, so it's a real break from screens.

**B — Old City Heritage Walk**
A four-hour walk through Samarkand's historic centre with a qualified historian who brings every building to life. Comfortable shoes are essential. Lunch is not included, but your guide will recommend a good place.

**C — Lakeside Glamping**
Luxury tents beside the Charvak reservoir, each with its own bathroom and a private terrace facing the water. Kayaks can be hired for an extra fee. Adults only, for a truly peaceful stay.

**D — Desert Stars Camp**
Spend a night in a traditional yurt in the Kyzylkum desert, far from any city lights. The evening includes a camel ride and a guided look at the night sky through a telescope. Facilities are basic.

**E — Taste of the City**
An evening walking tour with ten stops and ten local dishes, from street snacks to sweets. Tell us when you book if you don't eat meat, and we'll prepare a full vegetarian menu for you.

**F — Craft Village Day**
Visit a family of master potters in Rishton and try the wheel yourself. After a day of hands-on workshops, the pieces you make are fired in the kiln and posted to your home.

**G — Sunrise Photo Trip**
Small groups of six leave the city at 4 am to catch the first light over the mountains. A professional photographer gives advice on composition and settings throughout the morning.

**H — Backpackers' Bukhara**
The cheapest way to see Bukhara: beds in shared dormitories, a kitchen where you can cook your own meals and a free walking tour every afternoon. Perfect for students.

**I — Calm Waters Spa**
Two nights of massages, an indoor pool and healthy meals at a quiet hotel. Ideal if you simply want to rest. Guests must be over 16.

**J — Family Fun Park**
A day pass to the city's biggest amusement park, with over forty rides. Families with three or more children get a 20% discount, and under-fives go free.
`,
    questions: match(
      R2,
      1,
      R2_INSTR,
      ['Mountain Air Retreat', 'Old City Heritage Walk', 'Lakeside Glamping', 'Desert Stars Camp', 'Taste of the City', 'Craft Village Day', 'Sunrise Photo Trip', "Backpackers' Bukhara", 'Calm Waters Spa', 'Family Fun Park'],
      [
        ['Sanjar would like to make something with his own hands and keep it.', 'f', "F: kulolchilik ustaxonasi va «the pieces you make are … posted to your home»."],
        ['The Karimovs want somewhere in nature where the whole family can stay overnight.', 'a', "A: tog'dagi kabinalar va «family rooms with space for up to five». J — faqat bir kunlik park, tunash yo'q."],
        ['Dilnoza wants to see the night sky far away from the city.', 'd', "D: «far from any city lights» va teleskop bilan osmonni kuzatish."],
        ['Bobur is a student and has very little money to spend.', 'h', "H: «The cheapest way to see Bukhara» va «Perfect for students»."],
        ['Lola doesn\'t eat meat but wants to try local food.', 'e', "E: o'nta mahalliy taom va oldindan aytilsa «a full vegetarian menu»."],
        ['Rustam wants to learn about history from an expert.', 'b', "B: «a qualified historian who brings every building to life»."],
        ['A couple want a comfortable place by the water without children around.', 'c', "C: suv bo'yidagi hashamatli chodirlar va «Adults only». I ham tinch, lekin suv bo'yida emas va 16 yoshdan katta mehmonlarga ruxsat beradi."],
        ['Madina wants to improve her photography skills.', 'g', "G: «A professional photographer gives advice on composition and settings»."],
      ],
    ),
  },
  // ── 3-qism ──
  {
    title: 'Never too old to learn a language',
    body: `
*Read the text. Choose the correct heading for each paragraph (A–F) from the list. There are two extra headings.*

**A**
"I'd love to learn Spanish, but I'm too old now." Most language teachers have heard this sentence many times, usually from people in their thirties or forties. The idea that languages are something only children can truly master is so widespread that few people stop to question it. Children, the story goes, simply absorb new words like sponges, while adults struggle, forget and eventually give up.

**B**
The research, however, tells a more complicated story. In studies that compare learners of different ages over the first months of instruction, adults and teenagers often make faster progress than young children. They can use their knowledge of grammar, they understand explanations, and they already know how to study. Where young children do have a clear advantage is in pronunciation, but only after many years of living surrounded by the new language, something few adult learners will ever experience.

**C**
If adults are capable learners, why do so many of them stop? Teachers point to one reason more than any other: fear. Adults are used to being competent, and speaking a new language makes them feel clumsy and childish. Many would rather say nothing than say something wrong, especially in front of colleagues or strangers. Children, by contrast, rarely worry about looking foolish, and so they get far more practice.

**D**
Another factor is purpose. A child at school learns a language because it is on the timetable. An adult usually has a choice, and the ones who succeed tend to know exactly why they are learning: to get a job abroad, to talk to a partner's family or to read a favourite writer in the original. A clear goal makes it easier to keep going when progress seems slow, which, at some stage, it always does.

**E**
Technology has made the first steps easier than ever. Smartphone apps can teach hundreds of words in a few weeks, and online videos allow learners to hear real speakers from anywhere in the world. Yet teachers warn against expecting too much. An app can remind you to practise and can test your vocabulary, but it cannot have a real conversation with you, and it is in real conversations, with all their misunderstandings, that most learning happens.

**F**
So is it ever too late? The evidence suggests not. Adults who start a language at fifty or sixty can reach a high level, provided they practise regularly and accept that mistakes are part of the process. Fifteen minutes a day, every day, will achieve far more than three hours once a week. The best time to start, as the saying goes, was ten years ago. The second best time is today.
`,
    questions: match(
      R3,
      2,
      R3_INSTR,
      [
        'Useful tools with clear limits',
        'Why children speak without an accent',
        'A popular belief',
        'Knowing why you are learning',
        'The best apps for busy learners',
        'Where adults have the advantage',
        'The real barrier is emotional',
        'It is never too late to begin',
      ],
      [
        ['Paragraph A', 'c', "Paragraf «only children can truly master» degan keng tarqalgan qarashni tasvirlaydi: «so widespread that few people stop to question it»."],
        ['Paragraph B', 'f', "Tadqiqotlar dastlabki oylarda kattalar tezroq o'sishini ko'rsatadi. Talaffuz haqida gap bor, lekin bu paragrafning asosiy fikri emas — B sarlavhasi chalg'ituvchi."],
        ['Paragraph C', 'g', "Kattalarni to'xtatadigan asosiy sabab — qo'rquv: «Teachers point to one reason more than any other: fear»."],
        ['Paragraph D', 'd', "Muvaffaqiyatli o'quvchilar «know exactly why they are learning» — aniq maqsad."],
        ['Paragraph E', 'a', "Ilovalar foydali, lekin «it cannot have a real conversation with you» — cheklovlari bor. Eng yaxshi ilovalar ro'yxati berilmagan."],
        ['Paragraph F', 'h', "«So is it ever too late? The evidence suggests not» — 50–60 yoshda ham boshlash mumkin."],
      ],
    ),
  },
  // ── 4-qism ──
  {
    title: 'Science needs you',
    body: `
*Read the text and answer questions 21–29.*

In 2007, two young astronomers at the University of Oxford faced a problem. A powerful telescope had photographed around a million galaxies, and they wanted to know which of them were spiral-shaped and which were elliptical. Computers at the time could not sort the images reliably, and one of the researchers had spent a week classifying fifty thousand pictures himself before realising it would take him years to finish. Their solution was to put the images online and ask the public for help. They expected a few thousand volunteers. Within a day, the website was receiving tens of thousands of classifications an hour, and its computers struggled to cope.

The project, called Galaxy Zoo, became one of the best-known examples of what is now called citizen science: research in which members of the public collect or analyse data. The idea itself is much older. Ordinary people have been counting birds, recording the weather and noting the dates when the first flowers appear in spring for well over a century. What has changed is the scale. The internet allows hundreds of thousands of people to take part in a single project, from listening to whale songs to transcribing handwritten diaries from the nineteenth century.

Scientists were initially sceptical about the quality of this work. Could untrained volunteers really be trusted to make accurate judgements? The answer, it turned out, depended on how the projects were designed. When each image was shown to many different people, their combined answer was usually as accurate as that of an expert. Individual volunteers made mistakes, of course, but these tended to cancel each other out. Today, many projects deliberately include a few images whose correct answers are already known, so that the quality of each volunteer's work can be checked.

Sometimes volunteers do more than follow instructions. In one famous case, a Dutch schoolteacher taking part in Galaxy Zoo noticed a strange green object in one of the images and asked the scientists what it was. Nobody knew. It turned out to be a previously unknown type of cloud of gas, and it was later named after her. Other volunteers have discovered new planets around distant stars and spotted patterns in data that professional researchers had missed.

Supporters argue that citizen science benefits both sides. Researchers gain access to enormous amounts of free labour, while volunteers learn about science, often becoming genuinely knowledgeable about subjects they had never studied at school. Several studies have found that participants become more interested in science generally and more confident in their ability to understand it.

Critics, however, raise some uncomfortable questions. If volunteers do work that once required paid research assistants, is it fair that they receive nothing but a mention in a list of acknowledgements? And because most participants are relatively well educated and have free time and fast internet, citizen science may not be as open to "citizens" as its name suggests. The most thoughtful projects now try to address both problems, by crediting volunteers properly in published papers and by working with schools and communities that would not normally take part.
`,
    questions: [
      mc(R4, 2, `${R4_MC}\n\nWhy did the Oxford astronomers ask the public for help?`, ['Their telescope had stopped working.', 'They could not classify so many images themselves.', 'They wanted to test a new kind of website.', 'They wanted to make astronomy more popular.'], 'b', "Kompyuterlar rasmlarni ishonchli ajrata olmagan, bir tadqiqotchi esa bir haftada 50 ming rasmni ajratib, «it would take him years to finish» ekanini tushungan — o'zlari ulgurmas edi."),
      mc(R4, 2, `${R4_MC}\n\nAccording to the second paragraph, what is new about citizen science today?`, ['the type of data volunteers collect', 'the number of people who can take part', 'the interest of scientists in the public', 'the use of volunteers to count birds'], 'b', "«What has changed is the scale» — internet tufayli yuz minglab odam bitta loyihada ishtirok etadi."),
      mc(R4, 2, `${R4_MC}\n\nHow do projects make sure the volunteers' work is accurate?`, ['by training volunteers before they start', 'by allowing only experts to check the results', 'by showing each image to many different people', 'by limiting the number of images each person sees'], 'c', "«When each image was shown to many different people, their combined answer was usually as accurate as that of an expert»."),
      mc(R4, 2, `${R4_MC}\n\nWhat is the purpose of the final paragraph?`, ['to argue that citizen science should be stopped', 'to describe some fair concerns about citizen science', 'to explain why volunteers prefer not to be paid', 'to show that only educated people are good volunteers'], 'b', "Tanqidchilarning savollari (haq to'lanmasligi, ishtirokchilar tengsizligi) keltiriladi va eng yaxshi loyihalar ularni hal qilishga urinayotgani aytiladi."),
      tf('The public response to Galaxy Zoo was greater than the astronomers had expected.', 'true', "Ular bir necha ming ko'ngilli kutgan, lekin bir kun ichida sayt soatiga o'n minglab javob olgan: «tens of thousands of classifications an hour»."),
      tf('Citizen science began with the invention of the internet.', 'false', "«The idea itself is much older» — odamlar yuz yildan ortiq qushlarni sanab, ob-havoni yozib kelgan."),
      tf('Most volunteers make fewer mistakes than professional scientists.', 'not_given', "Ko'p odamning birgalikdagi javobi ekspertnikiday aniq ekani aytiladi, lekin alohida ko'ngillilar mutaxassislardan kam xato qilishi haqida ma'lumot yo'q."),
      tf('The green object found by the Dutch teacher was named after her.', 'true', "«It turned out to be a previously unknown type of cloud of gas, and it was later named after her»."),
      tf('Studies show that participants become more confident about understanding science.', 'true', "«participants become more interested in science generally and more confident in their ability to understand it»."),
    ],
  },
  // ── 5-qism ──
  {
    title: 'Why teenagers cannot get up in the morning',
    body: `
*Read the text and answer questions 30–35.*

Parents of teenagers often tell the same story. The child who once woke at six, full of energy, now cannot be dragged out of bed before ten at the weekend and seems half asleep in morning lessons. It is tempting to blame late-night phone use or simple laziness, and screens certainly do not help. But sleep researchers say there is a deeper, biological explanation.

Our sleep is controlled partly by an internal clock that responds to light and darkness. In the evening, as light fades, the brain releases a hormone called melatonin, which makes us feel sleepy. During adolescence, this process shifts later. Studies suggest that many teenagers do not begin to produce melatonin until around eleven at night, an hour or two later than younger children or most adults. A teenager lying in bed at ten, therefore, may be genuinely unable to fall asleep, however tired they feel.

The problem is that the school day does not move with them. If a student falls asleep at midnight and has to get up at half past six, they will get six and a half hours of sleep, far less than the eight to ten hours that health experts generally recommend for this age group. Over a week, the missing hours add up. Researchers have linked this chronic lack of sleep to poorer concentration, lower marks, more frequent illness and a higher risk of road accidents among young drivers.

One proposed solution has been to start school later. In places where secondary schools have moved their start time back by even forty-five minutes or an hour, researchers have reported that students sleep longer, arrive on time more often and appear more alert in class. Some studies have also found small improvements in exam results, although these are harder to measure, because so many other factors affect how well students do.

Not everyone is convinced. Later start times mean later finish times, which can cause problems for families in which both parents work, for school bus timetables and for after-school sports and jobs. Some critics also worry that students would simply go to bed even later if they knew they could sleep longer in the morning. Researchers reply that the evidence does not support this fear: in most studies, bedtimes stayed roughly the same, and the extra time in the morning was spent asleep.

For individual families, experts offer more modest advice. Keeping phones and laptops out of the bedroom, getting plenty of daylight in the morning and keeping similar sleeping times at the weekend can all help the body clock. Above all, they say, adults should stop treating a sleepy teenager as a lazy one. In many cases the young person is not choosing to be tired; they are simply living on a different clock from the rest of the house.
`,
    questions: [
      gap(R5, 3, GAP_R5, 'As light fades in the evening, the brain produces a hormone called (30) ______, which makes people sleepy.', ['melatonin'], "«the brain releases a hormone called melatonin, which makes us feel sleepy»."),
      gap(R5, 3, GAP_R5, 'Many teenagers only start producing it at about (31) ______ at night.', ['11', 'eleven', '11pm', '11 pm'], "«many teenagers do not begin to produce melatonin until around eleven at night»."),
      gap(R5, 3, GAP_R5, 'Experts recommend that teenagers sleep for between eight and (32) ______ hours a night.', ['10', 'ten'], "«the eight to ten hours that health experts generally recommend for this age group»."),
      gap(R5, 3, GAP_R5, 'Lack of sleep has been linked to a higher risk of road (33) ______ among young drivers.', ['accidents'], "«a higher risk of road accidents among young drivers»."),
      mc(R5, 3, 'What does the writer say about the effect of later start times on exam results?', ['They clearly improve results in all subjects.', 'Any improvement is difficult to prove.', 'They have no effect at all on results.', 'Results get worse because the day ends later.'], 'b', "«small improvements in exam results, although these are harder to measure, because so many other factors affect how well students do» — isbotlash qiyin."),
      mc(R5, 3, "How do researchers respond to the worry that students would go to bed later?", ['They admit it is a serious risk.', 'They say the research shows it does not usually happen.', 'They suggest parents should control bedtimes.', 'They say it does not matter if students sleep longer.'], 'b', "«Researchers reply that the evidence does not support this fear: in most studies, bedtimes stayed roughly the same»."),
    ],
  },
]);

const m2Writing = writing({
  email: {
    title: 'Email from the volunteer coordinator',
    body: `
*You volunteer every weekend with Clean Parks, a group that looks after parks in your city. You have received this email from the volunteer coordinator.*

**From:** Javlon Usmonov, Volunteer Coordinator
**Subject:** Changes to Saturday sessions

Dear volunteers,

Thank you for all your hard work this year. I need to tell you about some changes:

– Saturday sessions will now start at 7 am instead of 10 am, to avoid the midday heat;
– from now on, volunteers will need to bring their own gloves and water;
– volunteer certificates will only be given after 30 hours of work, not 15 as before.

Please let me know what you think and whether these changes will cause any problems for you.

Kind regards,
Javlon Usmonov
`,
  },
  task11: `
**Task 1.1.** Read the email from the volunteer coordinator (see the text). Write a letter to your friend, who also volunteers with Clean Parks. Tell your friend about the changes and say which change you are most worried about.

Write about **50 words**.
`,
  task12: `
**Task 1.2.** Write a letter to the volunteer coordinator, Javlon Usmonov. Give your opinion on the changes, explain any problems they might cause and suggest what could be done.

Write **120–150 words**.
`,
  task2: `
**Task 2.** You have read this post on an education blog:

*"Every secondary school student should be required to do at least 40 hours of volunteer work before they finish school."*

Write a blog post in reply, giving your opinion. Discuss the advantages and disadvantages of making volunteering compulsory and support your ideas with examples.

Write **180–200 words**.
`,
});

const m2Speaking = speaking({
  personal: ['What do you usually do in your free time?', 'Do you prefer spending your free time alone or with other people? Why?', 'Is there a hobby you would like to try in the future?'],
  compare: `
**Question 4.** Look at the two pictures. Describe what you can see and compare the two ways of travelling. How are they similar, and how are they different? You have 45 seconds.

**Rasm tavsifi (1-rasm):** The inside of a modern high-speed train. Passengers are sitting in wide, comfortable seats beside large windows, and green fields and mountains are passing outside. A family is sharing a picnic of bread and fruit at a small table, while a young man is working on his laptop with headphones on. Everyone looks relaxed, and there is plenty of space to move around.

**Rasm tavsifi (2-rasm):** A crowded airport departure hall early in the morning. Long queues of people with suitcases are waiting at the security check, and a large screen shows several delayed flights. A businesswoman is checking her watch anxiously, and a tired child is asleep on a pile of bags. Through the glass wall in the background, an aeroplane is waiting on the runway.
`,
  opinion: ['Why do some people prefer to travel by train, even when flying is faster?', 'How do you think travel will change in the next twenty years?'],
  picture: `
**Question 7.** Look at the picture and answer the three questions. You have 1 minute to prepare and 2 minutes to speak. You do not need to describe the picture.

**Rasm tavsifi:** In a sunny courtyard surrounded by low houses, an elderly man in a traditional embroidered skullcap is kneeling on the ground and planting a young apricot tree. A boy of about ten is holding the thin tree straight with both hands and listening carefully as his grandfather explains something. A watering can and a small spade lie on the grass beside them, and a grandmother is watching from a bench under a vine, smiling.

1. What can young people learn from older generations?
2. Why do some families today spend less time together than in the past?
3. How can communities bring different generations together?
`,
  debate: {
    statement: 'Private cars should be banned from city centres.',
    for: [
      'The air would be cleaner and the streets much quieter.',
      'Streets would be safer for people walking and cycling.',
      'Cities would be forced to invest in better public transport.',
    ],
    against: [
      'It would be difficult for elderly and disabled people to get around.',
      'Shops and businesses in the centre could lose customers.',
      'In many cities, public transport is not good enough yet.',
    ],
  },
});

const mock2 = mock(2, [...m2Listening, ...m2Reading, ...m2Writing, ...m2Speaking]);

// ═════════════════════════════════════════ CEFR mock #3 ═════════════════════════════════════════

const m3Listening = listening([
  // ── 1-qism ──
  {
    transcript: `
NARRATOR: Part 1. You will hear eight short conversations. You will hear each conversation twice. For questions 1 to 8, choose the correct answer A, B or C.
NARRATOR: Number 1. What can't the man find?
B: I can't believe it. I'm locked out of my flat.
A: Oh no. Have you checked your bag?
B: Twice. My wallet's there, and my glasses, but no keys. I think I left them on my desk at work.
NARRATOR: Number 2. Where will the meeting take place?
A: Excuse me, is the meeting for new students in Room 12?
B: It was supposed to be, but so many students signed up that it's been moved to the main hall. Room 21 is where you collect your timetable afterwards.
A: Thanks. The main hall, then.
NARRATOR: Number 3. What will the woman do this evening?
B: Are you coming to the gym tonight?
A: I'd love to, but my aunt's just come out of hospital, and I promised Mum I'd take her some soup. I'll have to study for tomorrow's test early in the morning instead.
NARRATOR: Number 4. How will the speakers get to the airport?
A: Shall we take a taxi to the airport?
B: At this time of day? We'd be stuck in traffic for an hour. The metro doesn't go there yet, but the airport bus leaves every twenty minutes from the square.
A: All right, the bus it is.
NARRATOR: Number 5. What is the problem with the woman's new flat?
B: So, how's the new flat?
A: Well, it's big, I've got two bedrooms now, and I can walk to the university in ten minutes. But there's a nightclub downstairs, and I hardly ever get to sleep before three.
NARRATOR: Number 6. What does the man recommend?
A: What's good here? I was thinking of having the plov.
B: Everyone orders the plov, but honestly, my mother makes it better. The fish is what this place is famous for. The soup's fine, but nothing special.
NARRATOR: Number 7. How did the woman find out about her new job?
B: How did you find out about the job? Was it on one of those job websites?
A: I'd been looking on them for weeks, actually, with no luck. In the end, an old classmate told me her company was taking on new staff.
NARRATOR: Number 8. What time does the shop close on Saturdays?
A: Excuse me, what time do you close?
B: Today we're open until eight, because it's Friday. On Saturdays we close at six, and on Sundays at seven.
A: So if I come back tomorrow, I need to be here before six. Thanks.
`,
    questions: [
      mc(L1, 1, "What can't the man find?", ['his wallet', 'his keys', 'his glasses'], 'b', "Hamyon va ko'zoynak sumkada bor, «but no keys» — kalitlarni ishda qoldirgan."),
      mc(L1, 1, 'Where will the meeting take place?', ['in Room 12', 'in Room 21', 'in the main hall'], 'c', "Talabalar ko'p bo'lgani uchun «it's been moved to the main hall». 21-xonada keyin dars jadvali olinadi."),
      mc(L1, 1, 'What will the woman do this evening?', ['visit her aunt', 'go to the gym', 'study for a test'], 'a', "Kasalxonadan chiqqan xolasiga sho'rva olib boradi; testga ertalab tayyorlanadi, sport zaliga bormaydi."),
      mc(L1, 1, 'How will the speakers get to the airport?', ['by taxi', 'by metro', 'by bus'], 'c', "Taksi tirbandlikda qoladi, metro aeroportga bormaydi, shuning uchun «the bus it is»."),
      mc(L1, 1, "What is the problem with the woman's new flat?", ['It is too small.', 'It is far from the university.', 'It is noisy at night.'], 'c', "Kvartira katta va universitetga yaqin, lekin pastda tungi klub bor: «I hardly ever get to sleep before three»."),
      mc(L1, 1, 'What does the man recommend?', ['the plov', 'the fish', 'the soup'], 'b', "«The fish is what this place is famous for». Palovni onasi yaxshiroq pishiradi, sho'rva esa «nothing special»."),
      mc(L1, 1, 'How did the woman find out about her new job?', ['from a friend', 'in a newspaper', 'on a website'], 'a', "Saytlarda haftalab qidirgan, natija bo'lmagan; oxiri «an old classmate told me» — tanishi orqali bilgan."),
      mc(L1, 1, 'What time does the shop close on Saturdays?', ['6 pm', '7 pm', '8 pm'], 'a', "Juma kuni 20:00 gacha, «On Saturdays we close at six», yakshanba 19:00 da."),
    ],
  },
  // ── 2-qism ──
  {
    transcript: `
NARRATOR: Part 2. You will hear a woman from the city transport department talking about a new bike-sharing scheme. For questions 9 to 14, complete the notes. Write ONE WORD and/or A NUMBER for each answer. You will hear the recording twice.
A: Good evening, everyone. I'm here from the city transport department to tell you about our new bike-sharing scheme, which starts next month.
A: To begin with, there will be forty bike stations across the city. We'd originally planned sixty, but we've decided to start smaller and add more next year.
A: To use the bikes, you'll need to download our app and register with your phone number. You don't need an email address to register, although you will need a bank card to pay later.
A: The first thirty minutes of every ride are free. After that, you pay a small amount for each extra fifteen minutes.
A: Please remember that all bikes must be returned to a station before eleven pm. The stations open again at six in the morning.
A: At the moment, all our bikes are ordinary ones, but electric bikes will be available from September, which should help on the hills in the north of the city.
A: Finally, if you find a bike that's damaged, just press the red button on the station screen, and our team will collect it the same day.
`,
    questions: [
      gap(L2, 1, GAP_L, 'Number of bike stations at the start: ______', ['40', 'forty'], "«there will be forty bike stations». 60 ta — dastlabki reja, chalg'ituvchi."),
      gap(L2, 1, GAP_L, 'Register in the app with your ______ number', ['phone', 'mobile', 'telephone'], "«register with your phone number» — email kerak emas."),
      gap(L2, 1, GAP_L, 'Free time on every ride: the first ______ minutes', ['30', 'thirty'], "«The first thirty minutes of every ride are free». 15 daqiqa — keyingi to'lov birligi."),
      gap(L2, 1, GAP_L, 'Bikes must be returned before ______ pm', ['11', 'eleven'], "«returned to a station before eleven pm». Ertalab soat oltida stansiyalar qayta ochiladi."),
      gap(L2, 1, GAP_L, 'Electric bikes available from ______', ['September'], "«electric bikes will be available from September»."),
      gap(L2, 1, GAP_L, 'Damaged bike: press the red ______ on the station screen', ['button'], "«just press the red button on the station screen»."),
    ],
  },
  // ── 3-qism ──
  {
    transcript: `
NARRATOR: Part 3. You will hear four people talking about a teacher who influenced them. For questions 15 to 18, choose which statement A to F matches each speaker. There are two extra statements. You will hear the recording twice.
NARRATOR: Speaker 1.
A: Mr Rakhimov taught us history, and at the time we all thought he was terribly boring. He made us learn dates and write long essays every week, and we complained constantly. I wouldn't say he gave anyone confidence either; he hardly ever praised us. It was only when I got to university and had to write a dissertation that I realised how much he'd taught me. I wish I'd thanked him.
NARRATOR: Speaker 2.
B: I was struggling badly with maths in my final year, and I was too embarrassed to ask questions in front of the class. Our teacher noticed, and she offered to stay behind after school twice a week to go through problems with me, completely free of charge. I passed the exam in the end, although I have to say I still don't find maths much fun.
NARRATOR: Speaker 3.
C: Chemistry had always seemed like a long list of formulas to memorise. Then Ms Aliyeva arrived. She turned every lesson into an experiment or a mystery to solve, and suddenly the whole class was looking forward to it. She was quite relaxed about discipline, actually, which some of the parents didn't like at all.
NARRATOR: Speaker 4.
D: I was planning to study law, mainly because my father's a lawyer. Then my English teacher read one of my stories and told me I should think seriously about journalism. She even arranged a week's work experience for me at a newspaper, and that was it. I've been a journalist for twelve years now. Confidence was never my problem, by the way. I had plenty of that already.
`,
    questions: match(
      L3,
      2,
      L3_INSTR('a teacher who influenced them'),
      [
        'The teacher made a difficult subject enjoyable.',
        'The teacher influenced the speaker\'s choice of career.',
        'The teacher was strict but always fair.',
        'The teacher gave the speaker extra help outside lessons.',
        'The speaker only appreciated the teacher years later.',
        'The teacher helped the speaker to believe in themselves.',
      ],
      [
        ['Speaker 1', 'e', "Maktabda o'qituvchini zerikarli deb bilgan, faqat universitetda «I realised how much he'd taught me». U o'quvchilarni kam maqtagan, shuning uchun F emas."],
        ['Speaker 2', 'd', "O'qituvchi «stay behind after school twice a week» — darsdan tashqari yordam bergan. Matematika baribir qiziq emas, demak A emas."],
        ['Speaker 3', 'a', "Formulalar ro'yxatiday tuyulgan kimyo har darsda tajriba va jumboqqa aylangan. U intizomga bo'sh qaragan — C emas."],
        ['Speaker 4', 'b', "O'qituvchi «think seriously about journalism» degan va amaliyot uyushtirgan — kasb tanlashga ta'sir qilgan. O'ziga ishonch muammo bo'lmagan (F emas)."],
      ],
    ),
  },
  // ── 4-qism ──
  {
    transcript: `
NARRATOR: Part 4. You will hear a librarian giving new students a guide to a university library. For questions 19 to 23, match each place to its location A to H. There are three extra locations. You will hear the recording twice.
A: Hello, and welcome to the new university library. I'll show you around in a moment, but first, a quick guide to where everything is.
A: As you came in, you probably noticed the bookshop on the ground floor, next to the entrance. That's run by a separate company, so you can't use your library card there.
A: Many of you will want somewhere completely quiet to work. The silent study zone is on the top floor. No phones, no talking and no food up there, please.
A: If you're working on a project with other students, you can book one of the group study rooms. They're on the first floor, by the windows, so they're nice and bright. At the end of the corridor on that floor you'll find the staff offices, but please only go there if you have an appointment.
A: Printers and photocopiers are on the second floor, opposite the lifts. You pay using your student card.
A: If you lose something, don't panic. Lost property is kept in a small room behind the information desk, and we keep items for one month.
A: The basement holds our archives and rare books, and it's only open to researchers with special permission.
A: And when you need a break, the café is outside, in the courtyard. It's covered, so you can use it even when it rains.
`,
    questions: match(
      L4,
      2,
      L4_INSTR('a librarian describing a university library'),
      [
        'on the ground floor, next to the entrance',
        'on the first floor, by the windows',
        'in the basement',
        'on the second floor, opposite the lifts',
        'behind the information desk',
        'at the end of the corridor on the first floor',
        'on the top floor',
        'outside, in the courtyard',
      ],
      [
        ['the silent study zone', 'g', "«The silent study zone is on the top floor»."],
        ['the group study rooms', 'b', "«They're on the first floor, by the windows». Shu qavatdagi yo'lak oxirida xodimlar xonalari bor (F — chalg'ituvchi)."],
        ['the printers', 'd', "«Printers and photocopiers are on the second floor, opposite the lifts»."],
        ['lost property', 'e', "«Lost property is kept in a small room behind the information desk»."],
        ['the café', 'h', "«the café is outside, in the courtyard» — usti yopiq. Kirish yonida kitob do'koni joylashgan (A emas)."],
      ],
    ),
  },
  // ── 5-qism ──
  {
    transcript: `
NARRATOR: Part 5. You will hear three extracts. For questions 24 to 29, choose the correct answer A, B or C. There are two questions for each extract. You will hear each extract twice.
NARRATOR: Extract 1. You will hear two students talking about a group presentation.
A: How's the presentation coming along?
B: My slides are finished. The problem is Timur. He still hasn't sent his part, and we're presenting on Thursday.
A: I'm less worried about Timur, actually. He always leaves things to the last minute, but he does them well. What worries me is that the four of us have never practised together. We don't even know how long the whole thing takes.
B: Fair point. We could easily go over the time limit.
A: So why don't we book a room for Wednesday and do a full run-through? Timur will have to have his part ready by then anyway.
B: Good idea. I'll message everyone now.
NARRATOR: Extract 2. You will hear part of an interview with a writer.
B: Your first novel has been a huge success. Where did the idea come from?
A: People expect me to say it came from my own childhood, because it's set in a village very like the one I grew up in. But it actually started with a photograph I found in a second-hand shop: a group of women standing outside a cotton factory in the nineteen fifties. I kept wondering who they were and what happened to them.
B: And how do you feel about the reviews? Some critics were quite harsh about the ending.
A: At first I read every single one, which was a mistake, I think. Now I don't look at them at all. A review tells you about one reader's experience; it doesn't tell you what the book is. I'd rather spend that energy on the next one.
NARRATOR: Extract 3. You will hear two friends talking about a news report.
B: Did you see that report about hospitals using artificial intelligence to read X-rays?
A: I did. Apparently it spotted several problems that the doctors had missed.
B: Which is impressive, but I'd still want a human being to make the final decision. If the computer gets it wrong, who's responsible?
A: I don't think anyone is suggesting the computer decides on its own. The way I read it, it's more like a second pair of eyes for doctors who are overworked.
B: Maybe. But once hospitals realise it's cheaper, they'll be tempted to employ fewer doctors.
A: That's a risk, I suppose. But if it means people get diagnosed weeks earlier, I think that's worth it.
`,
    questions: [
      mc(L5, 3, 'What is the woman most worried about?', ['Timur not finishing his part', 'the group not having practised together', 'the slides not being ready in time'], 'b', "Timur haqida «I'm less worried», asosiy xavotir: «the four of us have never practised together». Slaydlar tayyor."),
      mc(L5, 3, 'What do the students decide to do?', ['ask their tutor for more time', 'rehearse the presentation together', "prepare Timur's part themselves"], 'b', "«why don't we book a room for Wednesday and do a full run-through?» — birga to'liq mashq qilishadi."),
      mc(L5, 3, 'What gave the writer the idea for her novel?', ['memories of her own childhood', 'an old photograph', 'a story she heard in a village'], 'b', "Odamlar bolalikdan deb o'ylaydi, lekin «it actually started with a photograph I found in a second-hand shop»."),
      mc(L5, 3, 'How does the writer deal with reviews now?', ['She reads them to improve her writing.', 'She does not read them.', 'She replies to the harshest critics.'], 'b', "Avval hammasini o'qigan, endi esa «Now I don't look at them at all»."),
      mc(L5, 3, 'What is the man\'s view of using AI to read X-rays?', ['It should not replace a doctor\'s final decision.', 'It is less accurate than doctors.', 'It is too expensive for most hospitals.'], 'a', "«I'd still want a human being to make the final decision». AI shifokorlar o'tkazib yuborgan muammolarni topgani aytiladi, demak B noto'g'ri."),
      mc(L5, 3, "What is the woman's attitude to the technology?", ['She thinks its benefits are worth the risk.', 'She is mainly worried about doctors losing jobs.', 'She believes the report was exaggerated.'], 'a', "Ayol xavfni tan oladi («That's a risk, I suppose»), lekin erta tashxis «worth it» deydi."),
    ],
  },
  // ── 6-qism ──
  {
    transcript: `
NARRATOR: Part 6. You will hear part of a lecture about caravanserais on the Silk Road. For questions 30 to 35, complete the notes. Write ONE WORD and/or A NUMBER for each answer. You will hear the recording twice.
A: Today I'd like to talk about a type of building that made long-distance trade along the Silk Road possible: the caravanserai.
A: The word itself comes from Persian. "Karvan" means a group of travellers, and "saray" means a palace or a large building. A caravan of camels could cover roughly thirty to forty kilometres a day, so caravanserais were usually built about one day's journey apart. A merchant knew that, by evening, he would find shelter, water and food for his animals.
A: Most caravanserais followed a similar design. They were square or rectangular buildings with high, thick walls and a single large gate, which was locked at night for security. Inside, small rooms were arranged around a central courtyard, where the animals were watered and the goods unloaded.
A: In larger, two-storey caravanserais, the animals were generally kept on the ground floor, while the travellers slept upstairs, away from the noise and the smell.
A: But caravanserais were far more than hotels. Merchants from China, India, Persia and Europe met there, and they exchanged not only goods but also information: prices in distant markets, news of wars, and even new religious and scientific ideas.
A: One of the best-known examples in Uzbekistan is Rabati Malik, on the road between Samarkand and Bukhara, which was built in the eleventh century. Only its impressive entrance gate survives today.
A: In recent decades, several historic caravanserais in the region have been restored, and some of them have been turned into hotels, so modern tourists can sleep where merchants slept centuries ago.
`,
    questions: [
      gap(L6, 3, GAP_L, "Caravanserais were usually built about one ______'s journey apart.", ['day'], "Karvon kuniga 30–40 km yurgan, shuning uchun «about one day's journey apart»."),
      gap(L6, 3, GAP_L, 'Inside, rooms were arranged around a central ______.', ['courtyard', 'yard', 'court'], "«small rooms were arranged around a central courtyard»."),
      gap(L6, 3, GAP_L, 'In two-storey buildings, animals were kept on the ______ floor.', ['ground', 'bottom'], "«the animals were generally kept on the ground floor, while the travellers slept upstairs» — sayyohlar yuqori qavatda yotgan."),
      gap(L6, 3, GAP_L, 'Merchants exchanged goods and ______, such as news and prices.', ['information', 'ideas'], "«they exchanged not only goods but also information: prices …, news of wars …»."),
      gap(L6, 3, GAP_L, 'Rabati Malik was built in the ______ century.', ['11th', 'eleventh', '11'], "«which was built in the eleventh century». Bugun faqat kirish darvozasi saqlangan."),
      gap(L6, 3, GAP_L, 'Some restored caravanserais have been turned into ______.', ['hotels', 'hotel'], "«some of them have been turned into hotels»."),
    ],
  },
]);

const m3Reading = reading([
  // ── 1-qism ──
  {
    title: 'More than a meal',
    body: `
*Read the text. Fill in each gap (1–6) with ONE word.*

In 2016, UNESCO added the culture and tradition of plov in Uzbekistan to (1) ______ list of the world's intangible cultural heritage. To visitors, plov may simply be a tasty dish of rice, meat and carrots, but for Uzbeks it means much more (2) ______ that. It is served at weddings and holidays, to welcome guests and to remember loved ones.

At large celebrations, the cooking is traditionally done by men, (3) ______ prepare it outdoors in a huge iron pot called a kazan. Recipes differ from region (4) ______ region: in some places the rice is served on top of the meat, while in others everything is mixed together.

A large plov can take several hours to cook, so friends often gather around the fire and chat (5) ______ the rice slowly absorbs the flavours. Many people say that the real secret of good plov is not the recipe but the people you share it (6) ______.
`,
    questions: [
      gap(R1, 1, GAP_R1, 'UNESCO added the culture and tradition of plov in Uzbekistan to (1) ______ list of the world\'s intangible cultural heritage', ['its', 'the'], "UNESCO ning ro'yxati: egalik olmoshi «its» (yoki aniq artikl «the»)."),
      gap(R1, 1, GAP_R1, 'for Uzbeks it means much more (2) ______ that', ['than'], "Qiyosiy daraja «more … than»."),
      gap(R1, 1, GAP_R1, 'the cooking is traditionally done by men, (3) ______ prepare it outdoors', ['who'], "Odamlarga ishora qiluvchi nisbiy olmosh: «men, who prepare it…»."),
      gap(R1, 1, GAP_R1, 'Recipes differ from region (4) ______ region', ['to'], "«from region to region» — turg'un ibora: hududdan hududga."),
      gap(R1, 1, GAP_R1, 'friends often gather around the fire and chat (5) ______ the rice slowly absorbs the flavours', ['while', 'as', 'whilst'], "Bir vaqtda sodir bo'ladigan ikki harakat: «chat while/as the rice … absorbs»."),
      gap(R1, 1, GAP_R1, 'the real secret of good plov is … the people you share it (6) ______', ['with'], "«share something with somebody» — predlog gap oxirida qoladi."),
    ],
  },
  // ── 2-qism ──
  {
    title: 'Part-time jobs for students',
    body: `
*Read the texts (A–J) and the statements (7–14). Which text does each statement describe? There are two extra texts.*

**A — Café assistant**
Friendly café in the city centre needs weekend staff to serve customers and clear tables. No experience necessary, as full training is given. Free lunch on every shift.

**B — Tour guide assistant**
Help our guides look after groups of foreign visitors on summer trips to Samarkand and Khiva. You must speak good English and Russian. Travel and hotel costs are paid.

**C — Library assistant**
Evening work putting books back on shelves and helping visitors at the desk. The library is quiet in the evenings, so there is often time to read or study between tasks.

**D — Delivery rider**
Deliver food orders around the city on your own bicycle. Work whenever you like; you can switch the app on and off at any time. Paid for each delivery.

**E — Online tutor**
Teach maths to schoolchildren aged 10–14 from your own home. Lessons take place by video call, so you will need a laptop and a reliable internet connection.

**F — Event photographer**
Take photos at weddings and parties at weekends. You must have your own professional camera and be able to show examples of your previous work.

**G — Bookshop assistant**
Our family bookshop needs help on Saturdays. You'll serve customers and arrange displays. Full training, plus a 30% discount on all books.

**H — Social media assistant**
A small fashion business needs someone to write posts and design simple images for its pages. Ten hours a week, working remotely. Graphic design skills will be an advantage.

**I — Summer camp leader**
Lead games and outdoor activities for children at a summer camp in the mountains. We will send you on a first-aid course before the camp starts, free of charge.

**J — Translator**
Translate business documents from English into Uzbek, working from home. Payment depends on the length of each document. At least two years' experience required.
`,
    questions: match(
      R2,
      1,
      R2_INSTR,
      ['Café assistant', 'Tour guide assistant', 'Library assistant', 'Delivery rider', 'Online tutor', 'Event photographer', 'Bookshop assistant', 'Social media assistant', 'Summer camp leader', 'Translator'],
      [
        ['Shahlo would like to work from home helping young learners.', 'e', "E: 10–14 yoshli o'quvchilarga uydan, video qo'ng'iroq orqali matematika o'rgatish. J ham uydan, lekin hujjat tarjimasi."],
        ['Botir wants to get a free qualification and spend time outdoors.', 'i', "I: tog'dagi lagerda ochiq havodagi mashg'ulotlar va «a first-aid course … free of charge»."],
        ['Aziz has a bike and wants to choose his own working hours.', 'd', "D: «on your own bicycle» va «Work whenever you like»."],
        ['Gulnora loves reading and would like to buy books more cheaply.', 'g', "G: «a 30% discount on all books». C da ham kitob bor, lekin chegirma haqida gap yo'q."],
        ['Diyor has never had a job before and would like free meals at work.', 'a', "A: «No experience necessary» va «Free lunch on every shift»."],
        ['Nodira speaks three languages and wants to travel this summer.', 'b', "B: ingliz va rus tili talab qilinadi, yozda Samarqand va Xivaga safarlar."],
        ['Kamron needs a calm place where he can study between tasks.', 'c', "C: kechqurun kutubxona tinch, «there is often time to read or study between tasks»."],
        ['Mohira is good at design and wants to help a small company online.', 'h', "H: kichik biznes uchun post yozish va rasm dizayni, masofadan ishlash."],
      ],
    ),
  },
  // ── 3-qism ──
  {
    title: 'Why we put things off',
    body: `
*Read the text. Choose the correct heading for each paragraph (A–F) from the list. There are two extra headings.*

**A**
Almost everyone has done it. You sit down to write an essay that is due tomorrow and, twenty minutes later, you find yourself tidying your desk, checking messages or reading about a football match you have no real interest in. Procrastination, the habit of delaying tasks we know we should do, is usually explained as laziness or poor time management. Psychologists increasingly believe that both explanations miss the point.

**B**
According to a growing body of research, procrastination is less about time than about feelings. When a task makes us anxious, bored or afraid of failing, putting it off brings immediate relief. The unpleasant feeling disappears, at least for a while, and the brain learns that avoiding the task works. The problem, of course, is that the task itself does not go away, and the anxiety tends to return stronger than before.

**C**
Another part of the explanation lies in the way we think about the future. Brain-imaging studies suggest that when people imagine themselves in ten years' time, their brains respond in a similar way to when they think about another person. In other words, we treat our future self almost as a stranger, someone who will surely have more energy and motivation to do the work we cannot face today.

**D**
Perfectionists are often surprised to learn that they are especially likely to procrastinate. Yet the connection makes sense. If you believe that anything less than an excellent result counts as failure, starting a task becomes frightening. It feels safer not to begin at all, or to begin so late that a poor result can be blamed on lack of time rather than lack of ability.

**E**
So what helps? One of the most effective techniques is surprisingly simple: make the first step so small that it is hard to refuse. Instead of "write the essay", the goal becomes "write one sentence" or "work for five minutes". Once people have started, they very often continue, because the feared task turns out to be less unpleasant than they imagined.

**F**
Perhaps the most unexpected finding concerns forgiveness. In one study, students who forgave themselves for putting off revision before a first exam procrastinated less before the next one. Criticising yourself, it seems, simply adds another bad feeling to the task, making it even more tempting to avoid. Treating yourself with the kindness you would show a friend may be the best way to get on with the work.
`,
    questions: match(
      R3,
      2,
      R3_INSTR,
      [
        'Starting with the smallest possible step',
        'More than a matter of laziness',
        'The cost of delay for businesses',
        'Running away from unpleasant feelings',
        'Why deadlines always work',
        'A stranger called tomorrow',
        'When high standards hold us back',
        'Be as kind to yourself as to a friend',
      ],
      [
        ['Paragraph A', 'b', "Paragraf odatiy izohlarni (dangasalik, vaqtni boshqara olmaslik) keltirib, «both explanations miss the point» deydi."],
        ['Paragraph B', 'd', "Kechiktirish yoqimsiz hisdan vaqtincha qutulish: «procrastination is less about time than about feelings»."],
        ['Paragraph C', 'f', "Kelajakdagi o'zimizni «almost as a stranger» kabi ko'ramiz — «A stranger called tomorrow»."],
        ['Paragraph D', 'g', "Perfektsionistlar ko'proq kechiktiradi: yuqori talab boshlashni qo'rqinchli qiladi."],
        ['Paragraph E', 'a', "«make the first step so small that it is hard to refuse» — eng kichik qadamdan boshlash."],
        ['Paragraph F', 'h', "O'zini kechirgan talabalar keyingi safar kamroq kechiktirgan; «the kindness you would show a friend»."],
      ],
    ),
  },
  // ── 4-qism ──
  {
    title: 'Farming without fields',
    body: `
*Read the text and answer questions 21–29.*

In a former warehouse on the edge of a large city, lettuces are growing in rows that reach almost to the ceiling. There is no soil and no sunlight. The plants sit in trays stacked eight levels high, their roots hanging in water that contains exactly the nutrients they need, while pink and blue LED lamps provide the light. A computer controls the temperature, humidity and even the length of the plants' "day". Welcome to the vertical farm, an idea that its supporters believe could change the way cities are fed.

The arguments in its favour are attractive. Because the plants grow indoors, they are protected from storms, droughts and insects, so harvests are predictable and no pesticides are needed. The water that is not taken up by the plants is collected and reused, and supporters claim that vertical farms can use as much as ninety per cent less water than traditional fields. And because the farms can be built inside or close to cities, vegetables can reach supermarket shelves within hours of being picked, rather than after days in a lorry.

For a few years, investors were extremely enthusiastic. Large sums of money were spent on ever bigger and more sophisticated farms, and some commentators predicted that traditional agriculture would soon look old-fashioned. Recently, however, the mood has changed. Several well-funded vertical farming companies have closed or cut back their operations, and the industry has been forced to ask some difficult questions about its future.

The main problem is energy. The sun provides light to a field for free; a vertical farm must pay for every hour of it, as well as for heating, cooling and pumping water. When electricity prices rose sharply in many countries, some farms found that it cost them more to grow a lettuce than they could sell it for. Critics also point out that unless the electricity comes from renewable sources, a vertical farm may produce more greenhouse gases than an ordinary farm, even if it uses less water and land.

There is also the question of what can be grown. Vertical farms are very good at producing leafy greens, herbs and some fruits such as strawberries, which grow quickly and are light and valuable. They are far less suitable for the crops that provide most of the world's calories, such as wheat, rice and maize. These take months to grow, need a great deal of space and sell for low prices, so growing them under artificial light makes little economic sense.

None of this means that vertical farming has no future. Its supporters argue that the technology is still young, and that energy-efficient lamps and cheaper renewable electricity will gradually improve the economics. In hot, dry countries where water is scarce, or in places where fresh vegetables must otherwise be flown in, growing food indoors may already be the sensible choice. What seems unlikely is the dramatic revolution that was once promised. Vertical farms will probably sit alongside traditional agriculture, not replace it.
`,
    questions: [
      mc(R4, 2, `${R4_MC}\n\nWhat does the first paragraph mainly describe?`, ['the history of vertical farming', 'how a vertical farm works', 'the problems facing vertical farms', 'why investors like vertical farms'], 'b', "Birinchi paragraf tuproqsiz, LED nur va kompyuter boshqaruvi bilan ishlaydigan fermani tasvirlaydi — qanday ishlashini."),
      mc(R4, 2, `${R4_MC}\n\nWhich advantage of vertical farms is NOT mentioned in the second paragraph?`, ['They do not need pesticides.', 'They use less water.', 'Their vegetables are fresher when sold.', 'Their vegetables are cheaper to buy.'], 'd', "Pestitsidsiz, kam suv va tez yetkazish tilga olinadi; sabzavotlarning arzonligi haqida gap yo'q — aksincha, keyin tannarx muammosi aytiladi."),
      mc(R4, 2, `${R4_MC}\n\nWhy did some vertical farms lose money?`, ['Their plants were damaged by insects.', 'The cost of electricity increased.', 'Supermarkets refused to buy their products.', 'They could not find enough workers.'], 'b', "«When electricity prices rose sharply … it cost them more to grow a lettuce than they could sell it for»."),
      mc(R4, 2, `${R4_MC}\n\nWhat is the writer's conclusion about vertical farming?`, ['It will soon replace traditional agriculture.', 'It has no realistic future.', 'It will be useful in some situations.', 'It should only be used to grow wheat and rice.'], 'c', "«Vertical farms will probably sit alongside traditional agriculture, not replace it» va quruq mamlakatlarda allaqachon oqilona tanlov bo'lishi mumkin."),
      tf('In the farm described, plants grow in trays without soil.', 'true', "«There is no soil and no sunlight. The plants sit in trays»."),
      tf('Vertical farms always produce fewer greenhouse gases than ordinary farms.', 'false', "Tanqidchilar fikricha, elektr qayta tiklanuvchi manbadan bo'lmasa, vertikal ferma «may produce more greenhouse gases»."),
      tf('Most vertical farms are owned by supermarket companies.', 'not_given', "Fermalar kimga tegishli ekani haqida matnda ma'lumot yo'q."),
      tf('Strawberries are among the crops that suit vertical farms.', 'true', "«leafy greens, herbs and some fruits such as strawberries»."),
      tf('Growing rice under artificial light is profitable.', 'false', "Bug'doy, guruch, makkajo'xori arzon sotiladi va ko'p joy talab qiladi, shuning uchun «makes little economic sense»."),
    ],
  },
  // ── 5-qism ──
  {
    title: 'A different kind of mind',
    body: `
*Read the text and answer questions 30–35.*

For most of the history of science, intelligence was thought to belong to animals with backbones. Apes, dolphins, crows and parrots could solve problems; creatures without backbones, it was assumed, simply followed instinct. The octopus has done more than any other animal to challenge that assumption, and in doing so it has raised fascinating questions about what a mind actually is.

The first surprise is the octopus's nervous system. A common octopus has around 500 million neurons, a number similar to that of a dog. But while a dog's neurons are concentrated in its brain, around two-thirds of an octopus's neurons are found not in its head but in its eight arms. Each arm can taste and touch the objects it explores, and appears able to make some decisions on its own. An arm that has been separated from the body will still reach for food, which suggests that much of the "thinking" happens far from the central brain.

The rest of the animal is just as strange. An octopus has three hearts and blue blood, and it can change both the colour and the texture of its skin in a fraction of a second. It does so using thousands of tiny cells called chromatophores, each of which contains a sac of pigment that can be stretched or squeezed by muscles. Remarkably, octopuses appear to be colour-blind, and scientists are still debating how they manage to match their surroundings so precisely.

Stories of octopus intelligence are told in aquariums around the world. Octopuses have learned to open jars, recognise individual keepers and squirt water at people they seem to dislike. In one well-known case, an octopus in a New Zealand aquarium escaped from its tank through a small gap left at the top, crossed the floor and disappeared down a drainpipe that led to the sea. Such stories are entertaining, but they are not scientific evidence on their own, and researchers have had to design careful experiments to show that octopuses can genuinely learn, remember and solve problems.

What makes all this especially puzzling is the octopus's lifestyle. Large brains are usually associated with long lives and social groups, in which animals learn from parents and companions. Octopuses do neither. Most species live for only one or two years, and they spend almost all of that time alone. Whatever intelligence they have must be developed quickly, without anyone to teach them.

For scientists who study the mind, this is exactly what makes the octopus so valuable. The last common ancestor of humans and octopuses lived more than 500 million years ago and was probably a simple worm-like creature. Octopus intelligence, therefore, developed completely separately from our own. Studying it is perhaps the closest we can come to meeting an intelligent alien: a reminder that there may be more than one way to build a mind.
`,
    questions: [
      gap(R5, 3, GAP_R5, 'Around (30) ______ of an octopus\'s neurons are located in its arms rather than its head.', ['two-thirds', 'two thirds', '2/3'], "«around two-thirds of an octopus's neurons are found not in its head but in its eight arms»."),
      gap(R5, 3, GAP_R5, 'In addition to blue blood, an octopus has three (31) ______.', ['hearts'], "«An octopus has three hearts and blue blood»."),
      gap(R5, 3, GAP_R5, 'It changes the colour of its skin using tiny cells called (32) ______.', ['chromatophores', 'chromatophore'], "«thousands of tiny cells called chromatophores, each of which contains a sac of pigment»."),
      gap(R5, 3, GAP_R5, 'Most octopus species live for only one or (33) ______ years.', ['2', 'two'], "«Most species live for only one or two years»."),
      mc(R5, 3, 'Why does the writer mention the octopus that escaped from an aquarium?', ['to prove that octopuses can plan their actions', 'to give an example of the stories people tell about octopuses', 'to criticise aquariums for poor security', 'to show that octopuses prefer living in the sea'], 'b', "Bu misol akvariumlardagi hikoyalarga keltirilgan, keyin esa «they are not scientific evidence on their own» deyiladi — isbot emas, hikoya namunasi."),
      mc(R5, 3, 'According to the final paragraph, why is the octopus valuable to scientists who study the mind?', ['Its brain is very similar to the human brain.', 'Its intelligence developed independently of ours.', 'It is the most intelligent animal without a backbone.', 'It can be studied easily in aquariums.'], 'b', "«Octopus intelligence, therefore, developed completely separately from our own» — aqlning boshqa yo'l bilan paydo bo'lishini ko'rsatadi."),
    ],
  },
]);

const m3Writing = writing({
  email: {
    title: 'Email from the sports centre manager',
    body: `
*You are a member of the Olympia Sports Centre. You have received this email from the centre manager.*

**From:** Sevara Tursunova, Centre Manager
**Subject:** Temporary closure and changes

Dear members,

I would like to inform you about some important changes:

– the centre will close for two months, in July and August, for renovation;
– during this time, members may use our partner gym on the other side of the city;
– when we reopen, the swimming pool will have new opening hours, and membership prices will rise by 15%.

We would welcome your comments on these changes and any suggestions on how we can support you during the closure.

Yours faithfully,
Sevara Tursunova
`,
  },
  task11: `
**Task 1.1.** Read the email from the centre manager (see the text). Write a letter to your friend, who goes to the same sports centre. Tell your friend about the changes and suggest what you could both do during the summer.

Write about **50 words**.
`,
  task12: `
**Task 1.2.** Write a letter to the centre manager, Sevara Tursunova. Give your opinion on the changes, describe any problems they will cause for you and suggest how the centre could help its members.

Write **120–150 words**.
`,
  task2: `
**Task 2.** A youth magazine has asked its readers to write articles on this topic:

*"More and more young people work online from home instead of going to an office. Is this a positive change?"*

Write an article for the magazine. Discuss the advantages and disadvantages of working online and give your own opinion with examples.

Write **180–200 words**.
`,
});

const m3Speaking = speaking({
  personal: ['What is your favourite dish, and who usually cooks it in your family?', 'Do you prefer eating at home or in restaurants? Why?', 'How have your eating habits changed since you were a child?'],
  compare: `
**Question 4.** Look at the two pictures. Describe what you can see and compare the two celebrations. How are they similar, and how are they different? You have 45 seconds.

**Rasm tavsifi (1-rasm):** A huge wedding celebration in a brightly decorated hall. Hundreds of guests in elegant clothes are sitting at long tables covered with plates of food, fruit and sweets. On a stage, musicians are playing while the bride, in a white dress, and the groom stand under bright lights. Several young people are dancing in the middle of the room, and a man is filming everything with a camera.

**Rasm tavsifi (2-rasm):** A small birthday dinner in a family flat. Six people, from a grandmother to a little girl, are sitting around a kitchen table with a homemade cake and a few candles. The father is pouring tea, and the girl is laughing as she blows out the candles. The room is simple and cosy, with family photos on the wall and a single balloon tied to a chair.
`,
  opinion: ['Why do some families spend a lot of money on celebrations such as weddings?', 'Which celebrations are the most important in your country, and why?'],
  picture: `
**Question 7.** Look at the picture and answer the three questions. You have 1 minute to prepare and 2 minutes to speak. You do not need to describe the picture.

**Rasm tavsifi:** In a bright classroom at a community centre, an elderly woman with glasses is sitting at a table and holding a smartphone, looking at the screen with a puzzled expression. A teenage girl wearing a volunteer badge is leaning over her shoulder and pointing to an icon, explaining something patiently. Around them, other older people are practising on tablets and phones, and a sign on the wall reads "Digital skills for everyone".

1. Why do some older people find new technology difficult to use?
2. Who should be responsible for helping older people learn digital skills?
3. How has technology changed the way families communicate?
`,
  debate: {
    statement: 'University education should be free for everyone.',
    for: [
      'Talented students from poor families would have the same chances as others.',
      'Society benefits when more people are well educated.',
      'Students could focus on studying instead of worrying about fees and debt.',
    ],
    against: [
      'Free education is very expensive for the state and for taxpayers.',
      'Students may value a free education less and drop out more easily.',
      'The money could be spent on schools or vocational training instead.',
    ],
  },
});

const mock3 = mock(3, [...m3Listening, ...m3Reading, ...m3Writing, ...m3Speaking]);

const tests: SeedTest[] = [mock1, mock2, mock3];

export default tests;
