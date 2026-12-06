/**
 * PrepPoint (Marra) — IELTS Academic mashqlar banki: Reading (har mavzu × 3 qiyinlik), Listening (har mavzu, qoralama),
 * Writing (3 ta Task 1, 3 ta Task 2), Speaking (6 to'plam). Barcha matnlar, transkriptlar va savollar PrepPoint uchun
 * yozilgan original material; rasmiy IELTS / Cambridge materiallaridan ko'chirilmagan.
 *
 * Listening mashqlarida audio yo'q — admin `transcript` dan TTS bilan yasaydi, shuning uchun ular `draft: true`.
 * Moslash va xarita topshiriqlari IELTS kabi har band alohida savol (umumiy harfli ro'yxatdan `single`).
 */
import type { SeedQuestion, SeedTest } from '../types';

type Lvl = 1 | 2 | 3;
type Letter = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j';

const R = {
  tfng: 'True / False / Not Given',
  ynng: 'Yes / No / Not Given',
  head: 'Sarlavhalarni moslash',
  gap: "Gap va xulosa to'ldirish",
  mcq: 'Variantli savollar',
} as const;
const L = {
  form: "Forma va jadval to'ldirish",
  mcq: 'Variantli savollar',
  map: 'Xarita va diagramma',
  lecture: "Ma'ruza: gap to'ldirish",
} as const;
const LEVEL: Record<Lvl, string> = { 1: 'oson', 2: "o'rta", 3: 'qiyin' };
const READ_MIN: Record<Lvl, number> = { 1: 15, 2: 18, 3: 20 };

const W = {
  l1n: 'Write ONE WORD AND/OR A NUMBER for each answer.',
  l1: 'Write ONE WORD ONLY for each answer.',
  l2: 'Write NO MORE THAN TWO WORDS for each answer.',
  r1: 'Choose ONE WORD ONLY from the passage for each answer.',
  r2: 'Choose NO MORE THAN TWO WORDS from the passage for each answer.',
  r2n: 'Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.',
  r3: 'Choose NO MORE THAN THREE WORDS from the passage for each answer.',
} as const;

/** Savol yasovchilar: `d` — qiyinlik (testning darajasi), mavzu — test mavzusi yoki berilgani. */
const kit = (d: Lvl) => ({
  tf: (prompt: string, correct: 'true' | 'false' | 'not_given', explanation: string): SeedQuestion => ({ type: 'tfng', prompt, correct, explanation, topic: R.tfng, difficulty: d }),
  yn: (prompt: string, correct: 'yes' | 'no' | 'not_given', explanation: string): SeedQuestion => ({ type: 'ynng', prompt, correct, explanation, topic: R.ynng, difficulty: d }),
  fill:
    (topic: string, head: string) =>
    (line: string, correct: string | string[], explanation: string): SeedQuestion => ({ type: 'short', prompt: `${head}\n\n${line}`, correct, explanation, topic, difficulty: d }),
  pick:
    (topic: string, head: string) =>
    (stem: string, options: string[], correct: Letter, explanation: string): SeedQuestion => ({
      type: 'single',
      prompt: head ? `${head}\n\n${stem}` : stem,
      options,
      correct,
      explanation,
      topic,
      difficulty: d,
    }),
  match:
    (topic: string, head: string, options: string[]) =>
    (stem: string, correct: Letter, explanation: string): SeedQuestion => ({ type: 'single', prompt: `${head}\n\n${stem}`, options, correct, explanation, topic, difficulty: d }),
});

const paragraphs = (n: number) => Array.from({ length: n }, (_, i) => `Paragraph ${String.fromCharCode(65 + i)}`);

const readingTest = (topic: string, d: Lvl, title: string, body: string, questions: SeedQuestion[]): SeedTest => ({
  exam: 'ielts',
  subject: 'reading',
  kind: 'practice',
  variant: 'academic',
  title: `${topic} · ${LEVEL[d]}: ${title}`,
  topic,
  minutes: READ_MIN[d],
  sections: [{ title: 'Reading', scoreKey: 'reading', skill: 'reading', passage: { title, body }, questions }],
});

// ═════════════════════════════════════════════════════════════════════════════
// READING · True / False / Not Given
// ═════════════════════════════════════════════════════════════════════════════

const tfng1 = (() => {
  const { tf } = kit(1);
  return readingTest(
    R.tfng,
    1,
    'The Story of the Pencil',
    `The pencil is such an ordinary object that few people stop to think about it. Yet it has a surprisingly long and interesting history. One of the first surprises is that, despite the common name "lead pencil", pencils have never contained any lead at all. Their dark core is made from graphite, a soft form of carbon, which is usually mixed with clay.

In the middle of the sixteenth century, a large deposit of unusually pure graphite was discovered at Borrowdale, in the north of England. Local shepherds soon found it useful for marking their sheep. Because the new material looked rather like lead and left a dark grey line, people called it black lead, and this mistaken name has survived to the present day.

Graphite was soon valued by writers and artists, since its marks were darker than those of other materials and could be rubbed out. At first, people simply wrapped sticks of graphite in string or sheepskin to keep their fingers clean. Later, craftsmen in Italy and Germany began placing pieces of graphite inside hollow wooden holders, creating an early version of the modern pencil.

The Borrowdale mine became so valuable that armed guards were placed at its entrance. To keep prices high, the owners opened it for only a few weeks each year, and anyone caught stealing graphite could face severe punishment.

In 1795, at a time when France was at war with Britain and could no longer obtain English graphite, a French engineer named Nicolas-Jacques Conté found a solution. He mixed powdered graphite of lower quality with clay, shaped the mixture into thin rods and baked them in an oven. By changing the amount of clay, he could make the rods harder or softer, and his method is still the basis of pencil manufacturing today. More clay produces a harder pencil with a lighter line, while less clay gives a softer pencil and a darker line.

Many of the details that we now take for granted came later. In 1858, an American inventor received a patent for attaching a small rubber eraser to the end of a pencil. Towards the end of the nineteenth century, some manufacturers began painting their pencils yellow, and according to one popular story, the colour was chosen to suggest that the graphite came from China, which was associated with high quality at the time.

Today, many billions of pencils are produced around the world every year. They are cheap, they work in any weather, and they never run out of ink. Despite the arrival of computers and tablets, the humble pencil shows little sign of disappearing.`,
    [
      tf('Pencils have never contained lead.', 'true', "1-xatboshi: «pencils have never contained any lead at all» — o'zagi grafitdan."),
      tf('Shepherds used Borrowdale graphite to mark their animals.', 'true', "2-xatboshi: «Local shepherds soon found it useful for marking their sheep»."),
      tf('Italian craftsmen were the first people to put graphite inside wood.', 'not_given', "3-xatboshida Italiya va Germaniya ustalari grafitni yog'och ichiga solgani aytilgan, lekin kim birinchi bo'lgani aytilmagan."),
      tf('The Borrowdale mine was kept open throughout the year.', 'false', "4-xatboshi: narxni baland ushlash uchun kon «for only a few weeks each year» ochilgan."),
      tf('Conté developed his method because France could not get graphite from England.', 'true', "5-xatboshi: Fransiya Britaniya bilan urushda bo'lib, «could no longer obtain English graphite» — Conté yechim topgan."),
      tf('Adding more clay to the mixture produces a darker line.', 'false', "5-xatboshi oxiri: ko'proq loy qattiqroq qalam va «a lighter line» beradi; to'q chiziq — kamroq loydan."),
      tf('The idea of attaching an eraser to a pencil came from France.', 'false', "6-xatboshi: 1858-yilda patentni «an American inventor» olgan, fransuz emas."),
      tf('Yellow pencils have always been more expensive than other pencils.', 'not_given', "6-xatboshida sariq rang tanlanishi haqidagi rivoyat bor, lekin narx haqida hech narsa aytilmagan."),
      tf('Most of the pencils made today are produced in China.', 'not_given', "Oxirgi xatboshida har yili milliardlab qalam ishlab chiqarilishi aytilgan, lekin qaysi mamlakatda ekani ko'rsatilmagan."),
    ],
  );
})();

const tfng2 = (() => {
  const { tf } = kit(2);
  return readingTest(
    R.tfng,
    2,
    'The Return of the Night Train',
    `For much of the twentieth century, sleeper trains were a familiar part of European travel. Passengers could board in the evening in Paris, Amsterdam or Vienna, sleep in a small compartment as the train crossed borders, and wake up in another country the next morning. By the early years of this century, however, many of these services were disappearing. Low-cost airlines offered fares that trains could not match, while new high-speed lines reduced daytime journey times so much that an overnight trip often seemed unnecessary. Between 2000 and 2015, dozens of international night routes were cut, and some national railway companies abandoned sleeper trains altogether.

The situation began to change in the second half of the 2010s. In 2016, the national railway of Austria took over several routes that had been dropped by its larger German neighbour and relaunched them under a new brand. Many observers expected the venture to lose money, but passenger numbers grew steadily, and within a few years new routes were being added. Other operators, including a number of small private companies, followed with services of their own.

The main reason for this revival is concern about the environment. A long-distance journey by electric train produces only a fraction of the greenhouse gases of the same journey by air, and a growing number of travellers, particularly younger ones, say that this influences their choices. Night trains also have a practical attraction. Because passengers travel while they sleep, they save the cost of a hotel room and arrive in the centre of a city, rather than at an airport some distance away. For business travellers, an early-morning arrival can mean a full day of meetings without the need to leave home the previous afternoon.

Running a night train, however, is far from easy. Sleeping cars are expensive to build, and because each one carries fewer passengers than an ordinary carriage, ticket prices must be relatively high to cover costs. For many years, almost no new sleeping cars were ordered in Europe, so operators have had to rely on old vehicles that are increasingly unreliable. International services face additional obstacles. Each country charges its own fees for the use of its tracks, and safety rules, electrical systems and even staff requirements vary from one border to the next. A delay in one country can cause a train to miss its scheduled slot in another, and the knock-on effects can last for hours.

Operators have responded in a variety of ways. Some new trains include small private pods, which offer more comfort than a seat at a lower price than a full compartment. Others have experimented with family cabins, improved food and the ability to carry bicycles. Several governments have begun to support night trains with public money, arguing that they help to meet national targets for reducing emissions.

Whether the revival will last remains uncertain. Supporters believe that night trains could eventually replace many short-haul flights within Europe, especially if taxes on aviation fuel are increased. Critics point out that night trains will always carry relatively small numbers of people compared with aircraft, and that the money might be better spent on improving daytime rail services. For the moment, though, the image of travellers falling asleep in one country and waking up in another has returned to European railways.`,
    [
      tf('Competition from low-cost airlines contributed to the decline of night trains.', 'true', "1-xatboshi: arzon aviakompaniyalar «offered fares that trains could not match» — bu pasayish sabablaridan biri."),
      tf('All national railway companies in Europe stopped running sleeper trains before 2015.', 'false', "1-xatboshi: «some national railway companies abandoned sleeper trains altogether» — hammasi emas, ba'zilari."),
      tf('Most observers expected the Austrian night trains to be profitable.', 'false', "2-xatboshi: «Many observers expected the venture to lose money» — foyda emas, zarar kutilgan."),
      tf('Younger travellers are more likely than older travellers to say the environment affects how they travel.', 'true', "3-xatboshi: ko'proq sayohatchilar, «particularly younger ones», atrof-muhit tanloviga ta'sir qilishini aytadi."),
      tf('Night trains usually arrive at stations that are far from city centres.', 'false', "3-xatboshi: yo'lovchilar «arrive in the centre of a city, rather than at an airport some distance away»."),
      tf('A sleeping car carries fewer passengers than a standard carriage.', 'true', "4-xatboshi: har bir yotoqli vagon «carries fewer passengers than an ordinary carriage», shuning uchun chipta qimmat."),
      tf('Most of the sleeping cars now in use were built in the last five years.', 'false', "4-xatboshi: uzoq yillar yangi vagonlar buyurtma qilinmagan, operatorlar «rely on old vehicles»."),
      tf('The pods on some new trains are cheaper than a full compartment.', 'true', "5-xatboshi: kapsulalar «at a lower price than a full compartment» qulaylik beradi."),
      tf('Several governments have increased taxes on aviation fuel to support night trains.', 'not_given', "6-xatboshida yoqilg'i solig'i oshirilsa tungi poyezdlar parvozlarni almashtirishi mumkinligi aytilgan; hukumatlar soliqni oshirgani haqida ma'lumot yo'q."),
      tf('Critics believe that night trains will never carry as many passengers as aircraft.', 'true', "Oxirgi xatboshi: tanqidchilar tungi poyezdlar «will always carry relatively small numbers of people compared with aircraft» deydi."),
    ],
  );
})();

