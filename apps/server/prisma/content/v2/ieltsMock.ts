/**
 * PrepPoint (Marra) — IELTS Academic: to'liq mocklar #3 va #4 (Listening → Reading → Writing → Speaking).
 * Barcha matnlar, transkriptlar va savollar PrepPoint uchun yozilgan original material; rasmiy IELTS / Cambridge
 * materiallaridan ko'chirilmagan.
 *
 * Listening bo'limlarida audio yo'q (admin `transcript` dan TTS bilan yasaydi), shuning uchun check-content qoidasiga
 * ko'ra butun test `draft: true`: audio yuklangach admin nashr qiladi.
 * Moslash va xarita topshiriqlari IELTS kabi har band alohida savol (umumiy harfli ro'yxatdan `single`) — 40 ta xom ball
 * rasmiy jadvalga mos keladi.
 */
import type { SeedQuestion, SeedSection, SeedTest } from '../types';

type Lvl = 1 | 2 | 3;
type Letter = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j';

const TOPIC = {
  tfng: 'True / False / Not Given',
  ynng: 'Yes / No / Not Given',
  head: 'Sarlavhalarni moslash',
  gap: "Gap va xulosa to'ldirish",
  mcq: 'Variantli savollar',
  form: "Forma va jadval to'ldirish",
  map: 'Xarita va diagramma',
  lecture: "Ma'ruza: gap to'ldirish",
} as const;

/** To'ldirish (short): umumiy ko'rsatma + qator. */
const fill =
  (topic: string, head: string) =>
  (line: string, correct: string | string[], explanation: string, difficulty: Lvl = 2): SeedQuestion => ({
    type: 'short',
    prompt: `${head}\n\n${line}`,
    correct,
    explanation,
    topic,
    difficulty,
  });

/** Variantli savol (har savolga o'z variantlari). */
const pick =
  (topic: string, head: string) =>
  (stem: string, options: string[], correct: Letter, explanation: string, difficulty: Lvl = 2): SeedQuestion => ({
    type: 'single',
    prompt: head ? `${head}\n\n${stem}` : stem,
    options,
    correct,
    explanation,
    topic,
    difficulty,
  });

/** Moslash: umumiy ro'yxatdan bitta harf (sarlavhalar, xarita, fikrlar). */
const match =
  (topic: string, head: string, options: string[]) =>
  (stem: string, correct: Letter, explanation: string, difficulty: Lvl = 2): SeedQuestion => ({
    type: 'single',
    prompt: `${head}\n\n${stem}`,
    options,
    correct,
    explanation,
    topic,
    difficulty,
  });

const tf = (prompt: string, correct: 'true' | 'false' | 'not_given', explanation: string, difficulty: Lvl = 2): SeedQuestion => ({
  type: 'tfng',
  prompt,
  correct,
  explanation,
  topic: TOPIC.tfng,
  difficulty,
});
const yn = (prompt: string, correct: 'yes' | 'no' | 'not_given', explanation: string, difficulty: Lvl = 2): SeedQuestion => ({
  type: 'ynng',
  prompt,
  correct,
  explanation,
  topic: TOPIC.ynng,
  difficulty,
});

const writing = (task: '1' | '2', prompt: string, explanation: string): SeedQuestion => ({
  type: 'writing',
  prompt,
  options: { task, minWords: task === '1' ? 150 : 250 },
  explanation,
  topic: task === '1' ? 'Task 1: grafik va diagramma' : 'Task 2: insho',
});
const speak1 = (prompt: string): SeedQuestion => ({
  type: 'speaking',
  prompt: `Part 1. ${prompt}`,
  options: { part: '1', prepSec: 0, speakSec: 30 },
  explanation: P1_TIP,
  topic: "Part 1: o'zingiz haqingizda",
});
const speak2 = (title: string, cue: [string, string, string, string]): SeedQuestion => ({
  type: 'speaking',
  prompt: `Part 2. ${title}\n\nYou should say:\n- ${cue[0]}\n- ${cue[1]}\n- ${cue[2]}\n\nand ${cue[3]}\n\nYou will have to talk about the topic for one to two minutes. You have one minute to think about what you are going to say. You can make some notes to help you if you wish.`,
  options: { part: '2', prepSec: 60, speakSec: 120, cue: [...cue] },
  explanation: P2_TIP,
  topic: 'Part 2: monolog (kartochka)',
});
const speak3 = (prompt: string): SeedQuestion => ({
  type: 'speaking',
  prompt: `Part 3. ${prompt}`,
  options: { part: '3', prepSec: 0, speakSec: 60 },
  explanation: P3_TIP,
  topic: 'Part 3: muhokama',
});

const T1_TIP =
  "Task 1 da kirish (savolni o'z so'zlaringiz bilan qayta ifodalash), umumiy xulosa (overview) va 2 ta asosiy xatboshi bo'lsin. Har bir raqamni sanab chiqmang: eng katta, eng kichik va eng keskin o'zgarishlarni taqqoslang; shaxsiy fikr qo'shilmaydi. Kamida 150 so'z.";
const T2_TIP =
  "Imtihonchi to'rt mezonni baholaydi: Task Response, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy. Savolning har bir qismiga javob bering, pozitsiyangizni kirish va xulosada aniq bildiring, har xatboshida bitta asosiy g'oya va misol bo'lsin. Kamida 250 so'z.";
const P1_TIP = "Part 1 da 2–3 gapli tabiiy javob bering: javob + sabab yoki misol. Yod olingan matnga o'xshamasin; ravonlik, lug'at, grammatika va talaffuz baholanadi.";
const P2_TIP =
  "1 daqiqa tayyorgarlikda har bir band uchun 2–3 kalit so'z yozing va 2 daqiqa to'xtamay gapiring. Hikoyani vaqt tartibida, o'tgan zamon shakllarini to'g'ri ishlatib, oxirgi bandni (explain) batafsil yoriting.";
const P3_TIP =
  "Part 3 da fikringizni sabab, misol va qarama-qarshi nuqtai nazar bilan kengaytiring (40–60 soniya). Jamiyat darajasidagi umumiy mulohaza, taqqoslash va taxmin qilish iboralari (it depends on, in the long run) yuqori ball beradi.";

const W = {
  l1n: 'Write ONE WORD AND/OR A NUMBER for each answer.',
  l1: 'Write ONE WORD ONLY for each answer.',
  l2: 'Write NO MORE THAN TWO WORDS for each answer.',
  r1: 'Choose ONE WORD ONLY from the passage for each answer.',
  r2: 'Choose NO MORE THAN TWO WORDS from the passage for each answer.',
  r2n: 'Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.',
  r3: 'Choose NO MORE THAN THREE WORDS from the passage for each answer.',
} as const;

const listening = (part: 1 | 2 | 3 | 4, minutes: number, transcript: string, questions: SeedQuestion[]): SeedSection => ({
  title: `Listening Part ${part}`,
  minutes,
  scoreKey: 'listening',
  skill: 'listening',
  stage: 1,
  audioPlays: 1,
  transcript,
  questions,
});
const reading = (n: 1 | 2 | 3, title: string, body: string, questions: SeedQuestion[]): SeedSection => ({
  title: `Reading Passage ${n}`,
  minutes: 20,
  scoreKey: 'reading',
  skill: 'reading',
  stage: 2,
  passage: { title, body },
  questions,
});

const STAGES = { '1': 'Listening', '2': 'Reading', '3': 'Writing', '4': 'Speaking' };

// ═════════════════════════════════════════════════════════════════════════════
// MOCK #3
// ═════════════════════════════════════════════════════════════════════════════

// ───────────── Listening Part 1: velosiped ijarasi ─────────────

const m3l1Form = fill(TOPIC.form, `Complete the form below.\n${W.l1n}\n\n**Coastal Cycle Hire — Booking Form**`);
const m3l1Mcq = pick(TOPIC.mcq, 'Choose the correct letter, A, B or C.');

const m3L1 = listening(
  1,
  8,
  `NARRATOR: Part 1. You will hear a telephone conversation between a man who wants to hire some bicycles and an assistant at a cycle hire company. First, you have some time to look at the form.
A: Good morning, Coastal Cycle Hire, Megan speaking. How can I help?
B: Oh, hello. I'm hoping to book some bikes for a group of us. We're coming down to the coast for a weekend, and a friend of mine said your company was the one to call.
A: Lovely, I can certainly help with that. Can I start by taking your name?
B: Yes, it's Daniel Rowntree.
A: Could you spell the surname for me, please?
B: Sure. It's R-O-W-N-T-R-E-E.
A: R-O-W-N-T-R-E-E. Thank you. And is there a phone number we can reach you on? Ideally a mobile, in case we need to contact you on the day.
B: Yes, my mobile is 07700 915 248.
A: Let me read that back to you: 07700 915 248.
B: That's right.
A: Great. Now, which date were you thinking of?
B: We'd like the bikes for a Saturday. We were originally planning on the seventh of June, but two people couldn't make that weekend, so we've moved everything to the following Saturday, the fourteenth.
A: Saturday the fourteenth of June. Let me just check the calendar. Yes, that's fine, we still have plenty available that day. And how many bikes will you need?
B: Well, at first there were going to be eight of us, but a couple of people have dropped out since then, so it's six now. Six bikes.
A: Six. And are they all for adults?
B: Yes, all adults, although my sister is bringing her little boy. He's three, so he'd need to ride on the back of her bike.
A: Right, so we'll need to add a child seat. That's no problem, and we don't charge extra for those. Now, what kind of bikes would suit you? We have road bikes, mountain bikes, hybrids and electric bikes.
B: I'm not sure, to be honest. Most of us don't cycle very often. I thought perhaps mountain bikes, because they look quite sturdy.
A: They are sturdy, but they're also quite heavy, and the routes round here are mostly on cycle paths and quiet lanes, so you wouldn't really need them. For a group like yours, I'd recommend hybrids. They're light and comfortable, and they're fine on gravel paths as well as on roads.
B: What about electric ones? A couple of my friends might struggle on the hills.
A: We do have a few electric bikes, but they cost almost twice as much to hire, and honestly, the hills on the main routes aren't very steep.
B: In that case, let's go for hybrids for everyone except my sister. She's already said she'd like an electric one because of the child seat, and I think that makes sense.
A: Yes, that's sensible, the extra weight at the back is very noticeable. So that's five hybrids and one electric bike with a child seat. Helmets are included for everyone, of course. Will you need anything else?
B: We'll be bringing a picnic and a few bags. Is there any way of carrying those?
A: Each bike has a small basket on the front, but for anything bigger you could hire a trailer. It attaches to the back of one of the bikes and holds quite a lot.
B: Oh, a trailer would be ideal. We'll take one of those.
A: Fine, I'll add one trailer to the booking. Now, collecting the bikes. We have two shops. The main one is at the railway station, but on Saturdays in summer it gets extremely busy, so I'd suggest our smaller shop down by the harbour.
B: By the harbour? Is it easy to find?
A: Very easy. It's right next to the harbour, opposite the fish market, and there's a car park just behind it.
B: Perfect. The harbour it is, then.
NARRATOR: Before you hear the rest of the conversation, you have some time to look at the next questions.
A: Now, would you like some advice about routes?
B: Please. We've no idea where to go, really. And while I think of it, what exactly does the price include? Is insurance part of it?
A: Basic accident cover is included, but if you want insurance against theft, that's something you'd need to add separately. What every booking does come with is a repair kit and a pump, so if someone gets a flat tyre, you can fix it on the spot. Maps aren't included, I'm afraid. We sell them in the shop for three pounds, although most people just use their phones these days.
B: OK, that's useful to know. And the routes?
A: Most groups choose the Forest Trail. It's about twenty-five kilometres in total, mostly through woodland.
B: Is it very hilly?
A: There's one long climb near the start, so it's not completely flat, I'm afraid. But what people really like about it is that it's almost entirely separate from the roads, so you hardly see a car all day. That's especially good if you've got a young child with you.
B: That sounds ideal. Are there many places to stop for food?
A: Not really. There's just one café, at the halfway point, and it closes at two o'clock, so your picnic will definitely come in handy.
B: Good. Now, how does payment work? Do you need anything in advance?
A: We ask for a deposit of twenty pounds per bike to secure the booking. Most people pay that by card over the phone.
B: Hmm, I'd rather not give my card details over the phone, if that's all right. Could I do a bank transfer instead?
A: Of course. I'll send you our bank details by text message straight after this call. The only thing we can't accept for the deposit is cash, although you're welcome to pay the rest of the bill in cash when you collect the bikes.
B: A bank transfer it is, then. I'll do it this evening.
A: Lovely. Then you're all booked, Mr Rowntree. We'll see you on the fourteenth.
B: Thanks very much for your help. Goodbye.`,
  [
    m3l1Form('Name: Daniel ________', 'Rowntree', "Audio: Daniel familiyasini harflab aytadi — R-O-W-N-T-R-E-E. Imlo xatosi javobni noto'g'ri qiladi.", 1),
    m3l1Form('Mobile number: 07700 ________', ['915248', '915 248'], "Audio: «my mobile is 07700 915 248», keyin xodim raqamni qayta o'qib tasdiqlaydi.", 1),
    m3l1Form('Date of hire: Saturday ________ June', ['14', '14th', 'fourteenth'], "Audio: avval 7-iyun rejalashtirilgan, lekin ikki kishi kela olmagani uchun keyingi shanba — 14-iyunga ko'chirilgan. 7 — chalg'ituvchi.", 2),
    m3l1Form('Number of bikes needed: ________', ['6', 'six'], "Audio: dastlab 8 kishi edi, ikki kishi chiqib ketgan — «so it's six now. Six bikes».", 1),
    m3l1Form('Type of bike for most of the group: ________', ['hybrid', 'hybrids'], "Audio: mountain bike og'ir, electric qimmat; guruhning ko'pchiligi uchun «hybrids for everyone except my sister».", 2),
    m3l1Form('Extra item for carrying bags: one ________', 'trailer', "Audio: savatlar kichik, katta yuk uchun «you could hire a trailer» — Daniel bitta trailer oladi.", 2),
    m3l1Form('Collection point: the shop by the ________', ['harbour', 'harbor'], "Audio: stansiyadagi do'kon shanba kunlari gavjum, shuning uchun «our smaller shop down by the harbour» tanlanadi (harbor — Amerika imlosi ham qabul qilinadi).", 2),
    m3l1Mcq(
      'What is included in the hire price?',
      ['insurance against theft', 'a printed map of the area', 'a kit for repairing tyres'],
      'c',
      "Audio: o'g'irlikdan sug'urta alohida qo'shiladi, xarita 3 funtga sotiladi; har buyurtmada «a repair kit and a pump» beriladi.",
      2,
    ),
    m3l1Mcq(
      'Why does Megan recommend the Forest Trail?',
      ['It is completely flat.', 'It has several places to eat.', 'It keeps away from traffic.'],
      'c',
      "Audio: boshida uzun ko'tarilish bor (tekis emas), faqat bitta kafe bor; asosiy afzallik — «almost entirely separate from the roads».",
      2,
    ),
    m3l1Mcq(
      'How will Daniel pay the deposit?',
      ['by card over the phone', 'by bank transfer', 'in cash when he collects the bikes'],
      'b',
      "Audio: Daniel karta ma'lumotini telefonda bermoqchi emas va «Could I do a bank transfer instead?» deydi; depozit naqd pulda qabul qilinmaydi.",
      2,
    ),
  ],
);

