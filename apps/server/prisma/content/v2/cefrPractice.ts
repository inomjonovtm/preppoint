/** CEFR Multilevel — Writing va Speaking mashqlari (PrepPoint v2). Barcha topshiriqlar original. */
import type { SeedQuestion, SeedTest } from '../types';
import { CEFR_TOPICS } from '../../catalog';

const W = CEFR_TOPICS.writing; // [1.1, 1.2, 2]
const S = CEFR_TOPICS.speaking; // [1.1, 1.2, 2, 3]
type Lv = 1 | 2 | 3;
const LEVEL = { 1: 'B1', 2: 'B2', 3: 'C1' } as const;

// ───────────────────────────── Yordamchilar ─────────────────────────────

const W_TASKS = ['1.1', '1.2', '2'] as const;
const W_WORDS = { '1.1': [50, 50], '1.2': [120, 150], '2': [180, 200] } as const;
const W_MINUTES = { '1.1': 12, '1.2': 20, '2': 35 } as const;

/** Bitta Writing topshirig'i bilan mashq testi. */
function writingTest(taskIdx: 0 | 1 | 2, d: Lv, prompt: string, explanation: string): SeedTest {
  const task = W_TASKS[taskIdx];
  const [minWords, maxWords] = W_WORDS[task];
  return {
    exam: 'cefr',
    subject: 'ingliz-tili',
    kind: 'practice',
    title: `CEFR Writing Task ${task}: ${LEVEL[d]} mashq`,
    topic: W[taskIdx],
    minutes: W_MINUTES[task],
    sections: [
      {
        title: `Writing Task ${task}`,
        skill: 'writing',
        questions: [{ type: 'writing', prompt, options: { task, minWords, maxWords }, explanation, difficulty: d }],
      },
    ],
  };
}

type Extra = { images?: string[]; table?: { for: string[]; against: string[] } };
type Item = Omit<SeedQuestion, 'difficulty'>;

const sp = (part: string, prepSec: number, speakSec: number, prompt: string, explanation: string, extra: Extra = {}): Item => ({
  type: 'speaking',
  prompt,
  options: { part, prepSec, speakSec, ...extra },
  explanation,
});

const S_PARTS = ['1.1', '1.2', '2', '3'] as const;
const S_MINUTES = { '1.1': 3, '1.2': 3, '2': 6, '3': 6 } as const;
const S_TITLES = {
  '1.1': 'Speaking 1.1: shaxsiy savollar',
  '1.2': "Speaking 1.2: ikki rasm va fikr bildirish",
  '2': 'Speaking 2: rasm va uchta savol',
  '3': 'Speaking 3: FOR / AGAINST munozara',
} as const;

/** Speaking mashq testi: bitta bo'lim, savollarga daraja qo'yiladi. */
function speakingTest(partIdx: 0 | 1 | 2 | 3, d: Lv, items: Item[]): SeedTest {
  const part = S_PARTS[partIdx];
  return {
    exam: 'cefr',
    subject: 'ingliz-tili',
    kind: 'practice',
    title: `CEFR Speaking ${part}: ${LEVEL[d]} mashq`,
    topic: S[partIdx],
    minutes: S_MINUTES[part],
    sections: [{ title: S_TITLES[part], skill: 'speaking', questions: items.map((q) => ({ ...q, difficulty: d })) }],
  };
}

// Speaking — umumiy ko'rsatmalar
const P11 = (q: string) => `${q}\n\nYou have 30 seconds to answer.`;
const P12_Q4 = (pic1: string, pic2: string) =>
  `**Question 4.** Look at the two pictures. What do you see in these pictures? Compare them: what is similar and what is different?\n\nYou have 45 seconds to answer. There is no preparation time.\n\n**Rasm tavsifi (1-rasm):** ${pic1}\n\n**Rasm tavsifi (2-rasm):** ${pic2}`;