const tfng3 = (() => {
  const { tf } = kit(3);
  return readingTest(
    R.tfng,
    3,
    'Archives in the Ice',
    `The great ice sheets of Antarctica and Greenland are not simply frozen water. They are archives, built up layer by layer over hundreds of thousands of years, that preserve a remarkably detailed record of the Earth's past climate. By drilling deep into the ice and extracting long cylinders known as cores, scientists are able to read this record and to reconstruct conditions on the planet long before the first thermometers were invented.

The process begins with snow. In the interior of an ice sheet, the snow that falls each winter does not melt in summer; instead, it is buried by the following year's snowfall. As the layers accumulate, the weight of the snow above gradually compresses the older snow into a dense, granular material called firn, and eventually, at depths of several tens of metres, into solid ice. During this transformation, small pockets of air become sealed off from the atmosphere. These bubbles are, in effect, samples of the ancient air, and they allow researchers to measure directly the concentration of gases such as carbon dioxide and methane at the time the bubbles were enclosed.

There is, however, a complication. Because the air in the firn remains connected to the atmosphere until it is sealed off at depth, the air in any particular bubble is younger than the ice that surrounds it. The difference can be small where snow accumulates quickly, but in the driest parts of Antarctica it amounts to several thousand years, and calculating it accurately is one of the more technical aspects of ice-core science.

Dating the ice itself presents different challenges at different sites. In parts of Greenland, where snowfall is relatively heavy, individual annual layers can be distinguished, rather like the rings of a tree, and counted back for tens of thousands of years. In central Antarctica, by contrast, so little snow falls that the annual layers are far too thin to be seen, and scientists must rely instead on computer models of how the ice has accumulated and flowed, checked against distinctive markers. Among the most useful of these are layers of ash and chemical traces left by major volcanic eruptions, which can sometimes be matched with eruptions dated by other methods.

Temperature cannot be measured directly from the ice, but it can be estimated. Water molecules containing heavier forms of oxygen and hydrogen are slightly less likely to evaporate, and slightly more likely to fall as snow, than those containing lighter forms, and the balance between them in snow depends on the temperature at the time. By measuring this balance in successive layers, researchers can reconstruct how temperatures over the ice sheets have changed through time.

The results have been striking. The longest continuous record so far, from a core drilled in East Antarctica, extends back around 800,000 years and covers eight cycles of ice ages and warmer periods. Throughout this time, carbon dioxide levels and temperature rose and fell closely together. In no part of the record do carbon dioxide concentrations approach the levels that have been measured in the atmosphere in recent decades, a finding that has made ice cores one of the most frequently cited sources of evidence in discussions of present-day climate change.

Scientists are now searching for even older ice. Around a million years ago, the rhythm of the ice ages changed, with cycles of roughly 41,000 years giving way to longer cycles of about 100,000 years, and the cause of this shift remains one of the great unsolved problems of climate science. Ice of the right age may survive close to the bedrock in a few parts of Antarctica, where the ice has moved very little, and international teams have begun drilling at carefully selected sites. If they succeed, the archive in the ice may extend back one and a half million years.`,
    [
      tf('Ice cores provide information about climate from before instruments were used to measure temperature.', 'true', "1-xatboshi: olimlar sharoitni «long before the first thermometers were invented» qayta tiklaydi."),
      tf('In the interior of the ice sheets, most of each winter\'s snow melts during the following summer.', 'false', "2-xatboshi: ichki qismda qishki qor «does not melt in summer», keyingi yil qori ostida qoladi."),
      tf('Air bubbles in the ice contain samples of the atmosphere from the past.', 'true', "2-xatboshi: pufakchalar «in effect, samples of the ancient air» — ulardagi CO2 va metan o'lchanadi."),
      tf('The air in a bubble is always the same age as the ice around it.', 'false', "3-xatboshi: havo firn qatlamida uzoq vaqt atmosfera bilan bog'liq qoladi, shuning uchun «younger than the ice that surrounds it»."),
      tf('Annual layers can be counted in some Greenland ice because of the relatively high snowfall there.', 'true', "4-xatboshi: Grenlandiyaning qor ko'p yog'adigan qismlarida yillik qatlamlarni ajratib, sanash mumkin."),
      tf('Volcanic markers in Antarctic ice can always be linked to known eruptions.', 'false', "4-xatboshi: vulqon izlari boshqa usullar bilan sanalgan otilishlarga «can sometimes be matched» — har doim emas."),
      tf('Temperature can be read directly from the composition of the air bubbles.', 'false', "5-xatboshi: harorat «cannot be measured directly», u suv molekulalaridagi og'ir va yengil izotoplar nisbatidan taxmin qilinadi."),
      tf('The 800,000-year record shows that carbon dioxide and temperature changed together.', 'true', "6-xatboshi: shu davr davomida «carbon dioxide levels and temperature rose and fell closely together»."),
      tf('The core drilled in East Antarctica was the most expensive ice core ever obtained.', 'not_given', "6-xatboshida bu eng uzun uzluksiz yozuv ekani aytilgan, lekin uning narxi haqida ma'lumot yo'q."),
      tf('Scientists have already found ice that is one and a half million years old.', 'false', "Oxirgi xatboshi: qidiruv davom etmoqda — «If they succeed, the archive ... may extend back one and a half million years»; hali topilmagan."),
    ],
  );
})();

// ═════════════════════════════════════════════════════════════════════════════
// READING · Yes / No / Not Given
// ═════════════════════════════════════════════════════════════════════════════

const ynng1 = (() => {
  const { yn } = kit(1);
  return readingTest(
    R.ynng,
    1,
    'Let Them Walk',
    `Every morning outside the primary school near my home, the same scene takes place. A long line of cars moves slowly along the narrow road, engines running, while parents try to stop as close to the gate as possible. Children climb out, often only a few hundred metres from where they live, and the cars drive away again. I understand why parents do this. They are busy, the weather is often bad, and they want their children to be safe. But I believe that, in most cases, children would be far better off walking to school.

The first reason is health. Many children today do not get enough physical activity, and a walk of fifteen or twenty minutes twice a day makes a real contribution to the hour of exercise that doctors recommend. Children who walk also tend to arrive at school more alert and ready to learn, although I accept that this is difficult to prove.

The second reason is independence. When I was a child, most of my friends walked to school on their own from the age of eight or nine. We learned how to cross roads, how to find our way and how to deal with small problems without an adult to help. Today, many children are driven everywhere until they are teenagers, and I think they miss out on an important stage of growing up.

Some parents say that the roads are too dangerous for children to walk. It is true that traffic has increased, but much of the traffic outside schools is caused by the parents themselves. If more children walked, the roads near schools would become quieter and safer for everyone. In my view, schools should work with local councils to close the roads directly outside their gates at the beginning and end of the school day.

Walking is not possible for every family. Some children live too far from school, and some have disabilities that make a long walk difficult. For these children, being driven may be the only option, and nobody should criticise their parents for it. However, for the many families who live within a short distance of school, walking should be the normal choice rather than the exception.

There are simple ways to make it easier. Groups of children can walk together with one or two adults, taking turns from week to week, so that parents do not have to make the journey every day. Schools can reward children who walk, and towns can provide safe crossings and wider pavements. None of these ideas is expensive, and together they could change the morning routine for thousands of families.`,
    [
      yn('Parents who drive their children to school have understandable reasons.', 'yes', "1-xatboshi: muallif «I understand why parents do this» deydi — band, ob-havo, xavfsizlik."),
      yn('Walking to school can help children get the exercise they need.', 'yes', "2-xatboshi: kuniga ikki marta 15–20 daqiqa yurish tavsiya etilgan mashq soatiga «a real contribution» qo'shadi."),
      yn('It has been proved that children who walk learn more at school.', 'no', "2-xatboshi: muallif bolalar hushyorroq kelishini aytadi, lekin «this is difficult to prove» deb tan oladi — isbotlangan emas."),
      yn('Children today are given less independence than in the past.', 'yes', "3-xatboshi: muallif bolaligida 8–9 yoshdan yolg'iz yurilgan, bugun esa bolalar o'smirlikkacha mashinada tashiladi — muhim bosqichni o'tkazib yuborishadi."),
      yn('Traffic outside schools is mainly caused by delivery vehicles.', 'no', "4-xatboshi: muallif fikricha maktab oldidagi tirbandlikning katta qismini «the parents themselves» keltirib chiqaradi."),
      yn('Roads outside schools should be closed to traffic at certain times.', 'yes', "4-xatboshi oxiri: maktablar kengash bilan darvoza oldidagi yo'llarni dars boshida va oxirida yopishi kerak."),
      yn('Parents of children with disabilities should be encouraged to let them walk.', 'no', "5-xatboshi: nogironligi bor bolalar uchun mashina «may be the only option, and nobody should criticise their parents»."),
      yn('Walking groups are more popular in villages than in towns.', 'not_given', "6-xatboshida guruh bo'lib yurish taklif qilinadi, lekin qishloq va shaharda mashhurligi taqqoslanmagan."),
      yn('The measures suggested by the writer would cost a great deal of money.', 'no', "Oxirgi xatboshi: «None of these ideas is expensive» — fikr matnga zid."),
    ],
  );
})();

const ynng2 = (() => {
  const { yn } = kit(2);
  return readingTest(
    R.ynng,
    2,
    'Car-free City Centres: A Cautious Welcome',
    `In the last two decades, a growing number of cities have decided to remove most private cars from their central districts. Some have closed individual streets; others have created large zones in which only buses, taxis, delivery vehicles and residents' cars are permitted. The results are often impressive. Air quality improves, road accidents fall, and streets that were once dominated by traffic become places where people walk, sit and meet. I support the idea in principle, but I am convinced that it succeeds only when it is introduced with care.

The case in favour is strong. Cars take up an enormous amount of space in cities, not only when they are moving but also when they are parked, which is most of the time. Removing them frees land that can be used for trees, cafés, play areas and wider pavements. In several cities, the value of shops and homes in car-free streets has risen as a result. It is also clear that reducing traffic improves health. Vehicle exhaust is a major source of the fine particles that damage the lungs and heart, and children and older people are particularly vulnerable to them.

Yet the arguments against such schemes deserve to be taken seriously. The most common objection comes from shopkeepers, who fear that customers who can no longer drive to the centre will shop elsewhere. Their concern is understandable, although studies in a number of cities suggest that it is usually exaggerated: people arriving on foot or by bicycle tend to spend less on each visit but come more often, and their total spending is often greater. A more serious problem, in my view, is that traffic does not always disappear when a centre is closed to cars. Sometimes it simply moves to the surrounding neighbourhoods, which are often poorer and have less political influence than the centre. A scheme that improves life for wealthy residents at the expense of their neighbours cannot be called a success.

There is also the question of access. Not everyone can walk or cycle easily, and for older people, disabled people and parents with young children, a car may be a necessity rather than a convenience. Any car-free scheme must therefore make generous exceptions, and it must be accompanied by public transport that is frequent, reliable and affordable. Too often, cities have closed roads first and promised better buses later.

How, then, should cities proceed? I would argue that the most successful schemes share three features. First, they are introduced gradually, often starting with a trial during which the effects can be measured and residents can see the benefits for themselves. Second, they involve local people in the design, so that shopkeepers, residents and transport users all have a voice. Third, they are part of a wider transport plan for the whole city, rather than an isolated project for the centre alone.

Car-free centres are not a magic solution to the problems of modern cities, and I do not believe that private cars will, or should, disappear entirely. But where they are planned with care, they can make cities healthier, safer and more pleasant places in which to live.`,
    [
      yn('Removing cars from city centres always improves life in a city.', 'no', "1-xatboshi: muallif g'oyani qo'llaydi, lekin «it succeeds only when it is introduced with care» — har doim emas."),
      yn('Parked cars occupy space that could be used in better ways.', 'yes', "2-xatboshi: mashinalar ko'p vaqt turgan holda katta joy egallaydi; bu yer daraxt, kafe va o'yin maydonlariga berilishi mumkin."),
      yn('Shopkeepers\' fears about losing customers are usually justified.', 'no', "3-xatboshi: ularning xavotiri tushunarli, lekin tadqiqotlarga ko'ra «it is usually exaggerated»."),
      yn('People who walk to shops spend less money in total than people who drive.', 'no', "3-xatboshi: piyodalar har safar kamroq sarflaydi, lekin tez-tez keladi va «their total spending is often greater»."),
      yn('It is unacceptable for a scheme to benefit one area by harming nearby districts.', 'yes', "3-xatboshi oxiri: boy aholining hayotini qo'shnilar hisobiga yaxshilaydigan sxema «cannot be called a success»."),
      yn('Cities have often improved public transport before closing roads to cars.', 'no', "4-xatboshi: «Too often, cities have closed roads first and promised better buses later» — aksincha."),
      yn('Trial periods allow residents to see the advantages of a scheme.', 'yes', "5-xatboshi: sinov davrida ta'sir o'lchanadi va «residents can see the benefits for themselves»."),
      yn('Car-free schemes are more successful in northern Europe than elsewhere.', 'not_given', "Muallif muvaffaqiyatli sxemalarning uch xususiyatini sanaydi, lekin mintaqalarni taqqoslamaydi."),
      yn('Private cars should eventually be banned from cities altogether.', 'no', "Oxirgi xatboshi: «I do not believe that private cars will, or should, disappear entirely»."),
    ],
  );
})();

