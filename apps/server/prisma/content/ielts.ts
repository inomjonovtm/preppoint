/**
 * IELTS kontenti: daraja testi, 2 ta Academic mock, mavzular bo'yicha mashqlar va Listening namunasi (qoralama).
 * Barcha matnlar va savollar Marra uchun yozilgan original material; rasmiy IELTS / Cambridge materiallaridan olinmagan.
 */
import type { SeedTest, SeedQuestion } from './types';
import { ieltsTable } from './tables';

const TFNG = 'True / False / Not Given';
const YNNG = 'Yes / No / Not Given';
const HEAD = 'Sarlavhalarni moslash';
const GAP = "Gap va xulosa to'ldirish";
const MCQ = 'Variantli savollar';

const LIMIT = {
  1: 'Write ONE WORD ONLY from the passage.',
  2: 'Write NO MORE THAN TWO WORDS from the passage.',
  '2n': 'Write NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage.',
} as const;

const tf = (prompt: string, correct: 'true' | 'false' | 'not_given', explanation: string): SeedQuestion => ({ type: 'tfng', prompt, correct, explanation, topic: TFNG });
const yn = (prompt: string, correct: 'yes' | 'no' | 'not_given', explanation: string): SeedQuestion => ({ type: 'ynng', prompt, correct, explanation, topic: YNNG });
const mc = (prompt: string, options: string[], correct: 'a' | 'b' | 'c' | 'd', explanation: string): SeedQuestion => ({ type: 'single', prompt, options, correct, explanation, topic: MCQ });
const gap = (limit: keyof typeof LIMIT, sentence: string, correct: string | string[], explanation: string): SeedQuestion => ({
  type: 'short',
  prompt: `${LIMIT[limit]}\n\n${sentence}`,
  correct,
  explanation,
  topic: GAP,
});
const heads = (prompt: string, left: string[], right: string[], correct: Record<string, string>, explanation: string): SeedQuestion => ({
  type: 'matching',
  prompt,
  options: { left, right },
  correct,
  explanation,
  topic: HEAD,
});
const essay = (task: 1 | 2, prompt: string, explanation: string, topic?: string): SeedQuestion => ({ type: 'writing', prompt, options: { task }, explanation, ...(topic ? { topic } : {}) });
const talk = (prompt: string, explanation: string, topic?: string): SeedQuestion => ({ type: 'speaking', prompt, explanation, ...(topic ? { topic } : {}) });

const T2_TIP =
  "Imtihonchilar to'rt mezonni baholaydi: savolga to'liq javob (Task Response), izchillik va bog'lanish, lug'at boyligi, grammatik xilma-xillik va aniqlik. Kamida 250 so'z yozing, pozitsiyangizni kirish va xulosada aniq bildiring.";
const T1_TIP =
  "Task 1 da asosiy tendensiyalarni umumlashtiruvchi «overview» bo'lishi shart; har bir raqamni sanab chiqmang, eng muhim o'zgarish va taqqoslashlarni tanlang. Kamida 150 so'z, shaxsiy fikr qo'shilmaydi.";
const LETTER_TIP =
  "Xatda uchala bandni ham to'liq yoriting va ohangni (rasmiy yoki norasmiy) boshidan oxirigacha saqlang. Kamida 150 so'z; murojaat va yakunlash iborasi xat turiga mos bo'lsin.";
const P1_TIP = "Part 1 da 2–3 gapli tabiiy javob bering: javob + sabab yoki misol. Yod olingan matnga o'xshamasin, ravonlik va talaffuz baholanadi.";
const P2_TIP =
  "1 daqiqa tayyorgarlikda kartochkadagi har bir band uchun kalit so'zlar yozing va 2 daqiqa davomida to'xtamay gapiring. Imtihonchi ravonlik, lug'at, grammatika va talaffuzni baholaydi.";
const P3_TIP =
  "Part 3 da fikringizni sabab, misol va qarama-qarshi fikr bilan kengaytiring. Umumiy (jamiyat darajasidagi) mulohaza va murakkab grammatik tuzilmalar yuqori ball beradi.";

// ---------------------------------------------------------------------------
// 1. Daraja testi
// ---------------------------------------------------------------------------