// ───────────── Listening Part 2: Millbrook Wetland Centre ─────────────

const M3_MAP = `**Map of Millbrook Wetland Centre** (north is at the top of the map)

| Area A | Area B | Main lake | Area C |
|---|---|---|---|
| Area D | Visitor centre | Area E | Area F |
| Area G | Main entrance and car park | Area H | Start of the boardwalk |`;
const m3l2Mcq = pick(TOPIC.mcq, 'Choose the correct letter, A, B or C.');
const m3l2Map = match(TOPIC.map, `Label the map below. Choose the correct letter, A–H.\n\n${M3_MAP}`, ['Area A', 'Area B', 'Area C', 'Area D', 'Area E', 'Area F', 'Area G', 'Area H']);

const m3L2 = listening(
  2,
  8,
  `NARRATOR: Part 2. You will hear a woman welcoming a group of new volunteers to a wetland nature reserve. First, you have some time to look at the first set of questions.
A: Good morning, everyone, and welcome to Millbrook Wetland Centre. My name's Joanna Pike, and I coordinate the volunteer programme here. It's lovely to see so many new faces, and I know some of you have travelled quite a long way this morning, so thank you for coming.
A: Before we go outside, I'd like to tell you a little about the centre and what you can expect over the next few months. Many visitors assume that the land here was once farmland, and it's true that sheep still graze on the hills to the north. But the lakes you'll see this morning aren't natural at all. For nearly forty years, gravel was dug out of this valley for the building industry, and when the quarry closed in 1988, the deep pits it left behind gradually filled with water. A local wildlife trust bought the site a few years later, and the centre opened to the public in 1996.
A: So, what will your first day look like? Some of you have asked whether you'll be choosing your main area of work today. You won't. That decision comes after your first month, once you've tried a bit of everything. And you've all completed the safety course online before coming, so we won't repeat that. Instead, each of you will be paired with someone who has volunteered here for at least a year, and you'll simply follow them around and help with whatever they're doing. It's the best way to learn how the place works.
A: Now, I want to be honest about the work itself. When people sign up, they often imagine they'll spend their days counting rare birds, and we do carry out bird surveys every month. Our guided walks for visitors are popular too. But the truth is that most of your hours will go into cutting back reeds and pulling out invasive plants that would otherwise spread across the water and choke the lakes. It's hard, muddy work, but without it the reserve would look very different within a couple of years.
A: You may also wonder what the centre's biggest challenge is at the moment. It isn't visitors. In fact, visitor numbers reached a record high last summer. Money is always tight for a charity like ours, of course, but we were given a very generous grant this year. What really worries us is water. Twice this winter, heavy rain caused the river to burst its banks, and the lower paths were under water for weeks. We're now raising the most vulnerable sections, and some of you will be helping with that.
A: Finally, a word about what we can offer you in return. I'm afraid we can't give you free parking, because the car park belongs to the local council rather than to us. And although we'd love to, we can't offer free entry to your families, apart from children under five, who get in free anyway. What you will get is twenty per cent off anything you buy in the café, which I can tell you makes the homemade soup very good value indeed.
NARRATOR: Now look at the map.
A: Right, let me show you where everything is, using the map in your welcome pack. You'll see that the map has north at the top, and the main lake is in the top row. We're standing in the visitor centre, which is just north of the main entrance and car park.
A: First, the bird hide. This is the place for quiet observation, and it's a favourite with photographers. To get there, you walk along the eastern shore of the main lake until you reach the far corner. So it's at the very top right of the map, on the eastern side of the lake.
A: Next, the tool store, where you'll collect your boots and equipment every morning. As you come in from the car park, turn left, and it's the small wooden building in the bottom left-hand corner of the site. It's the first building you pass, so you can't miss it.
A: The picnic area is very popular with families. It's directly to the east of the visitor centre, just south of the main lake, so visitors can eat their lunch and watch the ducks at the same time. Please don't confuse it with the area next to the start of the boardwalk, which is where we're planning a new education building.
A: Then there's the pond-dipping area, where school groups catch and study small water creatures. That's right behind the visitor centre, to the north of it, and to the left of the main lake as you look at the map.
A: And lastly, the volunteers' room, where you can leave your bags and make yourselves a hot drink. That's in the small building attached to the western side of the visitor centre, so on the map it's directly to the left of the centre. The code for the door is on the back of your welcome pack.
A: Right, let's go and collect some boots.`,
  [
    m3l2Mcq(
      'What was the site used for before it became a nature reserve?',
      ['farming', 'a quarry', 'a factory'],
      'b',
      "Audio: ko'pchilik bu yerni ferma deb o'ylaydi, lekin 40 yil davomida shag'al qazib olingan — «when the quarry closed in 1988».",
      1,
    ),
    m3l2Mcq(
      'On their first day, the volunteers will',
      ['work alongside an experienced volunteer.', 'attend a safety talk.', 'choose their main area of work.'],
      'a',
      "Audio: ish yo'nalishi bir oydan keyin tanlanadi, xavfsizlik kursi onlayn o'tilgan; birinchi kuni har biri tajribali ko'ngilli bilan juftlashadi.",
      2,
    ),
    m3l2Mcq(
      'Which task takes up most of the volunteers’ time?',
      ['guiding groups of visitors', 'removing plants from the lakes', 'recording numbers of birds'],
      'b',
      "Audio: qushlarni sanash va ekskursiyalar bor, lekin «most of your hours will go into cutting back reeds and pulling out invasive plants».",
      2,
    ),
    m3l2Mcq(
      'According to the speaker, the centre’s biggest problem at present is',
      ['a fall in visitor numbers.', 'a shortage of money.', 'flooding of some paths.'],
      'c',
      "Audio: tashrif rekord darajada, bu yil katta grant olingan; asosiy tashvish — suv: pastki yo'laklar bir necha hafta suv ostida qolgan.",
      2,
    ),
    m3l2Mcq(
      'What benefit do volunteers receive?',
      ['free parking', 'a discount in the café', 'free entry for family members'],
      'b',
      "Audio: avtoturargoh kengashniki, oila a'zolari to'laydi; ko'ngillilarga kafeda «twenty per cent off» chegirma beriladi.",
      1,
    ),
    m3l2Map('bird hide', 'c', "Audio: ko'lning sharqiy qirg'og'i bo'ylab uzoq burchakkacha — «at the very top right of the map». Yuqori qatorda ko'ldan o'ngda — C.", 2),
    m3l2Map('tool store', 'g', "Audio: avtoturargohdan kirib chapga buriling — «in the bottom left-hand corner of the site». Pastki chap katak — G.", 2),
    m3l2Map('picnic area', 'e', "Audio: «directly to the east of the visitor centre, just south of the main lake» — tashrif markazining o'ng tomonidagi katak E. F (boardwalk yonida) — yangi bino uchun joy, chalg'ituvchi.", 3),
    m3l2Map('pond-dipping area', 'b', "Audio: tashrif markazining shimolida, ko'lning chap tomonida — yuqori qatordagi B.", 2),
    m3l2Map('volunteers’ room', 'd', "Audio: tashrif markazining g'arbiy tomoniga ulangan bino — «directly to the left of the centre», ya'ni D.", 2),
  ],
);

// ───────────── Listening Part 3: oziq-ovqat isrofi loyihasi ─────────────

const m3l3Mcq = pick(TOPIC.mcq, 'Choose the correct letter, A, B or C.');
const m3l3Match = match(
  TOPIC.mcq,
  'What do the students decide to do with each of the following sources? Choose the correct letter, A–F.',
  [
    'use it as a main source',
    'use it only for background information',
    'check whether its figures are up to date',
    'leave it out of the project',
    'ask their tutor about it',
    'use the photographs in it',
  ],
);

const m3L3 = listening(
  3,
  8,
  `NARRATOR: Part 3. You will hear two students, Maya and Tom, discussing their research project on food waste in student accommodation. First, you have some time to look at the first set of questions.
A: So, Tom, shall we go through where we are with the project before we meet Dr Price on Friday?
B: Good idea. I think she'll want to know why we changed topic, for a start. She did suggest we look at student transport, didn't she?
A: She did, and that would have been fine. But honestly, the food waste idea came from what we saw in our own kitchen. Do you remember that week when we counted six loaves of bread in the bin?
B: How could I forget? And that's when we started wondering whether it was the same across all the halls. The only worry was that there's very little published research on student accommodation specifically. Most studies look at households or restaurants.
A: True, but that's also what makes it worth doing. Anyway, the survey. I was pleased with the response, weren't you?
B: Very. Two hundred and twelve replies, which is far more than we needed. And the software made the analysis really quick.
A: The one thing that went wrong was question four, the one about how much food people throw away each week. Quite a few people obviously misunderstood it. Some gave daily amounts and others gave monthly ones.
B: Yes, the wording just wasn't clear enough. We'll have to mention that as a limitation.
A: Definitely. So, what struck you most in the results?
B: Well, I expected bread to be the food thrown away most often, and it was, so no surprise there. And I knew fruit would be high on the list too.
A: For me, the thing I really didn't expect was how many people said they'd be happy to share leftover food with others if there was a simple way to do it. Over seventy per cent.
B: That surprised me as well. I'd assumed people would be worried about hygiene. And of course that's why we set up the sharing shelf in the common room.
A: Right. So how do we feel the shelf trial went? I know the hall manager asked whether it could be introduced in the other halls.
B: I think it's too early to say that. We only ran it for three weeks. Cost certainly wasn't an issue, though. It cost almost nothing.
A: No. But the main thing, and I think we both agree on this, is that hardly anyone knew it existed. Half the people I spoke to had walked past it every day without noticing it.
B: Exactly. If we run it again, it has to be properly advertised. Emails, posters, maybe a message in the residents' group chat.
A: So, what's next? I've already finished the poster, and I said I'd draft the introduction this weekend.
B: Then I'll get in touch with the catering manager. We still need to know how much food the canteen throws away, and she's the only person who can tell us.
NARRATOR: Before the conversation continues, you have some time to look at the next questions.
A: OK, let's sort out the sources, because our reference list is getting rather long. Let's start with the government report on household waste.
B: It's very thorough, but the figures are from 2015. A lot has changed since then, so before we quote them, we ought to see whether there's a more recent edition.
A: Agreed. What about the TV documentary we watched?
B: It was entertaining, but it was really designed to shock people. Some of the claims weren't supported by any evidence at all. I don't think we should include it.
A: No, I'd rather we didn't. Now, the journal article on student eating habits, the one from last year.
B: That's the most relevant thing we've found. It's recent, it's about students, and the methods are clearly explained. I think we should build our discussion around it.
A: Me too. Then there's the supermarket's website, with its tips for reducing waste.
B: It's useful for giving a general picture, but it's a company website, so we can't treat it as serious evidence. Let's use it just for background.
A: Fair enough. And finally, the university's own catering data, the spreadsheet the hall manager forwarded to us.
B: That's tricky. It's exactly the kind of information we need, but I'm not sure we're allowed to quote internal figures in a public presentation.
A: Neither am I. Let's raise it with Dr Price on Friday and see what she says.
B: Good. Then I think we're ready for the meeting.`,
  [
    m3l3Mcq(
      'Why did the students choose food waste as their topic?',
      ['Their tutor suggested it.', 'They had noticed the problem where they live.', 'A lot of research had already been published on it.'],
      'b',
      "Audio: o'qituvchi transport mavzusini taklif qilgan; g'oya «what we saw in our own kitchen» — oshxonadagi non isrofidan kelib chiqqan.",
      2,
    ),
    m3l3Mcq(
      'What problem did the students have with their survey?',
      ['Not enough students replied.', 'One of the questions was unclear.', 'The results took a long time to analyse.'],
      'b',
      "Audio: 212 javob olingan, tahlil tez bo'lgan; to'rtinchi savol noto'g'ri tushunilgan — «the wording just wasn't clear enough».",
      2,
    ),
    m3l3Mcq(
      'What did Maya find most surprising in the results?',
      ['the amount of fruit that was wasted', 'students’ willingness to share food', 'students’ concern about hygiene'],
      'b',
      "Audio: Maya «the thing I really didn't expect» deb oziq-ovqatni bo'lishishga tayyor talabalar ulushini (70% dan ortiq) aytadi; gigiyena — Tomning taxmini edi.",
      2,
    ),
    m3l3Mcq(
      'What do the students agree about the sharing shelf?',
      ['It should be introduced in other halls.', 'It needed to be better publicised.', 'It was too expensive to run.'],
      'b',
      "Audio: boshqa yotoqxonalarga yoyish haqida «too early to say», xarajat deyarli yo'q; ikkalasi rozi bo'lgan narsa — tokcha haqida hech kim bilmagan, uni reklama qilish kerak.",
      3,
    ),
    m3l3Mcq(
      'What will Tom do next?',
      ['contact the catering manager', 'design a poster', 'write the introduction'],
      'a',
      "Audio: plakat tayyor, kirishni Maya yozadi; Tom «I'll get in touch with the catering manager» deydi.",
      1,
    ),
    m3l3Match('the government report', 'c', "Audio: hisobot puxta, lekin raqamlar 2015-yilniki — «we ought to see whether there's a more recent edition», ya'ni raqamlar yangiligini tekshirish (C).", 3),
    m3l3Match('the TV documentary', 'd', "Audio: hujjatli film odamlarni hayratga solish uchun qilingan, da'volari dalilsiz — «I don't think we should include it» (D).", 2),
    m3l3Match('the journal article', 'a', "Audio: eng mos manba, yangi va talabalar haqida — «we should build our discussion around it», ya'ni asosiy manba (A).", 2),
    m3l3Match('the supermarket’s website', 'b', "Audio: kompaniya sayti jiddiy dalil emas — «Let's use it just for background» (B).", 2),
    m3l3Match('the university’s catering data', 'e', "Audio: ichki raqamlarni ochiq taqdimotda keltirish mumkinligi noaniq — «Let's raise it with Dr Price», ya'ni o'qituvchidan so'rash (E).", 3),
  ],
);