const ynng3 = (() => {
  const { yn } = kit(3);
  return readingTest(
    R.ynng,
    3,
    'The Tyranny of the League Table',
    `Each year, the publication of global university rankings is greeted with a predictable mixture of celebration and anxiety. Institutions that rise a few places issue triumphant press releases; those that fall hold urgent meetings to discuss what went wrong. Governments cite the number of their universities in the top hundred as evidence of national success, and students around the world consult the tables when deciding where to apply. Rankings, in short, have become enormously influential. I want to argue that this influence is largely undeserved, and that in some respects it is actively harmful.

Let me begin by acknowledging what rankings do well. They offer a simple summary of information that would otherwise be difficult and time-consuming to collect, and for international students, who may know little about universities in other countries, such a summary has obvious appeal. Rankings have also, at times, put pressure on institutions to publish data about themselves that was previously hidden, and greater openness of this kind is to be welcomed.

The difficulties begin when we look at how the tables are compiled. Most of the major rankings combine a number of indicators, such as research output, citations, staff-to-student ratios and the proportion of international staff, and assign each a weight. These weights are chosen by the compilers, and there is no objective reason why, for example, research citations should count for thirty per cent rather than twenty. Change the weights, and the order of the table can change considerably. The precise position of a university is therefore, to a significant degree, an artefact of decisions made by the people who produce the ranking.

Several of the indicators are also questionable in themselves. Many rankings rely heavily on surveys in which academics are asked to name the best institutions in their field. Unsurprisingly, respondents tend to name universities that are already famous, so that reputation reinforces itself regardless of current performance. Measures of research output, meanwhile, favour large institutions with medical schools and strong science departments, and they disadvantage those that specialise in the humanities, where research is more often published in books than in the journals that rankings count.

Most troubling of all is that rankings say very little about teaching. A student choosing a university is mainly interested in the quality of the education they will receive, yet this is precisely what the major rankings struggle to measure. Staff-to-student ratios are at best a crude substitute, and they can be manipulated by the way in which staff are counted. It is entirely possible for a university to rise in the tables while the experience of its undergraduates deteriorates.

The influence of rankings also distorts the behaviour of universities themselves. Because research counts for so much, institutions compete to recruit academics with impressive publication records, sometimes offering them reduced teaching loads as an incentive. Resources may be directed towards activities that improve a university's position rather than towards those that benefit its students or its local community. Some institutions have even been found to submit inaccurate data in order to climb the tables, although such cases appear to be rare.

None of this means that universities should not be compared or held to account. But comparison should be based on information that is relevant to the person making the choice. A student interested in engineering needs to know about the engineering department, not about the university's overall score, and a single number can never capture the many different things that universities do. I would like to see prospective students, and the governments that fund higher education, treat rankings with considerably more scepticism than they do at present.`,
    [
      yn('University rankings have more influence than they deserve.', 'yes', "1-xatboshi: «this influence is largely undeserved» — muallif fikri."),
      yn('Rankings can be useful for students considering universities abroad.', 'yes', "2-xatboshi: boshqa mamlakat universitetlarini kam biladigan xalqaro talabalar uchun qisqa xulosa «has obvious appeal»."),
      yn('The weights given to different indicators are based on objective evidence.', 'no', "3-xatboshi: vaznlarni tuzuvchilar tanlaydi, «there is no objective reason» masalan iqtiboslar 30% bo'lishi uchun."),
      yn('Surveys of academics tend to favour universities that already have a strong reputation.', 'yes', "4-xatboshi: so'rovda qatnashganlar mashhur universitetlarni ataydi — «reputation reinforces itself»."),
      yn('Universities that specialise in the humanities are fairly treated by research measures.', 'no', "4-xatboshi: tadqiqot ko'rsatkichlari gumanitar yo'nalishdagilarni «disadvantage» qiladi, chunki ular kitob nashr qiladi."),
      yn('Staff-to-student ratios are a reliable measure of teaching quality.', 'no', "5-xatboshi: bu nisbat «at best a crude substitute» va manipulyatsiya qilinishi mumkin."),
      yn('A university\'s position in the rankings is a good guide to the quality of its teaching.', 'no', "5-xatboshi: reytinglar «say very little about teaching»; universitet reytingda ko'tarilib, talabalar tajribasi yomonlashishi ham mumkin."),
      yn('Submitting false data to ranking organisations is a common practice.', 'no', "6-xatboshi: noto'g'ri ma'lumot berish holatlari bor, lekin «such cases appear to be rare»."),
      yn('Rankings that focus on individual subjects are more accurate than overall rankings.', 'not_given', "Muallif talabaga kafedra haqida ma'lumot kerakligini aytadi, lekin fanlar bo'yicha reytinglarning aniqligini baholamaydi."),
      yn('Universities should not be compared with each other at all.', 'no', "Oxirgi xatboshi: «None of this means that universities should not be compared or held to account»."),
    ],
  );
})();

// ═════════════════════════════════════════════════════════════════════════════
// READING · Sarlavhalarni moslash (matching headings + matching information)
// ═════════════════════════════════════════════════════════════════════════════

const head1 = (() => {
  const { match } = kit(1);
  const h = match(R.head, 'The passage has five paragraphs, A–E. Choose the correct heading for the paragraph from the list of headings below.', [
    'How to grow tulips at home',
    'A market that rose and fell',
    'A plant shaped by a harsh climate',
    'A new colour created by scientists',
    'A flower at the heart of an imperial culture',
    'A large industry and a growing threat',
    'Why tulips are dangerous to animals',
    'A scientist brings the flower west',
  ]);
  const info = match(R.head, 'Which paragraph, A–E, contains the following information?', paragraphs(5));
  return readingTest(
    R.head,
    1,
    'Tulips: From Mountain Slopes to Dutch Gardens',
    `**A** Most people associate tulips with the Netherlands, but the flower's real home lies thousands of kilometres to the east, in the mountains of Central Asia. Dozens of wild tulip species grow on the rocky slopes of the Tian Shan and Pamir-Alay ranges, and Uzbekistan alone is home to more than thirty of them. These wild plants are well adapted to a difficult climate. They flower quickly in spring, when the snow melts and the soil is briefly moist, and then spend the long, hot, dry summer and the freezing winter underground as bulbs, which store the food they need to grow again the following year.

**B** From Central Asia, tulips spread west along the trade routes, and by the sixteenth century they had become highly prized in Persia and in the Ottoman Empire. Ottoman gardeners developed new varieties with long, pointed petals, and the flower appeared everywhere in Ottoman art, from tiles and textiles to the clothing of the sultans. In the early eighteenth century, the fashion for tulips at the Ottoman court became so intense that the period is still known today as the Tulip Era.

**C** Tulips reached western Europe in the second half of the sixteenth century, when bulbs were sent from Constantinople to Vienna. One of the people who received them was the botanist Carolus Clusius. When he moved to the Netherlands to take charge of a new botanical garden at the University of Leiden, he took his tulips with him and planted them there in the 1590s. Before long, other gardeners were eager to obtain bulbs of their own.

**D** In the 1630s, the Dutch enthusiasm for tulips turned into one of the most famous episodes in economic history. Prices for the rarest bulbs rose to extraordinary levels, and some changed hands for sums that could have bought a house. The most valuable flowers had petals with dramatic stripes of colour, which, as scientists discovered three centuries later, were caused by a virus. In early 1637 the market suddenly collapsed. Modern historians, however, believe that the damage caused by this "tulip mania" was much smaller than popular accounts suggest.

**E** Today the Netherlands produces most of the world's tulip bulbs, and the flower is a major export. In Central Asia, by contrast, many wild species are in danger. Overgrazing by sheep and goats, the collection of bulbs and flowers for sale, and the spread of farms and towns have all reduced their numbers, and some species now survive in only a few places. Several are protected by law, and botanists are working to record and conserve them before they disappear.`,
    [
      h('Paragraph A', 'c', "A xatboshi: yovvoyi lolalar tog'larda sovuq qish va issiq quruq yozga piyozbosh sifatida moslashgan — «well adapted to a difficult climate»."),
      h('Paragraph B', 'e', "B xatboshi: lola Usmonli san'ati va saroyida markaziy o'rin egallagan, hatto «the Tulip Era» davri bor."),
      h('Paragraph C', 'h', "C xatboshi: botanik Clusius lolalarni Leydenga olib borib ekkan — olim gulni g'arbga olib kelgan."),
      h('Paragraph D', 'b', "D xatboshi: 1630-yillarda narxlar keskin ko'tarilib, 1637-yilda bozor qulagan."),
      h('Paragraph E', 'f', "E xatboshi: Niderlandiya katta eksportchi (industry), O'rta Osiyodagi yovvoyi turlar esa xavf ostida (threat)."),
      info('the name of a historical period', 'b', "B xatboshi: Usmonli saroyidagi lola modasi davri «is still known today as the Tulip Era»."),
      info('a reference to a disease that affected the appearance of flowers', 'd', "D xatboshi: eng qimmat gullarning yo'l-yo'l gulbarglari «were caused by a virus»."),
      info('reasons why wild plants have become rare', 'e', "E xatboshi: haddan tashqari boqish, piyozbosh terish va dalalar hamda shaharlarning kengayishi yovvoyi turlarni kamaytirgan."),
    ],
  );
})();

const head2 = (() => {
  const { match } = kit(2);
  const h = match(R.head, 'The passage has six paragraphs, A–F. Choose the correct heading for the paragraph from the list of headings below.', [
    'Animals that use noise to hunt',
    'The price of adjusting',
    'An increasingly loud planet',
    'Problems beneath the waves',
    'Why cities are better for birds',
    'Testing the effect of noise alone',
    'Turning down the volume',
    'A rise in hearing loss among people',
    'Changing the song',
  ]);
  const info = match(R.head, 'Which paragraph, A–F, contains the following information?', paragraphs(6));
  return readingTest(
    R.head,
    2,
    'A Noisy World',
    `**A** The modern world is louder than at any time in history. Roads, railways, airports, construction sites and industrial machinery produce a constant background of sound across much of the planet, and the noise does not stop at the edge of towns. Studies in protected areas in the United States have found that human-made noise doubles background sound levels in most of them, and raises them tenfold in some. At sea, the engines and propellers of tens of thousands of ships, together with sonar and the explosions used to search for oil and gas beneath the seabed, have made the oceans far noisier than they were a century ago.

**B** For animals that depend on sound to communicate, this is a serious problem. Birds use song to defend their territory and to attract mates, and if their songs are drowned out by traffic, they may fail at both. Many urban birds have responded by changing the way they sing. Some sing more loudly in noisy places; others raise the pitch of their songs above the low rumble of traffic. In some cities, robins have been heard singing in the middle of the night, when the streets are quiet, rather than at dawn.

**C** These adjustments come at a cost. Singing more loudly requires more energy, and high-pitched songs do not travel as far as low ones. There is also evidence that, in some species, females prefer males with lower songs, so that birds forced to sing higher may find it harder to attract a partner. Species that cannot adapt may simply abandon noisy areas, with the result that the variety of birds near major roads is often lower than in quieter places nearby.

**D** It has been difficult, however, to separate the effects of noise from those of other things that roads bring, such as pollution, lights and collisions with vehicles. To solve this problem, researchers in the United States created a "phantom road". They placed loudspeakers along a ridge in a forest far from any real road and played recordings of traffic, switching them on and off at intervals. When the speakers were on, the number of migrating birds using the area fell by more than a quarter, and some of the birds that stayed gained weight more slowly, apparently because they spent more time watching for danger and less time feeding.

**E** Underwater, the effects may be even greater, since sound travels much further in water than in air. Whales communicate over distances of many kilometres, and ship noise can mask their calls. A rare opportunity to measure this came after the attacks of 11 September 2001, when shipping traffic in one bay in eastern Canada was briefly reduced. Scientists who happened to be studying whales there found that levels of stress hormones in the animals fell noticeably during the quieter period. Similar natural experiments occurred in 2020, when shipping slowed in many parts of the world.

**F** The good news is that, unlike many other forms of pollution, noise stops as soon as its source is removed, and many solutions are relatively simple. Quieter road surfaces and noise barriers can reduce traffic noise, and roads can be routed away from sensitive habitats. At sea, ships that travel more slowly produce much less noise, and propellers can be redesigned to run more quietly. In some areas, authorities have already introduced speed limits for ships, partly to protect whales from noise and collisions.`,
    [
      h('Paragraph A', 'c', "A xatboshi: zamonaviy dunyo tarixdagidan ko'ra shovqinliroq, hatto okeanlar ham — «louder than at any time in history»."),
      h('Paragraph B', 'i', "B xatboshi: shahar qushlari balandroq, ingichkaroq ovozda yoki tunda sayraydi — qo'shiqni o'zgartirish."),
      h('Paragraph C', 'b', "C xatboshi: «These adjustments come at a cost» — ko'proq energiya, urg'ochilarni jalb qilish qiyinlashadi."),
      h('Paragraph D', 'f', "D xatboshi: «phantom road» tajribasi shovqin ta'sirini yo'lning boshqa omillaridan ajratish uchun o'tkazilgan."),
      h('Paragraph E', 'd', "E xatboshi: suv ostidagi shovqin kitlar ovozini bosib ketadi — to'lqinlar ostidagi muammolar."),
      h('Paragraph F', 'g', "F xatboshi: sokin yo'l qoplamalari, to'siqlar, kemalar tezligini kamaytirish — ovozni pasaytirish yo'llari."),
      info('an example of an event that allowed scientists to study animals in quieter conditions', 'e', "E xatboshi: 2001-yil 11-sentabrdan keyin kemalar qatnovi kamaygan va kitlarda stress gormonlari tushgani qayd etilgan."),
      info('a reference to birds singing at an unusual time of day', 'b', "B xatboshi: ba'zi shaharlarda robinlar tong otganda emas, «in the middle of the night» sayragan."),
      info('a suggestion that noise is easier to deal with than some other types of pollution', 'f', "F xatboshi: «unlike many other forms of pollution, noise stops as soon as its source is removed»."),
    ],
  );
})();