const P12_Q = (n: 5 | 6, q: string) => `**Question ${n}.** ${q}\n\nYou have 30 seconds to answer.`;
const P2 = (pic: string, qs: [string, string, string]) =>
  `Look at the picture and answer the three questions below. You do not need to describe the picture. You have one minute to prepare and two minutes to speak.\n\n**Rasm tavsifi:** ${pic}\n\n1. ${qs[0]}\n2. ${qs[1]}\n3. ${qs[2]}`;
const P3 = (statement: string) =>
  `**${statement}**\n\nTalk about both sides of the argument. You may use the points in the table. You have one minute to prepare and two minutes to speak.`;

const TIP_11 =
  "Har bir savolga 2–3 gap bilan javob bering: to'g'ridan-to'g'ri javob, sabab va kichik misol. 30 soniya tez tugaydi, shuning uchun savolni takrorlamang va yod olingan matndan qoching.";
const TIP_Q4 =
  "Avval har bir rasmni bir gap bilan tasvirlang, keyin o'xshashlik va farqni ayting: «Both pictures show...», «In the first picture..., whereas in the second...», «The main difference is that...». 45 soniyada ikkala rasmga teng vaqt ajrating.";
const TIP_Q56 =
  "Fikringizni darhol ayting, so'ng bitta sabab va misol keltiring: «I think...», «The main reason is that...», «For example...». Javob mavzudan chiqmasin.";
const TIP_P2 =
  "1 daqiqa tayyorgarlikda har bir savol uchun 2–3 kalit so'z yozing va 2 daqiqani taxminan uchga bo'ling. Uchala savolga ham javob bering: «Moving on to the second question...», «As for the last question...» kabi o'tish iboralari izchillikni ko'rsatadi.";
const TIP_P3 =
  "Har tomondan kamida ikkita fikrni tanlang va o'z so'zlaringiz bilan kengaytiring, jadvaldagi matnni o'qib bermang. Tuzilma: kirish, «On the one hand...», «On the other hand...», oxirida o'z pozitsiyangiz («Overall, I believe...»).";

// ───────────────────────────── Writing: umumiy vaziyatlar (1.1 va 1.2 bir xil kirish xati) ─────────────────────────────

const INPUT_B1 = `You are a member of a weekend English Speaking Club at your local youth centre. You have received this email from the club organiser.

**From:** Malika Rashidova, Club Organiser
**Subject:** Changes to the English Speaking Club

Dear members,

From next month, our club will meet on Sunday mornings instead of Saturday afternoons, because the hall is needed for a dance class. We are also planning a trip to a museum in Samarkand in May, but places on the bus are limited. Finally, we would like to hear your ideas: what new activities would you like to try at the club?

Best wishes,
Malika`;

const INPUT_B2 = `You are a student at a university in Tashkent. You have received this email from the university library.

**From:** Library Services Manager
**Subject:** Important changes to library services

Dear students,

Please note the following changes from 1 March. The library will close at 6 pm on weekdays instead of 9 pm, as we are reducing staff costs. Printing, which has always been free, will now cost 500 sum per page. In addition, the silent study room on the second floor will be closed for three months for renovation. We apologise for any inconvenience and welcome your feedback.

Library Services`;

const INPUT_C1 = `You live in a block of flats in your city. You have received this message from the residents' committee of your building.

**From:** Residents' Committee
**Subject:** Proposal for the courtyard

Dear residents,

The committee is proposing to replace the garden and children's playground in our courtyard with a car park for 40 vehicles, as many residents complain about the lack of parking. The work would be paid for by a one-off contribution of 600,000 sum per flat. Before the vote at the end of the month, we would welcome residents' views and any alternative suggestions.

Residents' Committee`;