// ───────────── Listening Part 4: dengiz qunduzlari va kelp o'rmonlari ─────────────

const m3l4 = fill(TOPIC.lecture, `Complete the notes below.\n${W.l1}\n\n**Sea otters and kelp forests**`);

const m3L4 = listening(
  4,
  8,
  `NARRATOR: Part 4. You will hear a lecture about sea otters and the kelp forests of the North Pacific. First, you have some time to look at the notes.
A: Good afternoon, everyone. In today's lecture in our series on marine ecosystems, I'm going to talk about one of the most famous examples of how a single animal can shape an entire environment: the relationship between sea otters and kelp forests along the Pacific coast of North America.
A: Let's begin with kelp itself. Although kelp looks very much like a plant, and grows towards the light like one, biologists classify it as a type of algae. It grows in cold, nutrient-rich coastal waters, attached to rocks on the seabed, and some species can grow by half a metre in a single day, reaching the surface from depths of twenty metres or more. Where conditions are right, it forms dense underwater forests.
A: These forests are extraordinarily rich in life. Hundreds of species of fish, shellfish and other invertebrates live among the kelp, which provides them both with food and with shelter from predators and from rough seas. Seabirds and seals hunt along the edges of the forests, and even grey whales have been seen feeding in them.
A: Now to the otters. Sea otters once lived along the whole northern rim of the Pacific, from Japan to Mexico, perhaps several hundred thousand of them. But from the mid-eighteenth century onwards, they were hunted intensively. The reason was their fur, which is the densest of any animal, with up to a million hairs per square centimetre. It was extremely valuable, and by the early twentieth century only a few small groups of otters survived. International protection began in 1911, and since then numbers have slowly recovered in some areas, though not in all.
A: What makes otters so important ecologically? The answer lies in their diet. Otters eat a wide range of seabed animals, but one of their favourite foods is sea urchins, small spiny creatures that graze on kelp. When otters are present, urchin numbers stay low, and they tend to hide in cracks in the rocks, feeding on pieces of kelp that drift past. When otters disappear, the urchins multiply rapidly and move out into the open, eating through the base of the kelp. The result can be a bare, rocky seabed covered with urchins and almost nothing else. Marine biologists call these areas urchin barrens, and they can persist for decades.
A: This is why ecologists describe the sea otter as a keystone species. Like the central stone at the top of an arch, it holds the whole structure in place, even though otters themselves are not especially numerous.
A: So what happens when otters return? Several studies have now measured the benefits. The first concerns the climate. Kelp grows so quickly that it absorbs large amounts of carbon from the water, and some of this is stored for long periods when kelp is buried in deep sediments. Researchers have estimated that a healthy kelp forest can take up many times more carbon than an urchin barren of the same size.
A: A second benefit is coastal protection. Dense kelp reduces the force of waves before they reach the shore, which helps to limit erosion of beaches and cliffs during storms.
A: And a third benefit is economic. Kelp forests act as nurseries for many commercially important species, so where the forests recover, more young fish survive to adulthood, which in turn supports local fishing.
A: However, I don't want to give you the impression that the return of otters is welcomed by everyone. Otters have enormous appetites. An adult eats around a quarter of its own body weight every day, and as well as urchins, they eat crabs, which are a valuable catch in many coastal communities. In some places, fishermen have seen their catches fall sharply as otters have spread, and this has led to real tension.
A: So the challenge for the future is not simply to protect otters, but to find ways of sharing the benefits and costs of their return. In my view, that will depend above all on cooperation between conservation groups and fishing communities, for example in deciding which areas should be left to the otters and how losses might be compensated. Next week, we'll look at a similar conflict involving wolves and farmers on land.`,
  [
    m3l4('Kelp is classified as a type of ________ rather than a plant.', ['algae', 'alga'], "Audio: «biologists classify it as a type of algae» — kelp o'simlikka o'xshasa ham, suvo'tlar turiga kiradi.", 2),
    m3l4('Kelp forests provide food and ________ for many marine species.', 'shelter', "Audio: kelp baliq va boshqa jonzotlarga «both with food and with shelter from predators» beradi.", 1),
    m3l4('Sea otters were hunted for their ________ until the early twentieth century.', 'fur', "Audio: ovlanish sababi — «The reason was their fur», u eng zich va qimmatbaho mo'yna bo'lgan.", 1),
    m3l4('Otters eat sea ________, which feed on kelp.', ['urchins', 'urchin'], "Audio: otterlarning sevimli ozuqasi — «sea urchins, small spiny creatures that graze on kelp».", 1),
    m3l4('Without otters, bare areas called urchin ________ appear on the seabed.', 'barrens', "Audio: dengiz tubi tipratikanlar bilan qoplanib, yalang'och bo'lib qoladi — «Marine biologists call these areas urchin barrens».", 3),
    m3l4('Healthy kelp forests absorb large amounts of ________ from the water.', 'carbon', "Audio: kelp juda tez o'sgani uchun «it absorbs large amounts of carbon from the water».", 2),
    m3l4('Dense kelp reduces the force of ________ before they reach the coast.', 'waves', "Audio: «Dense kelp reduces the force of waves before they reach the shore» — qirg'oq eroziyasi kamayadi.", 2),
    m3l4('Where kelp recovers, more young ________ survive to become adults.', 'fish', "Audio: kelp o'rmonlari «nurseries» vazifasini bajaradi — «more young fish survive to adulthood».", 2),
    m3l4('Otters also eat ________, which are valuable to local fishermen.', 'crabs', "Audio: otterlar tipratikandan tashqari «they eat crabs, which are a valuable catch», shuning uchun baliqchilar norozi.", 2),
    m3l4('The lecturer believes the future depends on ________ between conservationists and fishing communities.', ['cooperation', 'co-operation'], "Audio: «that will depend above all on cooperation between conservation groups and fishing communities» (co-operation imlosi ham to'g'ri).", 3),
  ],
);

// ───────────── Reading Passage 1: shamol ushlagich minoralar ─────────────

const m3r1Diagram = fill(
  TOPIC.gap,
  `Label the diagram below.\n${W.r1}\n\n**Cross-section of a windcatcher with a basement pool**\n- Top of the tower: vertical (1) ________ that catch the breeze\n- Inside the tower: a shaft divided by thin walls into several (2) ________\n- Basement room: air passes over a small (3) ________ or fountain before entering the living areas`,
);
const m3r1Sent = fill(TOPIC.gap, `Complete the sentences below.\n${W.r2}`);

const m3R1 = reading(
  1,
  'Catching the Wind',
  `Long before the invention of electric air conditioning, people living in the hot, dry regions of the Middle East and Central Asia had developed effective ways of keeping their homes cool. Among the most striking is the windcatcher, a tall tower that rises above the roof of a building and is open to the breeze at the top. In the Iranian city of Yazd, sometimes described as the city of windcatchers, hundreds of these towers still stand above the old mud-brick houses, and similar structures can be found from Egypt to Pakistan. Known in Persian as the badgir, the windcatcher is thought to have been in use for at least two thousand years, although the oldest examples that survive today are considerably younger.

The basic principle is simple. Even on an apparently still day, the air a few metres above the rooftops is usually moving faster than the air at street level, where walls and narrow lanes slow it down. A windcatcher captures this moving air through vertical openings near the top of the tower and directs it down a shaft into the rooms below. As fresh air enters the house, warmer, stale air is pushed out through doors, windows and courtyards. In this way, a steady flow of air is maintained through the building, and this makes the occupants feel considerably cooler, even when the temperature of the air itself has not fallen at all.

Many windcatchers, however, do more than simply move air around. In a typical design, the shaft is divided internally by thin walls into several narrower channels. On whichever side faces the wind, air is forced down into the building; on the opposite side, where the pressure is lower, warm air is drawn up and out. The tower can therefore act as an exhaust as well as an intake. On days when there is no wind at all, the tower still works, though less effectively. The sun heats the brickwork at the top of the tower, which warms the air inside it; this warm air rises and escapes, drawing cooler air up from the lower floors to replace it. Engineers call this process the stack effect, and the same principle is used in the design of many modern chimneys.

The most sophisticated systems combine the windcatcher with water. In some houses, the air descending the shaft passes over a small pool or fountain in a basement room before entering the living areas. As some of the water evaporates, it absorbs heat from the air, and the temperature can fall by several degrees. Elsewhere, the windcatcher was connected to a qanat, an underground channel that carried water from distant mountain sources to towns and fields. Air drawn through the cool tunnel of the qanat and up into the house could be remarkably fresh, even in midsummer. In the past, some wealthy households used such cool rooms to store food, as well as ice that had been collected during the winter and kept in thick-walled ice houses.

Building a windcatcher required considerable skill. The towers were made of mud brick or fired brick, materials that absorb heat during the day and release it slowly at night. Wooden poles were set into the walls at regular intervals, both to strengthen the structure and to serve as a permanent scaffold for repairs, and on many towers in Yazd the ends of these poles can still be seen projecting from the brickwork. The height of a tower and the number of its openings depended on local conditions. In Yazd, where the wind can blow from several directions, many towers have openings on four or even eight sides. In places where the wind comes mainly from one direction, a single opening facing that wind was often considered sufficient. The tallest towers, such as the octagonal windcatcher in the Dowlat Abad garden in Yazd, rise more than thirty metres above the ground.

During the twentieth century, many windcatchers fell into disrepair. Electric air conditioners were becoming cheaper, and they did not require the regular maintenance that a brick tower needed. New apartment blocks were rarely designed with space for a tower, and some owners of older houses blocked the openings to keep out dust, insects and birds, which had always been the main practical drawbacks of the system. As a result, a technology that had served the region for centuries began to disappear from the skyline.

In recent years, however, rising energy costs and concern about climate change have revived interest in the idea. Architects in the Gulf states, Europe and elsewhere have experimented with modern windcatchers made of lightweight materials and fitted with adjustable vents, some of which open and close automatically in response to sensors. Studies of buildings such as schools and offices suggest that these systems can significantly reduce the energy needed for cooling, particularly when combined with good insulation and shading. They are not a solution everywhere. In hot, humid climates, cooling by evaporation is far less effective, since the air already contains a great deal of moisture. But in the dry regions where the windcatcher was born, an ancient idea may yet have a modern future.`,
  [
    tf('The oldest windcatchers still standing today are about two thousand years old.', 'false', "1-xatboshi: minoralar kamida 2000 yil ishlatilgan, lekin «the oldest examples that survive today are considerably younger» — saqlanib qolganlari ancha yosh.", 2),
    tf('Air above the rooftops usually moves faster than air at street level.', 'true', "2-xatboshi: tomlardan bir necha metr yuqoridagi havo «usually moving faster than the air at street level».", 1),
    tf('A windcatcher always lowers the temperature of the air in a house.', 'false', "2-xatboshi oxiri: odamlar salqinroq his qiladi, «even when the temperature of the air itself has not fallen at all» — harorat har doim tushmaydi.", 2),
    tf('A windcatcher with internal divisions can remove warm air from a building as well as let fresh air in.', 'true', "3-xatboshi: shamolga qaragan tomondan havo kiradi, qarama-qarshi tomondan iliq havo chiqadi — «an exhaust as well as an intake».", 2),
    tf('Ice houses were usually built next to the windcatchers of wealthy families.', 'not_given', "4-xatboshida muz qishda yig'ilib, qalin devorli muzxonalarda saqlangani aytilgan, lekin muzxonalar qayerda qurilgani haqida ma'lumot yo'q.", 3),
    tf('Most windcatchers in Yazd have openings facing in only one direction.', 'false', "5-xatboshi: Yazdda shamol turli tomondan esgani uchun «many towers have openings on four or even eight sides».", 2),
    m3r1Diagram('(1) ________', 'openings', "2-xatboshi: minora havoni «through vertical openings near the top of the tower» ushlaydi.", 2),
    m3r1Diagram('(2) ________', 'channels', "3-xatboshi: shaxta ichidan yupqa devorlar bilan «several narrower channels» ga bo'lingan.", 2),
    m3r1Diagram('(3) ________', 'pool', "4-xatboshi: pastga tushayotgan havo yerto'ladagi «small pool or fountain» ustidan o'tadi.", 1),
    m3r1Sent('When there is no wind, the tower depends on a process known as the ________.', 'stack effect', "3-xatboshi oxiri: shamolsiz kunda iliq havo ko'tarilib chiqadi — «Engineers call this process the stack effect».", 2),
    m3r1Sent('Air could also be cooled by drawing it through an underground water channel called a ________.', 'qanat', "4-xatboshi: minora ba'zan «a qanat, an underground channel» ga ulangan.", 2),
    m3r1Sent('Wooden poles in the walls also acted as a permanent ________ for repair work.', 'scaffold', "5-xatboshi: yog'och xodalar devorni mustahkamlagan va «to serve as a permanent scaffold for repairs».", 2),
    m3r1Sent('Cooling by evaporation does not work well in ________ climates.', ['humid', 'hot humid', 'hot, humid'], "Oxirgi xatboshi: «In hot, humid climates, cooling by evaporation is far less effective» — havoda namlik ko'p.", 3),
  ],
);