const head3 = (() => {
  const { match } = kit(3);
  const h = match(R.head, 'The passage has seven paragraphs, A–G. Choose the correct heading for the paragraph from the list of headings below.', [
    'Why open-source software is less secure',
    'Ways of earning money from a free product',
    'A puzzle for economists',
    'Changing the rules of use',
    'Government bans on free software',
    'Cooperation between competitors',
    'New sources of support',
    'The first computer programs',
    'Why individuals contribute',
    'A hidden weakness',
  ]);
  const info = match(R.head, 'Which paragraph, A–G, contains the following information?', paragraphs(7));
  return readingTest(
    R.head,
    3,
    'Giving It Away: The Economics of Open-Source Software',
    `**A** At first sight, open-source software looks like an economic impossibility. Its source code, the human-readable instructions that make up a program, is published freely, so that anyone may use, copy, study and modify it without paying. Much of it has been written, at least in part, by people who were not paid for their work. Yet this software is everywhere. It runs the majority of the world's web servers, forms the basis of the most widely used smartphone operating system and is embedded in cars, televisions and household appliances. How can something so valuable be produced and given away?

**B** Part of the answer lies in the motives of individual programmers. Surveys of contributors have found that many take part because they enjoy solving problems, because they want to learn, or because they needed a particular tool themselves and were happy to share it. Reputation also matters. Because contributions are public, a programmer who writes good code for a well-known project can demonstrate skills to potential employers far more convincingly than with a CV, and many contributors report that their involvement has helped their careers.

**C** Increasingly, however, open-source software is written by people who are paid to do so. Large technology companies employ thousands of programmers who spend some or all of their time contributing to shared projects. This may seem strange, since the companies' competitors benefit from the same work. But for most firms, basic software such as operating systems and databases is not where they compete; it is infrastructure, like roads, that everyone needs. By sharing the cost of building and maintaining it, companies can each spend less and concentrate their resources on the products and services that distinguish them from their rivals.

**D** Other businesses have found ways of making money directly from software that they give away. Some sell support contracts, offering guaranteed help to organisations that depend on a program and cannot afford for it to fail. Others offer the software as a service, running it on their own computers and charging customers for convenient access. A third approach, sometimes called "open core", is to release a basic version of a product freely while selling additional features designed for large organisations.

**E** Yet the system has a weakness that has become increasingly visible. Many small but essential pieces of software, used by millions of other programs, are maintained by one or two volunteers working in their spare time. Because these components are invisible to most users, they attract little attention or money until something goes wrong. In 2014, a serious flaw was discovered in a widely used program for encrypting internet traffic, potentially exposing passwords and other private information on a vast number of websites. It emerged that the project had been maintained by a very small team with an annual budget of only a few thousand dollars.

**F** Since then, efforts have been made to support such projects more systematically. Foundations have been established to collect money from companies and distribute it to the developers of critical software, and some technology firms now fund security reviews of the components they rely on. At least one European government has created a public fund to invest in the maintenance of open-source infrastructure, on the grounds that it has become as important to the economy as physical infrastructure.

**G** Meanwhile, new tensions have emerged over how open-source software is used. Several companies that developed popular programs complained that large cloud providers were offering those programs as paid services without contributing anything in return. In response, some of them changed their licences, the legal terms under which the software is released, to restrict this kind of use. Critics argued that the new licences no longer met the accepted definition of open source, and that the companies were abandoning the principles that had made their products successful. The debate shows that, decades after it began, the open-source model is still evolving.`,
    [
      h('Paragraph A', 'c', "A xatboshi: bepul tarqatiladigan, lekin juda qimmatli dastur «looks like an economic impossibility» — iqtisodchilar uchun jumboq."),
      h('Paragraph B', 'i', "B xatboshi: alohida dasturchilarning motivlari — zavq, o'rganish, obro' va karyera."),
      h('Paragraph C', 'f', "C xatboshi: raqobatchi kompaniyalar asosiy infratuzilmani birga quradi va xarajatni bo'lishadi."),
      h('Paragraph D', 'b', "D xatboshi: qo'llab-quvvatlash shartnomalari, xizmat sifatida sotish va «open core» — bepul mahsulotdan daromad."),
      h('Paragraph E', 'j', "E xatboshi: muhim komponentlarni 1–2 ko'ngilli yuritadi va ular ko'rinmas — yashirin zaiflik. «Less secure» sarlavhasi noto'g'ri: muammo — mablag' yetishmasligi, ochiq kod emas."),
      h('Paragraph F', 'g', "F xatboshi: jamg'armalar, kompaniyalar va hukumat fondi — yangi qo'llab-quvvatlash manbalari."),
      h('Paragraph G', 'd', "G xatboshi: ba'zi kompaniyalar litsenziyalarini o'zgartirib, foydalanishni cheklagan."),
      info('an example of a serious security problem', 'e', "E xatboshi: 2014-yilda internet trafigini shifrlovchi dasturda jiddiy nuqson topilgan."),
      info('a reference to the career benefits of contributing to projects', 'b', "B xatboshi: hissa ommaviy bo'lgani uchun dasturchi ish beruvchilarga mahoratini ko'rsatadi — «helped their careers»."),
      info('mention of criticism of a decision made by some companies', 'g', "G xatboshi: tanqidchilar yangi litsenziyalar ochiq kod ta'rifiga mos emasligini aytgan."),
    ],
  );
})();

// ═════════════════════════════════════════════════════════════════════════════
// READING · Gap va xulosa to'ldirish
// ═════════════════════════════════════════════════════════════════════════════

const gap1 = (() => {
  const { fill } = kit(1);
  const s = fill(R.gap, `Complete the sentences below.\n${W.r1}`);
  const n = fill(R.gap, `Complete the notes below.\n${W.r2n}\n\n**How camels survive in the desert**`);
  return readingTest(
    R.gap,
    1,
    'Built for the Desert',
    `Few animals are as well suited to life in harsh conditions as the camel. There are two main kinds. The dromedary, which has one hump, lives in the hot deserts of North Africa, the Middle East and Australia, where it was introduced in the nineteenth century. The Bactrian camel, which has two humps, is found in the cold deserts of Central Asia, such as the Gobi, where summer temperatures can rise above forty degrees but winter nights may fall below minus thirty.

A common belief is that camels store water in their humps. In fact, the hump contains fat. By storing fat in one place rather than spreading it around the body, the camel can lose heat more easily from the rest of its body. When food is scarce, the fat is broken down to provide energy, and the hump becomes smaller and may even fall to one side.

The camel's real secret is the way it manages water. It can survive for long periods without drinking, and can lose up to a quarter of its body weight through dehydration, an amount that would kill most other mammals. When water is available, a thirsty camel can drink more than a hundred litres in about ten minutes. Its red blood cells are oval rather than round, which helps them to keep flowing even when the camel is dehydrated and its blood becomes thicker.

Camels also save water in other ways. Their body temperature can rise by several degrees during the day before they begin to sweat, and it falls again during the cool night. Their kidneys produce very concentrated urine, and their droppings are so dry that they can be used as fuel almost immediately.

Many other features help camels to cope with the desert. They can close their nostrils to keep out blowing sand, and they have two rows of long eyelashes to protect their eyes. Their wide, padded feet spread out on soft sand, which prevents them from sinking, and thick pads of skin on their knees and chest allow them to rest on hot ground.

Wild Bactrian camels are now critically endangered, with perhaps only around a thousand surviving in remote parts of China and Mongolia. Domestic camels, however, remain essential to many communities, providing transport, milk, meat and wool.`,
    [
      s('The dromedary was brought to ________ in the nineteenth century.', 'Australia', "1-xatboshi: dromedar Avstraliyada ham yashaydi, u yerga «it was introduced in the nineteenth century»."),
      s('A camel\'s hump is mainly made of ________.', 'fat', "2-xatboshi: «In fact, the hump contains fat» — suv emas."),
      s('When food is short, the hump gets smaller because its contents are used for ________.', 'energy', "2-xatboshi: oziq kam bo'lganda yog' «is broken down to provide energy»."),
      s('Camel droppings are dry enough to be used as ________.', 'fuel', "4-xatboshi: tezaklari shunchalik quruqki, ularni «used as fuel almost immediately»."),
      n('Can lose up to a ________ of body weight through dehydration', 'quarter', "3-xatboshi: tuya «up to a quarter of its body weight» suvsizlanib yo'qotishi mumkin."),
      n('Can drink over 100 litres in about ________', ['ten minutes', '10 minutes'], "3-xatboshi: chanqagan tuya «more than a hundred litres in about ten minutes» ichadi."),
      n('Red blood cells have an ________ shape', 'oval', "3-xatboshi: qizil qon tanachalari «oval rather than round» — qon quyuqlashganda ham oqadi."),
      n('Two rows of ________ protect the eyes', ['eyelashes', 'long eyelashes'], "5-xatboshi: «two rows of long eyelashes to protect their eyes»."),
      n('Wide, padded feet stop the camel from ________ in sand', 'sinking', "5-xatboshi: keng oyoqlar yumshoq qumda yoyiladi, «which prevents them from sinking»."),
    ],
  );
})();

const gap2 = (() => {
  const { fill } = kit(2);
  const flow = fill(
    R.gap,
    `Complete the flow chart below.\n${W.r1}\n\n**Making a tile mosaic panel**\nLarge tiles are coated with a single-coloured (1) ________ and fired\n→ Craftsmen cut the tiles into small pieces with a (2) ________\n→ The pieces are arranged face down on a full-size (3) ________\n→ (4) ________ is poured over the back of the pieces\n→ When it has set, the panel is lifted and fixed to the (5) ________`,
  );
  const sum = fill(
    R.gap,
    `Complete the summary below.\n${W.r2}\n\n**Restoring the monuments**\nIn the twentieth century, many tiled surfaces in Samarkand were in poor condition, partly because of (1) ________ and the movement of salts through the walls. Large-scale restoration followed, and modern craftsmen revived many traditional techniques. However, some experts have argued that certain buildings were restored too (2) ________, and that new tiles were made to look perfect rather than matching the (3) ________. Today, restorers usually try to repair rather than replace, and record their work in (4) ________.`,
  );
  return readingTest(
    R.gap,
    2,
    'The Blue Tiles of Samarkand',
    `Visitors arriving in Samarkand for the first time are often struck by one colour above all others: the deep, luminous blue of the tiles that cover its mosques, madrasas and tombs. Much of this decoration dates from the late fourteenth and fifteenth centuries, when the city was the capital of Amir Temur and his successors. Temur brought craftsmen from many of the lands he conquered, and the combination of their skills produced some of the most ambitious tilework the world had ever seen.

The builders of the period used several different techniques, often on the same building. The simplest was to use glazed bricks. Ordinary bricks were laid in the wall alongside bricks glazed in blue, turquoise or white, so that the coloured bricks formed large geometric patterns or the letters of religious inscriptions that could be read from a great distance. This technique was particularly suitable for minarets and the high walls of domes, where fine detail would not have been visible.

For areas closer to the viewer, such as doorways and the inner walls of tombs, craftsmen used more elaborate methods. One was to carve designs into panels of clay before glazing and firing them, producing tiles with raised floral patterns in several colours. The necropolis of Shah-i-Zinda, a street of tombs on the edge of the old city, contains some of the finest examples of this carved work.

The most demanding technique of all was mosaic. First, large tiles were coated with a glaze of a single colour and fired in a kiln. Craftsmen then cut these tiles into small pieces with a chisel, shaping each one by hand to fit a particular part of the design. The pieces were arranged face down on a full-size drawing of the pattern, and liquid plaster was poured over the back of them. When the plaster had set, the whole panel could be lifted and fixed to the wall. The result was a surface of pure, brilliant colours, each separated by a fine line, that could follow even the most complex curves.

The colours themselves came from metal oxides added to the glaze. Turquoise was produced with copper, while the famous deep blue came from cobalt, much of which is thought to have been imported from Persia. Because cobalt was expensive, its use was a sign of the wealth and status of the people who paid for a building.

By the early twentieth century, many of Samarkand's monuments were in poor condition. Earthquakes had brought down domes and minarets, and salts carried by moisture rising through the walls had pushed many tiles away from the surface. During the Soviet period and after independence, large-scale restoration was carried out, and modern craftsmen succeeded in reviving many of the traditional techniques. Not all of this work has been praised, however. Some experts have argued that certain buildings were restored too heavily, with missing domes rebuilt on the basis of limited evidence and new tiles produced in colours brighter and more uniform than the originals. Today, restorers generally try to repair what survives rather than replace it, and they record each stage of their work in detailed photographs, so that future generations can see what is old and what is new.`,
    [
      flow('(1) ________', 'glaze', "4-xatboshi: «large tiles were coated with a glaze of a single colour and fired in a kiln»."),
      flow('(2) ________', 'chisel', "4-xatboshi: ustalar koshinlarni «cut ... into small pieces with a chisel»."),
      flow('(3) ________', 'drawing', "4-xatboshi: bo'laklar «face down on a full-size drawing of the pattern» joylashtiriladi."),
      flow('(4) ________', 'plaster', "4-xatboshi: bo'laklar orqasiga «liquid plaster was poured»."),
      flow('(5) ________', 'wall', "4-xatboshi: gips qotgach, panel ko'tarilib «fixed to the wall»."),
      sum('(1) ________', ['earthquakes', 'earthquake'], "Oxirgi xatboshi: «Earthquakes had brought down domes and minarets» va tuzlar koshinlarni ko'chirgan."),
      sum('(2) ________', 'heavily', "Oxirgi xatboshi: ba'zi mutaxassislar binolar «were restored too heavily» deb hisoblaydi."),
      sum('(3) ________', 'originals', "Oxirgi xatboshi: yangi koshinlar «brighter and more uniform than the originals» qilib ishlangan."),
      sum('(4) ________', ['photographs', 'detailed photographs'], "Oxirgi xatboshi: restavratorlar har bosqichni «in detailed photographs» qayd etadi."),
    ],
  );
})();