const diagnostic: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'diagnostic',
  title: 'IELTS daraja testi',
  minutes: 40,
  scoreTable: ieltsTable(13),
  sections: [
    {
      title: 'Reading',
      scoreKey: 'reading',
      passage: {
        title: 'Planting a Forest on a Former Sea',
        body: `When the Aral Sea began to shrink in the 1960s, few people imagined that its dried floor would one day become the site of one of the largest tree-planting efforts in Central Asia. The rivers that once fed the sea were redirected to irrigate cotton fields, and over the following decades the shoreline retreated by tens of kilometres in places. What remained was a vast plain of sand and salt, now often called the Aralkum, which some geographers describe as the youngest desert on Earth.

The new desert created problems far beyond its own borders. Strong winds lift fine particles from the exposed seabed and carry them hundreds of kilometres. Because these particles contain salt and traces of the agricultural chemicals that once drained into the sea, they can damage crops and irritate the lungs of the people who breathe them. Doctors in the region have long reported high rates of respiratory illness, although separating the effect of dust from other causes, such as poor drinking water, has proved difficult.

The most widely used response has been to plant saxaul, a shrub-like tree native to the deserts of Central Asia. Saxaul is remarkably well suited to the conditions. Its roots can reach groundwater many metres below the surface, it tolerates salty soil that would kill most plants, and its small, scale-like leaves lose very little water. A mature saxaul rarely grows taller than five metres, but its dense branches slow the wind close to the ground, and that is precisely where sand and dust begin their journey.

Planting on the old seabed is not simple. Seedlings are usually raised in nurseries and moved to the desert in early spring, when the soil still holds some moisture from the winter. In the first experiments, many young plants were buried by moving sand or dried out before their roots were established. Foresters learned to plant them in the shelter of low barriers made from reeds or other dry vegetation, which hold the sand in place for the first two or three years. Today, some teams also scatter seeds from aircraft, a method that covers large areas quickly but produces less predictable results, since many seeds land where they cannot germinate.

Success is measured in several ways. The most obvious is survival: a plantation is generally considered established if a significant share of the plants are still alive after three years. A second measure is the amount of dust leaving an area during storms, which can be estimated with simple traps placed at different heights above the ground. A third, slower measure is the return of other life. Where saxaul has taken hold, researchers have recorded insects, lizards and small mammals moving in, and fallen leaves gradually add organic matter to the poor soil, allowing grasses and other shrubs to follow.

Not everyone agrees that large-scale planting is the best use of limited resources. Some ecologists point out that parts of the seabed are too salty even for saxaul, and that planting there simply wastes seedlings. Others worry that relying on a single species makes the new forests vulnerable to disease or pests. A further concern is water: although saxaul uses groundwater efficiently, scientists do not yet know how a forest covering such a large area might affect water tables over several decades.

Supporters of the programme accept many of these points but argue that the alternative, leaving the seabed bare, would be worse. They also stress that the work has created seasonal employment in communities that lost their fishing industry when the sea retreated. In recent years, planting schemes have increasingly mixed saxaul with other desert species, such as tamarisk, partly to reduce the risks of a single-species forest.

Whether the Aralkum can ever be fully stabilised remains uncertain. The sea itself is unlikely to return to its former size, at least in the foreseeable future. But the green lines now visible in satellite images of the old seabed suggest that a desert created by human decisions may, at least in part, be controlled by human decisions as well.`,
      },
      questions: [
        tf('The rivers that supplied the Aral Sea were diverted for agricultural purposes.', 'true', "1-xatboshi: daryolar «paxta dalalarini sug'orish uchun» burib yuborilgan — demak, qishloq xo'jaligi maqsadida."),
        tf('Doctors have found it easy to separate the health effects of dust from those of other causes.', 'false', "2-xatboshi oxiri: changning ta'sirini ichimlik suvi kabi boshqa sabablardan ajratish qiyin bo'lgan (has proved difficult)."),
        tf('Saxaul usually grows to a height of more than five metres.', 'false', "3-xatboshi: yetuk saksovul «kamdan-kam hollarda besh metrdan baland o'sadi» — gap matnga zid."),
        tf('Scattering seeds from aircraft allows large areas to be planted quickly.', 'true', "4-xatboshi oxiri: samolyotdan urug' sepish katta maydonlarni tez qamrab oladi."),
        tf('Local people are paid more for planting work than they used to earn from fishing.', 'not_given', "7-xatboshida faqat mavsumiy ish o'rinlari yaratilgani aytilgan; ish haqi va baliqchilik daromadi taqqoslanmagan."),
        mc(
          'According to the second paragraph, why is the dust from the seabed especially harmful?',
          ['It travels at very high speed.', 'It contains salt and farm chemicals.', 'It blocks sunlight for long periods.', 'It is produced throughout the year.'],
          'b',
          "2-xatboshi: zarrachalarda tuz va dengizga oqib tushgan qishloq xo'jaligi kimyoviy moddalari qoldiqlari bor, shuning uchun ular zararli.",
        ),
        mc(
          'Why do foresters plant young saxaul behind low barriers of reeds?',
          ['to provide the plants with nutrients', 'to stop animals from eating the plants', 'to keep the sand still while roots develop', 'to collect rainwater for the plants'],
          'c',
          "4-xatboshi: qamishdan qilingan to'siqlar dastlabki ikki-uch yilda qumni joyida ushlab turadi, ildizlar shu vaqtda mustahkamlanadi.",
        ),
        mc(
          'Which of the following is NOT mentioned as a way of measuring the success of a plantation?',
          ['the proportion of plants that are still alive', 'the amount of dust carried away during storms', 'the arrival of other plants and animals', 'the height that the trees eventually reach'],
          'd',
          "5-xatboshida uchta o'lchov bor: tirik qolish, bo'ronda ko'tarilgan chang miqdori va boshqa jonzotlarning qaytishi. Daraxt balandligi tilga olinmagan.",
        ),
        mc(
          "What is the writer's main point in the final paragraph?",
          ['The Aral Sea will soon return to its former size.', 'Human action may partly reverse damage caused by humans.', 'Satellite images of the seabed are unreliable.', 'The planting programme needs more funding.'],
          'b',
          "Oxirgi xatboshi: inson qarorlari yaratgan cho'lni qisman yana inson qarorlari bilan nazorat qilish mumkinligi aytiladi.",
        ),
        gap(1, 'The dried floor of the Aral Sea is now often called the ________.', 'Aralkum', "1-xatboshi oxirida qum va tuzli tekislik «Aralkum» deb atalishi aytilgan."),
        gap(1, 'Saxaul seedlings are moved from nurseries to the desert in early ________.', 'spring', "4-xatboshi: ko'chatlar erta bahorda (early spring), tuproqda hali qishki namlik bo'lganda ko'chiriladi."),
        gap(2, 'The amount of dust leaving an area can be estimated with ________ placed at different heights.', ['simple traps', 'traps'], "5-xatboshi: chang miqdori turli balandlikka qo'yilgan oddiy tutqichlar (simple traps) bilan baholanadi."),
        gap(2, 'Some ecologists fear that forests consisting of a ________ could easily be damaged by disease or pests.', 'single species', "6-xatboshi: faqat bitta turga (a single species) tayanish o'rmonni kasallik va zararkunandalar oldida zaif qiladi."),
      ],
    },
    {
      title: 'Writing Task 2',
      scoreKey: 'writing',
      questions: [
        essay(
          2,
          'Write about the following topic:\n\nSome people believe that university education should be free for all students. Others think that students should pay at least part of the cost of their studies.\n\nDiscuss both these views and give your own opinion.\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.',
          T2_TIP,
        ),
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 2. Mock #1
// ---------------------------------------------------------------------------

const mock1: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'mock',
  title: 'IELTS mock #1 (qisqa)',
  minutes: 165,
  variant: 'academic',
  scoreTable: ieltsTable(40),
  sections: [
    {
      title: 'Reading Passage 1',
      scoreKey: 'reading',
      passage: {
        title: 'The Box That Changed World Trade',
        body: `**A** For most of history, loading a ship was slow, expensive and dangerous work. Goods arrived at the docks in sacks, barrels, crates and bundles of every shape and size, and each item had to be lifted on board individually, often by hand. A large cargo vessel could spend a week or more in port while it was loaded or unloaded, and dock workers faced a constant risk of injury. Theft was also common: with thousands of separate packages passing through many hands, it was easy for goods to disappear somewhere between the warehouse and the ship.

**B** The solution, when it came, was strikingly simple. In the mid-1950s, an American road haulage businessman grew frustrated by the hours his lorries spent waiting at ports. He reasoned that if the body of a lorry could be lifted off its wheels and placed directly on a ship, the cargo inside would never need to be handled at all. His first experiment used a converted oil tanker that carried fifty-eight metal boxes along the east coast of the United States. The voyage was an immediate commercial success, and the cost of loading fell to a small fraction of the usual price. Rival shipping firms had been sceptical at first, and several had predicted that the experiment would fail.

**C** The idea was not entirely new. Railway and shipping companies had experimented with boxes of various kinds since the nineteenth century. What made the 1950s experiment different was the attempt to build an entire system around the container: ships designed specifically to carry boxes, cranes able to lift them quickly, and lorries and trains that could take them onward without unpacking. Even so, the early years were difficult. Different companies built containers of different sizes, and a box designed for one firm's ships often could not be carried by another's. It was only after international standards were agreed in the late 1960s that containers could move freely between ports, ships and countries.

**D** Ports changed beyond recognition. Traditional docks had been built close to city centres, with narrow quays and large numbers of workers. Container terminals, by contrast, needed vast open spaces for stacking boxes and deep water for ever-larger ships, so many of them moved to new sites well away from older urban areas. The number of dock workers fell dramatically, and in several cities this led to long and bitter disputes. At the same time, the speed of loading meant that sailors, who had once enjoyed several days ashore in each port, often had only a few hours before their ship departed again. Meanwhile, old waterfront districts that had lost their purpose were later redeveloped as housing, offices and cultural centres.

**E** The economic effects were even broader. Because shipping became cheap and reliable, manufacturers could spread production across several countries, making components wherever costs were lowest and assembling the final product somewhere else. Some economists argue that the container did more to encourage international trade in the late twentieth century than any trade agreement. Shops benefited too, since goods could be delivered in predictable quantities at predictable times, which reduced the need for large warehouses. Consumers, in turn, gained access to a far wider range of products, from fruit out of season to inexpensive clothing and electronics.

**F** Today, the largest container ships can carry more than twenty thousand standard boxes, and the system is so efficient that transport adds only a small amount to the price of most imported goods. Yet the system also has weaknesses. When a single large ship blocks a key canal, or when major ports close suddenly, delays spread rapidly around the world. Containers also create an unexpected problem: because more goods travel from manufacturing countries than return to them, empty boxes pile up in some ports and must be shipped back at considerable cost.

**G** Engineers are now trying to make the box smarter. Many containers are fitted with sensors that report their location, their temperature and even whether their doors have been opened, information that helps companies plan deliveries and reduce theft. Other innovations are far less technical. Thousands of retired containers have been turned into homes, shops and classrooms, since they are strong, easy to transport and relatively cheap. Whatever form it takes in future, the steel box seems likely to remain at the centre of world trade for decades to come.`,
      },
      questions: [
        heads(
          'Reading Passage 1 has seven paragraphs, A–G. Choose the correct heading for each paragraph from the list of headings. There are more headings than paragraphs.',
          ['Paragraph A', 'Paragraph B', 'Paragraph C', 'Paragraph D', 'Paragraph E', 'Paragraph F', 'Paragraph G'],
          [
            'The rising cost of building container ships',
            'Strengths and weaknesses of the modern system',
            'How harbours were relocated and redesigned',
            'The difficulties of moving cargo in earlier times',
            'Adding intelligence and new uses to an old invention',
            'Why agreement on a common design was needed',
            "A businessman's response to wasted time",
            "How dock workers' unions won higher wages",
            'Cheap shipping and the spread of manufacturing',
          ],
          { '1': 'D', '2': 'G', '3': 'F', '4': 'C', '5': 'I', '6': 'B', '7': 'E' },
          "A — eski yuklash usuli qiyinchiliklari; B — vaqt yo'qotishidan norozi tadbirkor g'oyasi; C — yagona standart zarurati; D — portlarning ko'chishi; E — ishlab chiqarishning tarqalishi; F — hozirgi tizimning kuchli va zaif tomonlari; G — sensorlar va yangi foydalanish usullari. A va H sarlavhalar ortiqcha.",
        ),
        tf('Theft of goods was a frequent problem at ports before containers were introduced.', 'true', "A xatboshi: «Theft was also common» — o'g'irlik keng tarqalgan edi."),
        tf("The businessman's first container voyage crossed the Atlantic Ocean.", 'false', "B xatboshi: birinchi sayohat AQShning sharqiy qirg'og'i bo'ylab bo'lgan, okean kesib o'tilmagan."),
        tf('Nobody had used boxes to transport goods before the 1950s.', 'false', "C xatboshi: temir yo'l va kema kompaniyalari XIX asrdan beri turli qutilar bilan tajriba qilgan."),
        tf('Containers made by different companies were not always compatible in the early years.', 'true', "C xatboshi: bir firma kemasi uchun yasalgan quti ko'pincha boshqa firma kemasiga mos kelmagan."),
        tf('Container terminals generally employ more workers than traditional docks did.', 'false', "D xatboshi: dok ishchilari soni keskin kamaygan (fell dramatically)."),
        tf('The redevelopment of old waterfront districts was paid for by shipping companies.', 'not_given', "D xatboshida eski qirg'oq hududlari qayta qurilgani aytilgan, lekin kim pul to'lagani haqida ma'lumot yo'q."),
        gap(2, 'Container terminals need large open spaces for stacking boxes and ________ for ever-larger ships.', 'deep water', "D xatboshi: terminallarga qutilarni taxlash uchun katta maydon va katta kemalar uchun chuqur suv (deep water) kerak."),
        gap(1, 'Cheap shipping allowed manufacturers to make ________ wherever costs were lowest.', 'components', "E xatboshi: ishlab chiqaruvchilar butlovchi qismlarni (components) eng arzon joyda yasay boshladi."),
        gap(1, 'Because deliveries became predictable, shops had less need for large ________.', 'warehouses', "E xatboshi oxiri: yetkazib berish oldindan aytib bo'ladigan bo'lgani uchun katta omborlarga (warehouses) ehtiyoj kamaydi."),
        gap('2n', 'The largest container ships can now carry more than ________ standard boxes.', ['twenty thousand', '20000', '20,000', '20 000'], "F xatboshi boshida eng katta kemalar yigirma mingdan ortiq (twenty thousand) standart quti tashishi aytilgan."),
        gap(2, 'Because trade between countries is unbalanced, ________ build up in some ports.', 'empty boxes', "F xatboshi oxiri: savdo muvozanatsizligi tufayli ba'zi portlarda bo'sh qutilar (empty boxes) to'planib qoladi."),
        gap(1, 'Retired containers are popular as buildings because they are strong, easy to transport and relatively ________.', 'cheap', "G xatboshi: eski konteynerlar mustahkam, tashish oson va nisbatan arzon (relatively cheap)."),
      ],
    },
    {
      title: 'Reading Passage 2',
      scoreKey: 'reading',
      passage: {
        title: 'How Birds Find Their Way',
        body: `**A** Every autumn, billions of birds leave their breeding grounds and travel to places where food will be easier to find during the winter. Some of these journeys are astonishingly long. Small songbirds weighing less than a coin may fly thousands of kilometres, crossing seas and deserts, and then return the following spring to the same wood, or even the same tree, that they left. How they manage this has puzzled naturalists for centuries, and although a great deal has been learned in recent decades, scientists still disagree about how the different pieces of the puzzle fit together.

**B** One of the earliest discoveries was that birds use the sun. In experiments carried out in the mid-twentieth century, caged starlings became restless at migration time and tended to face in the direction in which they would normally fly. When researchers used mirrors to shift the apparent position of the sun, the birds changed their orientation by a corresponding angle. Since the sun moves across the sky during the day, this finding implied that birds must also possess an accurate internal clock, which allows them to adjust for the time of day.

**C** Many species, however, migrate at night. For these birds, the stars provide another reference. Studies carried out in planetariums, where the pattern of stars projected onto the ceiling could be controlled, showed that young birds learn to recognise the point around which the night sky appears to turn. Interestingly, the birds did not seem to rely on any particular group of stars; when the artificial sky was rotated around a different star, the birds learned that star as their reference instead. Birds raised under a sky without any visible stars, by contrast, failed to develop a consistent direction at all. This suggests that the star compass is learned rather than inherited.

**D** Perhaps the most intriguing ability is the detection of the Earth's magnetic field. Birds kept in cages surrounded by electric coils, which can alter the direction of the field, change their preferred direction accordingly. Exactly how they sense magnetism is still debated. One theory proposes that tiny particles of a magnetic iron mineral in the beak act like compass needles. Another suggests that special molecules in the eye react to the magnetic field in a way that depends on light, so that the bird may literally see the field as a pattern laid over its normal vision. At present, the evidence for the second explanation is considered stronger, but neither has been fully confirmed.

**E** Smell may also play a part, at least for some birds. Seabirds such as shearwaters, which travel huge distances over featureless ocean, appear to use odours carried by the wind to build up a kind of map. When researchers temporarily removed the sense of smell in a group of these birds, the birds still returned home from short distances, but those released far out at sea had much greater difficulty. Whether smell is important for small land birds is far less clear, and experiments with them have produced mixed results.

**F** Knowing a direction is not the same as knowing where you are. A compass tells a traveller which way is north, but not whether the destination lies to the north or to the south of their current position. Experienced adult birds appear to possess something closer to a map. In one well-known type of experiment, birds caught during migration were moved by plane hundreds of kilometres to the side of their normal route. Young birds on their first journey continued flying in their original direction and ended up in the wrong place, whereas adults corrected their course towards their usual destination. This suggests that a map sense develops with experience, while the basic compass direction may be largely inborn.

**G** Human activity is creating new challenges for migrating birds. Bright city lights can confuse night migrants, drawing them towards buildings where many die in collisions. Glass is particularly dangerous, because birds often fail to recognise a reflection of the sky as a solid surface. Climate change is shifting the timing of spring in many regions, so that birds relying on internal calendars may arrive after the peak of the insects they feed on. Understanding how birds navigate is therefore not only a fascinating scientific question but also a practical one, since it may help conservationists to reduce the dangers that birds face on their long journeys.`,
      },
      questions: [
        heads(
          'Reading Passage 2 has seven paragraphs, A–G. Choose the correct heading for paragraphs B–F from the list of headings. There are more headings than paragraphs.',
          ['Paragraph B', 'Paragraph C', 'Paragraph D', 'Paragraph E', 'Paragraph F'],
          [
            'Learning the night sky',
            'The difference between direction and position',
            'Why birds migrate in large groups',
            'A guide in the daytime sky',
            'An invisible force and two possible explanations',
            'The role of diet in successful navigation',
            'Following scents across the ocean',
          ],
          { '1': 'D', '2': 'A', '3': 'E', '4': 'G', '5': 'B' },
          "B — quyosh bo'yicha mo'ljal olish; C — yulduzli osmonni o'rganish; D — magnit maydon va ikki nazariya; E — okean ustida hidga tayanish; F — yo'nalish va joylashuvni bilish farqi. C va F sarlavhalar ortiqcha.",
        ),
        tf('Some small songbirds return to exactly the same tree after migration.', 'true', "A xatboshi: qushlar o'sha o'rmonga, hatto o'sha daraxtga (the same tree) qaytishi mumkin."),
        tf('Scientists now fully understand how birds combine different methods of navigation.', 'false', "A xatboshi oxiri: olimlar hali ham turli usullar qanday birlashishi borasida kelisha olmaydi."),
        tf('Small land birds depend on their sense of smell more than seabirds do.', 'not_given', "E xatboshi: quruqlikdagi kichik qushlar uchun hidning ahamiyati «unchalik aniq emas» — taqqoslash berilmagan."),
        mc(
          'What did the experiments with mirrors show?',
          ['Starlings prefer to migrate in groups.', "Birds use the sun's position to choose their direction.", 'Birds can see magnetic fields.', 'Starlings become restless only in autumn.'],
          'b',
          "B xatboshi: oyna bilan quyosh o'rni siljitilganda qushlar ham yo'nalishini shuncha burchakka o'zgartirgan.",
        ),
        mc(
          'According to paragraph B, why must birds have an internal clock?',
          ['to know when the migration season begins', "because the sun's position changes during the day", 'to measure how far they have travelled', 'because many of them fly at night'],
          'b',
          "B xatboshi oxiri: quyosh kun davomida osmonda siljiydi, shuning uchun qushlar vaqtni hisobga oluvchi ichki soatga ega bo'lishi kerak.",
        ),
        mc(
          'The planetarium studies suggest that young birds',
          ['are born knowing one particular group of stars.', 'learn the point around which the night sky turns.', 'cannot migrate without moonlight.', 'follow older birds when flying at night.'],
          'b',
          "C xatboshi: yosh qushlar tungi osmon aylanadigan nuqtani tanib olishni o'rganadi; yulduz kompasi tug'ma emas, o'rganiladi.",
        ),
        mc(
          'What does the writer say about the two theories of magnetic sensing?',
          ['Both have been disproved.', 'The theory about the beak is now widely accepted.', 'The theory about the eye currently has more support.', 'Scientists have combined them into a single theory.'],
          'c',
          "D xatboshi oxiri: hozircha ikkinchi (ko'z bilan bog'liq) tushuntirish uchun dalillar kuchliroq, lekin hech biri to'liq tasdiqlanmagan.",
        ),
        mc(
          'In the displacement experiment, the adult birds',
          ['continued in their original direction.', 'changed course towards their usual destination.', 'returned to the place where they were caught.', 'refused to continue their journey.'],
          'b',
          "F xatboshi: kattalar yo'nalishini odatdagi manziliga qarab to'g'rilagan, yosh qushlar esa adashib qolgan.",
        ),
        gap(1, 'Researchers changed the direction of the magnetic field by surrounding cages with electric ________.', 'coils', "D xatboshi boshida qafaslar elektr g'altaklar (electric coils) bilan o'ralgani aytilgan."),
        gap(2, 'Shearwaters without a sense of smell had difficulty returning home when released far out ________.', 'at sea', "E xatboshi: hid sezishi olib tashlangan qushlar dengizning uzog'ida (far out at sea) qo'yib yuborilganda qiynalgan."),
        gap(2, 'Night migrants can be drawn towards buildings by bright ________.', ['city lights', 'lights'], "G xatboshi: shahar chiroqlari (city lights) tungi migrantlarni binolar tomon tortadi."),
        gap(1, 'Because of climate change, some birds may arrive after the peak numbers of the ________ they feed on.', 'insects', "G xatboshi: qushlar oziqlanadigan hasharotlar (insects) eng ko'p bo'lgan davrdan keyin yetib kelishi mumkin."),
      ],
    },
    {
      title: 'Reading Passage 3',
      scoreKey: 'reading',
      passage: {
        title: 'In Praise of Boredom',
        body: `It has become almost impossible to be bored. A queue at the bank, a short bus journey or a delay before a meeting begins is now filled, almost automatically, by the small screen that most of us carry. On the surface, this seems an obvious improvement. Boredom is unpleasant, and few people would choose to spend ten minutes staring at a wall if an entertaining alternative were available. Yet I want to argue that in eliminating these empty moments we may have lost something of real value, and that boredom deserves a far better reputation than it currently has.

Let us begin with what boredom actually is. Psychologists generally describe it as a state in which we want to be engaged in a satisfying activity but cannot find one. It is, in other words, not simply the absence of stimulation but a signal: an uncomfortable feeling that pushes us to look for something more meaningful. Seen in this way, boredom resembles hunger or thirst. Nobody enjoys being hungry, but a person who never felt hunger would be in serious danger. The discomfort serves a purpose, and removing it entirely may have consequences that we have not considered.

It is also worth remembering that boredom is a relatively recent subject of scientific study. For much of the twentieth century, psychologists paid it little attention, perhaps because it seemed too ordinary to be interesting. Only in the last few decades has a substantial body of research developed, and many of its findings remain preliminary. I mention this not to dismiss the research but to explain why the claims made on its behalf should be treated with some care, including the claims that I make myself.

One of the most frequently cited benefits of boredom is its connection with creativity. In a number of laboratory studies, participants who were first given a dull task, such as copying numbers from a telephone directory, later produced more original ideas in a creative test than participants who had not been bored. The usual explanation is that when the outside world offers little of interest, the mind turns inward and begins to wander, making unexpected connections between ideas. I find this explanation persuasive, although I would caution against reading too much into these experiments. Most involved small groups of university students, and creativity in a twenty-minute laboratory test is not necessarily the same thing as creativity in real life.

A second argument concerns attention. Every time we reach for a phone to escape a moment of boredom, we receive a small reward: a new message, a photograph, a headline. Some researchers believe that repeating this pattern hundreds of times a day gradually reduces our tolerance for any activity that does not provide constant novelty, such as reading a long book or listening to a lecture. The evidence here is still incomplete, and it would be wrong to claim that smartphones have destroyed our ability to concentrate. Nevertheless, I suspect that many readers will recognise in themselves an increasing restlessness when faced with anything slow.

Children deserve particular attention in this debate. Many parents feel a strong responsibility to keep their children busy, filling their weeks with organised activities and offering a tablet whenever complaints of boredom begin. The intention is understandable, but I believe it is mistaken. Children who are occasionally left to manage their own boredom are forced to invent games, explore their surroundings and discover what genuinely interests them. These are skills that no timetable of lessons, however well designed, can fully teach.

None of this means that all boredom is good. There is a great difference between the brief, restless boredom of a quiet afternoon and the chronic boredom experienced by people in monotonous jobs or in prolonged isolation. The latter has been linked with poor mental health, and it would be absurd to romanticise it. My argument is limited to the short, everyday moments of emptiness that we have become so eager to fill. These, I believe, are worth protecting.

What might that mean in practice? I am not suggesting that we abandon our devices, which bring enormous benefits. But we could make small choices: leaving the phone in a pocket during a short journey, allowing a conversation to pause without checking messages, or setting aside a few minutes each day with nothing planned. Schools, too, might consider whether every minute of the day needs to be structured. Such changes are modest, and their effects may be difficult to measure. Even so, they would give the mind a chance to do something it seems increasingly unable to do: nothing at all.`,
      },
      questions: [
        yn('Filling every spare moment with phone use is clearly an improvement.', 'no', "1-xatboshi: muallif bu faqat «yuzaki qaraganda» yaxshilanish ekanini aytib, aslida qimmatli narsani yo'qotganimizni ta'kidlaydi."),
        yn('Boredom is similar to hunger in that it serves a useful purpose.', 'yes', "2-xatboshi: muallif zerikishni ochlikka o'xshatadi — noqulaylik foydali vazifani bajaradi."),
        yn('The results of laboratory studies on boredom and creativity should be interpreted with caution.', 'yes', "4-xatboshi: muallif bu tajribalardan ortiqcha xulosa chiqarmaslikni (caution against reading too much) ogohlantiradi."),
        yn('Smartphones have destroyed our ability to concentrate.', 'no', "5-xatboshi: muallif shunday deyish «noto'g'ri bo'lardi» (it would be wrong to claim) deydi."),
        yn('Parents are wrong to keep their children constantly occupied.', 'yes', "6-xatboshi: muallif ota-onalarning niyatini tushunarli desa-da, bu yondashuvni xato (mistaken) deb hisoblaydi."),
        yn('Technology companies deliberately design their apps so that users are never bored.', 'not_given', "Matnda texnologiya kompaniyalarining niyati umuman muhokama qilinmagan."),
        mc(
          'How do psychologists generally define boredom, according to the writer?',
          ['as a complete lack of stimulation', 'as a wish for satisfying activity that cannot be met', 'as a sign of low intelligence', 'as a result of physical tiredness'],
          'b',
          "2-xatboshi: zerikish — qoniqarli faoliyat bilan band bo'lishni xohlab, uni topa olmaslik holati.",
        ),
        mc(
          'Why does the writer mention that boredom research is relatively recent?',
          ['to show that the topic is unimportant', 'to explain why claims about boredom should be treated carefully', 'to criticise twentieth-century psychologists', 'to suggest that most of the research is wrong'],
          'b',
          "3-xatboshi oxiri: muallif tadqiqotlar hali dastlabki ekanini, shuning uchun ular asosidagi da'volarga ehtiyotkorlik bilan qarash kerakligini tushuntiradi.",
        ),
        mc(
          'In the laboratory studies, participants who had first been given a dull task',
          ['performed worse in a memory test.', 'produced more original ideas.', 'copied numbers more accurately.', 'refused to do the creative test.'],
          'b',
          "4-xatboshi: zerikarli vazifadan keyin ishtirokchilar ijodiy testda ko'proq original g'oyalar bergan.",
        ),
        mc(
          'What weakness of the creativity experiments does the writer point out?',
          ['They lasted too long.', 'They mostly involved small groups of students.', 'Telephone directories are no longer used.', 'Their results were never published.'],
          'b',
          "4-xatboshi oxiri: tajribalarning ko'pi kichik talabalar guruhlarida o'tkazilgan va laboratoriya ijodkorligi real hayotdagidan farq qilishi mumkin.",
        ),
        mc(
          "What is the writer's main purpose in the final paragraph?",
          ['to recommend giving up electronic devices', 'to propose small, practical changes', 'to describe a new scientific study', 'to admit that the argument is weak'],
          'b',
          "Oxirgi xatboshi: muallif qurilmalardan voz kechishni emas, kichik amaliy qadamlarni taklif qiladi.",
        ),
        gap(1, 'Some researchers believe that frequent phone use reduces our ________ for activities that lack constant novelty.', 'tolerance', "5-xatboshi: bu odat doimiy yangilik bermaydigan faoliyatlarga sabr-toqatimizni (tolerance) kamaytiradi."),
        gap(1, 'Unlike everyday boredom, ________ boredom has been linked with poor mental health.', 'chronic', "7-xatboshi: monoton ish yoki uzoq yolg'izlikdagi surunkali (chronic) zerikish ruhiy salomatlik bilan bog'langan."),
        gap(1, 'Children who are left to manage their own boredom are forced to invent ________.', 'games', "6-xatboshi: bunday bolalar o'yinlar (games) o'ylab topishga majbur bo'ladi."),
      ],
    },
    {
      title: 'Writing Task 1',
      scoreKey: 'writing',
      questions: [
        essay(
          1,
          'You should spend about 20 minutes on this task.\n\nThe table below shows the percentage of households in one country that owned five types of electronic device in 2005 and 2020.\n\n**Households owning each device (%)**\n- Desktop computer: 2005 — 48%, 2020 — 21%\n- Laptop: 2005 — 15%, 2020 — 63%\n- Tablet: 2005 — 0%, 2020 — 44%\n- Games console: 2005 — 22%, 2020 — 31%\n- Smart speaker: 2005 — 0%, 2020 — 18%\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.',
          T1_TIP,
        ),
      ],
    },
    {
      title: 'Writing Task 2',
      scoreKey: 'writing',
      questions: [
        essay(
          2,
          'You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\nIn many countries, an increasing number of people are choosing to work from home rather than in an office.\n\nDo the advantages of this development outweigh the disadvantages?\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.',
          T2_TIP,
        ),
      ],
    },
    {
      title: 'Speaking',
      scoreKey: 'speaking',
      questions: [
        talk("Part 1. Let's talk about where you live. Do you live in a house or an apartment?", P1_TIP),
        talk('Part 1. What do you like most about your neighbourhood?', P1_TIP),
        talk('Part 1. How often do you use public transport? Why?', P1_TIP),
        talk('Part 1. Do you prefer mornings or evenings? Why?', P1_TIP),
        talk(
          'Part 2. Describe a skill you learned outside school.\n\nYou should say:\n- what the skill was\n- who taught you or how you learned it\n- how long it took you to learn it\n\nand explain why this skill is useful to you.\n\nYou will have to talk about the topic for one to two minutes. You have one minute to think about what you are going to say. You can make some notes to help you if you wish.',
          P2_TIP,
        ),
        talk('Part 3. Which skills do you think young people should learn outside formal education?', P3_TIP),
        talk('Part 3. Is it better to learn a practical skill from a teacher or from online videos? Why?', P3_TIP),
        talk('Part 3. How might the skills that people need for work change over the next twenty years?', P3_TIP),
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 3. Mock #2
// ---------------------------------------------------------------------------

const mock2: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'mock',
  title: 'IELTS mock #2 (qisqa)',
  minutes: 165,
  variant: 'academic',
  scoreTable: ieltsTable(40),
  sections: [
    {
      title: 'Reading Passage 1',
      scoreKey: 'reading',
      passage: {
        title: 'Keeping Cool before the Refrigerator',
        body: `**A** Long before electric refrigerators, people in many parts of the world found ways to keep ice through the heat of summer. The motivation was not only comfort. Ice allowed food to stay fresh for longer, made cold drinks and frozen desserts possible, and was used by doctors to reduce fevers and swelling. Because it was so difficult to obtain, ice was also a sign of wealth, and those who could serve it in the middle of summer made sure that their guests noticed. In several ancient civilisations, rulers are said to have had snow carried down from the mountains for their tables.

**B** Some of the most impressive ice stores were built in the dry regions of Persia, where summer temperatures regularly exceed forty degrees Celsius. These structures, known as yakhchal, consisted of a tall, cone-shaped dome above a deep pit dug into the ground. The thick walls were made from a special mortar containing sand, clay, egg whites, lime, goat hair and ash, a mixture that was highly resistant to the transfer of heat. In winter, water was channelled from nearby canals into shallow pools on the shady side of a high wall, where it froze overnight. The ice was then cut into blocks and carried into the pit, where it could last well into the following summer.

**C** The shape of the yakhchal was not chosen for its appearance alone. Warm air rising inside the dome escaped through openings near the top, while cooler air sank into the pit below. Some yakhchal were also connected to wind-catchers, tall towers that directed breezes downwards and helped to keep the interior cool. Many of these buildings still stand today, and several have been restored as historical monuments, although none of them is used to store ice any longer.

**D** In northern Europe, wealthy landowners built icehouses on their country estates from the seventeenth century onwards. These were usually brick-lined chambers, partly or wholly underground, often placed on the north side of a hill or among trees to protect them from the sun. Ice was collected from frozen lakes and ponds in winter and packed in straw, which acted as insulation. Ice was usually taken out in small quantities, and the door was kept closed as much as possible, because every opening let in warm air. A well-built icehouse could keep ice for a year or more, but losses were always considerable, and it was not unusual for half of the stored ice to melt before it could be used.

**E** In the nineteenth century, ice became an international business. Merchants in North America began cutting ice from frozen lakes in enormous quantities and shipping it to cities in warmer climates, including ports in the Caribbean and even India. At first, many people doubted that ice could survive such long voyages, and the early cargoes made heavy losses. Special storehouses had to be built in the receiving ports to protect the cargoes after they arrived. However, improvements in insulation, using materials such as sawdust, gradually reduced waste, and the trade grew rapidly. By the middle of the century, natural ice was being sold in large quantities to households, butchers, breweries and fishing fleets.

**F** The natural ice trade had a serious weakness: it depended entirely on the weather. A mild winter meant a poor harvest and high prices the following summer. There were also growing concerns about cleanliness, since ice taken from lakes near expanding cities was sometimes polluted. These problems encouraged inventors, some of them doctors and engineers working in hot climates where natural ice was always scarce, to develop machines that could produce ice artificially. The early machines were large, expensive and occasionally dangerous, but by the early twentieth century factories producing ice were common in many cities, and the natural ice trade went into decline.

**G** The final change came with the home refrigerator, which became widespread in wealthier countries in the decades after the First World War. Once families could make ice in their own kitchens, the icehouse and the ice merchant disappeared from everyday life. Yet the story does not end there. The principles used in buildings such as the yakhchal, which kept their contents cold without any fuel at all, have attracted new interest from architects looking for ways to cool modern buildings without using large amounts of electricity.`,
      },
      questions: [
        heads(
          'Reading Passage 1 has seven paragraphs, A–G. Choose the correct heading for each paragraph from the list of headings. There are more headings than paragraphs.',
          ['Paragraph A', 'Paragraph B', 'Paragraph C', 'Paragraph D', 'Paragraph E', 'Paragraph F', 'Paragraph G'],
          [
            'Turning winter into a global trade',
            'Cold storage on country estates',
            'Weather, pollution and a mechanical alternative',
            'Many reasons to value ice',
            'The high cost of building wind-catchers',
            'How a desert ice store was built and filled',
            'The end of an industry and a revival of old ideas',
            'How the design kept the interior cool',
            'The first ice-making machine in Europe',
          ],
          { '1': 'D', '2': 'F', '3': 'H', '4': 'B', '5': 'A', '6': 'C', '7': 'G' },
          "A — muzning turli foydalari; B — yakhchal qurilishi va to'ldirilishi; C — gumbaz shaklining sovutish vazifasi; D — Yevropa mulklaridagi muzxonalar; E — muzning xalqaro savdosi; F — ob-havo, ifloslanish va mashinalar; G — sanoatning tugashi va eski g'oyalarga qiziqish. E va I sarlavhalar ortiqcha.",
        ),
        tf('Ice was used for medical purposes before refrigerators existed.', 'true', "A xatboshi: shifokorlar muzdan isitma va shishlarni kamaytirish uchun foydalangan."),
        tf('In parts of Persia, summer temperatures are frequently higher than forty degrees Celsius.', 'true', "B xatboshi: yozgi harorat muntazam ravishda (regularly) qirq darajadan oshadi."),
        tf('Some yakhchal are still used for storing ice today.', 'false', "C xatboshi oxiri: ularning hech biri endi muz saqlash uchun ishlatilmaydi (none of them is used)."),
        tf('European icehouses were always built completely underground.', 'false', "D xatboshi: muzxonalar qisman yoki to'liq (partly or wholly) yer ostida qurilgan."),
        tf('Ice shipped from North America to India was cheaper than ice produced locally.', 'not_given', "E xatboshida muz Hindistonga ham yuborilgani aytilgan, lekin mahalliy muz bilan narx taqqoslanmagan."),
        mc(
          'According to paragraph F, what was the main weakness of the natural ice trade?',
          ['the high cost of transport', 'its dependence on the weather', 'a shortage of skilled workers', 'competition from Persian ice stores'],
          'b',
          "F xatboshi boshida tabiiy muz savdosining asosiy zaifligi butunlay ob-havoga bog'liqligi ekani aytilgan.",
        ),
        mc(
          'Why are some architects interested in buildings such as the yakhchal today?',
          ['They are cheap to build.', 'They suggest ways of cooling buildings with less electricity.', 'They can be used to store food.', 'They are popular with tourists.'],
          'b',
          "G xatboshi oxiri: me'morlar binolarni ko'p elektr sarflamasdan sovutish yo'llarini izlab, yakhchal tamoyillariga qiziqmoqda.",
        ),
        gap(1, 'In winter, water froze overnight in shallow ________ on the shady side of a high wall.', 'pools', "B xatboshi: suv baland devorning soya tomonidagi sayoz hovuzlarga (shallow pools) yo'naltirilgan."),
        gap(1, 'Tall towers known as ________ directed breezes downwards into some yakhchal.', ['wind-catchers', 'wind catchers', 'windcatchers'], "C xatboshi: shamolni pastga yo'naltiruvchi baland minoralar — wind-catchers."),
        gap(1, 'In European icehouses, the ice was packed in ________ for insulation.', 'straw', "D xatboshi: muz izolyatsiya vazifasini bajargan somonga (straw) o'ralgan."),
        gap(1, 'Losses on long voyages were reduced by better insulation using materials such as ________.', 'sawdust', "E xatboshi: izolyatsiya yaxshilangan, masalan, qipiq (sawdust) ishlatilgan."),
        gap(2, 'By the middle of the nineteenth century, natural ice was sold to households, butchers, breweries and ________.', 'fishing fleets', "E xatboshi oxiri: muz xonadonlar, qassoblar, pivo zavodlari va baliq ovlash flotlariga (fishing fleets) sotilgan."),
      ],
    },
    {
      title: 'Reading Passage 2',
      scoreKey: 'reading',
      passage: {
        title: 'Cities That Overheat',
        body: `**A** On a calm summer evening, the centre of a large city can be several degrees warmer than the countryside just a few kilometres away. This difference, known as the urban heat island effect, was first described in the early nineteenth century by an amateur scientist who compared temperature records from London with those from nearby villages. Today it is one of the best-documented ways in which human activity changes local climate, and as cities grow and summers become hotter, it has become a matter of practical concern rather than of scientific curiosity. The difference is usually greatest at night, when the countryside cools quickly but the city does not.

**B** Several factors combine to produce the effect. Dark surfaces such as asphalt roads and roofs absorb a large proportion of the sunlight that falls on them and release the stored heat slowly after sunset. Tall buildings trap this heat by reducing the amount of open sky into which it can escape, and they also block the wind that might otherwise carry warm air away. In addition, cities produce heat directly through traffic, industry and air-conditioning units, which cool the inside of buildings by pumping heat outside. Finally, cities contain fewer plants and less exposed soil than rural areas, so less heat is used up in evaporating water.

**C** The consequences can be serious. During heatwaves, death rates rise sharply, particularly among elderly people and those with heart or lung conditions, and studies have found that the risk is often highest in the hottest neighbourhoods of a city. People who spend long hours working outdoors, such as builders and delivery drivers, also face an increased risk. Higher temperatures also increase the demand for electricity for cooling, which can place a strain on power networks at the very moment they are most needed. Heat also speeds up the chemical reactions that produce certain air pollutants, so hot days in cities are often days of poor air quality as well.

**D** One of the simplest responses is to change the colour of surfaces. Roofs painted white or covered with reflective materials can be many degrees cooler than dark roofs on a sunny afternoon, reducing both the temperature inside the building and the heat released into the street. Some cities have also experimented with lighter-coloured road surfaces. These measures are relatively cheap, but they are not without drawbacks: reflective surfaces can create uncomfortable glare, and light colours may become dirty and lose their effectiveness unless they are cleaned regularly.

**E** Vegetation offers a different approach. Trees cool their surroundings in two ways: by shading the ground and by releasing water vapour through their leaves, a process that absorbs heat. Parks can be noticeably cooler than the surrounding streets, and this cooling effect can extend some distance beyond their edges. Studies in several cities have found that poorer districts tend to have fewer street trees than wealthier ones, which may help to explain why they are often hotter. Green roofs, covered with a layer of soil and plants, also help, although they are more expensive to install and require a building strong enough to support their weight. A major limitation of vegetation is water: in dry climates, trees and green roofs may need regular irrigation to survive the summer.

**F** The layout of a city matters as well. Traditional settlements in hot regions often feature narrow streets, shaded courtyards and buildings arranged to capture breezes. Planners are increasingly studying these older layouts for ideas, while also using computer models to predict how new developments will affect airflow and temperature. Wide avenues lined with trees are also being reconsidered as a way of allowing cooler air to flow through dense neighbourhoods. In some cities, regulations now require new buildings to include a minimum area of planting or reflective roofing.

**G** No single measure is enough on its own, and researchers stress that the best combination depends on local conditions. A strategy that works well in a humid coastal city may be ineffective in a dry inland one, and the cost of maintaining green spaces varies greatly from place to place. What is clear is that the heat island effect cannot be treated as an unavoidable price of urban life. With careful planning, cities can become not only less hot but also more pleasant places in which to live.`,
      },
      questions: [
        heads(
          'Reading Passage 2 has seven paragraphs, A–G. Choose the correct heading for paragraphs B–G from the list of headings. There are more headings than paragraphs.',
          ['Paragraph B', 'Paragraph C', 'Paragraph D', 'Paragraph E', 'Paragraph F', 'Paragraph G'],
          [
            'Learning from older settlements and planning rules',
            'Why there is no universal solution',
            'The health and energy costs of urban heat',
            'How cities trap and produce heat',
            'The rising price of air-conditioning units',
            'Using plants to lower temperatures',
            'Lighter surfaces and their disadvantages',
            'Why rural areas are also becoming warmer',
          ],
          { '1': 'D', '2': 'C', '3': 'G', '4': 'F', '5': 'A', '6': 'B' },
          "B — shahar issiqlikni qanday ushlab qoladi va hosil qiladi; C — salomatlik va energiya xarajatlari; D — yorug' yuzalar va kamchiliklari; E — o'simliklar orqali sovutish; F — eski shaharsozlik va qoidalar; G — yagona yechim yo'qligi. E va H sarlavhalar ortiqcha.",
        ),
        tf('During heatwaves, the risk of death is often greatest in the hottest parts of a city.', 'true', "C xatboshi: xavf ko'pincha shaharning eng issiq mahallalarida eng yuqori bo'ladi."),
        tf('Light-coloured surfaces remain effective without any maintenance.', 'false', "D xatboshi oxiri: yorug' ranglar muntazam tozalanmasa, iflos bo'lib samaradorligini yo'qotadi."),
        tf('Computer models have shown that traditional street layouts are cooler than modern ones.', 'not_given', "F xatboshida rejalashtiruvchilar eski tuzilmalarni o'rganishi va kompyuter modellaridan foydalanishi aytilgan, ammo bunday natija keltirilmagan."),
        mc(
          'According to paragraph B, how do tall buildings contribute to the heat island effect?',
          ['They reflect sunlight onto the roads.', 'They reduce open sky and block the wind.', 'They use more electricity than houses.', 'They are built from dark materials.'],
          'b',
          "B xatboshi: baland binolar issiqlik chiqib ketadigan ochiq osmonni kamaytiradi va shamolni to'sadi.",
        ),
        mc(
          'Why does the writer mention air pollution in paragraph C?',
          ['Pollution is the main cause of heat islands.', 'Heat speeds up reactions that produce some pollutants.', 'Trees are the best way to reduce pollution.', 'Pollution is usually worse in the countryside.'],
          'b',
          "C xatboshi oxiri: issiqlik ba'zi havo ifloslantiruvchilarini hosil qiluvchi kimyoviy reaksiyalarni tezlashtiradi.",
        ),
        mc(
          'Which drawback of reflective surfaces is mentioned in the passage?',
          ['They are expensive to install.', 'They can produce glare.', 'They raise indoor temperatures.', 'They damage the roof underneath.'],
          'b',
          "D xatboshi: aks ettiruvchi yuzalar ko'zni qamashtiruvchi yaltirash (glare) hosil qilishi mumkin.",
        ),
        mc(
          'What does paragraph E say about green roofs?',
          ['They cool cities more effectively than parks.', 'They need a building strong enough to carry their weight.', 'They never need watering.', 'They are required by law in most cities.'],
          'b',
          "E xatboshi: yashil tomlar qimmatroq va ularning og'irligini ko'tara oladigan mustahkam bino talab qiladi.",
        ),
        gap(2, 'The effect was first described by a(n) ________ who compared temperature records from London and nearby villages.', 'amateur scientist', "A xatboshi: hodisani birinchi bo'lib havaskor olim (an amateur scientist) tasvirlagan."),
        gap(1, 'Dark surfaces such as ________ roads absorb much of the sunlight that falls on them.', 'asphalt', "B xatboshi: asfalt (asphalt) yo'llar kabi qora yuzalar quyosh nurini ko'p yutadi."),
        gap(1, 'Air-conditioning units cool the inside of buildings by pumping ________ outside.', 'heat', "B xatboshi: konditsionerlar binoning ichini issiqlikni (heat) tashqariga chiqarish orqali sovutadi."),
        gap(2, 'Trees cool the air partly by releasing ________ through their leaves.', ['water vapour', 'water vapor'], "E xatboshi: daraxtlar barglari orqali suv bug'i (water vapour) chiqaradi va bu issiqlikni yutadi."),
        gap(1, 'In dry climates, trees and green roofs may need regular ________ to survive.', 'irrigation', "E xatboshi oxiri: quruq iqlimda ular muntazam sug'orishni (irrigation) talab qiladi."),
      ],
    },
    {
      title: 'Reading Passage 3',
      scoreKey: 'reading',
      passage: {
        title: 'Does Handwriting Still Matter?',
        body: `When I tell people that I still write my first drafts by hand, they tend to react as though I had admitted to travelling by horse. Handwriting, in the view of many, is a skill whose time has passed. Most adults type far more than they write, and in an increasing number of schools, children learn to use a keyboard almost as early as they learn to hold a pencil. Some education authorities have reduced the time devoted to teaching joined-up writing, arguing that the hours could be better spent elsewhere. I understand the reasoning, but I think the decision to abandon handwriting is premature, and that it rests on an incomplete understanding of what writing by hand actually does.

The most common argument against handwriting is efficiency. A competent typist can produce text considerably faster than even a quick writer, and typed text can be edited, copied and shared instantly. I do not dispute any of this. If the purpose of writing were simply to record words as quickly as possible, the keyboard would win easily, and few of us would wish to write a long report, or a series of emails, entirely by hand. But that is rarely the only purpose, particularly in education, where writing is less a means of recording thoughts than a means of forming them.

Consider note-taking. Several studies have compared students who took notes by hand during lectures with those who typed them on laptops. The typists usually recorded more words, often copying the lecturer's sentences almost exactly. The handwriters, unable to keep up, were forced to select, summarise and rephrase. When tested later on their understanding of the material, rather than on their ability to recall specific facts, the handwriters frequently performed better. It is worth stressing that not every study has found this effect, and that the differences, where they appear, are modest. Still, the explanation seems plausible to me: the very slowness of handwriting obliges us to think about what we are writing.

There is also evidence from younger children. Researchers working with children who are just learning to read have found that forming letters by hand appears to help them recognise those letters more quickly than typing them does. One explanation is that the movements involved in drawing a letter create an additional memory of its shape. If this is correct, then removing handwriting from early education could have effects that extend well beyond writing itself. I should add that this research is still developing, and I would not want to overstate it; but it would be odd to ignore it entirely.

Defenders of the keyboard sometimes respond that handwriting is merely a tradition, kept alive by nostalgia. There is some truth in this. Much of the enthusiasm for beautiful penmanship, with its elaborate loops and careful spacing, has more to do with appearance than with learning, and I have no wish to return to the days when children were punished for untidy letters. Legibility matters; elegance, in my view, does not. A child who writes clearly and comfortably, even if not beautifully, has acquired what is needed.

Nor do I believe that handwriting and typing are in competition. Children will need to type well, and schools are right to teach it. The question is one of balance, and of sequence. My own view is that handwriting should be established first, in the early years of school, with keyboard skills introduced gradually once children can write with reasonable fluency. Learning in this order need not slow children down, since typing is far easier to pick up than the fine control that handwriting demands. Older students might then be encouraged to choose the tool that suits the task: a keyboard for a final essay, perhaps, but a pen for planning, note-taking and working through difficult problems.

Finally, there are practical reasons not to abandon handwriting entirely. Examinations in many countries are still taken on paper, and students who rarely write by hand may find themselves at a disadvantage when required to produce several pages under time pressure. More generally, there will always be moments when no device is available and a pen and a scrap of paper are all one has. These may seem minor points, but they are a reminder that a skill does not become useless simply because a faster alternative exists.`,
      },
      questions: [
        yn('Reducing the teaching of handwriting in schools is a hasty decision.', 'yes', "1-xatboshi oxiri: muallif qo'lda yozishdan voz kechish qarorini shoshilinch (premature) deb hisoblaydi."),
        yn('Typing is a quicker way of producing text than writing by hand.', 'yes', "2-xatboshi: muallif yaxshi terish qo'lda yozishdan tezroq ekanini inkor etmaydi (I do not dispute any of this)."),
        yn('All research confirms that handwritten notes lead to better understanding.', 'no', "3-xatboshi: muallif bu ta'sirni har bir tadqiqot topmaganini (not every study) ta'kidlaydi."),
        yn('Writing clearly is more important than writing beautifully.', 'yes', "5-xatboshi: «Legibility matters; elegance, in my view, does not» — o'qilishi muhim, chiroyliligi emas."),
        yn('Keyboard skills should be taught before handwriting.', 'no', "6-xatboshi: muallif fikricha avval qo'lda yozish shakllanishi, klaviatura esa keyinroq asta-sekin kiritilishi kerak."),
        yn('Paper-based examinations will soon disappear in most countries.', 'not_given', "7-xatboshida ko'p mamlakatlarda imtihonlar hali qog'ozda o'tkazilishi aytilgan, kelajagi haqida muallif fikr bildirmagan."),
        mc(
          'According to the writer, in education writing is mainly a way of',
          ['recording thoughts quickly.', 'forming thoughts.', 'sharing information with others.', 'practising spelling.'],
          'b',
          "2-xatboshi oxiri: ta'limda yozish fikrni qayd etishdan ko'ra uni shakllantirish vositasidir.",
        ),
        mc(
          'Why did students who took notes by hand often understand the material better?',
          ['They wrote down more words.', 'They had to select and rephrase information.', 'Their lectures were slower.', 'They had better memories.'],
          'b',
          "3-xatboshi: qo'lda yozganlar ulgurmagani uchun ma'lumotni tanlash, qisqartirish va o'z so'zlari bilan ifodalashga majbur bo'lgan.",
        ),
        mc(
          'What does the writer say about the research with young children?',
          ['It proves that typing harms reading.', 'It is still developing and should not be overstated.', 'It was carried out by the writer.', 'It focused mainly on older readers.'],
          'b',
          "4-xatboshi oxiri: muallif bu tadqiqot hali rivojlanayotganini va uni bo'rttirmaslik kerakligini aytadi.",
        ),
        mc(
          "Which statement best summarises the writer's overall position?",
          ['Handwriting should replace typing in schools.', 'Both skills should be taught, with handwriting first.', 'Typing should only be taught at university.', 'Young children should choose freely between the two.'],
          'b',
          "6-xatboshi: qo'lda yozish va terish raqobatchi emas; avval qo'lda yozish, keyin klaviatura o'rgatilishi kerak.",
        ),
        gap(1, 'Some education authorities have reduced the time spent teaching ________ writing.', ['joined-up', 'joined up'], "1-xatboshi: ba'zi ta'lim idoralari qo'shib yozishni (joined-up writing) o'rgatish vaqtini qisqartirgan."),
        gap(1, "Students who typed their notes often copied the lecturer's ________ almost exactly.", 'sentences', "3-xatboshi: terganlar ma'ruzachining gaplarini (sentences) deyarli aynan ko'chirgan."),
        gap(1, 'Drawing a letter by hand may create an additional ________ of its shape.', 'memory', "4-xatboshi: harfni chizish harakatlari uning shakli haqida qo'shimcha xotira (memory) hosil qiladi."),
        gap(2, 'Students who rarely write by hand may be at a disadvantage when writing several pages under ________.', 'time pressure', "7-xatboshi: kam qo'lda yozadigan talabalar vaqt bosimi (time pressure) ostida qiynalishi mumkin."),
      ],
    },
    {
      title: 'Writing Task 1',
      scoreKey: 'writing',
      questions: [
        essay(
          1,
          'You should spend about 20 minutes on this task.\n\nThe information below shows the number of visitors (in thousands) to three museums in one city from January to June of one year.\n\n**Visitors per month (thousands)**\n- Science Museum: Jan 32, Feb 30, Mar 41, Apr 55, May 48, Jun 60\n- Art Gallery: Jan 25, Feb 27, Mar 26, Apr 24, May 29, Jun 31\n- History Museum: Jan 18, Feb 20, Mar 22, Apr 35, May 40, Jun 38\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.',
          T1_TIP,
        ),
      ],
    },
    {
      title: 'Writing Task 2',
      scoreKey: 'writing',
      questions: [
        essay(
          2,
          'You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\nTraffic congestion is becoming a serious problem in many large cities.\n\nWhat are the main causes of this problem, and what measures could be taken to reduce it?\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.',
          T2_TIP,
        ),
      ],
    },
    {
      title: 'Speaking',
      scoreKey: 'speaking',
      questions: [
        talk("Part 1. Let's talk about your studies or work. What do you study, or what is your job?", P1_TIP),
        talk('Part 1. Do you enjoy cooking? Why or why not?', P1_TIP),
        talk('Part 1. What kind of weather do you like best?', P1_TIP),
        talk('Part 1. How do you usually spend your weekends?', P1_TIP),
        talk(
          'Part 2. Describe a place in your country that you would recommend to a visitor.\n\nYou should say:\n- where it is\n- how you know about it\n- what visitors can do there\n\nand explain why you would recommend it.\n\nYou will have to talk about the topic for one to two minutes. You have one minute to think about what you are going to say. You can make some notes to help you if you wish.',
          P2_TIP,
        ),
        talk('Part 3. Why is tourism important for many countries?', P3_TIP),
        talk('Part 3. What problems can large numbers of tourists cause for local people?', P3_TIP),
        talk('Part 3. How do you think the way people travel will change in the future?', P3_TIP),
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 4. Reading mashqlari (har bir mavzu uchun bittadan)
// ---------------------------------------------------------------------------

const practiceTfng: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'practice',
  title: `Mashq: ${TFNG}`,
  topic: TFNG,
  minutes: 15,
  sections: [
    {
      title: 'Reading',
      scoreKey: 'reading',
      passage: {
        title: 'The Caravanserais of the Silk Roads',
        body: `For more than a thousand years, merchants travelling the trade routes between China and the Mediterranean faced a basic problem: where to stop for the night. Journeys could last many months, and a caravan of camels loaded with silk, spices, metals and paper needed food, water and protection from thieves and bad weather. The answer was the caravanserai, a type of roadside inn that became one of the most characteristic buildings of the region.

A typical caravanserai was a square or rectangular building with high, thick walls and a single large gateway, wide enough for loaded camels to pass through. Inside was an open courtyard, often with a well or a water tank at its centre. Around the courtyard ran rows of rooms: the ground floor was generally used for animals and goods, while travellers slept in the rooms above. At night the gate was closed, turning the building into a small fortress.

Caravanserais were usually built about a day's journey apart, which for a camel caravan meant roughly thirty to forty kilometres. Some were paid for by rulers, who understood that safe roads encouraged trade and therefore increased the taxes they could collect. Others were built by wealthy individuals as acts of charity, and travellers could stay in them for a few days without paying.

These buildings were much more than places to sleep. Merchants from different regions met in their courtyards, exchanging goods, news and ideas. Languages, religions and technologies spread along the routes partly because caravanserais brought such different people together under one roof. In larger towns, caravanserais also functioned as markets and warehouses, and some had their own bathhouses and mosques.

The importance of the caravanserai declined as sea routes became more important for long-distance trade and, later, as railways and modern roads changed the way goods were transported. Many of the buildings fell into ruin. In recent decades, however, a number have been restored. In Uzbekistan and neighbouring countries, several now serve as museums, restaurants or craft centres, giving visitors a sense of what life on the old trade routes might have been like. Their courtyards, once crowded with camels and traders, are now quiet places where visitors can rest.`,
      },
      questions: [
        tf('Paper was among the goods carried by caravans on the trade routes.', 'true', "1-xatboshi: tuyalar ipak, ziravorlar, metallar va qog'oz (paper) ortib yurgan."),
        tf('Caravanserais usually had several entrances so that animals could enter easily.', 'false', "2-xatboshi: karvonsaroyda bitta (a single) katta darvoza bo'lgan."),
        tf('Travellers generally slept on the upper floor of a caravanserai.', 'true', "2-xatboshi: pastki qavat hayvonlar va yuklar uchun, sayohatchilar esa yuqoridagi xonalarda uxlagan."),
        tf('Caravanserais were usually built less than twenty kilometres apart.', 'false', "3-xatboshi: oraliq taxminan bir kunlik yo'l, ya'ni o'ttiz-qirq kilometr bo'lgan."),
        tf('Some rulers built caravanserais partly to increase their income from taxes.', 'true', "3-xatboshi: hukmdorlar xavfsiz yo'llar savdoni, demak soliq tushumini oshirishini tushungan."),
        tf('Travellers always had to pay to stay in a caravanserai.', 'false', "3-xatboshi oxiri: xayriya uchun qurilgan karvonsaroylarda bir necha kun bepul turish mumkin edi."),
        tf('The largest caravanserais could hold more than a thousand camels.', 'not_given', "Matnda karvonsaroylarning sig'imi yoki tuyalar soni haqida ma'lumot yo'q."),
        tf('Caravanserais helped religions to spread along the trade routes.', 'true', "4-xatboshi: tillar, dinlar va texnologiyalar qisman karvonsaroylar tufayli tarqalgan."),
        tf('Most restored caravanserais in Uzbekistan are now used as hotels.', 'not_given', "5-xatboshida bir nechtasi muzey, restoran yoki hunarmandchilik markazi ekani aytilgan; mehmonxonalar haqida va «ko'pchilik» haqida gap yo'q."),
      ],
    },
  ],
};

const practiceYnng: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'practice',
  title: `Mashq: ${YNNG}`,
  topic: YNNG,
  minutes: 15,
  sections: [
    {
      title: 'Reading',
      scoreKey: 'reading',
      passage: {
        title: 'The Case for the Local Library',
        body: `Whenever a town council needs to save money, the local library is among the first services to be considered for closure. The argument is familiar: almost everyone now has access to the internet, books can be bought cheaply online, and fewer people borrow printed books than a generation ago. I accept that the last point is true in many places. But I believe the conclusion usually drawn from it, that libraries are no longer needed, is seriously mistaken.

To begin with, the claim that everyone has internet access is simply inaccurate. A significant minority of households have no reliable connection, and many more rely on a single phone shared by the whole family. For these people, the library is often the only place where they can apply for jobs, complete school assignments or use government services that are increasingly offered only online.

Libraries also offer something that the internet does not: a free, quiet, heated public space where nobody is expected to buy anything. Students use them to study, older people to meet others, and parents to entertain young children on a wet afternoon. It is difficult to put a financial value on such a space, which is precisely why it tends to be overlooked when budgets are drawn up.

That said, libraries cannot survive by standing still. Those that have done well in recent years have changed considerably, offering coding clubs, language exchanges and help with digital skills alongside their traditional collections. I would go further and suggest that libraries should work more closely with local schools, many of which lack the resources to maintain good libraries of their own.

Some critics argue that volunteers could run libraries instead of paid staff. In my view, this is a false economy. Volunteers can make a valuable contribution, but a trained librarian does far more than stamp books; he or she helps people to find reliable information, a skill that has become more, not less, important in an age of misleading online content.

Closing a library may save a modest sum in the short term. But the costs, to education, to social connection and to people's ability to take part in public life, are paid over many years, and they are paid largely by those who can least afford them.`,
      },
      questions: [
        yn('Fewer people borrow printed books than in the past.', 'yes', "1-xatboshi: muallif bu fikr ko'p joylarda to'g'ri ekanini tan oladi (I accept that the last point is true)."),
        yn('Libraries are no longer necessary because of the internet.', 'no', "1-xatboshi oxiri: muallif bu xulosani jiddiy xato (seriously mistaken) deb hisoblaydi."),
        yn('Every household now has a reliable internet connection.', 'no', "2-xatboshi: muallif bu da'voni noto'g'ri deydi — sezilarli ozchilikda ishonchli ulanish yo'q."),
        yn('Library opening hours have been reduced in most towns.', 'not_given', "Matnda kutubxonalarning ish vaqti haqida hech narsa aytilmagan."),
        yn('The value of a library as a public space is easy to measure in money.', 'no', "3-xatboshi: bunday makonga moliyaviy qiymat berish qiyin (difficult to put a financial value)."),
        yn('Libraries need to change the services they offer.', 'yes', "4-xatboshi: kutubxonalar bir joyda turib qolsa, yashay olmaydi (cannot survive by standing still)."),
        yn('Libraries should cooperate more closely with schools.', 'yes', "4-xatboshi oxiri: muallif kutubxonalar maktablar bilan yaqinroq ishlashi kerak deb taklif qiladi."),
        yn('Volunteers make no useful contribution to libraries.', 'no', "5-xatboshi: ko'ngillilar qimmatli hissa qo'shishi mumkin (can make a valuable contribution)."),
        yn('Libraries in large cities are more successful than those in small towns.', 'not_given', "Matnda katta shahar va kichik shaharcha kutubxonalari taqqoslanmagan."),
      ],
    },
  ],
};

const HEADINGS_PAPER = [
  'A material for many purposes',
  'Writing before paper',
  'A legend examined',
  'Resistance and eventual acceptance in Europe',
  'An early method and its improvement',
  'How ink was made in ancient China',
  'Spreading west, and the growth of libraries',
  'The qualities of a famous local product',
  'Old craft, modern industry',
  'Paper money and the first banks',
];
const headingFor = (para: string, letter: string, explanation: string): SeedQuestion =>
  heads(`Choose the correct heading for Paragraph ${para} from the list of headings.`, [`Paragraph ${para}`], HEADINGS_PAPER, { '1': letter }, explanation);

const practiceHeadings: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'practice',
  title: `Mashq: ${HEAD}`,
  topic: HEAD,
  minutes: 15,
  sections: [
    {
      title: 'Reading',
      scoreKey: 'reading',
      passage: {
        title: 'Paper: A Journey from East to West',
        body: `**A** Paper is so common today that it is easy to forget how remarkable an invention it was. Before it spread, people wrote on materials such as clay tablets, papyrus, animal skins and strips of bamboo, all of which were heavy, fragile or costly to produce.

**B** Paper was first made in China. Early paper was produced from plant fibres, old rags and fishing nets, which were soaked, beaten into a pulp, spread thinly on a screen and left to dry. Chinese records credit an official of the imperial court with improving the process in the second century CE.

**C** For several centuries, the technique remained largely within East Asia. There, paper was used not only for writing but also for wrapping goods, for making clothing and screens and, much later, for printing money.

**D** According to a popular story, the secret of papermaking reached Central Asia in the eighth century, after Chinese prisoners taken in a battle taught their skills in Samarkand. Historians now consider this story too simple, since paper was probably known in the region earlier, but there is no doubt that Samarkand became a famous centre of paper production.

**E** Samarkand paper was admired for its smooth surface and its strength. Local makers used linen and cotton fibres, and the city's fast-flowing streams powered the hammers that beat the fibres into pulp. Sheets from Samarkand were traded across the Islamic world.

**F** From Central Asia, papermaking spread to Baghdad, Damascus and Cairo, and eventually to Spain and Italy. As paper replaced more expensive materials, books became cheaper to produce, and libraries in cities such as Baghdad grew to an impressive size.

**G** In Europe, paper was at first regarded with suspicion. Some officials believed that it was less durable than animal skin and refused to accept it for important documents. Over time, however, its low cost won the argument, especially after the invention of the printing press created an enormous demand.

**H** Today, most paper is made from wood pulp rather than rags, and modern machines can produce a continuous sheet many kilometres long in a single day. Yet in Samarkand, craftsmen have revived the traditional methods, and visitors can watch paper being made by hand much as it was centuries ago.`,
      },
      questions: [
        headingFor('A', 'B', "A xatboshi qog'ozdan oldingi yozuv materiallari (loy taxtachalar, papirus, teri, bambuk) haqida — «Writing before paper»."),
        headingFor('B', 'E', "B xatboshi Xitoyda qog'oz tayyorlashning ilk usuli va uning takomillashtirilishini tasvirlaydi."),
        headingFor('C', 'A', "C xatboshi qog'ozning yozish, o'rash, kiyim va pul kabi ko'p maqsadlarda ishlatilganini aytadi. «Paper money and the first banks» to'g'ri emas: banklar haqida gap yo'q."),
        headingFor('D', 'C', "D xatboshi Samarqandga hunar kelishi haqidagi mashhur rivoyatni va tarixchilarning unga tanqidiy qarashini keltiradi."),
        headingFor('E', 'H', "E xatboshi Samarqand qog'ozining sifatlari — silliqligi va mustahkamligi haqida."),
        headingFor('F', 'G', "F xatboshi qog'ozning g'arbga tarqalishi va Bag'dod kabi shaharlarda kutubxonalarning o'sishi haqida."),
        headingFor('G', 'D', "G xatboshi: Yevropada qog'ozga avval shubha bilan qaralgan, keyin arzonligi tufayli qabul qilingan."),
        headingFor('H', 'I', "H xatboshi zamonaviy sanoat ishlab chiqarishi va Samarqanddagi qadimiy hunarning tiklanishini birga yoritadi."),
      ],
    },
  ],
};

const practiceGap: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'practice',
  title: `Mashq: ${GAP}`,
  topic: GAP,
  minutes: 15,
  sections: [
    {
      title: 'Reading',
      scoreKey: 'reading',
      passage: {
        title: 'Mangroves: Forests between Land and Sea',
        body: `Mangroves are trees and shrubs that grow along tropical and subtropical coastlines, in the zone between high and low tide. Few plants can survive there. Twice a day their roots are covered by salt water, and the mud in which they grow contains very little oxygen. Mangroves have developed a range of solutions to these problems, which make them some of the most specialised trees on Earth.

Salt is the first challenge. Some mangrove species prevent most of the salt from entering their roots by means of a natural filter. Others absorb salt water but remove the excess through special glands on their leaves; on a dry day, small crystals of salt can be seen on the leaf surface. A third strategy is to store salt in older leaves, which then turn yellow and fall.

The lack of oxygen in the mud is solved in a different way. Many mangroves produce aerial roots that grow upwards out of the mud like pencils. These roots, called pneumatophores, have tiny pores through which air can enter at low tide. Other species are supported by curved prop roots that arch out from the trunk, holding the tree steady in the soft ground.

Mangrove reproduction is also unusual. In several species, the seeds begin to grow while they are still attached to the parent tree, forming long, spear-shaped seedlings. When they drop, they may plant themselves in the mud below or float away on the tide, sometimes surviving for months at sea before reaching a suitable shore.

Mangrove forests provide great benefits to people. Their dense roots reduce the force of waves and help to protect coastal villages from storms. They also trap sediment, which slowly builds up the land. The sheltered water among the roots acts as a nursery for young fish and shellfish, many of which are later caught by fishing communities. In addition, mangrove soils store large quantities of carbon, which would be released if the forests were cleared.

Despite this, large areas of mangrove have been lost, mainly to make room for fish and shrimp farms, agriculture and coastal building. Replanting programmes are now common, but they succeed only when the young trees are planted at the right height on the shore, where the tidal conditions suit them.`,
      },
      questions: [
        gap(1, 'Mangroves grow in the zone between ________ and low tide.', 'high', "1-xatboshi: mangrlar yuqori (high) va past suv oqimi oralig'idagi hududda o'sadi."),
        gap(1, 'The mud in which mangroves grow contains very little ________.', 'oxygen', "1-xatboshi: loyda kislorod (oxygen) juda kam."),
        gap(1, 'Some species remove excess salt through special ________ on their leaves.', 'glands', "2-xatboshi: ortiqcha tuz barglardagi maxsus bezlar (glands) orqali chiqariladi."),
        gap(2, 'Another strategy is to store salt in ________, which later turn yellow and fall.', 'older leaves', "2-xatboshi oxiri: tuz eski barglarda (older leaves) saqlanadi, ular sarg'ayib to'kiladi."),
        gap(1, 'Upward-growing roots known as ________ allow air to enter at low tide.', 'pneumatophores', "3-xatboshi: yuqoriga o'sadigan havo ildizlari pneumatophores deb ataladi."),
        gap(2, 'Curved ________ hold some trees steady in soft ground.', 'prop roots', "3-xatboshi oxiri: tanadan egilib chiqadigan tayanch ildizlar (prop roots) daraxtni ushlab turadi."),
        gap(2, 'In several species, seeds begin to grow while still attached to the ________.', 'parent tree', "4-xatboshi: urug'lar ona daraxtga (the parent tree) bog'liq holida o'sa boshlaydi."),
        gap(1, 'The sheltered water among mangrove roots acts as a ________ for young fish and shellfish.', 'nursery', "5-xatboshi: ildizlar orasidagi tinch suv yosh baliqlar uchun «bolalar bog'chasi» (nursery) vazifasini o'taydi."),
        gap(1, 'Replanting succeeds only when young trees are planted at the right ________ on the shore.', 'height', "Oxirgi xatboshi: ko'chatlar qirg'oqda to'g'ri balandlikda (the right height) ekilsagina muvaffaqiyat bo'ladi."),
      ],
    },
  ],
};

const practiceMcq: SeedTest = {
  exam: 'ielts',
  subject: 'reading',
  kind: 'practice',
  title: `Mashq: ${MCQ}`,
  topic: MCQ,
  minutes: 15,
  sections: [
    {
      title: 'Reading',
      scoreKey: 'reading',
      passage: {
        title: 'Losing the Dark',
        body: `For most of human history, the night sky was one of the most familiar sights in the world. Today, a large proportion of the world's population lives under skies so brightened by artificial light that the Milky Way is no longer visible. Astronomers were among the first to complain about this change, known as light pollution, but in recent decades they have been joined by biologists, doctors and energy experts.

The most obvious form of light pollution is skyglow, the orange or white haze that hangs over towns and cities at night. It is caused by light escaping upwards from streetlights, buildings and advertising signs and being scattered by particles in the air. Skyglow from a large city can be seen from more than a hundred kilometres away, which is why observatories are usually built in remote mountain areas.

Artificial light also affects wildlife. Many animals rely on darkness to hunt, hide or navigate. Newly hatched sea turtles, for example, find the sea by moving towards the brightest horizon, which on a natural beach is the sky over the water; near a brightly lit coastal road, they may crawl inland instead. Insects are drawn to lamps in huge numbers and often die of exhaustion, and some scientists believe this contributes to falling insect populations, although other factors such as pesticides are also involved.

Humans may be affected as well. Our bodies follow a daily rhythm that is controlled partly by light, and exposure to bright light late in the evening can delay the release of a hormone that helps us to sleep. Researchers are still investigating whether long-term exposure to light at night has wider effects on health.

The good news is that light pollution is relatively easy to reduce. Unlike many environmental problems, it disappears the moment the lights are switched off. Simple measures include fitting shields so that streetlights shine only downwards, using lights with a warmer colour, and turning off lights in offices and shop windows when they are not needed. Some towns have created official dark-sky areas, which attract tourists who want to see the stars. Such changes often save money as well, since light that shines into the sky rather than onto the ground is simply wasted energy.`,
      },
      questions: [
        mc(
          'According to the passage, which group were among the first to complain about light pollution?',
          ['doctors', 'biologists', 'astronomers', 'energy experts'],
          'c',
          "1-xatboshi: yorug'lik ifloslanishidan birinchilardan bo'lib astronomlar shikoyat qilgan, boshqalar keyinroq qo'shilgan.",
        ),
        mc(
          'What causes skyglow?',
          ['moonlight reflected by clouds', 'light escaping upwards and scattered by particles in the air', 'heat released by buildings at night', 'smoke from vehicles and factories'],
          'b',
          "2-xatboshi: skyglow yuqoriga chiqqan nurning havodagi zarrachalarda sochilishidan hosil bo'ladi.",
        ),
        mc(
          'According to the passage, why are observatories usually built in remote mountain areas?',
          ['The air there is warmer.', 'Skyglow from cities can be seen from far away.', 'Land there is cheaper.', 'There are fewer animals there.'],
          'b',
          "2-xatboshi oxiri: shahar skyglow'i yuz kilometrdan ortiq masofadan ko'rinadi, shuning uchun (which is why) rasadxonalar uzoq tog'larda quriladi.",
        ),
        mc(
          'Why might newly hatched sea turtles crawl inland?',
          ['They are looking for food.', 'Lights on land may be brighter than the sky over the sea.', 'The waves are too strong for them.', 'They are following insects.'],
          'b',
          "3-xatboshi: toshbaqalar eng yorug' ufq tomon yuradi; yoritilgan yo'l yaqinida ular quruqlik tomon ketishi mumkin.",
        ),
        mc(
          'What does the writer say about the decline in insect populations?',
          ['It is caused only by artificial light.', 'Artificial light may be one of several causes.', 'It has now stopped.', 'Pesticides play no part in it.'],
          'b',
          "3-xatboshi oxiri: ba'zi olimlar yorug'lik hissa qo'shadi deb hisoblaydi, lekin pestitsidlar kabi boshqa omillar ham bor.",
        ),
        mc(
          'How can bright light late in the evening affect people?',
          ['It can delay the release of a hormone that helps sleep.', 'It can permanently damage eyesight.', 'It can cause headaches the next day.', 'It can raise body temperature.'],
          'a',
          "4-xatboshi: kechqurun yorqin nur uyquga yordam beruvchi gormon ajralishini kechiktirishi mumkin.",
        ),
        mc(
          'According to the writer, what makes light pollution easier to deal with than many environmental problems?',
          ['It is cheap to measure.', 'It ends as soon as the lights are switched off.', 'It only affects large cities.', 'Most governments already regulate it.'],
          'b',
          "5-xatboshi: boshqa ko'p muammolardan farqli o'laroq, chiroqlar o'chirilishi bilan u yo'qoladi.",
        ),
        mc(
          'Which of the following measures is NOT mentioned in the passage?',
          ['fitting shields so that streetlights shine downwards', 'using lights with a warmer colour', 'switching off lights that are not needed', 'replacing streetlights with solar-powered lamps'],
          'd',
          "5-xatboshida to'siqlar, iliqroq rangli chiroqlar va keraksiz chiroqlarni o'chirish tilga olingan; quyosh panelli chiroqlar aytilmagan.",
        ),
        mc(
          'How can dark-sky areas benefit a town?',
          ['They reduce crime.', 'They attract tourists who want to see the stars.', 'They increase the value of houses.', 'They reduce traffic at night.'],
          'b',
          "5-xatboshi: rasmiy qorong'i osmon hududlari yulduzlarni ko'rmoqchi bo'lgan sayyohlarni jalb qiladi.",
        ),
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 5. Writing mashqlari
// ---------------------------------------------------------------------------

const W_GRAPH = 'Task 1: grafik va diagramma';
const W_LETTER = 'Task 1: xat (General)';
const W_ESSAY = 'Task 2: insho';

const practiceWriting: SeedTest[] = [
  {
    exam: 'ielts',
    subject: 'writing',
    kind: 'practice',
    title: `Mashq: ${W_GRAPH}`,
    topic: W_GRAPH,
    minutes: 20,
    sections: [
      {
        title: 'Writing Task 1',
        scoreKey: 'writing',
        questions: [
          essay(
            1,
            'The data below shows the percentage of adults in one country who used three different sources to get the news between 2000 and 2020.\n\n**Adults using each news source (%)**\n- Television: 2000 — 78, 2005 — 75, 2010 — 70, 2015 — 62, 2020 — 55\n- Printed newspapers: 2000 — 60, 2005 — 52, 2010 — 41, 2015 — 30, 2020 — 18\n- Online news: 2000 — 8, 2005 — 20, 2010 — 38, 2015 — 57, 2020 — 72\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.',
            "Chiziqli grafikda vaqt bo'yicha tendensiya muhim: qaysi manba o'sgan, qaysi biri kamaygan va qachon onlayn yangiliklar boshqalardan o'tib ketganini ko'rsating. Overview'da asosiy o'zgarishni bir gapda umumlashtiring.",
            W_GRAPH,
          ),
          essay(
            1,
            'The information below shows how water was used in an average household in one city in 1990 and 2020.\n\n**Household water use (%)**\n- Showers and baths: 1990 — 35, 2020 — 31\n- Toilet: 1990 — 30, 2020 — 24\n- Washing clothes: 1990 — 15, 2020 — 14\n- Cooking and drinking: 1990 — 8, 2020 — 9\n- Garden: 1990 — 12, 2020 — 22\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.',
            "Doiraviy diagrammalarni taqqoslashda ulushlar o'zgarishiga e'tibor bering: eng katta ulush, eng katta o'sish (bog') va kamayishlarni guruhlab yozing. Foizlarni to'g'ri ifodalash (a quarter, almost a third) lug'at balini oshiradi.",
            W_GRAPH,
          ),
        ],
      },
    ],
  },
  {
    exam: 'ielts',
    subject: 'writing',
    kind: 'practice',
    title: `Mashq: ${W_LETTER}`,
    topic: W_LETTER,
    minutes: 20,
    sections: [
      {
        title: 'Writing Task 1',
        scoreKey: 'writing',
        questions: [
          essay(
            1,
            'You recently bought a household appliance from an online shop, but when it arrived it did not work properly.\n\nWrite a letter to the company. In your letter\n- describe what you bought and when\n- explain what is wrong with it\n- say what you would like the company to do\n\nWrite at least 150 words. You do NOT need to write any addresses.\n\nBegin your letter as follows:\n\nDear Sir or Madam,',
            "Bu rasmiy shikoyat xati: «Dear Sir or Madam» bilan boshlab, «Yours faithfully» bilan yakunlang. Muammoni aniq tafsilotlar (sana, model, nosozlik) bilan yozing va talabingizni muloyim, lekin qat'iy bildiring.",
            W_LETTER,
          ),
          essay(
            1,
            'A friend from another country is planning to visit your city for a week next month.\n\nWrite a letter to your friend. In your letter\n- recommend some places to visit\n- give advice about getting around the city\n- suggest when and where you could meet\n\nWrite at least 150 words. You do NOT need to write any addresses.\n\nBegin your letter as follows:\n\nDear ...,',
            "Norasmiy xatda samimiy ohang, qisqartmalar (I'm, you'll) va iliq yakun (Best wishes, See you soon) mos keladi. Har bir band uchun alohida xatboshi yozing va maslahatlaringizni sabab bilan asoslang.",
            W_LETTER,
          ),
        ],
      },
    ],
  },
  {
    exam: 'ielts',
    subject: 'writing',
    kind: 'practice',
    title: `Mashq: ${W_ESSAY}`,
    topic: W_ESSAY,
    minutes: 20,
    sections: [
      {
        title: 'Writing Task 2',
        scoreKey: 'writing',
        questions: [
          essay(
            2,
            'Write about the following topic:\n\nSome people think that children should begin learning a foreign language at primary school rather than at secondary school.\n\nDo the advantages of this outweigh the disadvantages?\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.',
            "«Advantages outweigh disadvantages» savolida ikkala tomonni ham yoritib, qaysi biri ustun ekanini aniq ayting. " + T2_TIP,
            W_ESSAY,
          ),
          essay(
            2,
            'Write about the following topic:\n\nNowadays many young people spend a large amount of their free time playing video games.\n\nWhy is this the case? Is this a positive or a negative development?\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.',
            "Ikki qismli savolda har ikkala savolga alohida xatboshida javob bering: avval sabablar, keyin ijobiy yoki salbiy ekani haqidagi fikringiz. " + T2_TIP,
            W_ESSAY,
          ),
        ],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// 6. Speaking mashqlari
// ---------------------------------------------------------------------------

const S_P1 = "Part 1: o'zingiz haqingizda";
const S_P2 = 'Part 2: monolog (kartochka)';
const S_P3 = 'Part 3: muhokama';
const CUE_END = '\n\nYou will have to talk about the topic for one to two minutes. You have one minute to think about what you are going to say. You can make some notes to help you if you wish.';

const practiceSpeaking: SeedTest[] = [
  {
    exam: 'ielts',
    subject: 'speaking',
    kind: 'practice',
    title: `Mashq: ${S_P1}`,
    topic: S_P1,
    minutes: 15,
    sections: [
      {
        title: 'Speaking Part 1',
        scoreKey: 'speaking',
        questions: [
          talk('Tell me about the town or city where you grew up.', P1_TIP, S_P1),
          talk('Do you like reading books? What kind of books do you enjoy?', P1_TIP, S_P1),
          talk('How do you usually keep in touch with your friends?', P1_TIP, S_P1),
          talk('Is there a sport you would like to try in the future? Why?', P1_TIP, S_P1),
        ],
      },
    ],
  },
  {
    exam: 'ielts',
    subject: 'speaking',
    kind: 'practice',
    title: `Mashq: ${S_P2}`,
    topic: S_P2,
    minutes: 20,
    sections: [
      {
        title: 'Speaking Part 2',
        scoreKey: 'speaking',
        questions: [
          talk(`Describe a person who has had an important influence on you.\n\nYou should say:\n- who this person is\n- how you know them\n- what they have done for you\n\nand explain why their influence has been important.${CUE_END}`, P2_TIP, S_P2),
          talk(`Describe a memorable journey you have made.\n\nYou should say:\n- where you went\n- who you travelled with\n- what happened during the journey\n\nand explain why you still remember it.${CUE_END}`, P2_TIP, S_P2),
          talk(`Describe a book or film that made you think.\n\nYou should say:\n- what it was\n- when you read or watched it\n- what it was about\n\nand explain why it made you think.${CUE_END}`, P2_TIP, S_P2),
          talk(`Describe a time when you helped someone.\n\nYou should say:\n- who you helped\n- what the situation was\n- how you helped them\n\nand explain how you felt afterwards.${CUE_END}`, P2_TIP, S_P2),
        ],
      },
    ],
  },
  {
    exam: 'ielts',
    subject: 'speaking',
    kind: 'practice',
    title: `Mashq: ${S_P3}`,
    topic: S_P3,
    minutes: 20,
    sections: [
      {
        title: 'Speaking Part 3',
        scoreKey: 'speaking',
        questions: [
          talk('Do you think people today read less than people did in the past? Why?', P3_TIP, S_P3),
          talk('What are the advantages and disadvantages of living in a big city?', P3_TIP, S_P3),
          talk('Should governments spend more money on public transport or on building roads? Why?', P3_TIP, S_P3),
          talk('How has technology changed the way families spend time together?', P3_TIP, S_P3),
        ],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// 7. Listening namunasi (audio yuklanmaguncha qoralama)
// ---------------------------------------------------------------------------

const L_FORM = "Forma va jadval to'ldirish";
const L_HEAD = '**Riverside Sports Centre — Membership Enquiry**\nWrite ONE WORD AND/OR A NUMBER for each answer.\n\n';
const listen = (prompt: string, correct: string | string[], explanation: string, first = false): SeedQuestion => ({
  type: 'short',
  prompt: `${first ? 'Audio admin tomonidan yuklanadi.\n\n' : ''}${L_HEAD}${prompt}`,
  correct,
  explanation,
  topic: L_FORM,
});

const listeningSample: SeedTest = {
  exam: 'ielts',
  subject: 'listening',
  kind: 'practice',
  title: 'IELTS Listening (namuna)',
  topic: L_FORM,
  minutes: 30,
  draft: true,
  sections: [
    {
      title: 'Section 1',
      scoreKey: 'listening',
      questions: [
        listen('Name: Laura ________', 'Fenwick', "Audio ssenariysi: qo'ng'iroq qiluvchi familiyasini harflab aytadi — F-E-N-W-I-C-K.", true),
        listen('Postcode: ________', ['RT7 4QB', 'RT74QB'], "Audio ssenariysi: «My postcode is RT7 4QB» — harf va raqamlar alohida-alohida aytiladi."),
        listen('Mobile number: 07781 ________', ['552309', '552 309'], "Audio ssenariysi: telefon raqami «oh-seven-seven-eight-one, five-five-two, three-oh-nine» deb aytiladi."),
        listen('Main activity of interest: ________', 'swimming', "Audio ssenariysi: avval tennis haqida so'raydi, lekin asosan suzish (swimming) bilan shug'ullanmoqchi ekanini aytadi."),
        listen('Membership type: ________', ['off-peak', 'off peak', 'offpeak'], "Audio ssenariysi: to'liq a'zolik qimmat, shuning uchun u kunduzgi «off-peak» a'zolikni tanlaydi."),
        listen('Monthly fee: £________', '24', "Audio ssenariysi: off-peak a'zolik oyiga 24 funt; to'liq a'zolik narxi (39 funt) chalg'ituvchi sifatida aytiladi."),
        listen('Induction session day: ________', 'Thursday', "Audio ssenariysi: seshanba band bo'lgani uchun tanishuv mashg'uloti payshanbaga (Thursday) belgilanadi."),
        listen('Please bring: a recent ________', ['photograph', 'photo'], "Audio ssenariysi: a'zolik kartasi uchun yaqinda tushilgan surat (a recent photograph) olib kelish kerak."),
        listen('Free parking for up to ________ hours', ['2', 'two'], "Audio ssenariysi: mashg'ulot vaqtida avtoturargoh 2 soatgacha bepul, undan keyin pullik."),
        listen('Heard about the centre from: a local ________', 'newspaper', "Audio ssenariysi: markaz haqida radio emas, mahalliy gazetadan (a local newspaper) bilgan."),
      ],
    },
  ],
};

const tests: SeedTest[] = [
  diagnostic,
  mock1,
  mock2,
  practiceTfng,
  practiceYnng,
  practiceHeadings,
  practiceGap,
  practiceMcq,
  ...practiceWriting,
  ...practiceSpeaking,
  listeningSample,
];

export default tests;