// ───────────── Reading Passage 2: uzunlikni aniqlash muammosi ─────────────

const M3_HEADINGS = [
  'Using the night sky as a clock',
  'A reward is offered',
  'The first accurate maps of the oceans',
  'A problem of time rather than distance',
  'Judges who were slow to be convinced',
  'Why pendulum clocks finally succeeded at sea',
  'The human and commercial cost of uncertainty',
  'A small device achieves what large ones could not',
  'A sailor’s invention is adopted by the navy',
];
const m3r2Head = match(TOPIC.head, 'Reading Passage 2 has seven paragraphs, A–G. Choose the correct heading for the paragraph from the list of headings below.', M3_HEADINGS);
const m3r2Info = match(TOPIC.head, 'Which paragraph, A–G, contains the following information? You may use any letter more than once.', [
  'Paragraph A',
  'Paragraph B',
  'Paragraph C',
  'Paragraph D',
  'Paragraph E',
  'Paragraph F',
  'Paragraph G',
]);
const m3r2Sum = fill(
  TOPIC.gap,
  `Complete the summary below.\n${W.r1}\n\n**John Harrison’s timekeepers**\nHarrison, who had originally trained as a (1) ________, taught himself to make clocks. After working for almost thirty years on three large sea clocks, he produced a much smaller watch. On a voyage to (2) ________, it lost only a few seconds. Even so, the authorities demanded further tests, and Harrison was finally rewarded by Parliament only after he had asked the (3) ________ for help.`,
);

const m3R2 = reading(
  2,
  'The Search for Longitude',
  `**A** For centuries, sailors could find their latitude, their position north or south of the equator, with reasonable confidence, by measuring the height of the sun at midday or of the Pole Star at night. Longitude, their position east or west, was a different matter entirely. Because the Earth turns through fifteen degrees every hour, longitude is in effect a question of time. If a navigator knows the local time on board, which can be found from the sun, and at the same moment knows the time at a home port whose longitude is known, the difference between the two gives the ship's position: every hour of difference equals fifteen degrees. The difficulty lay in knowing the home-port time far out at sea. The best clocks of the seventeenth century were controlled by pendulums, which were thrown into confusion by the rolling of a ship, while changes in temperature and humidity made their metal parts expand, contract and rust. Without a reliable clock, captains relied on dead reckoning, estimating their position from their speed, direction and the time that had passed, and errors of many miles were common.

**B** The consequences could be severe. In 1707, several British warships returning from the Mediterranean ran onto rocks off the Isles of Scilly, with the loss of more than a thousand lives; an error in estimating the fleet's position was widely blamed. Less dramatic, but costly in a different way, was the effect on trade. Because they could not be sure of their longitude, many captains sailed to the latitude of their destination and then followed it east or west until they reached land. Such routes were longer than necessary, and they were also predictable, which made merchant ships easy targets for pirates. On long voyages, the extra weeks at sea meant that more sailors died of scurvy and other diseases.

**C** Governments were well aware of the problem. Spain and the Netherlands had both offered rewards for a solution in earlier centuries, without success. In 1714, the British Parliament passed the Longitude Act, which promised up to twenty thousand pounds, an enormous fortune at the time, for a method that could determine longitude to within half a degree. Smaller sums were available for less accurate methods. A committee of scientists, naval officers and politicians, later known as the Board of Longitude, was established to judge the proposals, and it soon received many that were impractical or simply absurd.

**D** Most astronomers were convinced that the answer lay in the sky. The moon moves across the background of stars at a steady and predictable rate, so in principle it could serve as a clock visible from anywhere on Earth. A navigator who measured the angle between the moon and a particular star could compare it with tables showing when that angle would be observed at the home port, and so work out the home-port time. The method required precise instruments, accurate tables of the moon's movements and lengthy calculations, which could take an experienced officer as long as four hours. Nevertheless, after decades of observation, reliable tables were published from the 1760s onwards, and the so-called lunar distance method became a practical option.

**E** The alternative was to build a clock that could keep accurate time at sea, an idea many experts considered impossible. John Harrison, a carpenter from the north of England with no formal training in clockmaking, thought otherwise. From the 1730s onwards, he built a series of three large sea clocks, each heavier and more complicated than the last, and each designed to overcome the effects of motion and temperature. Yet his breakthrough came when he abandoned large clocks altogether. In 1759 he completed a watch only about thirteen centimetres across. On a trial voyage to Jamaica in 1761 and 1762, it lost only a few seconds, comfortably within the accuracy demanded by the Act.

**F** Recognition, however, was slow in coming. The Board, many of whose members were astronomers committed to the lunar method, suspected that the result might be due to luck. It demanded further trials, insisted that Harrison explain his design in detail and hand over his timekeepers, and arranged for copies to be made by other craftsmen. Harrison, by then in his seventies, became increasingly bitter, and eventually he appealed to King George III for support. In 1773, Parliament awarded him a substantial sum, although he never formally received the prize itself.

**G** The value of Harrison's work was soon clear. A copy of his watch accompanied Captain James Cook on his second voyage to the Pacific, and Cook praised it highly. At first, however, such marine chronometers were too expensive for most ships, and the lunar distance method remained in widespread use well into the nineteenth century. Only as manufacturing became cheaper did the chronometer become standard equipment. Today, satellites allow any ship to find its position to within a few metres, but the principle has not changed: satellite navigation works by comparing extremely precise time signals, sent from clocks in orbit, with the time at which they are received.`,
  [
    m3r2Head('Paragraph A', 'd', "A xatboshi: uzunlik «in effect a question of time» — masala masofa emas, vaqtni bilishda.", 2),
    m3r2Head('Paragraph B', 'g', "B xatboshi: 1707-yilgi halokat (inson qurbonlari) va savdo yo'llari uzayib, qaroqchilarga nishon bo'lishi — insoniy va tijoriy zarar.", 2),
    m3r2Head('Paragraph C', 'b', "C xatboshi: 1714-yilgi qonun yechim uchun 20 000 funt mukofot va'da qilgan.", 1),
    m3r2Head('Paragraph D', 'a', "D xatboshi: oy yulduzlar fonida bir tekis harakatlanadi, shuning uchun «it could serve as a clock» — osmon soat sifatida.", 2),
    m3r2Head('Paragraph E', 'h', "E xatboshi: katta soatlar o'rniga diametri 13 sm li kichik soat muvaffaqiyatga erishgan. «Pendulum clocks» sarlavhasi chalg'ituvchi: mayatnikli soatlar dengizda ishlamagan.", 3),
    m3r2Head('Paragraph F', 'e', "F xatboshi: Hay'at natijani omad deb gumon qilgan va yana sinovlar talab qilgan — sudyalar sekin ishonishgan.", 2),
    m3r2Info('a description of the conditions at sea that made ordinary clocks unreliable', 'a', "A xatboshi: kemaning chayqalishi mayatnikni buzgan, harorat va namlik metall qismlarni kengaytirib, zanglatgan.", 2),
    m3r2Info('a reference to one particular accident blamed on poor navigation', 'b', "B xatboshi: 1707-yilda Scilly orollari yaqinida harbiy kemalar qoyaga urilgan; sababi — joylashuvni noto'g'ri hisoblash.", 1),
    m3r2Info('a mention of how long one method of calculation could take', 'd', "D xatboshi: hisob-kitob tajribali ofitserga «as long as four hours» vaqt olishi mumkin edi.", 2),
    m3r2Info('a reference to a modern technology that relies on the same principle', 'g', "G xatboshi: sun'iy yo'ldosh navigatsiyasi ham aniq vaqt signallarini taqqoslash orqali ishlaydi.", 2),
    m3r2Sum('(1) ________', 'carpenter', "E xatboshi: Harrison — «a carpenter from the north of England with no formal training in clockmaking».", 1),
    m3r2Sum('(2) ________', 'Jamaica', "E xatboshi: sinov sayohati «to Jamaica in 1761 and 1762» bo'lgan.", 1),
    m3r2Sum('(3) ________', 'king', "F xatboshi: Harrison «appealed to King George III for support», shundan keyin 1773-yilda parlament pul bergan.", 2),
  ],
);

// ───────────── Reading Passage 3: generalistlar himoyasida ─────────────

const m3r3Mcq = pick(TOPIC.mcq, 'Choose the correct letter, A, B, C or D.');
const m3r3Sum = match(
  TOPIC.gap,
  `Complete the summary using the list of words below. Choose the correct letter, A–H.\n\nThe writer argues that people with broad experience are skilled at using (1) ________, applying ideas from one field to problems in another. Such people are often responsible for important (2) ________, yet they tend to be disadvantaged by hiring systems that focus mainly on (3) ________. The writer recommends that young people should be given more (4) ________ before they commit to a single path.`,
  ['analogies', 'discoveries', 'time', 'qualifications', 'salaries', 'rules', 'mistakes', 'competition'],
);

const m3R3 = reading(
  3,
  'In Defence of the Generalist',
  `Ask a child what they want to be when they grow up, and you will probably get an answer such as a doctor, a pilot or a footballer. Ask a teenager the same question today, and there is a good chance they will reply with something far more specific: a paediatric surgeon, an airline captain, a professional goalkeeper. From an early age, young people are encouraged to choose a path and to follow it with determination, and the earlier they start, the better their chances are supposed to be. I want to suggest that this belief, though understandable, is only half true, and that our enthusiasm for early specialisation is costing us more than we realise.

Let me begin with what is right about it. The division of knowledge into ever narrower fields has been one of the great achievements of the modern world. Nobody would want to be operated on by a surgeon who also dabbled in architecture and accountancy, and the extraordinary progress of medicine, engineering and science over the last two centuries owes a great deal to people who devoted their lives to mastering a single subject. In some activities, moreover, an early start really does seem to matter. Chess, classical music and certain sports have clear rules, fixed patterns and immediate feedback; in such stable environments, the thousands of hours of focused practice that specialists accumulate pay off handsomely.

The trouble is that most of life does not look like a chess board. In what some psychologists call wicked learning environments, the rules are unclear, the patterns change, and feedback is delayed or misleading. Economics, politics, business strategy and much of scientific research are all of this kind. Here, deep experience in one narrow area can become a trap, since experts tend to apply familiar solutions to problems that only resemble the ones they know. A well-known study that followed hundreds of political and economic experts over two decades found that their long-term forecasts were, on average, barely more accurate than chance. Interestingly, the experts who performed best were not those with the deepest knowledge of one area, but those who drew on ideas from many sources and were willing to change their minds.

People with broad experience have a particular advantage when it comes to thinking by analogy, that is, recognising that a problem in one field has the same underlying structure as a problem in another. History is full of examples. Ideas from biology have transformed computing; methods developed by physicists have reshaped finance; a technique borrowed from the printing industry made possible a major advance in laboratory science. Studies of eminent scientists have found that the most celebrated among them are considerably more likely than their colleagues to have serious interests outside their own discipline, whether in music, painting, writing or crafts. Breadth, in other words, is not a distraction from creative work but often a source of it.

If this is so, why are generalists so often undervalued? Part of the answer lies in the way we recruit. Employers, faced with hundreds of applications, look for qualifications and job titles that match the vacancy precisely, and a candidate whose career has wandered across several fields can appear unfocused or unreliable. Universities, too, tend to reward early commitment: a student who changes subjects may lose a year, and research funding favours those who publish steadily in a single area. The result is a system that discourages exactly the kind of exploration that, in the long run, produces many of our most original ideas.

A common response is that we can enjoy the benefits of breadth by bringing specialists together in teams. Interdisciplinary teams certainly have their place, and some of the most important projects of recent decades have depended on them. But they are not a complete answer. A team of narrow experts can easily fail to communicate, each member translating the problem into the language of their own field; what is often missing is someone with enough knowledge of several areas to see the connections between them.

None of this means that depth is unimportant, or that we should all become amateurs dabbling in everything. My argument is rather that the timing of specialisation matters. Young people who sample a variety of subjects and activities before settling on one are not wasting time; they are gathering the information they need to choose well, and often they end up in a field that suits them far better than the one they would have chosen at fourteen. Rather than asking teenagers to fix their futures as early as possible, we should allow them more time to explore, and we should value, rather than penalise, the winding paths that many of the most creative people have taken.`,
  [
    m3r3Mcq(
      'In the first paragraph, the writer contrasts children and teenagers in order to show that',
      ['teenagers are more ambitious than children.', 'young people are now expected to choose very specific careers.', 'children have more realistic ideas about work.', 'career advice in schools has improved.'],
      'b',
      "1-xatboshi: o'smirlar «something far more specific» deb javob beradi; yoshlarga erta va aniq yo'l tanlash tavsiya qilinadi.",
      2,
    ),
    m3r3Mcq(
      'According to the writer, early specialisation is most likely to succeed in activities that',
      ['require creativity and imagination.', 'involve working closely with other people.', 'have fixed rules and give quick feedback.', 'are new and constantly changing.'],
      'c',
      "2-xatboshi: shaxmat, musiqa, ba'zi sport turlarida «clear rules, fixed patterns and immediate feedback» bor — shunday barqaror muhitda erta ixtisoslashuv o'zini oqlaydi.",
      2,
    ),
    m3r3Mcq(
      'What does the writer say about the study of political and economic experts?',
      ['It showed that specialists made the most accurate forecasts.', 'It found that the best forecasters used a wide range of ideas.', 'It was too short to produce reliable results.', 'It proved that forecasting is impossible.'],
      'b',
      "3-xatboshi: eng yaxshi natija ko'rsatganlar chuqur bilimga ega bo'lganlar emas, balki «those who drew on ideas from many sources».",
      3,
    ),
    m3r3Mcq(
      'The writer mentions the interests of eminent scientists to support the view that',
      ['scientists need more free time.', 'artistic hobbies are more valuable than science.', 'broad interests can contribute to creative work.', 'most scientists have little interest in the arts.'],
      'c',
      "4-xatboshi oxiri: «Breadth ... is not a distraction from creative work but often a source of it».",
      2,
    ),
    m3r3Mcq(
      'What is the writer’s main purpose in the passage?',
      ['to argue that specialists are no longer needed', 'to describe how universities select students', 'to argue that specialisation should happen later', 'to compare different methods of forecasting'],
      'c',
      "Oxirgi xatboshi: «the timing of specialisation matters» — muallif chuqurlikni inkor etmaydi, lekin yoshlarga ko'proq izlanish vaqti berilishini taklif qiladi.",
      3,
    ),
    yn('The division of knowledge into narrow fields has brought great benefits to the modern world.', 'yes', "2-xatboshi: «one of the great achievements of the modern world» — muallif buni tan oladi.", 1),
    yn('Experts in unpredictable fields are often misled by problems that look familiar.', 'yes', "3-xatboshi: mutaxassislar «apply familiar solutions to problems that only resemble the ones they know».", 2),
    yn('Most employers now actively prefer to hire people with varied careers.', 'no', "5-xatboshi: ish beruvchilar vakansiyaga aniq mos malaka izlaydi va turli sohalarda ishlagan nomzod «unfocused or unreliable» ko'rinadi — fikr matnga zid.", 2),
    yn('Schools should require all students to study music until the age of eighteen.', 'not_given', "Muallif yoshlarga ko'proq izlanish vaqti berishni taklif qiladi, lekin maktabda musiqani majburiy qilish haqida hech narsa demaydi.", 3),
    yn('Teams of specialists can fully replace individuals with broad knowledge.', 'no', "6-xatboshi: jamoalar foydali, lekin «they are not a complete answer» — ko'p sohani biladigan odam yetishmaydi.", 2),
    m3r3Sum('(1) ________', 'a', "4-xatboshi: keng tajribali odamlar «thinking by analogy» da ustun — bir sohadagi g'oyani boshqasiga qo'llaydi (analogies).", 2),
    m3r3Sum('(2) ________', 'b', "4-xatboshi: biologiya, fizika va bosmaxonadan olingan g'oyalar katta yutuqlarga olib kelgan; eng mashhur olimlar ham keng qiziqishli — muhim kashfiyotlar (discoveries).", 3),
    m3r3Sum('(3) ________', 'd', "5-xatboshi: ish beruvchilar «look for qualifications and job titles that match the vacancy precisely».", 2),
    m3r3Sum('(4) ________', 'c', "Oxirgi xatboshi: «we should allow them more time to explore» — yoshlarga ko'proq vaqt (time) berish.", 2),
  ],
);