const gap3 = (() => {
  const { fill, match } = kit(3);
  const words = match(
    R.gap,
    `Complete the summary using the list of words below. Choose the correct letter, A–H.\n\nSpider silk combines great strength with remarkable (1) ________, which makes it attractive for medical and industrial uses. However, spiders cannot be farmed like silkworms because they are (2) ________ and kill one another. Scientists have therefore placed silk genes in other organisms, but the proteins are so large and (3) ________ that these organisms struggle to make them. A further difficulty is reproducing the (4) ________ by which the spider turns liquid protein into a solid fibre.`,
    ['toughness', 'territorial', 'repetitive', 'spinning', 'colour', 'expensive', 'weight', 'harvest'],
  );
  const sent = fill(R.gap, `Complete the sentences below.\n${W.r2}`);
  const notes = fill(R.gap, `Complete the notes below.\n${W.r1}\n\n**Possible uses of artificial silk**`);
  return readingTest(
    R.gap,
    3,
    'Spinning Silk without Spiders',
    `Weight for weight, the silk that a spider uses to make the frame of its web and the line from which it hangs is stronger than steel. It is also extraordinarily tough, able to absorb a great deal of energy before it breaks, which is why a web can stop a flying insect without tearing. It is light, flexible, does not provoke a strong reaction from the human immune system, and is broken down naturally in the environment. Little wonder, then, that engineers and doctors have long dreamed of producing it in large quantities.

The obvious approach, keeping spiders in the way that silkworms have been kept for thousands of years, has never worked. Most spiders are territorial and, if crowded together, will attack and eat one another. They also produce only small amounts of silk. A few years ago, a team in Madagascar spent several years collecting silk from more than a million wild golden orb spiders, which were captured each morning, gently "milked" of their silk and released. The result was a single, spectacular golden cape, which was exhibited in museums around the world, but it was hardly a model for industrial production.

Since the 1990s, researchers have therefore tried a different strategy. Having identified the genes that instruct spiders to make silk proteins, they have inserted them into other organisms, which can be grown in large numbers. Bacteria, yeast, plants and silkworms have all been used, and one company even bred goats that produced silk proteins in their milk. The problem is that spider silk proteins are enormous molecules, made of the same short sequences repeated many hundreds of times, and microorganisms find it difficult to manufacture such long and repetitive proteins accurately. Many early attempts produced proteins that were much shorter than the natural ones, and fibres that were correspondingly weaker.

Even when the proteins can be made, turning them into a fibre is a challenge. Inside the spider, the silk proteins are stored as a concentrated liquid. As this liquid passes along a narrow duct towards the spinneret, its acidity changes, water is removed, and the proteins are stretched and lined up as the spider pulls the thread out of its body. This spinning process gives the fibre its remarkable structure, and it has proved very difficult to imitate in the laboratory. Most artificial fibres are made by forcing a protein solution through a fine nozzle into a chemical bath, a method that produces fibres with some, but not all, of the properties of natural silk.

Progress has nevertheless been made. Improved techniques have allowed microorganisms to produce proteins approaching the size of natural ones, and researchers have developed spinning methods that more closely copy the conditions in a spider's duct. A small number of companies have brought products to market, including a limited range of clothing and a lightweight shoe, although these remain expensive and are produced in modest quantities.

The most promising applications may lie in medicine. Because the body tolerates spider silk well, it could be used for surgical threads that are both strong and fine, and for thin tubes that guide the regrowth of damaged nerves. Researchers are also investigating silk coatings for medical implants and silk-based materials for repairing tendons. Further in the future, artificial silk might replace some of the plastics used in packaging, since it is broken down naturally rather than persisting in the environment for centuries.

Whether artificial spider silk will ever become an everyday material depends largely on cost. For the moment, it remains a remarkable substance that we understand far better than we can make.`,
    [
      words('(1) ________', 'a', "1-xatboshi: ipak po'latdan kuchli va «extraordinarily tough» — chidamlilik (toughness)."),
      words('(2) ________', 'b', "2-xatboshi: o'rgimchaklar «territorial» bo'lib, bir-birini yeydi — shuning uchun ularni boqib bo'lmaydi."),
      words('(3) ________', 'c', "3-xatboshi: oqsillar ulkan va bir xil qisqa ketma-ketliklardan iborat — «long and repetitive proteins»."),
      words('(4) ________', 'd', "4-xatboshi: suyuq oqsilni tolaga aylantirish — «This spinning process» — laboratoriyada takrorlash qiyin."),
      sent('The silk from more than a million spiders was used to make one ________.', ['cape', 'golden cape'], "2-xatboshi: natija — «a single, spectacular golden cape»."),
      sent('Some goats were bred to produce silk proteins in their ________.', 'milk', "3-xatboshi: bir kompaniya «goats that produced silk proteins in their milk» yetishtirgan."),
      sent('Most artificial fibres are made by forcing a protein solution through a nozzle into a ________.', 'chemical bath', "4-xatboshi: oqsil eritmasi «through a fine nozzle into a chemical bath» o'tkaziladi."),
      notes('strong, fine surgical ________', 'threads', "6-xatboshi: tana ipakni yaxshi qabul qilgani uchun u «surgical threads» uchun ishlatilishi mumkin."),
      notes('thin tubes to help damaged ________ grow again', 'nerves', "6-xatboshi: «thin tubes that guide the regrowth of damaged nerves»."),
      notes('a replacement for some plastics used in ________', 'packaging', "6-xatboshi: kelajakda ipak «some of the plastics used in packaging» o'rnini bosishi mumkin."),
    ],
  );
})();

// ═════════════════════════════════════════════════════════════════════════════
// READING · Variantli savollar
// ═════════════════════════════════════════════════════════════════════════════

const MCQ_HEAD = 'Choose the correct letter, A, B, C or D.';

const mcq1 = (() => {
  const q = kit(1).pick(R.mcq, MCQ_HEAD);
  return readingTest(
    R.mcq,
    1,
    'A Short History of the Umbrella',
    `Today, the umbrella is one of the most ordinary objects we own, and one of the most frequently lost. For most of its history, however, it was something quite different: a symbol of power and wealth, and a protection not against rain but against the sun.

Some of the earliest images of umbrella-like objects come from ancient Egypt and Assyria, where servants are shown holding large shades over the heads of kings and nobles. In these societies, being shaded was a sign of high rank, and ordinary people were rarely permitted to use such objects. In China, too, elaborate umbrellas were carried in processions, and the number of layers on an umbrella could indicate the status of its owner.

It was in China that the umbrella was first made waterproof. More than a thousand years ago, Chinese craftsmen began covering bamboo frames with paper that had been treated with oil, producing an umbrella that could keep off the rain. Oiled-paper umbrellas are still made by hand in some parts of China and Japan, though today they are bought mainly as decorations or gifts.

In Europe, umbrellas were used for centuries mainly by women, and mainly as sunshades. A man who carried one in the rain was likely to be laughed at. In the 1750s, a London traveller and writer named Jonas Hanway became famous for carrying an umbrella in wet weather. He was insulted in the street, especially by the drivers of horse-drawn cabs, who feared that umbrellas would reduce the number of people paying for rides when it rained. By the time of his death some thirty years later, however, umbrellas had become common among men as well as women.

Early European umbrellas were heavy, with frames made of wood or whalebone, and they were difficult to open and close. An important improvement came in 1852, when an English manufacturer introduced a frame with thin steel ribs, which was much lighter and stronger. Further changes followed in the twentieth century, including telescopic umbrellas that fold small enough to fit into a bag.

Despite these improvements, the basic design has changed surprisingly little. Inventors have proposed umbrellas that shine lights, umbrellas that cannot turn inside out in strong winds, and even devices that blow a curtain of air over the user's head. Few of these ideas have been commercially successful, and the simple umbrella, with its fabric canopy and folding ribs, remains much as it was more than a century ago.`,
    [
      q('According to the first paragraph, umbrellas were originally used', ['to show respect to visitors.', 'to protect people from the sun.', 'to carry goods to market.', 'to send signals over long distances.'], 'b', "1-xatboshi: tarixining ko'p qismida soyabon «a protection not against rain but against the sun» bo'lgan."),
      q('What does the writer say about umbrellas in ancient Egypt and Assyria?', ['They were made by servants.', 'They were sold in markets.', 'They showed that a person was important.', 'They were used by everyone.'], 'c', "2-xatboshi: soyada bo'lish «a sign of high rank» edi, oddiy odamlarga kamdan-kam ruxsat berilgan."),
      q('In China, the number of layers on an umbrella', ['showed how rich or important the owner was.', 'depended on the weather.', 'made it stronger in the wind.', 'was decided by the craftsman.'], 'a', "2-xatboshi: qatlamlar soni «could indicate the status of its owner»."),
      q('Chinese craftsmen made umbrellas waterproof by', ['using animal skin.', 'adding layers of silk.', 'treating paper with oil.', 'painting the bamboo frames.'], 'c', "3-xatboshi: bambuk ramalar «paper that had been treated with oil» bilan qoplangan."),
      q('Oiled-paper umbrellas today are mostly bought', ['by tourists for the rain.', 'as decorations or presents.', 'by collectors in Europe.', 'for use in ceremonies.'], 'b', "3-xatboshi: hozir ular «mainly as decorations or gifts» sotib olinadi."),
      q('Why did cab drivers dislike Jonas Hanway?', ['He refused to pay for rides.', 'He wrote articles criticising them.', 'They thought umbrellas would cost them customers.', 'He blocked the streets with his umbrella.'], 'c', "4-xatboshi: haydovchilar soyabonlar yomg'irda pul to'lab yuradigan yo'lovchilarni kamaytirishidan qo'rqqan."),
      q('What was the advantage of the frame introduced in 1852?', ['It could fit into a bag.', 'It was lighter and stronger.', 'It was made of whalebone.', 'It opened automatically.'], 'b', "5-xatboshi: ingichka po'lat qovurg'ali rama «much lighter and stronger» bo'lgan; sumkaga sig'adigani — XX asrda."),
      q('What point does the writer make in the final paragraph?', ['Modern umbrellas are much more complex than older ones.', 'Most new umbrella inventions have not sold well.', 'Umbrellas that shine lights are very popular.', 'The umbrella will soon be replaced by new technology.'], 'b', "Oxirgi xatboshi: yangi g'oyalarning «Few ... have been commercially successful», oddiy dizayn deyarli o'zgarmagan."),
    ],
  );
})();

const mcq2 = (() => {
  const q = kit(2).pick(R.mcq, MCQ_HEAD);
  return readingTest(
    R.mcq,
    2,
    'Why Do We Yawn?',
    `Yawning is one of the most common things that humans do, yet it remains surprisingly poorly understood. We yawn when we are tired, when we are bored and, notoriously, when we see someone else yawn. Even reading about yawning can be enough to trigger one. Humans begin yawning before they are born, and the behaviour is found in almost all vertebrates, from fish and birds to dogs and chimpanzees. Something so widespread, many scientists reason, must have a purpose. The difficulty lies in deciding what it is.

For a long time, the most popular explanation was that yawning increases the supply of oxygen to the blood. According to this theory, when we are tired or bored our breathing becomes shallow, oxygen levels fall, and a deep yawn restores the balance. The idea is simple and intuitive, but it has not survived testing. In a series of experiments in the 1980s, volunteers breathed air containing higher than normal levels of carbon dioxide, or pure oxygen. Neither made any difference to how often they yawned. Physical exercise, which greatly increases breathing, did not affect yawning either.

A more recent proposal is that yawning helps to cool the brain. The brain works best within a narrow temperature range, and a yawn, which draws a large amount of air into the mouth and increases blood flow in the face and skull, may help to bring warm blood away from the brain and replace it with cooler blood. Supporters of this theory point to studies showing that people yawn more often when they hold a warm pack to their forehead than when they hold a cold one. They have also found that people yawn more in moderate temperatures than in very hot or very cold weather, which is what the theory would predict: when the air is as hot as the body, breathing it in cannot provide any cooling, and when it is very cold, cooling is unnecessary.

Other researchers emphasise the role of yawning in changing levels of alertness. We tend to yawn at times of transition, such as just after waking, before going to sleep, or when moving from one activity to another. Athletes and performers often report yawning before a competition or a concert, which seems to contradict the idea that yawning is simply a sign of boredom. On this view, a yawn may help the brain to shift into a different state, although exactly how it might do so is not clear.

Then there is the question of contagious yawning. The tendency to yawn when others do appears to be largely limited to humans and a few other social animals, including chimpanzees and dogs, which can even catch yawns from their owners. Interestingly, young children rarely catch yawns before about the age of four or five, and some studies have found that people are more likely to catch a yawn from a family member or friend than from a stranger. This has led to the suggestion that contagious yawning is connected with empathy, the ability to understand and share the feelings of others.

The evidence for this link, however, is mixed. One large study found that the strongest predictor of how often people caught yawns was their age, with older people catching them less often, while measures of empathy made relatively little difference. It is possible that contagious yawning is related to social attention in a more general way, rather than to empathy in particular.

It may be that there is no single answer to the question of why we yawn. Yawning may have different functions in different situations, or it may have begun with one purpose and later acquired others. What is certain is that this simple, everyday act still has much to teach us about how our bodies and brains work.`,
    [
      q('What point does the writer make in the first paragraph?', ['Yawning is found only in mammals.', 'The purpose of yawning is not yet clear.', 'Yawning is mainly caused by boredom.', 'Scientists have lost interest in yawning.'], 'b', "1-xatboshi: esnash keng tarqalgan, lekin «The difficulty lies in deciding what it is» — maqsadi aniq emas."),
      q('The experiments of the 1980s showed that', ['breathing more oxygen reduced yawning.', 'exercise made people yawn more often.', 'the oxygen theory was probably wrong.', 'yawning raised oxygen levels in the blood.'], 'c', "2-xatboshi: CO2, sof kislorod va mashq esnash chastotasini o'zgartirmagan — nazariya «has not survived testing»."),
      q('According to the brain-cooling theory, people should yawn most when', ['the weather is extremely hot.', 'the air is a moderate temperature.', 'they are doing physical exercise.', 'they are about to fall asleep.'], 'b', "3-xatboshi: odamlar «yawn more in moderate temperatures» — havo tana kabi issiq bo'lsa sovutmaydi, juda sovuqda sovutish kerak emas."),
      q('What did the experiment with warm and cold packs suggest?', ['Cold packs made people feel more alert.', 'Warming the forehead increased yawning.', 'Temperature had no effect on yawning.', 'Yawning made the forehead cooler.'], 'b', "3-xatboshi: peshonaga iliq paket qo'yganlar sovuq paketdagilarga qaraganda ko'proq esnagan."),
      q('Why does the writer mention athletes and performers?', ['to show that yawning is not always linked to boredom', 'to prove that yawning improves performance', 'to explain why yawning is contagious', 'to suggest that nervous people yawn less'], 'a', "4-xatboshi: ular musobaqa yoki konsertdan oldin esnaydi, bu «seems to contradict the idea that yawning is simply a sign of boredom»."),
      q('What is said about contagious yawning in animals?', ['It is common in all vertebrates.', 'Dogs can catch yawns from humans.', 'Chimpanzees never catch yawns.', 'It is more common in animals than in humans.'], 'b', "5-xatboshi: itlar «can even catch yawns from their owners»."),
      q('Which of the following is true of young children?', ['They yawn less often than adults.', 'They rarely catch yawns before the age of four or five.', 'They catch yawns mainly from strangers.', 'They begin to yawn only after birth.'], 'b', "5-xatboshi: kichik bolalar «rarely catch yawns before about the age of four or five»; esnash tug'ilishdan oldin boshlanadi."),
      q('What did the large study find?', ['Empathy strongly affected contagious yawning.', 'Older people caught yawns less often.', 'Women caught yawns more often than men.', 'Friends rarely caught yawns from each other.'], 'b', "6-xatboshi: eng kuchli omil — yosh, «older people catching them less often»; empatiya kam farq qilgan."),
      q('What is the writer\'s conclusion?', ['The brain-cooling theory is correct.', 'Yawning has no real purpose.', 'Yawning may serve more than one purpose.', 'Further research on yawning is unnecessary.'], 'c', "Oxirgi xatboshi: yagona javob bo'lmasligi mumkin — «Yawning may have different functions in different situations»."),
    ],
  );
})();