const writing: SeedTest[] = [
  // Task 1.1 — norasmiy xat (~50 so'z)
  writingTest(
    0,
    1,
    `${INPUT_B1}

**Task 1.1.** Write an email to your friend, who is also a member of the club. Tell him or her about the changes and say whether you will go on the trip to Samarkand. Write about **50 words**.`,
    "Norasmiy xatda do'stona ohang (Hi Sardor!, Guess what?, See you soon!) va qisqartmalar (I'm, it's) o'rinli. Xatdagi uchala o'zgarishni qisqa eslatib, sayohat haqida aniq javob bering; ~50 so'zdan juda kam yozsangiz, ball pasayadi."
  ),
  writingTest(
    0,
    2,
    `${INPUT_B2}

**Task 1.1.** Write an email to your friend, who also studies at the university. Tell your friend about the changes and suggest what the two of you could do instead. Write about **50 words**.`,
    "Do'stingizga o'zgarishlar haqida qisqa xabar bering va kamida bitta aniq taklif kiriting (Why don't we..., How about studying at...?). Norasmiy ohangni saqlang, ammo grammatika va tinish belgilari baribir baholanadi."
  ),
  writingTest(
    0,
    3,
    `${INPUT_C1}

**Task 1.1.** Write an email to your friend, who lives in the same building. Tell your friend what you think about the proposal and how you are going to vote. Write about **50 words**.`,
    "Qisqa xatda ham fikringizni sabab bilan bering: «Honestly, I'm not convinced...», «The thing is...». C1 darajada qisqa matnda ham aniq va tabiiy ifoda, turli tuzilmalar (I'd rather..., What worries me is...) ko'rsatish yuqori ball beradi."
  ),

  // Task 1.2 — rasmiy xat (120–150 so'z)
  writingTest(
    1,
    1,
    `${INPUT_B1}

**Task 1.2.** Write an email to the club organiser. Say how you feel about the new meeting day, ask for more information about the trip to Samarkand and suggest one or two new activities for the club. Write **120–150 words**.`,
    "Rasmiy xat «Dear Ms Rashidova,» bilan boshlanib, «Yours sincerely,» bilan tugaydi; qisqartmalar (I'm, don't) ishlatilmaydi. Har bir bandga alohida xatboshi ajrating: yangi kun, sayohat haqida savollar (cost, departure time), yangi faoliyat taklifi. Foydali iboralar: «I am writing in response to...», «I would be grateful if you could...», «I would like to suggest...»."
  ),
  writingTest(
    1,
    2,
    `${INPUT_B2}

**Task 1.2.** Write an email to the library services manager. Explain how the changes will affect you and other students, and suggest how the library could reduce its costs without these changes. Write **120–150 words**.`,
    "Imtihonchi rasmiy registr, uchala bandning yoritilishi va xatboshilar orasidagi bog'lanishni baholaydi. Tuzilma: xat maqsadi, o'zgarishlarning ta'siri (kechki o'qish, chop etish narxi), aniq takliflar, muloyim xulosa. Iboralar: «I am writing to express my concern about...», «This would have a significant impact on...», «One possible solution would be to...»."
  ),
  writingTest(
    1,
    3,
    `${INPUT_C1}

**Task 1.2.** Write an email to the residents' committee. Give your opinion on the proposal, explain its possible consequences for the residents and suggest an alternative solution to the parking problem. Write **120–150 words**.`,
    "C1 darajada rasmiy, ammo ishonarli ohang kerak: fikrni yumshatib bildirish (I appreciate the committee's efforts; however...) va oqibatlarni dalil bilan ko'rsatish. Muqobil yechim aniq bo'lsin, masalan yaqin atrofdagi to'xtash joyini ijaraga olish. Iboralar: «While I understand the concerns about...», «It is worth considering...», «I would therefore urge the committee to...»."
  ),

  // Task 2 — onlayn post (180–200 so'z)
  writingTest(
    2,
    1,
    `You are writing a post for a popular student blog. The topic this week is:

*"Some young people prefer to spend their free time outdoors with friends, while others would rather stay at home and play games or watch films. Which is better for young people?"*

Write a blog post giving your opinion. Support your ideas with reasons and examples from your own experience. Write **180–200 words**.`,
    "Blog postida o'quvchiga murojaat (Have you ever wondered...?) va jonli ohang mumkin, lekin fikr aniq bo'lishi shart. Tuzilma: qiziqarli kirish va pozitsiya, 2 ta asosiy xatboshi (sabab + misol), xulosa yoki o'quvchiga savol. Iboralar: «In my opinion...», «For instance...», «That is why I believe...»."
  ),
  writingTest(
    2,
    2,
    `You are writing a post for an education forum. Members are discussing the following question:

*"Many universities now offer courses online. Should universities move most of their teaching online, or is studying in a classroom still more effective?"*

Write a forum post giving your opinion. Discuss the advantages and disadvantages and give examples. Write **180–200 words**.`,
    "Forum postida ikkala tomonni ko'rib chiqib, o'z pozitsiyangizni aniq bildiring; bu Task 2 ning asosiy talabi. Tuzilma: kirish va pozitsiya, afzalliklar, kamchiliklar, muvozanatli xulosa. Iboralar: «There is no doubt that...», «On the other hand,...», «Taking everything into account,...»."
  ),
  writingTest(
    2,
    3,
    `You have been asked to write an article for an online magazine for young people. The title of the article is:

*"Artificial intelligence in the classroom: a helpful tool or a threat to real learning?"*

Write an article giving your opinion. Consider the effects on students and teachers and support your view with examples. Write **180–200 words**.`,
    "Maqola uchun jalb qiluvchi sarlavha va kirish, keyin dalillar bilan rivojlangan fikr kerak; C1 ballari aniq pozitsiya, nozik lug'at (over-reliance, critical thinking, personalised feedback) va murakkab grammatika uchun beriladi. Tuzilma: kirish, foydalari, xavflari, o'z xulosangiz. Iboralar: «It could be argued that...», «What is often overlooked is...», «Ultimately, the key lies in...»."
  ),
];