// ───────────── Writing va Speaking ─────────────

const writingSections = (task1: string, task1Tip: string, task2: string, task2Tip: string): SeedSection[] => [
  {
    title: 'Writing Task 1',
    minutes: 20,
    scoreKey: 'writing',
    skill: 'writing',
    stage: 3,
    questions: [
      writing(
        '1',
        `You should spend about 20 minutes on this task.\n\n${task1}\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.`,
        task1Tip,
      ),
    ],
  },
  {
    title: 'Writing Task 2',
    minutes: 40,
    scoreKey: 'writing',
    skill: 'writing',
    stage: 3,
    breakAfter: 10,
    questions: [
      writing(
        '2',
        `You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\n${task2}\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.`,
        task2Tip,
      ),
    ],
  },
];

const speakingSections = (part1: SeedQuestion[], part2: SeedQuestion, part3: SeedQuestion[]): SeedSection[] => [
  { title: 'Speaking Part 1', minutes: 5, scoreKey: 'speaking', skill: 'speaking', stage: 4, questions: part1 },
  { title: 'Speaking Part 2', minutes: 4, scoreKey: 'speaking', skill: 'speaking', stage: 4, questions: [part2] },
  { title: 'Speaking Part 3', minutes: 5, scoreKey: 'speaking', skill: 'speaking', stage: 4, questions: part3 },
];

const m3Writing = writingSections(
  `The bar chart below shows the percentage of workers who used four different ways of travelling to work in three cities in 2023 (data in the table).\n\n**How workers travelled to work, 2023 (% of workers)**\n\n| City | Car | Bus | Metro / train | Bicycle or on foot |\n|---|---|---|---|---|\n| Northport | 58 | 17 | 9 | 16 |\n| Eastbridge | 34 | 21 | 30 | 15 |\n| Southvale | 22 | 14 | 41 | 23 |`,
  "Overview: Northportda avtomobil ustun (58%), Southvaleda esa metro/poyezd (41%); Eastbridge — ikkalasi o'rtasida. Taqqoslash uchun shaharlar bo'yicha emas, transport turlari bo'yicha guruhlash qulay. " + T1_TIP,
  'Some people believe that museums and art galleries should be free for everyone to visit. Others think that visitors should pay an entrance fee.\n\nDiscuss both these views and give your own opinion.',
  "«Discuss both views» savolida ikkala nuqtai nazarga alohida xatboshi ajrating va o'z fikringizni kirishda ham, xulosada ham aniq ayting. " + T2_TIP,
);

const m3Speaking = speakingSections(
  [
    speak1("Let's talk about where you live. Do you live in a house or a flat?"),
    speak1('What do you like most about the place where you live?'),
    speak1('Would you like to move to a different home in the future? Why?'),
    speak1("Now let's talk about music. What kind of music do you enjoy listening to?"),
    speak1('Did you learn to play a musical instrument when you were a child?'),
  ],
  speak2('Describe a time when you had to wait a long time for something.', [
    'what you were waiting for',
    'why you had to wait',
    'how long you waited',
    'explain how you felt while you were waiting.',
  ]),
  [
    speak3('Why do some people find it harder than others to be patient?'),
    speak3('Do you think modern technology has made people less patient? Why or why not?'),
    speak3('In what situations is it especially important for people to wait their turn?'),
    speak3('Should patience be taught at school, or is this mainly the role of parents?'),
    speak3('How could businesses and public services reduce the time people spend waiting?'),
  ],
);

const mock3: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'mock',
  title: 'IELTS mock #3',
  minutes: 166,
  variant: 'academic',
  format: 'sequential',
  meta: { delivery: 'computer', stageTitles: STAGES },
  draft: true,
  sections: [m3L1, m3L2, m3L3, m3L4, m3R1, m3R2, m3R3, ...m3Writing, ...m3Speaking],
};

// ═════════════════════════════════════════════════════════════════════════════
// MOCK #4
// ═════════════════════════════════════════════════════════════════════════════

// ───────────── Listening Part 1: festivalga vaqtinchalik ishga yozilish ─────────────

const m4l1Form = fill(TOPIC.form, `Complete the form below.\n${W.l1n}\n\n**Greenfield Music Festival — Temporary Staff Registration**`);
const m4l1Table = fill(
  TOPIC.form,
  `Complete the table below.\n${W.l1n}\n\n**Training and first shift**\n\n| Session | Date | Place | Notes |\n|---|---|---|---|\n| Safety briefing | 2 July | in front of the main (1) ________ | bring photo ID |\n| Role training | (2) ________ July | the staff marquee | lasts about two hours |\n| First shift | 4 July | desk near the (3) ________ gate | starts at (4) ________ |`,
);

const m4L1 = listening(
  1,
  8,
  `NARRATOR: Part 1. You will hear a telephone conversation between a woman who wants to work at a music festival and a member of the festival staff. First, you have some time to look at the form.
A: Hello, Greenfield Festival staffing team, Liam speaking.
B: Oh, hi. I saw your advert for temporary staff for the summer festival, and I'd like to apply, if there are still places.
A: There are, yes. We're still recruiting for most roles. I can take your details over the phone now, if that's convenient.
B: That would be great.
A: OK, could I have your full name?
B: It's Sofia Harcourt.
A: Is that Sofia with an F?
B: Yes, S-O-F-I-A. And Harcourt is H-A-R-C-O-U-R-T.
A: H-A-R-C-O-U-R-T. Lovely. And how old are you, Sofia? We need to check because some roles have age limits.
B: I'm nineteen. I'll be twenty in August, but that's after the festival.
A: Nineteen, then. And what do you do at the moment? Are you working or studying?
B: I'm a student. I'm in my second year of a nursing degree.
A: A nursing student. That's useful to know, actually, because it means we might call on you if the first-aid team is short of people. Have you done any work with the public before?
B: Yes. For the last two summers I've worked in a bakery in my town, serving customers mostly, and sometimes helping with the baking early in the morning.
A: That's good experience. Now, which role are you most interested in? We need people for ticket checking, catering, the car parks and the information desk.
B: I'm not keen on the car parks, to be honest. I did think about catering, but I've had enough of food for a while. I'd really like to work on the information desk, if possible. I like helping people find their way around.
A: That's fine, there are still places on the information desk. And you'll need somewhere to stay during the festival. Most staff stay on the staff campsite, which is free. Have you got your own camping equipment?
B: I've got a sleeping bag, but I don't have a tent.
A: No problem, we can lend you a tent. I'll make a note of that. We ask you to bring everything else yourself.
B: Great, thank you.
NARRATOR: Before you hear the rest of the conversation, you have some time to look at the table.
A: Now, let me tell you about the training. Everyone has to attend a safety briefing on the second of July. That's held in front of the main stage, since it's the only place big enough for everybody, and you'll need to bring some photo ID, such as a passport or a driving licence.
B: In front of the main stage, the second of July. OK.
A: Then there's role training, which is specific to your job. For the information desk, that was going to be on the first, but we've had to change it, so it's now the day after the safety briefing, the third of July. It's in the staff marquee and it lasts about two hours.
B: So that's the third, in the staff marquee.
A: That's right. And then your first shift is on the fourth, the opening day of the festival. There are two information desks, one by the south gate and one by the north gate. The south gate is where most people arrive, so it's very busy, and we usually put experienced staff there. So for your first shift, you'll be at the north gate.
B: That sounds sensible. What time would I start?
A: The gates open to the public at nine, but we need staff in place well before that, so your shift starts at seven thirty. You'll finish at about four in the afternoon.
B: Seven thirty. That's early, but it's fine. I'll be on the campsite, after all.
A: Exactly. I'll email you a confirmation today with all these details, and a map of the site.
B: Thank you so much. I'm really looking forward to it.`,
  [
    m4l1Form('Name: Sofia ________', 'Harcourt', "Audio: familiya harflab aytiladi — H-A-R-C-O-U-R-T. Imlo aniq bo'lishi kerak.", 1),
    m4l1Form('Age: ________', ['19', 'nineteen'], "Audio: «I'm nineteen», avgustda 20 ga to'ladi, lekin bu festivaldan keyin — 20 chalg'ituvchi.", 1),
    m4l1Form('Current occupation: ________ student', 'nursing', "Audio: «I'm in my second year of a nursing degree» — hamshiralik talabasi.", 1),
    m4l1Form('Previous experience: worked in a ________ for two summers', 'bakery', "Audio: «For the last two summers I've worked in a bakery», asosan mijozlarga xizmat ko'rsatgan.", 2),
    m4l1Form('Preferred role: working on the ________ desk', 'information', "Audio: avtoturargoh va ovqatlanish rad etiladi — «I'd really like to work on the information desk».", 2),
    m4l1Form('Equipment to borrow from the festival: a ________', 'tent', "Audio: uxlash qopi bor, lekin chodiri yo'q — «we can lend you a tent».", 2),
    m4l1Table('(1) ________', 'stage', "Audio: xavfsizlik brifingi «in front of the main stage» o'tkaziladi — hammaga sig'adigan yagona joy.", 2),
    m4l1Table('(2) ________', ['3', '3rd', 'third'], "Audio: avval 1-iyulga belgilangan edi, lekin o'zgartirilgan — «the day after the safety briefing, the third of July».", 3),
    m4l1Table('(3) ________', 'north', "Audio: janubiy darvoza gavjum, u yerga tajribali xodimlar qo'yiladi; Sofiyaning birinchi smenasi «at the north gate».", 2),
    m4l1Table('(4) ________', ['7.30', '7:30', '7.30 am', '7:30 am', '7.30am', '7:30am'], "Audio: darvozalar soat 9 da ochiladi (chalg'ituvchi), lekin «your shift starts at seven thirty».", 2),
  ],
);

// ───────────── Listening Part 2: shahar muzeyi ─────────────

const M4_PLAN = `**Ground floor plan of Westbury Town Museum** (the main entrance is at the bottom of the plan)

| Area A | Area B | Area C |
|---|---|---|
| Area D | Central hall | Area E |
| Area F | Area G | Area H |
| Gift shop | Main entrance | Area I |`;
const m4l2Map = match(TOPIC.map, `Label the plan below. Choose the correct letter, A–I.\n\n${M4_PLAN}`, [
  'Area A',
  'Area B',
  'Area C',
  'Area D',
  'Area E',
  'Area F',
  'Area G',
  'Area H',
  'Area I',
]);
const m4l2Mcq = pick(TOPIC.mcq, 'Choose the correct letter, A, B or C.');