const mcq3 = (() => {
  const q = kit(3).pick(R.mcq, MCQ_HEAD);
  return readingTest(
    R.mcq,
    3,
    'The Puzzle of the Placebo',
    `When a new medicine is tested, it is usually compared not with nothing at all but with a placebo: a pill or treatment that looks identical but contains no active ingredient. If patients who receive the real drug improve more than those who receive the placebo, the drug is judged to be effective. This design, known as the randomised controlled trial, is one of the foundations of modern medicine. Yet it rests on a curious fact. In many trials, a substantial proportion of patients given the placebo also improve, sometimes dramatically. For a long time, this placebo effect was regarded mainly as a nuisance, something to be subtracted from the results. In recent decades, it has become a subject of research in its own right.

Part of what is described as the placebo effect is not really an effect of the placebo at all. Many conditions improve naturally over time, and patients often enrol in trials when their symptoms are at their worst, so that some improvement would be expected regardless of treatment. Statisticians call this regression to the mean. Patients in trials may also receive more attention and better general care than usual, and they may, consciously or not, report improvements in order to please the researchers. When all these factors are taken into account, the genuine effect of receiving a placebo is smaller than the raw figures suggest. But it is not zero.

The clearest evidence comes from studies of pain. When patients are told that they are receiving a powerful painkiller, and are in fact given an inactive substance, many report less pain, and brain scans show changes in activity in the regions that process pain signals. In some experiments, the effect could be blocked by a drug that prevents the body's own natural painkillers from working, suggesting that the expectation of relief had caused the body to release these substances. The placebo, in other words, appears to work by activating mechanisms that the body already possesses.

Expectation is not the only route. Learning also plays a part. If a patient has repeatedly taken a drug that suppresses the immune system, for example, the body may learn to associate the experience of taking a pill, or even a particular taste, with the drug's effects, and a similar response can then be produced by the pill or taste alone. Such conditioned responses have been demonstrated in animals and, in a more limited way, in humans.

Perhaps the most surprising finding of recent years is that placebos can work even when patients know that they are taking them. In several studies, patients with chronic conditions were openly given pills that they were told contained no medicine, together with an explanation that such pills often produce improvements through the body's own processes. Many reported a reduction in their symptoms compared with patients who received no pills at all. The results have been modest and the studies small, but they challenge the long-held assumption that a placebo depends on deception.

Placebos also have a darker counterpart. If expectations of benefit can make people feel better, expectations of harm can make them feel worse. In trials, patients given a placebo frequently report side effects, often those that they were warned about when they agreed to take part. This so-called nocebo effect raises a difficult problem for doctors, who are obliged to inform patients of possible side effects, yet who may, by doing so, make those side effects more likely.

The growing understanding of the placebo has practical consequences. Researchers designing trials must take into account that placebo responses vary between countries, between conditions and over time; one analysis found that the response to placebos in trials of pain medicines had increased considerably over two decades in one country, making it harder for new drugs to show an advantage. Some doctors argue that the lessons of placebo research should be used more deliberately in ordinary care, for instance by paying more attention to the way treatments are explained to patients. Others remain cautious, warning that enthusiasm for the power of the mind must not lead to the neglect of treatments that work in more conventional ways. What is clear is that the placebo, long dismissed as nothing, has turned out to be very much something.`,
    [
      q('In the first paragraph, the writer says that the placebo effect was traditionally seen as', ['the main aim of medical trials.', 'an unwanted factor in trial results.', 'a proof that drugs are effective.', 'a new area of research.'], 'b', "1-xatboshi: uzoq vaqt placebo effekti «a nuisance, something to be subtracted from the results» deb qaralgan."),
      q('What is meant by regression to the mean?', ['Patients copying each other\'s symptoms.', 'Symptoms improving naturally after a severe period.', 'Researchers changing their results.', 'Placebos becoming weaker over time.'], 'b', "2-xatboshi: bemorlar alomatlari eng og'ir paytda tadqiqotga yoziladi, keyin tabiiy yaxshilanish kutiladi — bu «regression to the mean»."),
      q('According to the second paragraph, the true effect of receiving a placebo', ['is larger than trial figures suggest.', 'is smaller than the raw figures show but still exists.', 'cannot be measured in practice.', 'is caused only by extra attention from doctors.'], 'b', "2-xatboshi oxiri: barcha omillar hisobga olinsa effekt kichikroq, «But it is not zero»."),
      q('The experiments in which the effect was blocked by a drug suggest that placebos', ['reduce activity in the brain.', 'contain small amounts of painkiller.', 'cause the body to release its own painkillers.', 'work only for minor types of pain.'], 'c', "3-xatboshi: tananing tabiiy og'riq qoldiruvchilarini to'suvchi dori effektni to'xtatgan — kutish bu moddalarni ajralishiga sabab bo'lgan."),
      q('What does the fourth paragraph describe?', ['the role of learning in placebo responses', 'the dangers of immune-suppressing drugs', 'differences between animals and humans', 'a new method of testing medicines'], 'a', "4-xatboshi: «Learning also plays a part» — shartli refleks orqali tabletka yoki ta'm dori ta'sirini chaqiradi."),
      q('What is surprising about the studies described in the fifth paragraph?', ['Patients were deceived about their treatment.', 'Placebos worked even when patients knew what they were.', 'The results were very large.', 'Patients refused to take the pills.'], 'b', "5-xatboshi: bemorlar dori yo'qligini bilgan holda ham alomatlar kamaygan — aldov shart emasligi ko'rsatilgan."),
      q('How does the writer describe the evidence from open-label placebo studies?', ['conclusive and widely accepted', 'limited but significant', 'based on large international trials', 'contradicted by later research'], 'b', "5-xatboshi: natijalar «modest and the studies small», lekin ular eski taxminni shubha ostiga qo'yadi."),
      q('What problem does the nocebo effect create for doctors?', ['Patients refuse to take placebos.', 'Warning patients about side effects may make side effects more likely.', 'Side effects cannot be measured in trials.', 'Doctors are not allowed to mention side effects.'], 'b', "6-xatboshi: shifokorlar nojo'ya ta'sirlar haqida aytishi shart, lekin «by doing so, make those side effects more likely»."),
      q('Why does the writer mention the analysis of pain medicine trials?', ['to show that placebo responses can change over time', 'to prove that new painkillers are ineffective', 'to compare different countries\' health systems', 'to criticise the design of early trials'], 'a', "7-xatboshi: bir mamlakatda og'riq dorilari sinovlarida placebo javobi yigirma yil ichida «had increased considerably»."),
      q('Which statement best reflects the writer\'s view in the final paragraph?', ['Placebos should replace conventional treatments.', 'The placebo effect is less important than once thought.', 'Placebo research has real significance, but caution is needed.', 'Doctors should stop explaining treatments to patients.'], 'c', "Oxirgi xatboshi: amaliy oqibatlar bor, lekin ba'zilar ehtiyotkorlikka chaqiradi; xulosa — placebo «very much something»."),
    ],
  );
})();

// ═════════════════════════════════════════════════════════════════════════════
// LISTENING (audio yo'q — draft; admin transkriptdan TTS bilan yasaydi)
// ═════════════════════════════════════════════════════════════════════════════

const listeningTest = (topic: string, d: Lvl, title: string, transcript: string, questions: SeedQuestion[]): SeedTest => ({
  exam: 'ielts',
  subject: 'listening',
  kind: 'practice',
  title: `${topic} · ${LEVEL[d]}: ${title}`,
  topic,
  minutes: 12,
  draft: true,
  sections: [{ title: 'Listening', minutes: 12, scoreKey: 'listening', skill: 'listening', audioPlays: 1, transcript, questions }],
});

const listenForm = (() => {
  const { fill } = kit(1);
  const form = fill(L.form, `Complete the form below.\n${W.l1n}\n\n**City Adult Learning Centre — Course Enquiry**`);
  const table = fill(L.form, `Complete the table and notes below.\n${W.l1n}\n\n| Item | Cost |\n|---|---|\n| Course fee (ten weeks) | £(1) ________ |\n| Textbook | £(2) ________ |\n\nClassroom: Room (3) ________, second floor\nBring: a small (4) ________\nTeacher: Ms (5) ________`);
  return listeningTest(
    L.form,
    1,
    'Evening language course',
    `NARRATOR: You will hear a man phoning an adult learning centre to enrol on an evening language course. First, you have some time to look at the questions.
A: Good afternoon, City Adult Learning Centre, Rachel speaking. How can I help you?
B: Hello. I'm interested in one of your evening language courses, and I was wondering whether there are still places for the autumn term.
A: There are on most of them, yes. Let me take a few details first. What's your name, please?
B: Robert Ashworth.
A: Could you spell your surname for me?
B: Yes, it's A-S-H-W-O-R-T-H.
A: Thank you. And your address?
B: It's 42 Clifton Road, in Eastfield. That's C-L-I-F-T-O-N.
A: 42 Clifton Road. Lovely. Now, which language were you thinking of?
B: Well, I originally wanted to do Spanish, but I looked on your website and it said the Spanish course was full.
A: I'm afraid it is. We've had a lot of interest this year.
B: That's what I thought. So I'd like to do Italian instead. My wife and I are going to Italy next summer.
A: Italian, fine. And what level would you say you are? We have beginner, intermediate and advanced classes.
B: I've done a little bit using an app on my phone, but honestly, I can hardly say anything, so I'd better start as a beginner.
A: That's probably wise. The beginner class runs on Monday and Wednesday evenings, from six thirty to eight thirty, and you choose one of the two.
B: Monday would be easiest for me.
A: Let me check. Oh, I'm sorry, the Monday group is full now. There are still places on Wednesday.
B: Wednesday it is, then.
NARRATOR: Before you hear the rest of the conversation, you have some time to look at the table and notes.
B: Can you tell me about the cost?
A: Of course. The full fee for the ten-week course is one hundred and fifty pounds. But do you live in the city?
B: Yes, I do.
A: Then you're entitled to the residents' discount, which is thirty pounds, so you'd pay one hundred and twenty.
B: That's good. Is there a textbook?
A: There is. It costs eighteen pounds, and you can buy it from us on the first evening. Some people borrow it from the library, but there are only a couple of copies, so I wouldn't rely on that.
B: I'll buy one, then. Where will the classes be?
A: In the main building, in Room two-one-four, which is on the second floor. There's a lift just inside the entrance.
B: Room two-one-four. And do I need to bring anything?
A: Just something to write with, and the teacher always recommends that students bring a small dictionary. A paper one is better than a phone, because phones aren't allowed in class.
B: Fine. And who's the teacher?
A: It's Ms Ferrante. She's from Milan originally, and she's very popular. That's F-E-R-R-A-N-T-E.
B: Thanks. That all sounds great.
A: You're welcome. I'll email you a confirmation this afternoon.`,
    [
      form('Name: Robert ________', 'Ashworth', "Audio: familiya harflab aytiladi — A-S-H-W-O-R-T-H."),
      form('Address: 42 ________ Road, Eastfield', 'Clifton', "Audio: «42 Clifton Road», ko'cha nomi C-L-I-F-T-O-N deb harflanadi."),
      form('Language: ________', 'Italian', "Audio: ispan tili kursi to'lgan, shuning uchun «I'd like to do Italian instead»."),
      form('Level: ________', ['beginner', 'beginners'], "Audio: ilova orqali biroz o'rgangan, lekin «I'd better start as a beginner»."),
      form('Day: ________ evenings, 6.30–8.30', 'Wednesday', "Audio: dushanba guruhi to'lgan — «Wednesday it is, then». Monday — chalg'ituvchi."),
      table('(1) ________', '120', "Audio: to'liq narx 150 funt, lekin shahar aholisiga 30 funt chegirma — «you'd pay one hundred and twenty»."),
      table('(2) ________', '18', "Audio: darslik «costs eighteen pounds» va birinchi kechada sotib olinadi."),
      table('(3) ________', '214', "Audio: darslar «in Room two-one-four, which is on the second floor»."),
      table('(4) ________', 'dictionary', "Audio: o'qituvchi «a small dictionary» olib kelishni tavsiya qiladi; telefon darsda ishlatilmaydi."),
      table('(5) ________', 'Ferrante', "Audio: o'qituvchi — Ms Ferrante, F-E-R-R-A-N-T-E deb harflanadi."),
    ],
  );
})();