// ───────────────────────────── Speaking 1.1: shaxsiy savollar ─────────────────────────────

const speaking11: SeedTest[] = [
  speakingTest(0, 1, [
    sp('1.1', 0, 30, P11('**Question 1.** Can you describe the place where you live?'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 2.** Who do you spend most of your free time with?'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 3.** What do you usually do at the weekend?'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 4.** What is your favourite dish, and who usually cooks it?'), TIP_11),
  ]),
  speakingTest(0, 2, [
    sp('1.1', 0, 30, P11('**Question 1.** Are you studying or working at the moment? Tell me about it.'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 2.** How do you usually use your phone during the day?'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 3.** Do you prefer studying alone or with other people? Why?'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 4.** What was the last new skill you learned, and how did you learn it?'), TIP_11),
  ]),
  speakingTest(0, 3, [
    sp('1.1', 0, 30, P11('**Question 1.** How has your neighbourhood changed in the last few years?'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 2.** Which family tradition matters most to you, and why?'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 3.** Is there a skill you would like to master in the future? Why that one?'), TIP_11),
    sp('1.1', 0, 30, P11('**Question 4.** How do you decide which news and information to trust?'), TIP_11),
  ]),
];

// ───────────────────────────── Speaking 1.2: ikki rasm + ikki fikr savoli ─────────────────────────────

const speaking12: SeedTest[] = [
  speakingTest(1, 1, [
    sp(
      '1.2',
      0,
      45,
      P12_Q4(
        `A crowded city bus in the morning rush hour. Most passengers are standing and holding on to the rails, and a young woman is reading something on her phone. Through the window you can see heavy traffic and tall buildings. Everyone looks tired and in a hurry.`,
        `A young man riding a bicycle along a quiet country road on a sunny day. There are green fields and apricot trees on both sides, and mountains in the distance. He is wearing a small backpack and smiling. There are no cars around him at all.`
      ),
      TIP_Q4,
      { images: [] }
    ),
    sp('1.2', 0, 30, P12_Q(5, 'Which way of travelling do you prefer in your daily life, and why?'), TIP_Q56),
    sp('1.2', 0, 30, P12_Q(6, 'What could be done to make public transport in your town more comfortable?'), TIP_Q56),
  ]),
  speakingTest(1, 2, [
    sp(
      '1.2',
      0,
      45,
      P12_Q4(
        `A busy open-air market. Stalls are piled high with melons, pomegranates, spices and bread, and a seller is weighing tomatoes for an older woman. People are talking, bargaining and carrying full bags. The scene is noisy, colourful and full of life.`,
        `A young woman sitting on a sofa at home with a laptop on her knees. Several cardboard parcels are stacked by the door, and she is scrolling through a shopping website. The room is quiet and tidy, and a cup of tea is on the table next to her.`
      ),
      TIP_Q4,
      { images: [] }
    ),
    sp('1.2', 0, 30, P12_Q(5, 'Why do so many people now prefer to shop online?'), TIP_Q56),
    sp('1.2', 0, 30, P12_Q(6, 'Do you think traditional markets will disappear in the future? Why or why not?'), TIP_Q56),
  ]),
  speakingTest(1, 3, [
    sp(
      '1.2',
      0,
      45,
      P12_Q4(
        `A large open-plan office with rows of desks and bright lights. About twenty people in smart clothes are working on computers, and a small group is having a meeting around a whiteboard in the corner. It looks efficient and energetic, but rather noisy.`,
        `A man working on a laptop at his kitchen table at home. A small child is drawing next to him, and a video call with several colleagues is open on the screen. There is a cup of coffee and a pile of papers beside the laptop. He looks relaxed but slightly distracted.`
      ),
      TIP_Q4,
      { images: [] }
    ),
    sp('1.2', 0, 30, P12_Q(5, 'How has technology changed the way people work in your country?'), TIP_Q56),
    sp('1.2', 0, 30, P12_Q(6, 'Should employers allow their staff to choose where they work? Why?'), TIP_Q56),
  ]),
];

// ───────────────────────────── Speaking 2: rasm va uchta savol ─────────────────────────────

const speaking2: SeedTest[] = [
  speakingTest(2, 1, [
    sp(
      '2',
      60,
      120,
      P2(
        `A teenage girl is sitting on a sofa next to her grandmother, showing her how to make a video call on a smartphone. The grandmother is holding the phone carefully and laughing. A plate of fruit and a teapot are on the low table in front of them.`,
        ['Tell me about a time when someone taught you something important.', 'What can young people teach older people?', 'Is it easier to learn something from a family member or from a teacher? Why?']
      ),
      TIP_P2,
      { images: [] }
    ),
    sp(
      '2',
      60,
      120,
      P2(
        `A group of friends are cooking plov in a large black pot over an open fire in a garden. One person is stirring the rice with a big spoon, while the others are cutting carrots and laughing. Behind them there is a long table ready for a meal.`,
        ['Describe a meal you have cooked or prepared with other people.', 'Why do people enjoy eating together?', 'Do you think young people today cook less than in the past? Why?']
      ),
      TIP_P2,
      { images: [] }
    ),
  ]),
  speakingTest(2, 2, [
    sp(
      '2',
      60,
      120,
      P2(
        `A group of young volunteers in bright vests are collecting rubbish along a riverbank. Some are filling large bags with plastic bottles, and one is writing on a clipboard. The water is calm, and there are trees and a footbridge in the background.`,
        ['Have you ever taken part in volunteer work? Describe the experience.', 'Why do some people volunteer, while others never do?', 'Should schools require students to do volunteer work? Why or why not?']
      ),
      TIP_P2,
      { images: [] }
    ),
    sp(
      '2',
      60,
      120,
      P2(
        `A student is sitting at a desk late at night surrounded by open textbooks and sticky notes. A desk lamp is the only light in the room, and a clock on the wall shows almost two in the morning. She is rubbing her eyes and looks exhausted.`,
        ['Tell me about a time when you felt stressed before an exam or an important event.', 'What are the main causes of stress for students today?', 'Who is more responsible for reducing exam pressure: schools, parents or students themselves?']
      ),
      TIP_P2,
      { images: [] }
    ),
  ]),
  speakingTest(2, 3, [
    sp(
      '2',
      60,
      120,
      P2(
        `Workers on scaffolding are restoring the blue tiles on the dome of an old madrasa. In the square below, a large group of tourists is taking photographs, and a guide is pointing upwards. Souvenir stalls line the edge of the square.`,
        ['Describe a historical place you have visited and the impression it made on you.', 'To what extent does mass tourism protect or damage historical sites?', 'Who should pay for the protection of cultural heritage: governments, tourists or international organisations?']
      ),
      TIP_P2,
      { images: [] }
    ),
    sp(
      '2',
      60,
      120,
      P2(
        `A metro carriage during the evening rush hour. Almost every passenger is looking down at a phone screen, some wearing headphones. Only one elderly man is reading a paper book, and a small child is staring out of the window at the dark tunnel.`,
        ['Describe how digital devices affect your own ability to concentrate.', 'Why do you think people find it so hard to put their phones down?', 'Should governments or technology companies do more to limit screen time? Explain your view.']
      ),
      TIP_P2,
      { images: [] }
    ),
  ]),
];

// ───────────────────────────── Speaking 3: FOR / AGAINST munozara ─────────────────────────────

const speaking3: SeedTest[] = [
  speakingTest(3, 1, [
    sp('3', 60, 120, P3('Students should wear a school uniform.'), TIP_P3, {
      table: {
        for: ['Everyone looks equal, so there is less pressure about fashion', 'It saves time when getting ready in the morning', 'It helps students feel part of the school'],
        against: ['Students cannot show their personality', 'Uniforms can be expensive for some families', 'They are often uncomfortable in hot weather'],
      },
    }),
    sp('3', 60, 120, P3('Children should have their own mobile phone from an early age.'), TIP_P3, {
      table: {
        for: ['Parents can contact their children at any time', 'Children learn useful digital skills early', 'Phones can be used for learning apps and homework'],
        against: ['Children may spend too much time on screens', 'They can see content that is not suitable for them', 'Phones can distract them from lessons and sleep'],
      },
    }),
  ]),
  speakingTest(3, 2, [
    sp('3', 60, 120, P3('Working from home is better than working in an office.'), TIP_P3, {
      table: {
        for: ['Employees save time and money on travel', 'People can organise their working day more flexibly', 'Companies spend less on office space'],
        against: ['It is harder to build relationships with colleagues', 'The line between work and home life disappears', 'Young employees learn less without experienced staff around them'],
      },
    }),
    sp('3', 60, 120, P3('Tourism brings more benefits than problems to a city.'), TIP_P3, {
      table: {
        for: ['It creates jobs in hotels, restaurants and transport', 'It encourages the protection of historical sites', 'Local people meet visitors from different cultures'],
        against: ['Prices for housing and food can rise for local people', 'Popular areas become overcrowded and polluted', 'Traditional culture may be turned into a show for tourists'],
      },
    }),
  ]),
  speakingTest(3, 3, [
    sp('3', 60, 120, P3('Private cars should be banned from city centres.'), TIP_P3, {
      table: {
        for: ['Air quality and public health would improve significantly', 'Streets could be redesigned for pedestrians, cyclists and green spaces', 'It would push investment into better public transport'],
        against: ['Elderly and disabled people would find it harder to travel', 'Small businesses in the centre could lose customers', 'Traffic might simply move to the surrounding districts'],
      },
    }),
    sp('3', 60, 120, P3("Artificial intelligence should be used to mark students' exams."), TIP_P3, {
      table: {
        for: ['Marking would be faster and results available almost immediately', 'Every paper would be judged by the same standard, without human bias', 'Teachers would have more time for actual teaching'],
        against: ['AI may fail to recognise original or creative answers', 'Mistakes in the system could affect thousands of students at once', 'Students lose the personal feedback that a teacher provides'],
      },
    }),
  ]),
];

const tests: SeedTest[] = [...writing, ...speaking11, ...speaking12, ...speaking2, ...speaking3];

export default tests;