const m4L2 = listening(
  2,
  8,
  `NARRATOR: Part 2. You will hear a guide talking to a group of visitors at the start of a tour of a town museum that has recently reopened. First, you have some time to look at the plan.
A: Good morning, everyone, and welcome to Westbury Town Museum. My name's Graham, and I'm one of the volunteer guides here. As some of you may know, the museum has just reopened after two years of renovation work, and I think you'll find it's changed quite a lot. Before we start the tour, I'll give you a quick idea of where everything is on the ground floor, so please have a look at the plan in your leaflet. The main entrance, where we're standing now, is at the bottom of the plan, and the gift shop is just to our left.
A: If you need the lift, it's straight ahead of you as you come through the main entrance, before you reach the central hall. It goes up to the first floor, where you'll find the library and the education rooms.
A: The café is to the right of the main entrance, in the bottom right-hand corner of the building. It has a terrace overlooking the river, and I can personally recommend the cakes.
A: Now, the galleries. One of the most popular rooms is the toy gallery, with toys from the last two hundred years. You'll find it right at the back of the building on the left-hand side, in the far left corner. Children love it, and so, I have to say, do most adults.
A: The textile room, where you can see the famous Westbury lace, is directly to the right of the central hall, on the eastern side. Please don't confuse it with the room in the far right-hand corner at the back, which is the new maritime gallery. I'll tell you more about that in a moment.
A: And finally, temporary exhibitions are held in the room on the left-hand side of the central hall. At the moment there's an exhibition of photographs of the town in the nineteen sixties, which has been very popular. The room at the back in the middle, between the toy gallery and the maritime gallery, is our lecture theatre, which unfortunately is closed today for repairs.
NARRATOR: Now look at the next questions.
A: Let me tell you a little about the history of the building. Many visitors assume it was built as a school, perhaps because of the large clock above the entrance, and it was certainly used as a school for a few years after the Second World War. But it was originally built in 1882 as the town's fire station. If you look up when you go into the central hall, you can still see the hooks where the fire hoses were hung up to dry.
A: As I mentioned, the maritime gallery is completely new. The museum has always had a large collection of objects connected with the town's history as a port, and there's still a wonderful model of a nineteenth-century sailing ship, which used to be in the central hall. But what's really new is that many of the objects in this gallery can now be handled. Visitors are encouraged to pick up the old navigation instruments, try on sailors' clothing and so on, which is something that was never allowed before.
A: Entry to the museum is free, as it always has been, and that includes the temporary exhibition and the children's workshops in the school holidays. The only things we charge for are the guided tours, like this one, which help to pay for the upkeep of the collection. So thank you all for your contribution.
A: Finally, a couple of requests. You're very welcome to take photographs anywhere in the museum, as long as you don't use a flash. And there's no need to leave your bags in the cloakroom, as long as they're small. But the building is something of a maze now, and we have a lot to see in an hour, so I'd ask you to stay together as a group and not wander off on your own. Right, if you'd like to follow me to the central hall.`,
  [
    m4l2Map('lift', 'g', "Audio: lift «straight ahead of you as you come through the main entrance, before you reach the central hall» — kirish bilan markaziy zal orasidagi G.", 2),
    m4l2Map('café', 'i', "Audio: kafe «to the right of the main entrance, in the bottom right-hand corner» — pastki o'ng katak I.", 1),
    m4l2Map('toy gallery', 'a', "Audio: o'yinchoqlar galereyasi binoning orqasida, chap tomonda — «in the far left corner», ya'ni A.", 2),
    m4l2Map('textile room', 'e', "Audio: «directly to the right of the central hall, on the eastern side» — E. Orqadagi o'ng burchak (C) — dengiz galereyasi, chalg'ituvchi.", 2),
    m4l2Map('maritime gallery', 'c', "Audio: «the room in the far right-hand corner at the back, which is the new maritime gallery» — C.", 2),
    m4l2Map('temporary exhibition room', 'd', "Audio: vaqtinchalik ko'rgazmalar «in the room on the left-hand side of the central hall» — D. B esa ta'mirdagi ma'ruza zali.", 3),
    m4l2Mcq(
      'The museum building was originally',
      ['a school.', 'a fire station.', 'a clock factory.'],
      'b',
      "Audio: bino urushdan keyin bir necha yil maktab bo'lgan, lekin «originally built in 1882 as the town's fire station».",
      2,
    ),
    m4l2Mcq(
      'What is new about the maritime gallery?',
      ['It contains a model of a sailing ship.', 'Visitors can touch many of the objects.', 'It shows a film about the port.'],
      'b',
      "Audio: kema maketi avval ham bo'lgan; yangiligi — «many of the objects in this gallery can now be handled».",
      2,
    ),
    m4l2Mcq(
      'Visitors have to pay for',
      ['the temporary exhibition.', 'the children’s workshops.', 'the guided tours.'],
      'c',
      "Audio: kirish, vaqtinchalik ko'rgazma va bolalar mashg'ulotlari bepul; «The only things we charge for are the guided tours».",
      2,
    ),
    m4l2Mcq(
      'What does the guide ask the group to do?',
      ['stay together during the tour', 'leave their bags in the cloakroom', 'avoid taking photographs'],
      'a',
      "Audio: suratga olish (chiroqsiz) va kichik sumkalar mumkin; gid «stay together as a group and not wander off» deb so'raydi.",
      1,
    ),
  ],
);

// ───────────── Listening Part 3: qirg'oq eroziyasi bo'yicha dala hisoboti ─────────────

const m4l3Mcq = pick(TOPIC.mcq, 'Choose the correct letter, A, B or C.');
const m4l3Flow = fill(
  TOPIC.gap,
  `Complete the flow chart below.\n${W.l1}\n\n**Steps for completing the field report**\nUpload all the (1) ________ from the trip\n→ Compare the measurements with an old (2) ________ of the coastline\n→ Interview a local (3) ________ about changes to the land\n→ Send the draft to the council’s (4) ________ officer for comments\n→ Add a short (5) ________ of the recommendations at the start`,
);

const m4L3 = listening(
  3,
  8,
  `NARRATOR: Part 3. You will hear two geography students, Kate and Omar, talking to their tutor, Dr Lewis, about a report on a field trip to study coastal erosion. First, you have some time to look at the first set of questions.
C: Come in, both of you. So, how was the field trip to Hallsands? I gather the weather was kind to you.
A: It was lovely, actually, for the time of year. And the site was fascinating.
C: What made the biggest impression on you?
A: For me, it was how quickly the cliffs are disappearing. We'd read the figures, of course, but when the farmer we spoke to showed us where his field used to end, ten metres further out than it does now, that really brought it home.
B: I'd agree. I'd expected the sea wall to be in a much worse state, from the photos we'd seen, but it's been repaired. And we were surprised there were so few visitors, but that's probably just because it was a weekday.
C: And your beach profile measurements? I noticed that your two sets of figures are rather different.
B: Yes, we worried about that at first. We used exactly the same equipment and we've both checked the calculations. But then we realised that I took my measurements early in the morning, at low tide, whereas Kate did hers in the afternoon, when the tide was coming in.
C: That would certainly explain it. Make sure you say that in the report. Now, I've had a quick look at your draft. It's well organised, and the length is fine. My main concern is that you make several claims without any evidence to support them. For instance, you say that the new car park has increased erosion, but you don't give any data or sources for that.
A: That's fair. I think we were relying on what local people told us.
C: Which is interesting, but it isn't evidence on its own. What about the questionnaire you gave to residents? You've put all the results in the main text at the moment.
B: We were going to ask you about that. There's a lot of it, and some of it isn't very relevant.
C: I'd keep only the key findings in the main text and put the full results in an appendix. That way, nothing is lost, but the report is easier to read.
A: That makes sense. We'll do that.
C: And one more thing. You've read the government report on coastal management and a couple of textbooks, which is good. But there was an article published in a journal just last month on erosion along this exact stretch of coast. You really should read that before you finish.
B: We hadn't seen it. Could you send us the reference?
C: Of course.
NARRATOR: Before the conversation continues, you have some time to look at the flow chart.
C: Right, so what are your next steps?
A: Well, the first thing is to get all the photographs from the trip uploaded to the shared folder. Omar took most of them on his phone, and I've got some on the camera.
B: I'll do that tonight. Then we need to compare our measurements with what the coastline used to be like. The library has an old map of the area from the nineteen fifties, so we can see how far the cliffs have moved since then.
C: Good. Will you be speaking to anyone else?
A: Yes. The farmer we met said we could interview him properly about the changes to his land over the years. We'll record that and use some quotations.
C: Excellent. And once you have a full draft?
B: We thought we'd send it to the planning officer at the council. She was very helpful when we were preparing the trip, and she said she'd be happy to comment.
C: That's a good idea. She'll know about any new developments in the area. Anything else?
A: Just that the final version needs a short summary of our recommendations at the beginning, so that readers can see our main points straight away.
C: Exactly right. Well, it sounds as though you're in good shape. Let's meet again in two weeks.`,
  [
    m4l3Mcq(
      'What impressed Kate most about the site?',
      ['how fast the cliffs were being eroded', 'the poor condition of the sea wall', 'the small number of visitors'],
      'a',
      "Audio: Kate uchun eng ta'sirlisi — «how quickly the cliffs are disappearing»; dengiz devori ta'mirlangan, kam tashrif esa Omarning izohi.",
      1,
    ),
    m4l3Mcq(
      'Why were Kate’s and Omar’s measurements different?',
      ['They used different equipment.', 'They measured at different states of the tide.', 'One of them made mistakes in the calculations.'],
      'b',
      "Audio: uskunalar bir xil, hisob tekshirilgan; Omar ertalab past suvda (low tide), Kate tushdan keyin suv ko'tarilayotganda o'lchagan.",
      2,
    ),
    m4l3Mcq(
      'What does Dr Lewis say is the main weakness of the draft?',
      ['It is badly organised.', 'It is too long.', 'Some claims are not supported by evidence.'],
      'c',
      "Audio: tuzilishi va hajmi yaxshi; asosiy kamchilik — «you make several claims without any evidence to support them».",
      2,
    ),
    m4l3Mcq(
      'What do they decide to do with the questionnaire results?',
      ['put the full results in an appendix', 'remove them from the report', 'keep all of them in the main text'],
      'a',
      "Audio: asosiy matnda faqat muhim natijalar qoladi, «put the full results in an appendix» — talabalar rozi bo'ladi.",
      2,
    ),
    m4l3Mcq(
      'Dr Lewis recommends that the students read',
      ['a government report.', 'a textbook on coastal management.', 'a recent journal article.'],
      'c',
      "Audio: hukumat hisoboti va darsliklar o'qilgan; o'qituvchi o'tgan oy chiqqan jurnal maqolasini o'qishni tavsiya qiladi.",
      2,
    ),
    m4l3Flow('(1) ________', ['photographs', 'photos'], "Audio: birinchi qadam — «get all the photographs from the trip uploaded to the shared folder».", 1),
    m4l3Flow('(2) ________', 'map', "Audio: kutubxonada 1950-yillardagi «an old map of the area» bor, jarlik qancha surilganini shu bilan solishtirishadi.", 2),
    m4l3Flow('(3) ________', 'farmer', "Audio: ular uchrashgan fermer o'z yeridagi o'zgarishlar haqida intervyu berishga rozi bo'lgan.", 1),
    m4l3Flow('(4) ________', 'planning', "Audio: qoralama kengashdagi «planning officer» ga yuboriladi.", 2),
    m4l3Flow('(5) ________', 'summary', "Audio: yakuniy variant boshida «a short summary of our recommendations» bo'lishi kerak.", 2),
  ],
);

// ───────────── Listening Part 4: qanot / koriz yer osti suv kanallari ─────────────

const m4l4 = fill(TOPIC.lecture, `Complete the notes below.\n${W.l1}\n\n**Qanats: underground water channels**`);