const listenMcq = (() => {
  const q = kit(2).pick(L.mcq, 'Choose the correct letter, A, B or C.');
  return listeningTest(
    L.mcq,
    2,
    'A community garden',
    `NARRATOR: You will hear a local radio presenter interviewing Hannah Clarke, who started a community garden in her town. First, you have some time to look at the questions.
A: My guest this morning is Hannah Clarke, who set up the Riverside Community Garden six years ago. Welcome, Hannah.
B: Thank you. It's lovely to be here.
A: So, how did it all begin? Was it the council's idea?
B: People often think so, but no. The council owned the land, but it had been empty for years and was covered in rubbish. A group of us who lived nearby got fed up with looking at it, so we started clearing it ourselves at weekends. Only once we'd done that did the council agree to let us use it as a garden.
A: And what was the hardest thing at the beginning? Finding enough helpers?
B: Surprisingly, that was never a problem. And we've had very little trouble with vandalism, which people had warned us about. The real difficulty was the soil. The site had once been used by a factory, and tests showed that the ground wasn't safe for growing food. So we had to build raised beds and bring in new soil, which took most of our first year.
A: Who are your volunteers? I imagine a lot of retired people?
B: That's what everyone expects. We do have some, and a few students from the college come along in term time. But the biggest group by far is families with young children. Parents tell me it's one of the few places where their children can get muddy and nobody minds.
A: What happens to all the vegetables you grow?
B: Volunteers can take a little home, of course, and we've talked about selling some at the Saturday market. But most of it goes to the food bank in the town centre, which supports families who are struggling. Last year we gave them nearly two tonnes of fresh vegetables.
A: That's impressive. You also run events, don't you?
B: Yes. We have cooking classes once a month, which are always full, and a seed swap in the spring. But the event that really brings people in is the harvest festival in September. Last year over five hundred people came, and we had music, food stalls and competitions for the biggest pumpkin.
A: How is the garden funded?
B: We sell a few plants in the spring, which helps, and the council gave us a small grant to start with. But these days most of our money comes from local businesses, several of which sponsor a bed each year. They put up a little sign with their name on it.
A: And what's next for the garden?
B: We've just finished building a greenhouse, which means we can start seedlings earlier. We'd love a pond one day, but that's expensive. What we're actually doing next year is putting in two beehives. One of our volunteers is an experienced beekeeper, and the bees will help to pollinate everything.
A: People often say gardening is good for your health. Is that something you've noticed?
B: Definitely. I think people assume it's mainly about the exercise, and of course digging is hard work. But what volunteers tell me again and again is that they feel calmer. They come in after a stressful week and an hour later they've forgotten about it.
A: If listeners would like to get involved, what should they do?
B: There's no need to phone or register online. Just come along on any Saturday morning between nine and twelve, and someone will show you around.
A: And finally, what would you say to someone thinking of starting a garden in their own area?
B: Don't try to do everything at once. We made that mistake. Start with a small area, get it working well, and then expand. People will join you once they see what you've done.
A: Hannah Clarke, thank you very much.`,
    [
      q('How did the garden begin?', ['The council offered the land to local people.', 'Local residents cleared an empty site.', 'A school needed space for its pupils.'], 'b', "Audio: kengash g'oyasi emas; yaqin atrofda yashovchilar «started clearing it ourselves at weekends»."),
      q('What was the main difficulty at the start?', ['the quality of the soil', 'a shortage of volunteers', 'damage caused by vandals'], 'a', "Audio: ko'ngillilar va vandalizm muammo bo'lmagan; «The real difficulty was the soil» — yer oziq-ovqat uchun xavfsiz emas edi."),
      q('Most of the volunteers are', ['retired people.', 'families with young children.', 'college students.'], 'b', "Audio: nafaqaxo'rlar va talabalar bor, lekin «the biggest group by far is families with young children»."),
      q('Most of the vegetables grown in the garden are', ['sold at a market.', 'taken home by volunteers.', 'given to a food bank.'], 'c', "Audio: bozorda sotish faqat muhokama qilingan; «most of it goes to the food bank»."),
      q('Which event attracts the most people?', ['the cooking classes', 'the seed swap', 'the harvest festival'], 'c', "Audio: «the event that really brings people in is the harvest festival» — 500 dan ortiq odam kelgan."),
      q('Where does most of the garden’s money come from now?', ['selling plants', 'a council grant', 'local businesses'], 'c', "Audio: o'simlik savdosi va boshlang'ich grant bor edi, lekin «most of our money comes from local businesses»."),
      q('What will be added to the garden next year?', ['beehives', 'a pond', 'a greenhouse'], 'a', "Audio: issiqxona endi qurib bitkazilgan, hovuz qimmat; kelasi yil «putting in two beehives»."),
      q('According to Hannah, volunteers mainly say that gardening', ['helps them to feel less stressed.', 'gives them physical exercise.', 'improves their diet.'], 'a', "Audio: odamlar asosiy foyda mashq deb o'ylaydi, lekin ko'ngillilar «they feel calmer» deydi."),
      q('People who want to volunteer should', ['phone the garden first.', 'register on the website.', 'come on a Saturday morning.'], 'c', "Audio: «There's no need to phone or register online. Just come along on any Saturday morning»."),
      q('What is Hannah’s advice to people starting a garden?', ['Begin with a small area.', 'Ask the council for support first.', 'Grow only vegetables at first.'], 'a', "Audio: «Start with a small area, get it working well, and then expand»."),
    ],
  );
})();

const listenMap = (() => {
  const { match } = kit(2);
  const campus = `**Map of the university campus** (north is at the top)\n\n| Area A | Library | Area B |\n|---|---|---|\n| Area C | Main square | Area D |\n| Area E | Area F | Area G |\n| Car park | Main gate | Area H |`;
  const sports = `**Ground floor of the sports centre**\n\n| Area A | Area B | Area C |\n|---|---|---|\n| Reception | Corridor | Area D |\n| Entrance | Area E | Area F |`;
  const c = match(L.map, `Label the map below. Choose the correct letter, A–H.\n\n${campus}`, ['Area A', 'Area B', 'Area C', 'Area D', 'Area E', 'Area F', 'Area G', 'Area H']);
  const s = match(L.map, `Label the plan below. Choose the correct letter, A–F.\n\n${sports}`, ['Area A', 'Area B', 'Area C', 'Area D', 'Area E', 'Area F']);
  return listeningTest(
    L.map,
    2,
    'Campus orientation',
    `NARRATOR: You will hear a student union officer giving new students a short tour of their university campus. First, you have some time to look at the map.
A: Hi everyone, and welcome to your first day. I'm Jess, and I'm the welfare officer at the student union. We're standing at the main gate, which is at the bottom of the map in your welcome pack, with the car park on our left. I'm going to point out a few buildings you'll need in your first few weeks.
A: First of all, student services. This is where you go if you have any problems with your fees, your timetable or your student card. Walk straight through the gate and into the main square, and student services is the building directly on the right-hand side of the square, on its eastern side.
A: Next, the health centre. You'll need to register with the doctor there in your first week. It's very close to where we are now: just to the right of the main gate, in the bottom right-hand corner of the map.
A: Those of you studying chemistry or biology will spend a lot of time in the science building. That's at the top of the map, at the north-west corner, to the left of the library.
A: The bookshop is the first building you reach after coming through the main gate. It's right in front of us, between the gate and the main square, so you really can't miss it.
A: The sports centre is right at the top of the map too, but on the other side, to the right of the library, in the north-east corner. I'll tell you more about it in a minute.
A: And finally, if you have any questions about your room in halls, you need the accommodation office. That's on the opposite side of the main square from student services, so on the western side of the square. The building to the right of the bookshop, by the way, is a new lecture theatre which won't open until next year.
NARRATOR: Now look at the plan of the sports centre.
A: Right, now the sports centre. Membership is free for students, and there's a plan of the ground floor on the back of your map. You go in through the entrance in the bottom left-hand corner, and reception is directly in front of you as you come in.
A: The climbing wall is one of the most popular things in the centre. It's at the far end of the building, in the top right-hand corner of the plan, because it needs a very high ceiling.
A: The changing rooms are immediately to the right of the entrance, along the bottom of the plan, so you can get changed before you go anywhere else.
A: There's a small café, which does good smoothies. To find it, walk past reception and it's directly behind it, in the top left-hand corner.
A: And the swimming pool is on the right-hand side of the corridor that runs through the middle of the building. So from reception, go straight along the corridor, and the pool is on your right, on the eastern side.
A: OK, let's go and get your student cards.`,
    [
      c('student services', 'd', "Audio: talabalar xizmati — «directly on the right-hand side of the square, on its eastern side», ya'ni D."),
      c('health centre', 'h', "Audio: «just to the right of the main gate, in the bottom right-hand corner of the map» — H."),
      c('science building', 'a', "Audio: «at the north-west corner, to the left of the library» — A."),
      c('bookshop', 'f', "Audio: kitob do'koni darvoza va bosh maydon orasida — «right in front of us», ya'ni F. G esa yangi ma'ruza zali."),
      c('sports centre', 'b', "Audio: «to the right of the library, in the north-east corner» — B."),
      c('accommodation office', 'c', "Audio: talabalar xizmatining qarshisida, «on the western side of the square» — C."),
      s('climbing wall', 'c', "Audio: «at the far end of the building, in the top right-hand corner of the plan» — C."),
      s('changing rooms', 'e', "Audio: «immediately to the right of the entrance, along the bottom of the plan» — E."),
      s('café', 'a', "Audio: qabulxonadan o'tib, «directly behind it, in the top left-hand corner» — A."),
      s('swimming pool', 'd', "Audio: suzish havzasi «on the right-hand side of the corridor ... on the eastern side» — D."),
    ],
  );
})();

const listenLecture = (() => {
  const { fill } = kit(3);
  const n = fill(L.lecture, `Complete the notes below.\n${W.l1}\n\n**A short history of glass**`);
  return listeningTest(
    L.lecture,
    3,
    'A short history of glass',
    `NARRATOR: You will hear part of a lecture on the history of glass. First, you have some time to look at the notes.
A: Good morning, everyone. In today's lecture in our series on the history of materials, I'm going to talk about glass, a substance so familiar that we hardly notice it, yet one with a remarkably long and interesting history.
A: Glass actually existed in nature long before people learned to make it. When lava from volcanoes cools very quickly, it can form a black, glassy rock called obsidian. Because it breaks with very sharp edges, obsidian was used by prehistoric people to make knives and arrowheads, and it was traded over long distances.
A: The first glass made by humans seems to have appeared in Mesopotamia, in what is now Iraq and Syria, about four and a half thousand years ago. Interestingly, it wasn't used for containers or windows at first. The earliest glass objects we have are beads, which were valued as highly as precious stones.
A: Around a thousand years later, craftsmen began to make small glass vessels, mainly for expensive perfumes and oils. They did this by shaping hot glass around a core made of clay, which was attached to a metal rod. Once the glass had cooled, the clay core was scraped out. It was a slow process, and glass remained a luxury.
A: Everything changed with the invention of glassblowing, probably in the first century BC, somewhere on the eastern coast of the Mediterranean. By blowing air through a hollow tube into a ball of molten glass, a skilled worker could produce a vessel in minutes rather than hours. The technique spread rapidly through the Roman Empire, and glass became cheap enough for ordinary households to use. The Romans were also the first to use glass in windows, although Roman window glass was thick and not very clear.
A: Let's move forward to Venice in the Middle Ages, which became the most famous glassmaking centre in Europe. In 1291, the city authorities ordered all glassmakers to move their furnaces to the nearby island of Murano. The official reason was the danger of fire, since most buildings in Venice were made of wood. But it also made it easier to keep the glassmakers' techniques secret. In fact, glassmakers were forbidden to leave the republic, and those who tried could face severe punishment.
A: In the fifteenth century, a Venetian glassmaker developed a remarkably clear glass known as cristallo. It was used for fine drinking glasses and, importantly, for making mirrors, which became one of Venice's most profitable exports.
A: For most of history, flat glass for windows was difficult and expensive to produce, and it was often uneven. The modern solution came only in the 1950s, when a British engineer developed the float glass process. In this method, molten glass is poured onto a bath of liquid tin. The glass floats on the tin and spreads out into a perfectly flat, smooth sheet, which is then slowly cooled. Almost all the window glass in the world is now made in this way.
A: And glass continues to find new uses. Perhaps the most important today is the optical fibre, a thread of extremely pure glass thinner than a human hair. Pulses of light travelling along these fibres carry enormous amounts of data, and they form the backbone of the internet. So the next time you send a message, remember that it probably travelled, for at least part of its journey, through glass.`,
    [
      n('Obsidian forms when lava from ________ cools quickly.', ['volcanoes', 'volcanos'], "Audio: «When lava from volcanoes cools very quickly» obsidian hosil bo'ladi."),
      n('The earliest man-made glass objects were ________.', 'beads', "Audio: idish yoki deraza emas — «The earliest glass objects we have are beads»."),
      n('Early vessels were made by shaping glass around a core of ________.', 'clay', "Audio: issiq shisha «around a core made of clay» shakllantirilgan, keyin loy qirib olingan."),
      n('Glassblowing began on the eastern coast of the ________.', 'Mediterranean', "Audio: shisha puflash «somewhere on the eastern coast of the Mediterranean» paydo bo'lgan."),
      n('The Romans were the first to use glass in ________.', 'windows', "Audio: «The Romans were also the first to use glass in windows»."),
      n('Venetian glassmakers were moved to Murano officially because of the risk of ________.', 'fire', "Audio: rasmiy sabab — «the danger of fire», chunki Venetsiya binolari yog'ochdan edi; sir saqlash — qo'shimcha sabab."),
      n('Glassmakers were not allowed to ________ the republic.', 'leave', "Audio: «glassmakers were forbidden to leave the republic»."),
      n('Cristallo was used to make drinking glasses and ________.', 'mirrors', "Audio: cristallo nozik qadahlar va «for making mirrors» ishlatilgan."),
      n('In the float process, molten glass is poured onto liquid ________.', 'tin', "Audio: «molten glass is poured onto a bath of liquid tin»."),
      n('Optical fibres carry huge amounts of ________.', 'data', "Audio: optik tolalardagi yorug'lik impulslari «carry enormous amounts of data»."),
    ],
  );
})();

