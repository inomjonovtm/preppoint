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

// @@MOCK3_READING@@