const m4L4 = listening(
  4,
  8,
  `NARRATOR: Part 4. You will hear part of a lecture about traditional underground water channels known as qanats. First, you have some time to look at the notes.
A: Good morning. Today I'd like to look at one of the most remarkable engineering achievements of the ancient world, and one that is still in use in some places today: the qanat. In Central Asia and western China these channels are often called karez, and in North Africa they have other names again, but the principle is the same everywhere.
A: A qanat is essentially a gently sloping tunnel that brings groundwater from the foot of the mountains to villages and fields on the plain below, using nothing but gravity. The technology is generally thought to have been developed around three thousand years ago in what is now Iran, and from there it spread east along the trade routes to Afghanistan, Central Asia and China, and west to the Arabian Peninsula, North Africa and even Spain.
A: So how was a qanat built? The first step was to find water. Skilled diggers, whose knowledge was passed down through families, would look for signs of groundwater at the foot of the mountains, such as particular kinds of vegetation. There they would dig what is known as the mother well, sometimes more than a hundred metres deep, until they reached water.
A: From the village end, they would then begin digging a tunnel back towards the mother well. The crucial thing was the slope. If the tunnel was too steep, the water would flow too fast and wear away the floor and walls, causing them to collapse. If it was too gentle, the water wouldn't flow at all. So the tunnel was given a very slight slope, often only a few metres over a kilometre.
A: At intervals of perhaps twenty to fifty metres, the diggers also sank vertical shafts down to the tunnel. These had two purposes. They allowed fresh air to reach the workers, and they were used to remove the soil, which was hauled up in leather buckets and piled around the top of each shaft. That's why, from the air, a qanat looks like a long line of small craters across the desert.
A: The work was extremely dangerous. Tunnels could collapse, and the air underground could become poisonous. Diggers traditionally carried an oil lamp, and if the flame went out, they knew there wasn't enough oxygen and climbed out as quickly as they could.
A: Why go to all this trouble, rather than simply digging a canal on the surface? The main reason is that in a hot, dry climate, water in an open channel is quickly lost to evaporation. In an underground tunnel, it's protected from the sun and wind. A second advantage is that because the water moves by gravity alone, there's no need for pumps or any other source of power. A well-maintained qanat can deliver water continuously for centuries.
A: Qanats also shaped the social life of the communities that depended on them. Because water was so precious, it had to be shared fairly among the farmers. In many villages, each farmer was entitled to water for a certain length of time. Traditionally this was measured with a bowl that had a small hole in the bottom. The bowl was placed in a container of water, and when it filled and sank, one unit of time had passed. So water was divided according to time rather than volume.
A: Sadly, many qanats have been abandoned over the last century. Some fell into disrepair as people moved to the cities, but the main cause has been the spread of modern wells fitted with diesel pumps. These can extract enormous quantities of water, and as they lower the level of the groundwater, the qanats nearby simply dry up.
A: There are, however, encouraging signs. In several countries, communities have begun restoring old qanats, and some have become tourist attractions in their own right. In 2016, a group of Persian qanats was added to the World Heritage List by UNESCO, which has raised awareness of their value. And some researchers argue that, in an age of climate change, these low-energy systems have lessons for modern water management.`,
  [
    m4l4('The technology was probably first developed about 3,000 years ago in present-day ________.', 'Iran', "Audio: «developed around three thousand years ago in what is now Iran».", 1),
    m4l4('Diggers first dug a mother well at the foot of the ________.', 'mountains', "Audio: qazuvchilar suv belgilarini «at the foot of the mountains» izlab, o'sha yerda ona quduq qazishgan.", 2),
    m4l4('The tunnel needed a very slight ________ so that the water flowed gently.', 'slope', "Audio: «The crucial thing was the slope» — juda tik bo'lsa devorlar yemiriladi, juda yotiq bo'lsa suv oqmaydi.", 2),
    m4l4('Vertical shafts let air in and were used to remove ________.', 'soil', "Audio: shaxtalar havo kiritish va «to remove the soil» uchun ishlatilgan.", 2),
    m4l4('If a lamp went out, the diggers knew there was not enough ________.', 'oxygen', "Audio: «if the flame went out, they knew there wasn't enough oxygen».", 1),
    m4l4('An underground channel protects the water from ________.', 'evaporation', "Audio: ochiq kanalda suv tez bug'lanadi; tunnelda u quyosh va shamoldan himoyalangan — «lost to evaporation».", 2),
    m4l4('Because water moves by gravity, there is no need for ________.', ['pumps', 'pump'], "Audio: «there's no need for pumps or any other source of power».", 2),
    m4l4('Farmers received water according to ________, not volume.', 'time', "Audio: suv teshikli kosa bilan o'lchangan vaqt bo'yicha bo'lingan — «according to time rather than volume».", 3),
    m4l4('Many qanats dried up because of modern wells with ________ pumps.', 'diesel', "Audio: asosiy sabab — «modern wells fitted with diesel pumps», ular yer osti suvi sathini tushiradi.", 2),
    m4l4('In 2016 some Persian qanats were added to the World Heritage List by ________.', 'UNESCO', "Audio: «added to the World Heritage List by UNESCO» — bu ularning qadrini oshirgan.", 1),
  ],
);

// ───────────── Reading Passage 1: Arximed vinti ─────────────

const m4r1Notes = fill(TOPIC.gap, `Complete the notes below.\n${W.r2n}\n\n**Archimedes screws today**`);
const m4r1Diagram = fill(
  TOPIC.gap,
  `Label the diagram below.\n${W.r1}\n\n**A screw used to generate electricity (side view)**\n- Water enters at the upper end and pushes against the spiral (1) ________\n- The spiral is fixed around a central (2) ________\n- The whole screw turns inside an open (3) ________\n- At the top, a (4) ________ increases the speed of rotation before the generator`,
);

const m4R1 = reading(
  1,
  'An Ancient Machine with a Modern Future',
  `Among the oldest machines still in everyday use is a deceptively simple device for lifting water: the Archimedes screw. It is traditionally named after the Greek mathematician Archimedes of Syracuse, who lived in the third century BC and is said to have come across, or perhaps designed, such a machine during a visit to Egypt. Some historians, however, believe that a similar device was in use several centuries earlier to water the famous gardens of the Assyrian kings at Nineveh, in what is now northern Iraq, pointing to an inscription that appears to describe large bronze screws for raising water. The evidence is open to more than one interpretation, and the question of who first invented the screw is likely to remain unresolved.

The principle is easy to understand. A spiral blade is wound around a central shaft, rather like the thread of a screw, and the whole assembly is placed inside a tube or an open trough. The screw is set at an angle, usually between about twenty and forty degrees, with its lower end in water. As the shaft is turned, each turn of the blade scoops up a small pocket of water and carries it a little higher, and pocket by pocket the water rises until it spills out at the top. The water is not drawn up by suction but simply trapped and lifted. The steeper the angle, the higher the water can be raised, but the less water each turn of the screw can carry. Because there are no valves or narrow pipes, the device is remarkably tolerant of mud, sand and other material in the water.

In the ancient world, the screw was widely used for irrigation. In Egypt, it lifted water from the Nile and from irrigation canals onto neighbouring fields, and it was turned either by people working a handle or by animals walking in a circle. The Romans used screws on an impressive scale to drain their mines. In the mines of south-western Spain, archaeologists have found the remains of wooden screws arranged in a long series, each one lifting water a few metres and passing it on to the next. They were turned by workers who pressed with their feet on wooden slats fixed to the outside of the tube, a tiring task that was often given to slaves.

Many centuries later, the screw played an important role in the Netherlands, where much of the land lies below sea level. From the sixteenth century onwards, windmills were used to drive large screws that pumped water out of the low-lying areas known as polders and into drainage channels. Compared with the scoop wheels that had been used previously, the screws could raise water to a greater height, which allowed engineers to drain deeper areas than before. In time, wind power was replaced by steam engines and later by electric motors, but the screw itself remained in use.

Today, Archimedes screws are a familiar sight in sewage treatment plants, where they lift wastewater from one stage of the process to the next. Their great advantage in this setting is that rags, plastic and other solid waste can pass through them without causing a blockage, which is a constant problem with conventional pumps. They also turn slowly and need relatively little maintenance. Similar screws, enclosed in tubes, are used in industry to move materials such as grain, sand and plastic pellets.

In the last few decades, engineers have found a new use for the device by running it in reverse. Instead of using power to lift water, the screw is turned by water flowing down through it, and the rotating shaft is connected to a generator. Such screws are particularly suited to rivers where the difference in water level, which engineers call the head, is small, sometimes as little as one metre. Many old mill sites and weirs fall into this category, and in several European countries screws have been installed beside historic weirs to supply electricity to nearby homes. Because the screw turns slowly, typically at about thirty revolutions per minute, a gearbox is needed to increase the speed before the power reaches the generator.

One of the most attractive features of hydropower screws is their effect on wildlife. The fast-spinning blades of conventional turbines can injure or kill fish, but studies at a number of sites have found that most fish passing through a screw emerge unharmed, carried down in the same pockets of water that drive the machine. Some installations have even been fitted with cameras to monitor the fish that use them.

Nevertheless, the technology has its limitations. A single screw generates a relatively small amount of electricity, typically enough for somewhere between a few dozen and a few hundred homes, and the cost of each unit of power can be higher than that of large hydroelectric schemes. Some local residents have also objected to the appearance of the installations or to the noise they make. Supporters respond that the number of suitable small sites is very large, and that together they could make a useful contribution to the supply of clean energy. More than two thousand years after it first appeared, the screw may still have a part to play.`,
  [
    tf('Historians agree that Archimedes was the first person to invent the screw.', 'false', "1-xatboshi: ba'zi tarixchilar shunga o'xshash qurilma bir necha asr oldin Ninevada ishlatilgan deb hisoblaydi; ixtirochi masalasi hal bo'lmagan — demak, hamma rozi emas.", 2),
    tf('In ancient Egypt, some screws were turned by animals.', 'true', "3-xatboshi: Misrda vint «either by people working a handle or by animals walking in a circle» aylantirilgan.", 1),
    tf('The screws found in Roman mines in Spain were made of metal.', 'false', "3-xatboshi: arxeologlar «the remains of wooden screws» topgan — vintlar yog'ochdan bo'lgan.", 2),
    tf('Dutch screws could raise water higher than the devices used before them.', 'true', "4-xatboshi: oldingi g'ildiraklarga nisbatan vintlar «could raise water to a greater height».", 2),
    tf('Hydropower screws are cheaper to install than conventional turbines.', 'not_given', "Oxirgi xatboshida bir birlik energiya narxi yirik GESlardan qimmat bo'lishi mumkinligi aytilgan, lekin o'rnatish narxi oddiy turbinalar bilan taqqoslanmagan.", 3),
    m4r1Notes('Sewage plants: solid waste can pass through the screw without causing a ________', 'blockage', "5-xatboshi: latta va plastik «can pass through them without causing a blockage».", 2),
    m4r1Notes('Hydropower: suitable where the difference in water level, known as the ________, is small', 'head', "6-xatboshi: suv sathlari farqi — «which engineers call the head».", 3),
    m4r1Notes('Typical speed: about ________ revolutions per minute', ['30', 'thirty'], "6-xatboshi: vint sekin aylanadi — «typically at about thirty revolutions per minute».", 1),
    m4r1Notes('Wildlife: most fish pass through ________', 'unharmed', "7-xatboshi: tadqiqotlarga ko'ra ko'pchilik baliqlar «emerge unharmed».", 2),
    m4r1Diagram('(1) ________', 'blade', "2-xatboshi: «A spiral blade is wound around a central shaft» — suv spiral pichoqni itaradi.", 2),
    m4r1Diagram('(2) ________', 'shaft', "2-xatboshi: spiral pichoq markaziy o'q — «central shaft» atrofiga o'ralgan.", 1),
    m4r1Diagram('(3) ________', 'trough', "2-xatboshi: qurilma «inside a tube or an open trough» joylashtiriladi; diagrammada ochiq — trough.", 3),
    m4r1Diagram('(4) ________', 'gearbox', "6-xatboshi oxiri: vint sekin aylangani uchun «a gearbox is needed to increase the speed».", 2),
  ],
);

// ───────────── Reading Passage 2: hidlar tili ─────────────

const M4_HEADINGS = [
  'How animals use smell to communicate',
  'A community with a rich vocabulary of smell',
  'Describing a smell by naming its source',
  'Why a smell can bring back the past',
  'An old belief about human ability is challenged',
  'The commercial value of pleasant smells',
  'Separating the effects of lifestyle and inheritance',
  'What specialists actually learn',
  'A disagreement about experimental methods',
];
const m4r2Head = match(TOPIC.head, 'Reading Passage 2 has seven paragraphs, A–G. Choose the correct heading for the paragraph from the list of headings below.', M4_HEADINGS);
const m4r2Info = match(TOPIC.head, 'Which paragraph, A–G, contains the following information?', [
  'Paragraph A',
  'Paragraph B',
  'Paragraph C',
  'Paragraph D',
  'Paragraph E',
  'Paragraph F',
  'Paragraph G',
]);
const m4r2Sent = fill(TOPIC.gap, `Complete the sentences below.\n${W.r2}`);