// ═════════════════════════════════════════════════════════════════════════════
// WRITING (3 × Task 1 Academic, 3 × Task 2)
// ═════════════════════════════════════════════════════════════════════════════

const W_T1 = 'Task 1: grafik va diagramma';
const W_T2 = 'Task 2: insho';
const T1_END = '\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.';
const T2_END = '\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.';
const T1_TIP =
  "Tuzilma: kirish (savolni o'z so'zlaringiz bilan), overview (2–3 asosiy tendensiya), 2 ta asosiy xatboshi. Raqamlarni guruhlab taqqoslang, shaxsiy fikr va sabab qo'shmang. Kamida 150 so'z.";
const T2_TIP =
  "Baholash mezonlari: Task Response, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy. Savolning har bir qismiga javob bering, pozitsiyangiz aniq bo'lsin, har xatboshida bitta asosiy g'oya, izoh va misol. Kamida 250 so'z.";

const writingTest = (task: '1' | '2', d: Lvl, title: string, body: string, tip: string): SeedTest => {
  const topic = task === '1' ? W_T1 : W_T2;
  return {
    exam: 'ielts',
    subject: 'writing',
    kind: 'practice',
    variant: 'academic',
    title: `${topic} · ${LEVEL[d]}: ${title}`,
    topic,
    minutes: task === '1' ? 20 : 40,
    sections: [
      {
        title: `Writing Task ${task}`,
        minutes: task === '1' ? 20 : 40,
        scoreKey: 'writing',
        skill: 'writing',
        questions: [
          {
            type: 'writing',
            prompt: `You should spend about ${task === '1' ? 20 : 40} minutes on this task.\n\n${body}${task === '1' ? T1_END : T2_END}`,
            options: { task, minWords: task === '1' ? 150 : 250 },
            explanation: tip,
            topic,
            difficulty: d,
          },
        ],
      },
    ],
  };
};

const writingPractice: SeedTest[] = [
  writingTest(
    '1',
    1,
    'Electricity sources (pie charts)',
    `The pie charts below show the sources of electricity in one country in 2000 and 2020 (data in the table).\n\n**Sources of electricity (% of total)**\n\n| Source | 2000 | 2020 |\n|---|---|---|\n| Coal | 46 | 18 |\n| Natural gas | 30 | 35 |\n| Nuclear | 15 | 12 |\n| Wind and solar | 2 | 27 |\n| Hydroelectric | 7 | 8 |`,
    "Ikki doiraviy diagrammani taqqoslang: ko'mir ulushi keskin kamaygan (46% → 18%), shamol va quyosh esa 2% dan 27% gacha o'sgan; gaz 2020-yilda eng katta manbaga aylangan. Kichik o'zgarishlarni (gidro, atom) bitta gapda guruhlang. " + T1_TIP,
  ),
  writingTest(
    '1',
    2,
    'Olive oil production (process)',
    `The diagram below shows the stages in the production of olive oil (the stages are listed in order in the table).\n\n| Stage | What happens |\n|---|---|\n| 1 | Olives are picked by hand or by machine between October and December. |\n| 2 | The olives are taken to the mill within 24 hours. |\n| 3 | Leaves and small branches are removed, and the olives are washed. |\n| 4 | The olives, including the stones, are crushed into a paste. |\n| 5 | The paste is mixed slowly for 30–40 minutes. |\n| 6 | A centrifuge separates the oil from the water and solid material. |\n| 7a | The oil is stored in steel tanks, then bottled and labelled. |\n| 7b | The solid waste is dried and used as fuel or fertiliser. |`,
    "Jarayon diagrammasida overview: bosqichlar soni, boshlanishi va oxiri hamda jarayon ikki mahsulotga (moy va chiqindi) bo'linishini ayting. Majhul nisbat (are picked, is crushed) va ketma-ketlik so'zlari (first, after that, once, finally) yuqori ball beradi. " + T1_TIP,
  ),
  writingTest(
    '1',
    3,
    'Visitors to city attractions (table)',
    `The table below shows the number of visitors (in thousands) to five attractions in one city in 2013 and 2023.\n\n**Visitors per year (thousands)**\n\n| Attraction | 2013 | 2023 |\n|---|---|---|\n| City museum | 420 | 380 |\n| Botanical garden | 150 | 310 |\n| Old fortress | 290 | 300 |\n| Science centre | 210 | 460 |\n| Art gallery | 180 | 140 |`,
    "Jadvalda eng muhim xususiyatlarni tanlang: fan markazi va botanika bog'i ikki baravardan ko'proq o'sgan, muzey va galereya kamaygan, qal'a deyarli o'zgarmagan; 2023-yilda yetakchi o'zgargan (muzey o'rniga fan markazi). Ko'rsatkichlarni o'sgan / kamaygan guruhlarga ajrating. " + T1_TIP,
  ),
  writingTest(
    '2',
    1,
    'Schools and preparation for work (opinion)',
    `Write about the following topic:\n\nSome people believe that the main purpose of schools is to prepare students for the world of work.\n\nTo what extent do you agree or disagree?`,
    "«To what extent do you agree or disagree» — fikr inshosi: pozitsiyangizni kirishda aniq ayting (to'liq rozi, qisman rozi yoki rozi emas) va butun insho davomida o'zgartirmang. Qisman rozilikda ikkala tomonga alohida xatboshi ajrating. " + T2_TIP,
  ),
  writingTest(
    '2',
    2,
    'Large companies or small businesses (discussion)',
    `Write about the following topic:\n\nSome people think it is better to work for a large company, while others prefer to work for a small business.\n\nDiscuss both these views and give your own opinion.`,
    "«Discuss both views and give your own opinion»: har bir nuqtai nazarga alohida xatboshi (sabab + misol), o'z fikringiz kirishda va xulosada bo'lsin. Faqat bitta tomonni yoritish Task Response balini 5 dan oshirmaydi. " + T2_TIP,
  ),
  writingTest(
    '2',
    3,
    'Living alone (two-part question)',
    `Write about the following topic:\n\nIn many countries, an increasing number of people are choosing to live alone.\n\nWhy is this happening? Is this a positive or a negative development?`,
    "Ikki qismli savol: birinchi asosiy xatboshida sabablar (iqtisodiy mustaqillik, kech turmush qurish, shaharlashuv), ikkinchisida ijobiy yoki salbiy ekani haqidagi aniq fikringiz. Ikkala savolga ham teng e'tibor bering. " + T2_TIP,
  ),
];

// ═════════════════════════════════════════════════════════════════════════════
// SPEAKING (6 to'plam: Part 1 × 2, Part 2 × 2, Part 3 × 2)
// ═════════════════════════════════════════════════════════════════════════════

const S1 = "Part 1: o'zingiz haqingizda";
const S2 = 'Part 2: monolog (kartochka)';
const S3 = 'Part 3: muhokama';
const P1_TIP = "Part 1 da 2–3 gapli tabiiy javob bering: javob + sabab yoki misol. Yod olingan matnga o'xshamasin; ravonlik, lug'at, grammatika va talaffuz baholanadi.";
const P2_TIP =
  "1 daqiqa tayyorgarlikda har bir band uchun 2–3 kalit so'z yozing va 2 daqiqa to'xtamay gapiring. Bandlarni tartib bilan yoriting, oxirgi «explain» bandiga eng ko'p vaqt ajrating va zamonlarni to'g'ri ishlating.";
const P3_TIP =
  "Part 3 da fikringizni sabab, misol va qarama-qarshi nuqtai nazar bilan kengaytiring (40–60 soniya). Umumiy (jamiyat darajasidagi) mulohaza, taqqoslash va taxmin iboralari (it depends on, in the long run, I'd imagine that) yuqori ball beradi.";

const speakingTest = (topic: string, d: Lvl, title: string, minutes: number, questions: SeedQuestion[]): SeedTest => ({
  exam: 'ielts',
  subject: 'speaking',
  kind: 'practice',
  title: `${topic} · ${LEVEL[d]}: ${title}`,
  topic,
  minutes,
  sections: [{ title: `Speaking ${topic.split(':')[0]}`, minutes, scoreKey: 'speaking', skill: 'speaking', questions }],
});
const sp1 = (d: Lvl) => (prompt: string): SeedQuestion => ({ type: 'speaking', prompt, options: { part: '1', prepSec: 0, speakSec: 30 }, explanation: P1_TIP, topic: S1, difficulty: d });
const sp2 = (d: Lvl) => (title: string, cue: [string, string, string, string]): SeedQuestion => ({
  type: 'speaking',
  prompt: `${title}\n\nYou should say:\n- ${cue[0]}\n- ${cue[1]}\n- ${cue[2]}\n\nand ${cue[3]}\n\nYou will have to talk about the topic for one to two minutes. You have one minute to think about what you are going to say. You can make some notes to help you if you wish.`,
  options: { part: '2', prepSec: 60, speakSec: 120, cue: [...cue] },
  explanation: P2_TIP,
  topic: S2,
  difficulty: d,
});
const sp3 = (d: Lvl) => (prompt: string): SeedQuestion => ({ type: 'speaking', prompt, options: { part: '3', prepSec: 0, speakSec: 60 }, explanation: P3_TIP, topic: S3, difficulty: d });

const speakingPractice: SeedTest[] = [
  speakingTest(S1, 1, 'Daily routine and weather', 6, [
    "Let's talk about your daily routine. What time do you usually get up on weekdays?",
    'What is the busiest part of your day?',
    'Do you prefer to have the same routine every day, or do you like variety? Why?',
    "Now let's talk about the weather. What kind of weather do you like most?",
    'Does the weather ever change your plans? How?',
    'Is there a season in your country that you particularly dislike? Why?',
  ].map(sp1(1))),
  speakingTest(S1, 2, 'Friends and food', 6, [
    "Let's talk about friends. How often do you meet your friends?",
    'What do you usually do together?',
    'Is it easy for you to make new friends? Why or why not?',
    "Now let's talk about food. What is a typical meal in your family?",
    'Have your eating habits changed since you were a child?',
    'Do you enjoy cooking for other people? Why or why not?',
  ].map(sp1(2))),
  speakingTest(S2, 2, 'A skill and a piece of good news', 10, [
    sp2(2)('Describe a skill that you would like to learn in the future.', ['what the skill is', 'how you would learn it', 'how long you think it would take', 'explain why you would like to learn this skill.']),
    sp2(2)('Describe a time when you received some good news.', ['what the news was', 'how you received it', 'who you shared it with', 'explain why the news was important to you.']),
  ]),
  speakingTest(S2, 3, 'A building and a piece of advice', 10, [
    sp2(3)('Describe a building in your town or city that you find interesting.', ['where it is', 'what it looks like', 'what it is used for', 'explain why you find it interesting.']),
    sp2(3)('Describe a piece of advice you received that turned out to be useful.', ['who gave you the advice', 'what the advice was', 'what situation you were in', 'explain why the advice was useful.']),
  ]),
  speakingTest(S3, 2, 'Education and learning', 8, [
    'What are the most important qualities of a good teacher?',
    'Do you think students learn more from teachers or from each other? Why?',
    'Should schools teach practical skills such as cooking and managing money?',
    'How has technology changed the way people learn new skills?',
    'Do you think it is ever too late to learn something new? Why or why not?',
  ].map(sp3(2))),
  speakingTest(S3, 3, 'Cities and the environment', 8, [
    'Why do so many people move from the countryside to cities?',
    'What can city authorities do to make cities greener?',
    'Do you think individuals or governments have more responsibility for protecting the environment?',
    'How might cities look different in fifty years’ time?',
    'Is economic growth always in conflict with protecting the environment? Why or why not?',
  ].map(sp3(3))),
];

// ═════════════════════════════════════════════════════════════════════════════

const tests: SeedTest[] = [
  tfng1,
  tfng2,
  tfng3,
  ynng1,
  ynng2,
  ynng3,
  head1,
  head2,
  head3,
  gap1,
  gap2,
  gap3,
  mcq1,
  mcq2,
  mcq3,
  listenForm,
  listenMcq,
  listenMap,
  listenLecture,
  ...writingPractice,
  ...speakingPractice,
];

export default tests;