const m4R2 = reading(
  2,
  'Lost for Words: The Language of Smell',
  `**A** Ask people to describe the colour of a ripe tomato and they will answer without hesitation: it is red. Ask them to describe its smell and the response is likely to be very different. Most will say that it smells like a tomato, or perhaps that it smells green, fresh or earthy, borrowing words from other senses. Speakers of English and most other European languages have very few words that refer to smells themselves; instead, they usually name the source of a smell, as in smoky, lemony or fishy. In laboratory tests, when people are asked to name everyday smells such as coffee, chocolate or soap without seeing the source, they typically identify only around half of them correctly, even though they are familiar with all of them.

**B** For a long time, this difficulty was explained by the supposed weakness of the human nose. In the nineteenth century, an influential French anatomist classified humans as non-smelling animals, arguing that the parts of the brain associated with smell were small in humans compared with those of dogs or rats. The idea was widely accepted and repeated in textbooks for more than a century. Recent research, however, has shown that humans are far better at detecting and distinguishing smells than was once believed. In some tests, people perform as well as dogs and rodents, and our ability to tell similar odours apart is considerable. The problem, it seems, lies not in our noses but in our language.

**C** Strong evidence for this view comes from studies of the Jahai, a group of hunter-gatherers living in the rainforests of the Malay Peninsula. The Jahai language has around a dozen words that describe smells in an abstract way, without referring to any particular source. One term, for example, is used for the smell of petrol, smoke, bat droppings and certain plants; another describes the smell of blood, raw fish and rotten meat. In experiments, Jahai speakers named smells as quickly and as consistently as they named colours, and with far greater agreement among themselves than English speakers managed when doing the same task.

**D** Was this ability the result of the Jahai's genes, or of their way of life? To find out, researchers compared two groups living in the same region and speaking closely related languages. One group were hunter-gatherers, while the other had long been settled farmers. The hunter-gatherers were considerably better at naming smells than the farmers, even though the two groups were very similar genetically. The researchers concluded that a way of life in which smell plays a central role, in finding food or in avoiding danger, encourages the development of a vocabulary for it, and that this vocabulary in turn makes smells easier to talk about.

**E** Something similar may happen with training. Wine tasters, perfumers and other professionals spend years learning to recognise and describe large numbers of smells. Interestingly, tests suggest that their noses are not necessarily more sensitive than anyone else's. What distinguishes them is their ability to name and remember smells, which they develop by building up a specialised vocabulary and practising regularly. In other words, they learn the kind of language that the Jahai acquire as part of everyday life.

**F** The difficulty of describing smells contrasts sharply with their power over us. A particular smell can bring back a memory from childhood with extraordinary vividness, often with a strong emotional charge. One reason may be the structure of the brain. Signals from the nose travel very directly to regions involved in emotion and memory, whereas information from the eyes and ears passes through several other stages first. This may explain why memories triggered by smells often feel older and more emotional than those triggered by pictures or words.

**G** The importance of smell has received new attention in recent years, partly because large numbers of people temporarily lost their sense of smell during viral infections. Many reported that food lost its pleasure, that they felt cut off from the world, and even that their mood suffered. Doctors now recommend smell training, in which patients sniff a set of strong odours twice a day, to help some people recover. Researchers are also investigating the finding that a declining sense of smell can be an early sign of certain diseases affecting the brain, which may one day allow them to be identified sooner.`,
  [
    m4r2Head('Paragraph A', 'c', "A xatboshi: evropaliklar hidni manbasi orqali nomlaydi — «they usually name the source of a smell» (smoky, lemony).", 2),
    m4r2Head('Paragraph B', 'e', "B xatboshi: XIX asrdagi «inson hidni yaxshi sezmaydi» degan qarash yangi tadqiqotlar bilan rad etilmoqda.", 2),
    m4r2Head('Paragraph C', 'b', "C xatboshi: Jahai tilida hidlarni mavhum ifodalovchi o'nga yaqin so'z bor.", 1),
    m4r2Head('Paragraph D', 'g', "D xatboshi: genetik jihatdan yaqin, lekin turmush tarzi har xil ikki guruh taqqoslangan — genlar va turmush tarzi ta'sirini ajratish.", 3),
    m4r2Head('Paragraph E', 'h', "E xatboshi: mutaxassislarning burni sezgirroq emas, ular hidni nomlash va eslab qolishni o'rganadi — «What distinguishes them...».", 2),
    m4r2Head('Paragraph F', 'd', "F xatboshi: hid bolalikdagi xotirani yorqin qaytaradi — miya tuzilishi bilan izohlanadi.", 2),
    m4r2Info('a reference to a medical treatment that involves smelling', 'g', "G xatboshi: shifokorlar «smell training» ni tavsiya qiladi — kuniga ikki marta kuchli hidlarni hidlash.", 2),
    m4r2Info('the proportion of familiar smells that people can usually name', 'a', "A xatboshi: odamlar kundalik hidlarning «only around half of them» ni to'g'ri nomlaydi.", 2),
    m4r2Info('an example of how one scientist influenced views for a long time', 'b', "B xatboshi: fransuz anatomi odamlarni «non-smelling animals» deb tasniflagan va bu g'oya bir asrdan ko'proq darsliklarda takrorlangan.", 3),
    m4r2Info('a comparison between naming smells and naming colours', 'c', "C xatboshi: Jahai so'zlashuvchilari hidlarni «as quickly and as consistently as they named colours» nomlagan.", 2),
    m4r2Sent('What makes professionals such as perfumers different is their ability to name and ________ smells.', 'remember', "E xatboshi: ularni ajratib turadigan narsa — «their ability to name and remember smells».", 2),
    m4r2Sent('Signals from the nose travel directly to areas of the brain involved in memory and ________.', 'emotion', "F xatboshi: burundan signal to'g'ridan-to'g'ri «regions involved in emotion and memory» ga boradi.", 2),
    m4r2Sent('A weakening sense of smell may be an early sign of some diseases of the ________.', 'brain', "G xatboshi: hid sezishning pasayishi «certain diseases affecting the brain» ning erta belgisi bo'lishi mumkin.", 2),
  ],
);

// ───────────── Reading Passage 3: hayvonot bog'lari ─────────────

const m4r3Mcq = pick(TOPIC.mcq, 'Choose the correct letter, A, B, C or D.');
const m4r3Sum = fill(
  TOPIC.gap,
  `Complete the summary below.\n${W.r2}\n\n**The writer’s proposals**\nThe writer believes that zoos should keep only species that (1) ________ in captivity, or species for which a zoo population is genuinely needed. Zoos should also give more attention to animals from their own (2) ________, and every zoo should spend a fixed percentage of its (3) ________ on protecting wild habitats. Finally, zoos should publish an independent (4) ________ of their conservation work each year.`,
);

const m4R3 = reading(
  3,
  'Do We Still Need Zoos?',
  `Few institutions arouse such mixed feelings as the zoo. For many families, a day at the zoo is one of the pleasures of childhood, an opportunity to see at close quarters animals that they would otherwise know only from screens. For critics, zoos are prisons in which intelligent, sensitive creatures are confined for human entertainment. Between these two positions lies a more difficult question, and one that I believe deserves a more careful answer than it usually receives: if zoos did not already exist, would we invent them today?

My own answer is that we would not invent the zoo in its traditional form, and that the traditional zoo can no longer be defended. The menagerie of the nineteenth century, with its rows of cages displaying as many different species as possible, was founded on the idea that animals were curiosities to be collected. Some modern zoos have moved a long way from that model, but many still attempt to keep a wide variety of large and popular animals, simply because visitors expect to see them. This, I would argue, is where the case for zoos is at its weakest.

The problem is that some species are far less suited to captivity than others. Research comparing animals in zoos with their wild relatives has found that species which travel long distances in the wild, such as polar bears and lions, tend to show more signs of stress in captivity, including repetitive pacing, and that their young are more likely to die in infancy. Elephants, which in the wild may walk many kilometres a day and live in large family groups, have often had shorter lives in zoos than in protected areas in Africa and Asia. No enclosure, however generous by zoo standards, can reproduce the space these animals need.

This does not mean that all large mammals should disappear from zoos. Many species, including a number of primates, deer and smaller carnivores, appear to thrive in well-designed environments, breed successfully and show few signs of stress. Rather than trying to display everything, zoos should concentrate on species like these, and on those for which a population in captivity is genuinely needed for conservation.

Here, the record of zoos is impressive. Several species that had disappeared, or almost disappeared, from the wild owe their survival to breeding programmes. The Arabian oryx, a desert antelope, was hunted to extinction in the wild by the early 1970s, but animals bred in zoos were later returned to protected areas in Oman, Saudi Arabia and elsewhere. Przewalski's horse, the last truly wild horse, survived only in captivity for several decades before being reintroduced to the grasslands of Mongolia. Without zoos, these animals would be known today only from photographs.

Zoos also claim to educate the public, and this is often presented as one of their main justifications. I am less convinced. It is certainly true that millions of people visit zoos every year, but the evidence that they leave with a better understanding of conservation is surprisingly weak. Studies have tended to rely on visitors' own reports of what they have learned, and the few that have tested knowledge before and after a visit have found only modest improvements, which may not last. Watching a tiger asleep behind glass is not, in itself, an education.

What, then, should the zoo of the future look like? First, as I have said, it should keep fewer species, choosing those that do well in captivity or that need its help. Second, it should pay far more attention to the wildlife of its own region. Many zoos devote enormous resources to animals from distant continents while ignoring endangered frogs, insects or birds that live within a few kilometres of their gates. Third, every zoo should be required to spend a fixed percentage of its income on protecting habitats in the wild, since breeding animals in captivity is pointless if there is nowhere for them to return to. Some zoos already do this, but many give very little.

Finally, zoos should be far more open about their work. At present, it is difficult for the public to judge whether a particular zoo is a genuine centre of conservation or simply an attraction with a conservation message attached. An independent assessment of each zoo's contribution, published every year, would allow visitors to make informed choices, and would encourage the best zoos to become better still.

Zoos, in short, are at a turning point. Those that are prepared to change may yet earn their place in the twenty-first century. Those that are not should, in my view, be allowed to close.`,
  [
    yn('Zoos in their traditional form can no longer be justified.', 'yes', "2-xatboshi: «the traditional zoo can no longer be defended» — muallif fikri aynan shu.", 1),
    yn('Animals that travel long distances in the wild tend to cope badly with life in a zoo.', 'yes', "3-xatboshi: uzoq masofani bosib o'tadigan turlar «tend to show more signs of stress in captivity».", 2),
    yn('Zoos should stop keeping all large mammals.', 'no', "4-xatboshi: «This does not mean that all large mammals should disappear from zoos» — ko'p turlar yaxshi moslashadi.", 2),
    yn('Some species would not exist today without zoo breeding programmes.', 'yes', "5-xatboshi: oryx va Prjevalskiy oti misolida — «Without zoos, these animals would be known today only from photographs».", 2),
    yn('Most visitors leave zoos with a much better understanding of conservation.', 'no', "6-xatboshi: muallif «less convinced», dalillar «surprisingly weak» va bilim faqat oz oshgan.", 2),
    yn('Most zoo visitors would be willing to pay more for their tickets to support conservation.', 'not_given', "Muallif zoolar daromadining bir qismini tabiatni muhofaza qilishga sarflashini taklif qiladi, lekin tashrifchilar ko'proq to'lashga tayyorligi haqida hech narsa demaydi.", 3),
    m4r3Mcq(
      'Why does the writer ask whether we would invent zoos today?',
      ['to suggest that zoos are a recent invention', 'to encourage a more thoughtful assessment of zoos', 'to show that most people dislike zoos', 'to introduce the history of the first zoos'],
      'b',
      "1-xatboshi: muallif bu savol «deserves a more careful answer than it usually receives» deydi — mulohazali baholashga chaqiradi.",
      3,
    ),
    m4r3Mcq(
      'According to the writer, why do many zoos still keep a wide range of large animals?',
      ['because the animals breed well in captivity', 'because visitors expect to see them', 'because they are endangered in the wild', 'because they are cheap to look after'],
      'b',
      "2-xatboshi: ko'p zoolar katta va mashhur hayvonlarni saqlaydi, «simply because visitors expect to see them».",
      2,
    ),
    m4r3Mcq(
      'What does the writer say about elephants?',
      ['They are among the species that do best in zoos.', 'They need more space than a zoo can provide.', 'They live longer in zoos than in the wild.', 'They have been successfully returned to the wild.'],
      'b',
      "3-xatboshi: fillar kuniga ko'p kilometr yuradi; «No enclosure ... can reproduce the space these animals need».",
      2,
    ),
    m4r3Mcq(
      'What criticism does the writer make of research into what zoo visitors learn?',
      ['It has been carried out only in a few countries.', 'It has mainly depended on what visitors say about themselves.', 'It has been paid for by the zoos themselves.', 'It has focused on children rather than adults.'],
      'b',
      "6-xatboshi: tadqiqotlar «have tended to rely on visitors' own reports of what they have learned».",
      3,
    ),
    m4r3Sum('(1) ________', ['do well', 'thrive'], "7-xatboshi: zoo «choosing those that do well in captivity» (4-xatboshida — thrive) turlarni saqlashi kerak.", 2),
    m4r3Sum('(2) ________', 'region', "7-xatboshi: «it should pay far more attention to the wildlife of its own region».", 2),
    m4r3Sum('(3) ________', 'income', "7-xatboshi: har bir zoo «a fixed percentage of its income» ni yovvoyi tabiatdagi yashash joylarini himoyalashga sarflashi kerak.", 2),
    m4r3Sum('(4) ________', 'assessment', "8-xatboshi: «An independent assessment of each zoo's contribution, published every year».", 2),
  ],
);

// ───────────── Writing va Speaking ─────────────

const m4Writing = writingSections(
  `The line graph below shows the average number of hours per week that teenagers in one country spent on four leisure activities between 2000 and 2020 (data in the table).\n\n**Average hours per week spent by teenagers on leisure activities**\n\n| Activity | 2000 | 2005 | 2010 | 2015 | 2020 |\n|---|---|---|---|---|---|\n| Watching television | 14 | 13 | 11 | 8 | 6 |\n| Online gaming | 2 | 4 | 7 | 10 | 12 |\n| Social media | 0 | 1 | 6 | 11 | 13 |\n| Sport and exercise | 6 | 6 | 5 | 5 | 4 |`,
  "Chiziqli grafikda vaqt bo'yicha tendensiya muhim: televizor keskin kamaygan (14 → 6), ijtimoiy tarmoqlar va onlayn o'yinlar tez o'sgan, sport deyarli o'zgarmagan. Kesishish nuqtalarini (masalan, 2015-yilda ijtimoiy tarmoqlar televizordan o'tib ketgan) albatta ko'rsating. " + T1_TIP,
  'In some countries, young people are encouraged to take a year off between finishing school and starting university, in order to work or travel.\n\nDo the advantages of this outweigh the disadvantages?',
  "«Advantages outweigh disadvantages» savolida ikkala tomonni yoriting va qaysi biri ustun ekanini aniq ayting; faqat afzalliklarni sanash Task Response balini pasaytiradi. " + T2_TIP,
);

const m4Speaking = speakingSections(
  [
    speak1("Let's talk about what you do. Do you work, or are you a student?"),
    speak1('What do you enjoy most about your studies or your job?'),
    speak1('Is there anything you would like to change about your daily routine?'),
    speak1("Now let's talk about parks. How often do you go to a park?"),
    speak1('What do people in your country usually do in parks?'),
  ],
  speak2('Describe a website or app that you find very useful.', [
    'what it is',
    'how you found out about it',
    'what you use it for',
    'explain why you find it so useful.',
  ]),
  [
    speak3('What kinds of apps are most popular with people of different ages in your country?'),
    speak3('Do you think people rely too much on their phones nowadays? Why or why not?'),
    speak3('How has the internet changed the way young people learn?'),
    speak3('Should children’s use of the internet be limited by their parents or by schools?'),
    speak3('What problems might the growing use of technology cause in the future?'),
  ],
);

const mock4: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'mock',
  title: 'IELTS mock #4',
  minutes: 166,
  variant: 'academic',
  format: 'sequential',
  meta: { delivery: 'computer', stageTitles: STAGES },
  draft: true,
  sections: [m4L1, m4L2, m4L3, m4L4, m4R1, m4R2, m4R3, ...m4Writing, ...m4Speaking],
};

const tests: SeedTest[] = [mock3, mock4];

export default tests;
