import type { SeedTest, SeedQuestion } from './types';

/**
 * Milliy sertifikat — Ingliz tili (B1–C1). Barcha savollar va matnlar Marra uchun original yozilgan.
 * Listening mavzusi bo'yicha savollar yo'q (audio talab qilinadi).
 */

const T = {
  tenses: 'Grammar: tenses',
  modals: 'Grammar: modal verbs',
  cond: 'Grammar: conditionals va passive',
  vocab: 'Vocabulary',
  reading: 'Reading',
  writing: 'Writing',
} as const;

type Letter = 'a' | 'b' | 'c' | 'd';

function sc(topic: string, prompt: string, options: string[], correct: Letter, explanation: string): SeedQuestion {
  return { type: 'single', prompt, options, correct, explanation, topic };
}

function tf(prompt: string, correct: 'true' | 'false' | 'not_given', explanation: string): SeedQuestion {
  return { type: 'tfng', prompt, correct, explanation, topic: T.reading };
}

function rd(prompt: string, options: string[], correct: Letter, explanation: string): SeedQuestion {
  return sc(T.reading, prompt, options, correct, explanation);
}

/* ------------------------------------------------------------------ */
/* Daraja testi                                                        */
/* ------------------------------------------------------------------ */

const diagnosticPassage = `Ten years ago, Laura Mendes noticed something that bothered her. Every Saturday, her neighbours carried broken lamps, toasters and radios to the large recycling bins at the end of her street. Many of these objects, she suspected, needed only a new fuse or a loose wire reconnected. As a retired electrician, Laura knew how simple many of these repairs could be, and she decided to do something about it.

She borrowed the hall of a local school, put up a few posters and invited anyone with a broken household item to come along on the first Sunday of the month. Volunteers with practical skills were also welcome. On the first day, only nine people arrived, and three of them were her friends. However, by the end of the afternoon the small team had fixed a sewing machine, two bicycles and a coffee maker. Word spread quickly, and within a year the event was attracting more than eighty visitors each month.

The idea behind the café is not simply to repair things for people. Visitors are expected to sit beside the volunteer and take part in the repair. 'We don't want to be a free repair shop,' Laura explains. 'We want people to leave with a fixed kettle and also with the confidence to try the next repair on their own.' For this reason, tools are shared, and the volunteers explain each step as they work.

Not every repair is successful. Some modern devices are glued together so tightly that they cannot be opened without being damaged, and spare parts for certain brands are difficult or expensive to find. Laura believes manufacturers should design products that can be taken apart easily, and she has written to several companies about the problem. So far, only one has replied.

Today, the café has its own small workshop, donated by a local business, and there are similar groups in four nearby towns. Laura still attends every month, although she now spends more time teaching new volunteers than repairing things herself. 'The best moment,' she says, 'is when someone who has never held a screwdriver fixes something and realises they can do it.'`;

const diagnostic: SeedTest = {
  exam: 'milliy',
  subject: 'ingliz-tili',
  kind: 'diagnostic',
  title: 'Ingliz tili: daraja testi',
  minutes: 30,
  sections: [
    {
      title: 'Grammar & Vocabulary',
      questions: [
        sc(T.tenses, "By the time we arrived at the cinema, the film _____.", ['has already started', 'already starts', 'had already started', 'was already starting'], 'c',
          "O'tmishdagi boshqa harakatdan (we arrived) oldin tugagan harakat uchun Past Perfect (had + V3) ishlatiladi: had already started."),
        sc(T.tenses, "She _____ in Tashkent since 2019.", ['has lived', 'lives', 'is living', 'lived'], 'a',
          "«since 2019» o'tmishda boshlanib hozirgacha davom etayotgan holatni bildiradi, shuning uchun Present Perfect kerak: has lived."),
        sc(T.modals, "You _____ wear a uniform at our school; it's optional.", ["mustn't", "can't", "shouldn't", "don't have to"], 'd',
          "«it's optional» — majburiy emas degani. Majburiyat yo'qligini «don't have to» bildiradi; «mustn't» esa taqiqni bildiradi."),
        sc(T.cond, "If I _____ more time, I would learn to play the piano.", ['have', 'had', 'will have', 'would have'], 'b',
          "Ikkinchi tur shart gap (hozirgi noreal holat): If + Past Simple, ... would + V1. Shuning uchun «had»."),
        sc(T.cond, "The new bridge _____ next year.", ['will build', 'is building', 'builds', 'will be built'], 'd',
          "Ko'prik o'zi qurmaydi, uni quradilar — majhul nisbat kerak. Kelasi zamonda: will be + V3 = will be built."),
        sc(T.tenses, "He asked me where _____.", ['I lived', 'did I live', 'do I live', 'I did live'], 'a',
          "O'zlashtirma so'roq gapda so'z tartibi darak gapdagidek bo'ladi (ega + fe'l), yordamchi «did» ishlatilmaydi va zamon bir pog'ona orqaga suriladi: where I lived."),
        sc(T.vocab, "She is very good _____ solving difficult problems.", ['in', 'on', 'at', 'for'], 'c',
          "Turg'un birikma: be good at something — biror narsani yaxshi uddalamoq."),
        sc(T.vocab, "Could you _____ the music down? I'm trying to sleep.", ['put', 'take', 'set', 'turn'], 'd',
          "«turn down» — ovozni pasaytirmoq. Boshqa fe'llar «down» bilan bu ma'noni bermaydi."),
        sc(T.vocab, "There is _____ milk left in the fridge, so we need to buy some.", ['a few', 'little', 'many', 'a lot'], 'b',
          "«milk» sanalmaydigan ot, shuning uchun «a few» va «many» to'g'ri kelmaydi; «a lot» dan keyin «of» kerak. «little» — juda oz (yetarli emas) ma'nosini beradi."),
        sc(T.vocab, "The museum was _____ interesting that we stayed there all day.", ['such', 'very', 'so', 'too'], 'c',
          "Sifatdan oldin «so ... that» qurilmasi ishlatiladi. «such» dan keyin ot birikmasi keladi (such an interesting museum)."),
        sc(T.vocab, "She _____ her homework every evening after dinner.", ['makes', 'takes', 'does', 'gets'], 'c',
          "Turg'un birikma: do homework. «make» bu ot bilan ishlatilmaydi."),
        sc(T.modals, "You _____ have told me about the meeting earlier! Because you didn't, I missed it.", ['should', 'must', 'would', 'can'], 'a',
          "O'tmishda qilinishi kerak bo'lgan, lekin qilinmagan ish uchun tanqid: should have + V3."),
        sc(T.tenses, "When the phone rang, I _____ a shower, so I couldn't answer it.", ['took', 'was taking', 'have taken', 'take'], 'b',
          "Davom etayotgan harakatni boshqa qisqa harakat bo'lib qo'yganda Past Continuous ishlatiladi: was taking."),
        sc(T.cond, "The report _____ by the manager before the meeting started.", ['has been checked', 'was checking', 'had checked', 'had been checked'], 'd',
          "Hisobotni tekshirishgan (majhul nisbat) va bu majlisdan oldin bo'lgan — Past Perfect Passive: had been checked."),
      ],
    },
    {
      title: 'Reading',
      passage: { title: 'The Repair Café', body: diagnosticPassage },
      questions: [
        rd("Why did Laura start the repair café?", [
          'She wanted to earn money after retiring.',
          'She saw people throwing away items that could easily be fixed.',
          'The local school asked her to organise an activity.',
          'She needed help repairing her own appliances.',
        ], 'b', "1-xatboshida qo'shnilar oddiy ta'mir bilan tuzalishi mumkin bo'lgan buyumlarni tashlab yuborayotgani aytiladi — Laura shu sababli ish boshlagan."),
        tf("Most of the people who came on the first day were Laura's friends.", 'false',
          "Birinchi kuni 9 kishi kelgan, ulardan faqat 3 tasi do'stlari edi — ko'pchilik emas."),
        rd("According to Laura, what is the main aim of the café?", [
          'to provide a free repair service',
          'to sell spare parts at low prices',
          'to help visitors learn to repair things themselves',
          'to collect old devices for recycling',
        ], 'c', "Laura «We don't want to be a free repair shop» deydi va odamlar keyingi ta'mirni o'zlari qila olishiga ishonch hosil qilishini istaydi."),
        tf("Some modern devices are difficult to repair because of the way they are made.", 'true',
          "4-xatboshida ba'zi qurilmalar shunchalik mahkam yopishtirilganki, ularni buzmasdan ochib bo'lmasligi aytilgan."),
        tf("Most of the companies Laura contacted have answered her letters.", 'false',
          "Matnda «So far, only one has replied» deyilgan — bir nechta kompaniyadan faqat bittasi javob bergan."),
        tf("Laura is paid for the time she spends teaching new volunteers.", 'not_given',
          "Laura yangi ko'ngillilarni o'qitishi aytilgan, lekin unga pul to'lanishi haqida matnda ma'lumot yo'q."),
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Mock #1                                                             */
/* ------------------------------------------------------------------ */

const mock1Reading1 = `When people imagine a beehive, they usually picture a quiet meadow full of wild flowers, far from traffic and noise. Yet over the past two decades, an increasing number of hives have appeared in a very different setting: on the flat roofs of offices, hotels and apartment blocks in some of the world's busiest cities. In several European capitals, the number of registered urban hives has more than tripled since 2005.

At first glance, a city seems a poor home for bees. However, beekeepers point out that urban areas offer some surprising advantages. Parks, private gardens, balconies and tree-lined streets provide a wide variety of flowering plants, and because these plants bloom at different times, bees in cities can often find food for a longer part of the year than bees in the countryside, where large fields may be planted with a single crop. In addition, cities tend to be a few degrees warmer than the surrounding land, which allows colonies to stay active later into the autumn.

Another factor is the use of chemicals. On many farms, crops are sprayed with pesticides that can weaken or kill insects. Although cities are certainly not free of pollution, gardeners and park managers in many places now use fewer of these products, partly because of public pressure. Some studies have found that honey produced in city centres contains lower levels of agricultural chemicals than honey from rural areas, although researchers stress that results vary widely from one city to another.

Not everyone is enthusiastic about the trend, however. Some ecologists warn that honeybees are only one of hundreds of bee species, and that most of the others live alone rather than in large colonies. These wild bees are often better pollinators of certain plants, but they are less able to compete for food. If too many hives are placed in a small area, honeybees may take most of the available nectar and pollen, leaving wild species to struggle. In one city, researchers found that the number of wild bees fell in neighbourhoods where hive numbers had risen sharply.

For this reason, a growing number of experts argue that the best way to help bees in cities is not to add more hives but to plant more flowers. Green roofs covered with native plants, strips of wild grass along roads and 'bee hotels' made of hollow stems can support a much wider range of insects. Several city councils have already changed their policies, giving grants for flower planting rather than for new hives.

Rooftop beekeepers themselves are often aware of the debate. Many now limit the number of hives they keep and spend part of their time teaching schoolchildren and office workers about pollinators in general. As one beekeeper at a large hotel put it, the hives on her roof are less important for the honey they produce than for the conversations they start.`;

const mock1Reading2 = `**A.** For most of us, forgetting feels like a small personal failure. We forget the name of someone we met last week, the reason we walked into the kitchen, or the formula we revised the night before an exam. It is tempting to imagine memory as a kind of storage box in which information should stay safe forever, and to treat every lost item as evidence that the box is broken. Psychologists who study memory, however, increasingly reject this picture. In their view, forgetting is not simply a fault in the system but one of its most important features.

**B.** The speed of forgetting was first measured in the late nineteenth century by the German researcher Hermann Ebbinghaus, who taught himself long lists of meaningless syllables and tested how many he could recall after different periods of time. He found that most of the loss happened very early: within a day, a large part of a newly learned list had gone, after which the decline became much slower. Later studies using more meaningful material have confirmed the general shape of this curve, although people forget stories and ideas more slowly than random syllables.

**C.** Why would the brain throw away information so quickly? One answer is that remembering everything would actually make us worse at thinking. If every detail of every day were kept with equal strength, it would be harder to find what really matters among millions of unimportant facts. By letting go of specific details, such as exactly where we parked the car three weeks ago, the brain can concentrate on general patterns, like where we usually find a free space. Researchers describe this as a trade-off: we lose precision, but we gain the ability to generalise and to adapt to new situations.

**D.** Interestingly, the process of forgetting also seems to make learning stronger. When we try to recall something that has partly faded, the effort itself appears to strengthen the memory more than simply reading the material again. In a typical experiment, two groups of students study the same text. One group rereads it several times, while the other reads it once and then tries to write down everything they can remember. A week later, the second group usually performs better, even though they spent less time looking at the text and often felt less confident at the end of the session.

**E.** These findings have clear practical consequences for students. Instead of rereading notes many times in one evening, learners are advised to test themselves with questions, flashcards or practice papers, and to spread their revision across several days so that some forgetting can take place between sessions. Sleep matters too, since much of the work of sorting and strengthening memories seems to happen at night. None of these techniques feels as comfortable as rereading a highlighted textbook, and that is precisely the point: a little difficulty, carefully planned, is what turns short-term knowledge into something that lasts.`;

const mock1: SeedTest = {
  exam: 'milliy',
  subject: 'ingliz-tili',
  kind: 'mock',
  title: 'Ingliz tili: mock #1 (qisqa)',
  minutes: 100,
  sections: [
    {
      title: 'Grammar & Vocabulary',
      questions: [
        sc(T.tenses, "I _____ for the bus for forty minutes when it finally arrived.", ['was waiting', 'have been waiting', 'had been waiting', 'am waiting'], 'c',
          "O'tmishdagi boshqa voqeagacha (it arrived) ma'lum vaqt davom etgan harakat uchun Past Perfect Continuous: had been waiting."),
        sc(T.tenses, "This time next week, we _____ on a beach in Antalya.", ['will lie', 'will be lying', 'are lying', 'lie'], 'b',
          "Kelajakdagi aniq paytda davom etib turadigan harakat uchun Future Continuous: will be + V-ing."),
        sc(T.tenses, "Water _____ at 100 degrees Celsius at sea level.", ['boils', 'is boiling', 'has boiled', 'boiled'], 'a',
          "Umumiy haqiqat va tabiat qonunlari Present Simple bilan ifodalanadi: boils."),
        sc(T.tenses, "By the end of this year, my brother _____ his degree.", ['will finish', 'finishes', 'is finishing', 'will have finished'], 'd',
          "«By the end of this year» — kelajakdagi muddatgacha tugallangan harakat. Future Perfect: will have + V3."),
        sc(T.tenses, "This is the first time I _____ sushi.", ['eat', 'ate', 'have eaten', 'am eating'], 'c',
          "«This is the first time ...» qurilmasidan keyin Present Perfect ishlatiladi: have eaten."),
        sc(T.modals, "Ali isn't answering his phone. He _____ be in the library — phones must be switched off there.", ['must', "can't", "needn't", "shouldn't"], 'a',
          "Dalilga asoslangan kuchli taxmin (ishonch) «must» bilan ifodalanadi: kutubxonada telefon o'chiriladi, demak u o'sha yerda bo'lsa kerak."),
        sc(T.modals, "She _____ have seen me at the concert; I wasn't there.", ['must', "can't", 'should', "needn't"], 'b',
          "O'tmishga oid imkonsizlik haqidagi xulosa: can't have + V3. Men u yerda bo'lmaganman — demak, u meni ko'rgan bo'lishi mumkin emas."),
        sc(T.modals, "You _____ bring any food — lunch is provided at the conference.", ["mustn't", "can't", "needn't", "couldn't"], 'c',
          "Tushlik beriladi, demak ovqat olib kelish shart emas: «needn't» — zaruriyat yo'qligi. «mustn't» taqiqni bildiradi."),
        sc(T.modals, "When I was a child, I _____ swim across the river, but now I'm out of practice.", ['can', 'could', 'must', 'may'], 'b',
          "O'tmishdagi umumiy qobiliyat «could» bilan ifodalanadi."),
        sc(T.cond, "If you heat ice, it _____.", ['melts', 'would melt', 'melted', 'would have melted'], 'a',
          "Nol tur shart gap (doimiy haqiqat): If + Present Simple, Present Simple."),
        sc(T.cond, "If she had left home earlier, she _____ the train.", ["wouldn't miss", "won't miss", "hadn't missed", "wouldn't have missed"], 'd',
          "Uchinchi tur shart gap (o'tmishdagi noreal holat): If + Past Perfect, would have + V3."),
        sc(T.cond, "_____ you need any help, just call me.", ['Should', 'Would', 'Had', 'Were'], 'a',
          "«If you should need» o'rniga inversiya: Should you need ... — rasmiy birinchi tur shart gap. «Had» va «Were» boshqa shart turlari uchun."),
        sc(T.cond, "The windows _____ at the moment, so please don't touch them.", ['are cleaning', 'are being cleaned', 'have cleaned', 'clean'], 'b',
          "«at the moment» — hozir davom etayotgan harakat, derazalar tozalanmoqda (majhul): are being + V3."),
        sc(T.cond, "Smartphones _____ by millions of people every day.", ['use', 'are using', 'are used', 'have used'], 'c',
          "«by millions of people» — harakatni bajaruvchi ko'rsatilgan, majhul nisbat. Muntazam harakat: are + V3."),
        sc(T.cond, "The thief is believed _____ the city last night.", ['to leave', 'to have left', 'leaving', 'having left'], 'b',
          "«is believed» hozir, harakat esa o'tmishda (last night) bo'lgan — Perfect Infinitive kerak: to have left."),
        sc(T.tenses, "'I will call you tomorrow,' he said. — He said that he _____ me the next day.", ['will call', 'calls', 'has called', 'would call'], 'd',
          "O'zlashtirma gapda «will» zamon moslashuviga ko'ra «would» ga aylanadi; «tomorrow» esa «the next day» bo'ladi."),
        sc(T.tenses, "She asked me _____ I had finished the report.", ['that', 'what', 'whether', 'unless'], 'c',
          "Umumiy so'roq (ha/yo'q) gapni o'zlashtirma qilishda «whether» yoki «if» ishlatiladi. Variantlarda faqat «whether» bor."),
        sc(T.vocab, "_____ Nile is the longest river in Africa.", ['A', 'An', '— (no article)', 'The'], 'd',
          "Daryo, dengiz va okean nomlari oldidan aniq artikl «the» qo'yiladi: the Nile."),
        sc(T.vocab, "He is _____ honest man, so I trust him completely.", ['a', 'an', 'the', '— (no article)'], 'b',
          "«honest» so'zida «h» o'qilmaydi va so'z unli tovush bilan boshlanadi, shuning uchun «an»."),
        sc(T.vocab, "The success of the project depends _____ everyone's cooperation.", ['of', 'from', 'on', 'at'], 'c',
          "Fe'l va predlog birikmasi: depend on something."),
        sc(T.vocab, "I was born _____ 15 May 2008.", ['on', 'in', 'at', 'by'], 'a',
          "Aniq sana va kunlar oldidan «on» ishlatiladi; oy yoki yil yolg'iz kelsa «in»."),
        sc(T.vocab, "The _____ of the new airport will take three years.", ['construct', 'constructive', 'constructively', 'construction'], 'd',
          "Artikl «the» va «of» orasida ot kerak: construction (qurilish)."),
        sc(T.vocab, "His explanation was completely _____; nobody could follow it.", ['incomprehensible', 'comprehensive', 'comprehension', 'comprehending'], 'a',
          "Ma'no: hech kim tushunmadi — «incomprehensible» (tushunib bo'lmaydigan). «comprehensive» esa «keng qamrovli» degani."),
        sc(T.vocab, "Scientists have _____ a lot of progress in treating this disease.", ['done', 'taken', 'given', 'made'], 'd',
          "Turg'un birikma (collocation): make progress."),
        sc(T.vocab, "The meeting has been _____ until next Monday because the director is ill.", ['put off', 'put out', 'put up', 'put on'], 'a',
          "«put off» — keyinga qoldirmoq (postpone). «put out» — o'chirmoq, «put up» — osmoq/joylashtirmoq, «put on» — kiymoq."),
      ],
    },
    {
      title: 'Reading 1',
      passage: { title: 'Bees on the Rooftops', body: mock1Reading1 },
      questions: [
        rd("According to paragraph 2, why can city bees often find food for longer than rural bees?", [
          'Cities have larger fields planted with a single crop.',
          'Plants in cities flower at different times of the year.',
          'City beekeepers feed their bees during the winter.',
          'There are fewer bees competing for food in cities.',
        ], 'b', "2-xatboshida shahardagi o'simliklar turli vaqtda gullashi sababli asalarilar yilning uzoqroq qismida ozuqa topishi aytilgan."),
        tf("In some European capitals, the number of urban hives has more than tripled since 2005.", 'true',
          "1-xatboshi: «the number of registered urban hives has more than tripled since 2005»."),
        tf("Cities are generally colder than the surrounding countryside.", 'false',
          "Matnda shaharlar atrofdagi hududlardan bir necha daraja issiqroq ekani aytilgan."),
        rd("What does the writer say about honey from city centres?", [
          'It never contains any chemicals.',
          'It is more expensive than honey from rural areas.',
          'It has sometimes been found to contain fewer farm chemicals.',
          'It is healthier than any other kind of honey.',
        ], 'c', "3-xatboshi: ba'zi tadqiqotlar shahar asalida qishloq xo'jaligi kimyoviy moddalari kamroq ekanini topgan, lekin natijalar shaharga qarab farq qiladi."),
        tf("Wild bees are better than honeybees at competing for food.", 'false',
          "4-xatboshida yovvoyi asalarilar ozuqa uchun raqobatda kuchsizroq ekani aytilgan («less able to compete for food»)."),
        rd("What did researchers find in one city?", [
          'Honeybees and wild bees shared the available food equally.',
          'Wild bees moved to areas where there were more hives.',
          'Wild bees disappeared completely after hives were introduced.',
          'Wild bee numbers fell where hive numbers had risen sharply.',
        ], 'd', "4-xatboshi oxiri: uya soni keskin oshgan mahallalarda yovvoyi asalarilar soni kamaygan. «Butunlay yo'qolgan» deyilmagan."),
        tf("City councils that pay for flower planting have recorded a rise in wild bee numbers.", 'not_given',
          "Kengashlar gul ekish uchun grant berishi aytilgan, ammo natijada yovvoyi asalarilar ko'paygani haqida ma'lumot yo'q."),
        rd("What is the main point of the last paragraph?", [
          'Many beekeepers limit their hives and educate people about pollinators.',
          'Rooftop hives produce very little honey.',
          'Hotels are the best places to keep beehives.',
          'Schoolchildren should be taught how to keep bees.',
        ], 'a', "Oxirgi xatboshida ko'p asalarichilar uya sonini cheklab, odamlarga changlatuvchi hasharotlar haqida o'rgatayotgani aytiladi."),
      ],
    },
    {
      title: 'Reading 2',
      passage: { title: 'Why Forgetting Is Useful', body: mock1Reading2 },
      questions: [
        {
          type: 'matching',
          prompt: "Choose the correct heading for each paragraph (A–E). There are two extra headings.",
          options: {
            left: ['Paragraph A', 'Paragraph B', 'Paragraph C', 'Paragraph D', 'Paragraph E'],
            right: [
              'The value of struggling to remember',
              'A widespread but mistaken image',
              'Why memory gets worse with age',
              'Turning research into better study habits',
              'How quickly new information disappears',
              'Foods that improve concentration',
              'Losing details in order to see patterns',
            ],
          },
          correct: { '1': 'B', '2': 'E', '3': 'G', '4': 'A', '5': 'D' },
          explanation: "A — xotirani «saqlash qutisi» deb tasavvur qilish xato ekani; B — Ebbinghaus unutish tezligini o'lchagani; C — tafsilotlarni unutib umumiy qonuniyatlarni ko'rish; D — eslashga urinish xotirani mustahkamlashi; E — talabalar uchun amaliy maslahatlar. Yosh va ovqat haqida matnda gap yo'q.",
          topic: T.reading,
        },
        rd("What did Ebbinghaus discover about forgetting?", [
          'It happens at a steady rate over many weeks.',
          'Meaningless syllables are remembered better than stories.',
          'Most new information is lost soon after learning.',
          'Almost nothing is forgotten during the first day.',
        ], 'c', "B xatboshi: yo'qotishning katta qismi juda erta, bir kun ichida sodir bo'lgan, keyin sekinlashgan."),
        tf("People forget meaningful stories more quickly than lists of random syllables.", 'false',
          "B xatboshi oxirida aksincha: odamlar hikoya va g'oyalarni tasodifiy bo'g'inlardan sekinroq unutadi."),
        rd("According to paragraph C, what is the main advantage of forgetting details?", [
          'It saves energy for physical activity.',
          'It helps the brain to focus on general patterns.',
          'It stops people from making decisions too quickly.',
          "It makes it easier to remember people's names.",
        ], 'b', "C xatboshi: aniq tafsilotlarni unutish orqali miya umumiy qonuniyatlarga e'tibor qaratadi va moslashish qobiliyatini oshiradi."),
        tf("In the experiment in paragraph D, the students who tested themselves felt more confident than those who reread the text.", 'false',
          "D xatboshida o'zini sinagan guruh natijasi yaxshiroq bo'lgani, lekin sessiya oxirida o'zini kamroq ishonchli his qilgani aytilgan."),
        tf("The experiment described in paragraph D has been carried out in several different countries.", 'not_given',
          "Tajriba «typical experiment» sifatida tasvirlangan, lekin u qaysi mamlakatlarda o'tkazilgani haqida ma'lumot yo'q."),
        rd("What does the writer suggest in the final paragraph?", [
          'Students should avoid sleeping before an exam.',
          'Rereading highlighted notes is the most effective method.',
          'Revision is best done in one long session.',
          'Some planned difficulty during learning is useful.',
        ], 'd', "E xatboshi oxiri: «a little difficulty, carefully planned» — bilimni uzoq muddatli qiladi. Qolgan variantlar matnga zid."),
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Mock #2                                                             */
/* ------------------------------------------------------------------ */

const mock2Reading1 = `In a corner of a school playground, on a patch of land no bigger than a tennis court, several hundred young trees are growing so closely together that it is hard to walk between them. Three years ago, the same patch was covered in tired grass and broken paving stones. It is one of thousands of so-called 'tiny forests' that have been planted in towns and cities around the world over the past two decades.

The method behind them is usually linked to the Japanese botanist Akira Miyawaki, who spent much of his career studying the natural vegetation of Japan. He noticed that many areas were dominated by species that people had introduced, while the trees that would naturally grow there survived only in small, protected places such as the grounds of temples. He concluded that forests built from native species would be stronger and better suited to local conditions.

A tiny forest is planted in a very particular way. First, the soil is prepared carefully, often with compost and other natural materials. Then a large number of different native species, sometimes more than thirty, are planted at a density of around three saplings per square metre, far closer than in a normal plantation. Because the young trees compete for light, they grow upwards quickly. For the first two or three years the forest needs watering and weeding, but after that it is expected to look after itself.

Supporters claim that these forests grow much faster than ordinary woodland and attract a remarkable variety of insects, birds and small animals. They also point to benefits for people: shade on hot days, less noise from nearby roads and, for schools, an outdoor classroom where children can watch nature changing from week to week.

Some scientists, however, urge caution. They note that many of the most impressive claims come from organisations that plant the forests rather than from independent research, and that long-term studies are still rare. Planting so many trees close together also means that a large number of them will eventually die as the strongest take over. Critics do not argue that tiny forests are a bad idea; rather, they warn that such projects should not be presented as a quick solution to climate change, since the amount of carbon a small forest can store is modest.

For many communities, though, the value of a tiny forest is not measured only in tonnes of carbon. Planting days often bring together hundreds of local volunteers, many of whom have never planted a tree before. As one teacher said after her pupils had planted the playground forest, the children now walk past it every morning and check on 'their' trees as if they were visiting friends.`;

const mock2Reading2 = `**A.** Few machines seem as ordinary as the bicycle. It is ridden by children on their way to school, by couriers in crowded city centres and by farmers on country roads in almost every part of the world. Because it is so familiar, it is easy to assume that it has existed in more or less its present form for centuries. In fact, the bicycle is a fairly young invention, and it took most of the nineteenth century, and a long series of experiments, before its basic design was settled. Several of the early versions looked very little like the machines we ride today.

**B.** The story usually begins in 1817, when Karl Drais, a German inventor, demonstrated what he called a 'running machine'. It consisted of a wooden frame with two wheels, one behind the other, and a simple handlebar for steering. There were no pedals at all: riders sat on the frame and pushed themselves forward with their feet, rather like children on a modern balance bike. Some historians suggest that Drais was looking for an alternative to the horse after a series of poor harvests had made animal feed expensive. The machine was briefly fashionable, but it was soon banned from pavements in several cities because riders kept colliding with pedestrians, and interest faded.

**C.** In the 1860s, inventors in France attached pedals directly to the front wheel, creating a machine that was soon nicknamed the 'boneshaker' because of its iron tyres and the rough roads of the time. Since each turn of the pedals produced exactly one turn of the front wheel, the only way to go faster was to make that wheel bigger. The result, in the 1870s, was the high-wheeler, later called the penny-farthing, whose front wheel could be well over a metre high. It was fast, but riding it required courage: the rider sat almost directly above the huge wheel, and a sudden stop could throw him head first over the handlebars. Not surprisingly, most riders were athletic young men with money to spare.

**D.** The breakthrough came in the 1880s with the so-called safety bicycle. It had two wheels of similar size and a chain that carried the power of the pedals to the rear wheel, so that speed no longer depended on the size of the front wheel. The Rover, produced in England by John Kemp Starley in 1885, is often seen as the model for almost every bicycle that followed. A few years later, the air-filled tyre developed by John Boyd Dunlop made riding far more comfortable, and within a decade cycling had become a craze in Europe and North America.

**E.** The effects went well beyond transport. For many working people, the bicycle offered cheap and independent travel for the first time, allowing them to live further from their workplace or to explore the countryside at weekends. For women in particular, it brought a new kind of freedom. Cycling encouraged the spread of looser, more practical clothing, and many women were able to travel alone without depending on a carriage or a companion. Not everyone welcomed these changes; some newspapers published warnings that cycling was unhealthy or improper for women. Such objections, however, did little to slow the machine's rapid spread.`;

const mock2: SeedTest = {
  exam: 'milliy',
  subject: 'ingliz-tili',
  kind: 'mock',
  title: 'Ingliz tili: mock #2 (qisqa)',
  minutes: 100,
  sections: [
    {
      title: 'Grammar & Vocabulary',
      questions: [
        sc(T.tenses, "Listen! Somebody _____ at the door.", ['knocks', 'is knocking', 'has knocked', 'knocked'], 'b',
          "«Listen!» — harakat aynan hozir sodir bo'lmoqda, shuning uchun Present Continuous: is knocking."),
        sc(T.tenses, "I _____ him since we left school, so I'm not sure he'll recognise me.", ["haven't seen", "didn't see", "don't see", "wasn't seeing"], 'a',
          "«since» o'tmishdagi nuqtadan hozirgacha bo'lgan davrni bildiradi — Present Perfect: haven't seen."),
        sc(T.tenses, "She _____ English for six years before she moved to Canada.", ['has studied', 'studies', 'is studying', 'had studied'], 'd',
          "O'tmishdagi boshqa voqeadan (moved to Canada) oldin bo'lgan harakat — Past Perfect: had studied."),
        sc(T.tenses, "Don't phone me between 8 and 9 tonight — I _____ my favourite show then.", ['will watch', 'watch', 'will be watching', 'have watched'], 'c',
          "Kelajakdagi ma'lum vaqt oralig'ida davom etib turadigan harakat — Future Continuous: will be watching."),
        sc(T.tenses, "He _____ his leg while he was playing football.", ['was breaking', 'has broken', 'broke', 'breaks'], 'c',
          "Davom etayotgan harakat (was playing) fonida sodir bo'lgan qisqa, tugallangan voqea — Past Simple: broke."),
        sc(T.tenses, "'Have you finished your homework?' my mother asked. — My mother asked if I _____ my homework.", ['have finished', 'had finished', 'finished', 'was finishing'], 'b',
          "O'zlashtirma gapda Present Perfect bir pog'ona orqaga surilib Past Perfect ga aylanadi: had finished."),
        sc(T.tenses, "The teacher told us _____ late again.", ['not to be', "don't be", 'not be', 'to not being'], 'a',
          "O'zlashtirma buyruq gapda inkor «not to + V1» shaklida beriladi: told us not to be late."),
        sc(T.modals, "It's freezing outside. You _____ take a warm coat.", ['had better', 'would rather', 'used to', 'ought'], 'a',
          "Kuchli maslahat: had better + V1. «ought» dan keyin «to» kerak, «would rather» — afzal ko'rish, «used to» — o'tmishdagi odat."),
        sc(T.modals, "Visitors _____ take photographs inside the museum; it's strictly forbidden.", ["don't have to", "mustn't", "needn't", 'might not'], 'b',
          "«strictly forbidden» — qat'iy taqiq. Taqiq «mustn't» bilan ifodalanadi; «don't have to/needn't» — shart emas degani."),
        sc(T.modals, "The lights are off. They _____ gone to bed already.", ['can have', "needn't have", 'must have', 'should have'], 'c',
          "O'tmishga oid dalilga asoslangan ishonchli taxmin: must have + V3. «can have» bu ma'noda tasdiq gapda ishlatilmaydi."),
        sc(T.modals, "I _____ go to the bank yesterday because I had no cash left.", ['must', 'had to', 'should', 'have to'], 'b',
          "O'tmishdagi majburiyat «had to» bilan ifodalanadi; «must» ning o'tgan zamon shakli yo'q."),
        sc(T.cond, "If I were you, I _____ that job offer.", ['will accept', 'accept', 'accepted', 'would accept'], 'd',
          "«If I were you» — maslahat beruvchi ikkinchi tur shart gap: would + V1."),
        sc(T.cond, "Unless it _____ tomorrow, we'll have a picnic in the park.", ['rains', 'will rain', "doesn't rain", "won't rain"], 'a',
          "«Unless» = «if not», o'zi inkor ma'nosida, shuning uchun undan keyin tasdiq shakl keladi; shart ergash gapda «will» ishlatilmaydi: rains."),
        sc(T.cond, "I wish I _____ more attention in class last year.", ['paid', 'had paid', 'have paid', 'would pay'], 'b',
          "O'tmishga oid afsus: wish + Past Perfect (had paid). «last year» o'tmishni ko'rsatadi."),
        sc(T.cond, "English _____ in many countries around the world.", ['speaks', 'is speaking', 'has spoken', 'is spoken'], 'd',
          "Ingliz tilida gapiradilar — til harakatni bajarmaydi, majhul nisbat: is spoken."),
        sc(T.cond, "The results _____ until all the papers have been marked.", ["won't announce", "aren't announcing", "won't be announced", "haven't announced"], 'c',
          "Natijalarni e'lon qiladilar (majhul), kelajakda: won't be + V3 = won't be announced."),
        sc(T.cond, "I had my car _____ last week.", ['repair', 'repairing', 'to repair', 'repaired'], 'd',
          "Causative qurilma: have something done — ishni boshqaga qildirmoq. have + ob'ekt + V3: had my car repaired."),
        sc(T.vocab, "My cousin wants to become _____ engineer.", ['the', 'a', 'an', '— (no article)'], 'c',
          "Kasbni bildirganda noaniq artikl ishlatiladi; «engineer» unli tovush bilan boshlangani uchun «an»."),
        sc(T.vocab, "_____ honesty is the best policy.", ['The', 'An', 'A', '— (no article)'], 'd',
          "Mavhum otlar umumiy ma'noda artiklsiz ishlatiladi: Honesty is the best policy."),
        sc(T.vocab, "She has been interested _____ astronomy since childhood.", ['on', 'at', 'in', 'about'], 'c',
          "Turg'un birikma: be interested in something."),
        sc(T.vocab, "We arrived _____ the airport two hours before our flight.", ['to', 'at', 'on', 'into'], 'b',
          "«arrive» fe'li «to» bilan ishlatilmaydi. Bino yoki aniq joy (aeroport, vokzal) uchun «arrive at», shahar yoki mamlakat uchun «arrive in»."),
        sc(T.vocab, "The film was so _____ that half the audience fell asleep.", ['bored', 'boredom', 'bore', 'boring'], 'd',
          "-ing sifat narsa/voqeaning xususiyatini bildiradi (film zerikarli edi), -ed sifat esa odamning his-tuyg'usini (I was bored)."),
        sc(T.vocab, "There has been a sharp _____ in the price of fuel this month.", ['increase', 'increasing', 'increased', 'increasingly'], 'a',
          "«a sharp» (artikl + sifat) dan keyin ot keladi: a sharp increase."),
        sc(T.vocab, "It's important to _____ attention to the instructions before you start.", ['give', 'take', 'pay', 'make'], 'c',
          "Turg'un birikma (collocation): pay attention to something."),
        sc(T.vocab, "I can't _____ with the noise from the building site any longer.", ['put up', 'get on', 'look after', 'take over'], 'a',
          "«put up with» — chidamoq, toqat qilmoq. «get on with» — kimdir bilan chiqishmoq, «look after» — g'amxo'rlik qilmoq, «take over» — nazoratni olmoq."),
      ],
    },
    {
      title: 'Reading 1',
      passage: { title: 'Tiny Forests', body: mock2Reading1 },
      questions: [
        rd("What did Miyawaki notice about the vegetation of Japan?", [
          'Native trees survived mainly in protected places such as temple grounds.',
          'Most forests contained too many native species.',
          'Introduced species could not survive in the Japanese climate.',
          'Temples were usually built in the middle of large forests.',
        ], 'a', "2-xatboshi: mahalliy daraxtlar faqat ibodatxona hovlisi kabi kichik, himoyalangan joylarda saqlanib qolgan."),
        tf("The playground forest was planted on land that had been covered in grass and paving stones.", 'true',
          "1-xatboshi: uch yil oldin bu joy qurigan maysa va singan yo'lak toshlari bilan qoplangan edi."),
        rd("Why are the trees in a tiny forest planted so close together?", [
          'to reduce the cost of the land',
          'to make them compete for light so that they grow quickly',
          'to protect them from strong winds',
          'to make watering easier',
        ], 'b', "3-xatboshi: «Because the young trees compete for light, they grow upwards quickly»."),
        tf("A tiny forest needs regular watering and weeding for its whole life.", 'false',
          "Parvarish faqat dastlabki 2–3 yil kerak, keyin o'rmon o'zini o'zi eplashi kutiladi."),
        tf("Most tiny forests are planted in school playgrounds.", 'not_given',
          "Matnda bitta maktab o'rmoni misol qilingan, lekin ko'pchilik o'rmonlar qayerda ekilgani haqida ma'lumot yo'q."),
        rd("According to paragraph 5, what is one concern of some scientists?", [
          'Tiny forests attract dangerous animals to cities.',
          'Native species grow too slowly in small spaces.',
          'Many claims are not based on independent research.',
          'Tiny forests take too much land away from farmers.',
        ], 'c', "5-xatboshi: eng ta'sirli da'volarning ko'pi o'rmon ekuvchi tashkilotlardan chiqadi, mustaqil tadqiqotlardan emas."),
        rd("What do the critics mentioned in paragraph 5 believe?", [
          'Tiny forests should not be allowed in cities.',
          'Tiny forests can solve climate change quickly.',
          'Tiny forests store more carbon than ordinary woodland.',
          'Tiny forests are worthwhile but should not be presented as a quick climate solution.',
        ], 'd', "Tanqidchilar o'rmonlarni yomon demaydi, lekin ularni iqlim o'zgarishiga tezkor yechim sifatida ko'rsatmaslik kerak, chunki ular kam uglerod saqlaydi, deydi."),
        tf("Planting days can involve hundreds of volunteers from the local area.", 'true',
          "Oxirgi xatboshi: «Planting days often bring together hundreds of local volunteers»."),
      ],
    },
    {
      title: 'Reading 2',
      passage: { title: 'From Running Machine to Everyday Transport', body: mock2Reading2 },
      questions: [
        {
          type: 'matching',
          prompt: "Choose the correct heading for each paragraph (A–E). There are two extra headings.",
          options: {
            left: ['Paragraph A', 'Paragraph B', 'Paragraph C', 'Paragraph D', 'Paragraph E'],
            right: [
              'A dangerous machine for the daring',
              'Moving without pedals',
              'The design that finally lasted',
              'How cycling changed society',
              'The first motor vehicles',
              'An invention younger than we think',
              'Why bicycles are banned in some cities today',
            ],
          },
          correct: { '1': 'F', '2': 'B', '3': 'A', '4': 'C', '5': 'D' },
          explanation: "A — velosiped o'ylaganimizdan yosh ixtiro; B — Draisning pedalsiz mashinasi; C — xavfli penny-farthing; D — bugungi velosipedlarga asos bo'lgan «safety bicycle»; E — velosipedning jamiyatga ta'siri. Motorli transport va bugungi taqiqlar haqida gap yo'q (B dagi taqiq 19-asrga oid).",
          topic: T.reading,
        },
        rd("What was unusual about Drais's machine?", [
          'It had three wheels.',
          'It was designed mainly for racing.',
          'It had no pedals.',
          'It was steered by moving the seat.',
        ], 'c', "B xatboshi: «There were no pedals at all» — chavandoz oyoqlari bilan yerdan itarilib yurgan."),
        tf("Drais's running machine stayed popular for several decades.", 'false',
          "Mashina qisqa muddat moda bo'lgan («briefly fashionable»), keyin qiziqish so'ngan."),
        rd("Why was the front wheel of the penny-farthing so large?", [
          'to make the ride more comfortable on rough roads',
          'because the pedals turned the front wheel directly, so a bigger wheel meant more speed',
          'to make it easier to stop suddenly',
          'because the machine was designed for children',
        ], 'b', "C xatboshi: pedalning har bir aylanishi old g'ildirakni bir marta aylantirgan, shuning uchun tezlikni oshirishning yagona yo'li g'ildirakni kattalashtirish edi."),
        tf("On the safety bicycle, a chain carried the power of the pedals to the back wheel.", 'true',
          "D xatboshi: zanjir pedal kuchini orqa g'ildirakka uzatgan."),
        tf("The first air-filled tyres were more expensive than solid ones.", 'not_given',
          "Dunlopning havo to'ldirilgan shinasi qulayroq bo'lgani aytilgan, ammo narxi haqida ma'lumot yo'q."),
        rd("According to paragraph E, how did the bicycle affect women?", [
          'It made them more dependent on a companion when travelling.',
          'It was described as healthy by all newspapers.',
          'It was used only by wealthy women.',
          'It gave them more freedom and encouraged more practical clothing.',
        ], 'd', "E xatboshi: velosiped ayollarga yangi erkinlik bergan, qulayroq kiyimlar tarqalishiga sabab bo'lgan va ular yolg'iz sayohat qila olgan."),
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Mashqlar (mavzu bo'yicha)                                           */
/* ------------------------------------------------------------------ */

function practice(topic: string, sections: SeedTest['sections']): SeedTest {
  return { exam: 'milliy', subject: 'ingliz-tili', kind: 'practice', title: `Mashq: ${topic}`, minutes: 15, topic, sections };
}

const practiceTenses = practice(T.tenses, [
  {
    title: 'Grammar: tenses',
    questions: [
      sc(T.tenses, "My grandfather _____ in a factory for forty years before he retired in 2015.", ['has worked', 'had worked', 'works', 'is working'], 'b',
        "O'tmishdagi voqeadan (retired in 2015) oldin davom etgan va tugagan harakat — Past Perfect: had worked."),
      sc(T.tenses, "She usually _____ to work, but today she is taking the bus.", ['walks', 'is walking', 'walked', 'has walked'], 'a',
        "«usually» — odatiy, takrorlanuvchi harakat, Present Simple: walks."),
      sc(T.tenses, "While I _____ dinner, the lights suddenly went out.", ['cooked', 'have cooked', 'was cooking', 'am cooking'], 'c',
        "«While» bilan davom etayotgan o'tmishdagi harakat — Past Continuous; uni qisqa voqea (went out) bo'lib qo'ygan."),
      sc(T.tenses, "We _____ each other since we were five years old.", ['know', 'knew', 'have known', 'are knowing'], 'c',
        "«since» bilan hozirgacha davom etayotgan holat — Present Perfect. «know» holat fe'li, Continuous shaklda ishlatilmaydi."),
      sc(T.tenses, "By the time you get home, I _____ the whole house.", ['will clean', 'clean', 'am cleaning', 'will have cleaned'], 'd',
        "«By the time you get home» — kelajakdagi paytgacha tugallangan harakat: Future Perfect (will have cleaned)."),
      sc(T.tenses, "I _____ a strange noise outside last night, so I called the police.", ['heard', 'have heard', 'was hearing', 'hear'], 'a',
        "«last night» — o'tmishdagi aniq vaqt, tugallangan harakat: Past Simple. Present Perfect aniq o'tgan vaqt bilan ishlatilmaydi."),
      sc(T.tenses, "'Why are your hands so dirty?' 'I _____ in the garden all morning.'", ['work', 'have been working', 'am working', 'had worked'], 'b',
        "Hozirgi natija (qo'llar iflos) bergan, yaqinda davom etgan harakat — Present Perfect Continuous: have been working."),
      sc(T.tenses, "He told me that he _____ the film the week before.", ['sees', 'has seen', 'had seen', 'is seeing'], 'c',
        "O'zlashtirma gapda o'tgan zamon bir pog'ona orqaga suriladi: saw → had seen; «the week before» ham shuni ko'rsatadi."),
      sc(T.tenses, "Every summer when I was a child, we _____ visit my aunt in Samarkand.", ['used to', 'use to', 'are used to', 'were used to'], 'a',
        "O'tmishdagi takrorlangan odat: used to + V1. «be used to» — biror narsaga o'rganib qolmoq, undan keyin V-ing keladi."),
      sc(T.tenses, "This time tomorrow I _____ over the Atlantic Ocean.", ['will fly', 'fly', 'have flown', 'will be flying'], 'd',
        "«This time tomorrow» — kelajakdagi aniq paytda davom etayotgan harakat: Future Continuous (will be flying)."),
    ],
  },
]);

const practiceModals = practice(T.modals, [
  {
    title: 'Grammar: modal verbs',
    questions: [
      sc(T.modals, "You _____ smoke in the hospital. It's against the rules.", ["mustn't", "don't have to", "needn't", "wouldn't"], 'a',
        "Qoidaga zid — taqiq. Taqiq «mustn't» bilan beriladi; «don't have to/needn't» — majburiy emas degani."),
      sc(T.modals, "I _____ speak three languages when I was ten.", ['can', 'could', 'may', 'must'], 'b',
        "O'tmishdagi qobiliyat: could."),
      sc(T.modals, "Take an umbrella. It _____ rain later.", ['must', 'needs', 'might', 'ought'], 'c',
        "Ehtimol (aniq emas) «might» bilan ifodalanadi. «ought» dan keyin «to» kerak, «needs» modal ma'noda bunday ishlatilmaydi."),
      sc(T.modals, "_____ I open the window? It's very hot in here.", ['Shall', 'Must', 'Need', 'Would'], 'a',
        "Xizmat yoki yordam taklif qilishda «Shall I ...?» ishlatiladi."),
      sc(T.modals, "He _____ be at home — I saw him at the stadium five minutes ago.", ["mustn't", "can't", "needn't", "shouldn't"], 'b',
        "Hozirgi holat haqida imkonsizlik xulosasi «can't» bilan beriladi: uni hozirgina stadionda ko'rdim, demak uyda bo'lishi mumkin emas."),
      sc(T.modals, "You _____ have bought so much bread. We already had two loaves.", ["mustn't", "can't", "couldn't", "needn't"], 'd',
        "O'tmishda qilingan, lekin keraksiz bo'lgan ish: needn't have + V3."),
      sc(T.modals, "When we were students, we _____ stay up all night studying before exams.", ['should', 'would', 'must', 'shall'], 'b',
        "O'tmishdagi takrorlanuvchi odatni «would + V1» bilan ham ifodalash mumkin (used to ma'nosida)."),
      sc(T.modals, "I'm not sure where Sara is. She _____ have gone home early.", ['must', 'should', 'can', 'may'], 'd',
        "«I'm not sure» — noaniq taxmin: may have + V3. «must have» esa ishonchli xulosani bildiradi."),
      sc(T.modals, "You _____ to see a doctor about that cough.", ['should', 'must', 'ought', 'had better'], 'c',
        "Bo'shliqdan keyin «to» turibdi; variantlardan faqat «ought» «to» bilan ishlatiladi: ought to see."),
      sc(T.modals, "Students _____ submit their essays by Friday; late work will not be accepted.", ['have to', "needn't", 'may not', "don't have to"], 'a',
        "Kechikkan ish qabul qilinmaydi — demak bu majburiyat: have to."),
    ],
  },
]);

const practiceCond = practice(T.cond, [
  {
    title: 'Conditionals & passive',
    questions: [
      sc(T.cond, "If you mix red and white paint, you _____ pink.", ['get', 'got', 'would get', 'will have got'], 'a',
        "Nol tur shart gap (doimiy natija): If + Present Simple, Present Simple."),
      sc(T.cond, "If it _____ tomorrow, we will stay at home.", ['will rain', 'rains', 'rained', 'would rain'], 'b',
        "Birinchi tur shart gap: If + Present Simple, will + V1. Shart qismida «will» ishlatilmaydi."),
      sc(T.cond, "If I _____ the answer, I would tell you.", ['know', 'will know', 'knew', 'had known'], 'c',
        "Ikkinchi tur shart gap (hozirgi noreal holat): If + Past Simple, would + V1."),
      sc(T.cond, "If they had taken a taxi, they _____ late.", ["won't be", "wouldn't have been", "weren't", "hadn't been"], 'b',
        "Uchinchi tur shart gap: If + Past Perfect, would have + V3."),
      sc(T.cond, "This bridge _____ in 1965.", ['built', 'is built', 'has been built', 'was built'], 'd',
        "Ko'prikni qurishgan (majhul nisbat), o'tmishdagi aniq yil — Past Simple Passive: was built."),
      sc(T.cond, "A new hospital _____ in our district at the moment.", ['is being built', 'is building', 'has built', 'builds'], 'a',
        "«at the moment» — hozir davom etayotgan majhul harakat: is being + V3."),
      sc(T.cond, "The letters _____ yet.", ["didn't post", "haven't posted", "haven't been posted", "weren't posting"], 'c',
        "«yet» Present Perfect bilan ishlatiladi; xatlarni jo'natishadi — majhul: haven't been posted."),
      sc(T.cond, "Mobile phones must _____ off during the exam.", ['switch', 'be switched', 'switched', 'be switching'], 'b',
        "Modal fe'ldan keyin majhul nisbat: must be + V3."),
      sc(T.cond, "The castle is said _____ over 800 years ago.", ['to build', 'being built', 'to be building', 'to have been built'], 'd',
        "«is said» hozir, qurilish esa o'tmishda va majhul — Perfect Passive Infinitive: to have been built."),
      sc(T.cond, "Provided that you _____ the instructions, the machine is easy to use.", ['follow', 'will follow', 'followed', 'would follow'], 'a',
        "«Provided that» = «if»; shart qismida hozirgi zamon ishlatiladi: follow."),
    ],
  },
]);

const practiceVocab = practice(T.vocab, [
  {
    title: 'Vocabulary',
    questions: [
      sc(T.vocab, "I'm afraid I can't _____ you any money this month.", ['borrow', 'lend', 'give back', 'owe'], 'b',
        "«lend» — qarz bermoq (lend someone money), «borrow» — qarz olmoq (borrow from someone)."),
      sc(T.vocab, "The teacher asked us to _____ the new words in a dictionary.", ['look up', 'look after', 'look out', 'look forward'], 'a',
        "«look up» — lug'at yoki ma'lumotnomadan qidirib topmoq."),
      sc(T.vocab, "Our team _____ the match 3–1.", ['beat', 'earned', 'won', 'gained'], 'c',
        "«win» o'yin/musobaqa bilan ishlatiladi (win a match), «beat» esa raqib bilan (beat the other team)."),
      sc(T.vocab, "She gave a very _____ speech that moved everyone in the hall.", ['emotion', 'emotional', 'emotionally', 'emotions'], 'b',
        "Otdan (speech) oldin sifat kerak: emotional."),
      sc(T.vocab, "Due to heavy snow, all flights were _____.", ['cancelled', 'abandoned', 'refused', 'rejected'], 'a',
        "Reys, uchrashuv kabi rejalashtirilgan tadbirlar bilan «cancel» (bekor qilmoq) ishlatiladi."),
      sc(T.vocab, "The company is looking for an _____ manager with at least five years' experience.", ['experience', 'experiencing', 'inexperience', 'experienced'], 'd',
        "Otdan oldin sifat kerak: experienced (tajribali)."),
      sc(T.vocab, "Please _____ the form and hand it in at reception.", ['fill up', 'fill on', 'fill in', 'fill at'], 'c',
        "Shaklni to'ldirmoq — fill in a form. «fill up» idish yoki bakni to'ldirish uchun."),
      sc(T.vocab, "He apologised _____ being late.", ['to', 'for', 'about', 'of'], 'b',
        "apologise to somebody for something — kimdandir biror narsa uchun uzr so'ramoq."),
      sc(T.vocab, "The children were _____ by the clown's tricks.", ['amused', 'amusing', 'amusement', 'amuse'], 'a',
        "Majhul qurilma (were ... by) va odamning his-tuyg'usi — -ed sifat: amused."),
      sc(T.vocab, "I'd like to _____ a complaint about the service.", ['do', 'give', 'say', 'make'], 'd',
        "Turg'un birikma: make a complaint."),
    ],
  },
]);

const practiceReadingPassage = `Fifty years ago, anyone standing in a village garden on a clear night could see thousands of stars and the pale band of the Milky Way stretching across the sky. Today, for most people living in or near towns, that view has disappeared. The reason is light pollution: the glow produced by street lamps, illuminated advertisements, car parks and buildings that send their light upwards and outwards instead of only where it is needed.

Light pollution is not just a problem for astronomers. Many animals depend on darkness. Young sea turtles, for example, find their way to the sea by moving towards the brightest horizon, which used to be the moonlit water but is now often a lit-up road. Night-flying insects gather around lamps until they are exhausted, and migrating birds can become confused by brightly lit buildings. There is also growing evidence that too much artificial light at night can disturb human sleep.

The small village of Larkhollow decided to do something about it. After a public meeting at which residents voted on the proposal, the local council replaced its old street lamps with new ones that point downwards and use a warmer, less intense light. Lamps on quiet roads now switch off at midnight. Some residents were worried about safety at first, but the council reports that there has been no increase in crime since the change.

The results have been striking. On clear nights, the Milky Way can once again be seen from the village square, and an amateur astronomy club, started two years ago, now has more than sixty members. The council has also saved a considerable amount of money on electricity. Other villages in the region have asked for advice, and Larkhollow's experience suggests that protecting the night sky does not require expensive technology, only a decision to light what we need and nothing more.`;

const practiceReading = practice(T.reading, [
  {
    title: 'Reading',
    passage: { title: 'Saving the Night Sky', body: practiceReadingPassage },
    questions: [
      rd("According to the passage, what causes light pollution?", [
        'moonlight reflected by the sea',
        'lights that shine upwards and outwards instead of only where needed',
        'the growing number of astronomers',
        'clear skies over villages',
      ], 'b', "1-xatboshi: yorug'lik ifloslanishi faqat kerakli joyni emas, yuqoriga va atrofga nur sochadigan chiroqlardan kelib chiqadi."),
      tf("Young sea turtles move towards the brightest horizon.", 'true',
        "2-xatboshi: toshbaqa bolalari dengizga eng yorug' ufq tomon harakatlanib yetib boradi."),
      tf("Light pollution affects only animals that are active during the day.", 'false',
        "Matnda tunda uchadigan hasharotlar va tunda migratsiya qiladigan qushlar zarar ko'rishi aytilgan."),
      rd("Why are some migrating birds affected by light pollution?", [
        'They cannot find insects to eat.',
        'They are disturbed by traffic noise.',
        'They fly too close to the sea.',
        'They are confused by brightly lit buildings.',
      ], 'd', "2-xatboshi: «migrating birds can become confused by brightly lit buildings»."),
      tf("Residents of Larkhollow voted on the plan to change the street lighting.", 'true',
        "3-xatboshi: ochiq yig'ilishda aholi taklif bo'yicha ovoz bergan."),
      tf("According to the council, crime in Larkhollow has risen since the lamps were changed.", 'false',
        "Kengash jinoyatchilik ko'paymaganini aytgan («no increase in crime»)."),
      tf("The new lamps cost more to buy than the old ones.", 'not_given',
        "Elektr energiyasi tejalgani aytilgan, lekin yangi chiroqlarning narxi haqida ma'lumot yo'q."),
      rd("What is the writer's main point in the last paragraph?", [
        'Protecting the night sky can be simple and inexpensive.',
        'Only expensive technology can reduce light pollution.',
        'Larkhollow should stop advising other villages.',
        'Astronomy is becoming less popular in villages.',
      ], 'a', "Oxirgi gap: tungi osmonni himoya qilish qimmat texnologiya talab qilmaydi — faqat kerakli joyni yoritish qarori yetarli."),
      rd("The word 'striking' in paragraph 4 is closest in meaning to", ['temporary', 'violent', 'very impressive', 'disappointing'], 'c',
        "Bu yerda «striking» — ko'zga yaqqol tashlanadigan, ta'sirli natija. Keyingi gaplar ijobiy natijalarni sanaydi."),
    ],
  },
]);

const practiceWriting = practice(T.writing, [
  {
    title: 'Writing',
    questions: [
      {
        type: 'writing',
        prompt: "**Essay.** Some people believe that secondary school students should be required to do unpaid community work, such as helping in hospitals or cleaning parks, as part of their studies. Others think this time should be spent on academic subjects.\n\nDiscuss both views and give your own opinion. Give reasons and examples from your own knowledge or experience.\n\nWrite at least **250 words**.",
        options: { task: 2 },
        explanation: "Tuzilma: 1) kirish — mavzuni o'z so'zlaringiz bilan qayta ifodalang va fikringizni qisqa ayting; 2) birinchi asosiy xatbosh — jamoat ishining foydasi (mas'uliyat, tajriba) va misol; 3) ikkinchi asosiy xatbosh — akademik fanlar tarafdorlarining dalillari; 4) xulosa — o'z pozitsiyangizni aniq takrorlang. Baholashda vazifaning bajarilishi, matnning izchilligi (bog'lovchilar: however, on the other hand, as a result), so'z boyligi va grammatik aniqlik hisobga olinadi.",
        topic: T.writing,
      },
      {
        type: 'writing',
        prompt: "**Letter.** You recently stayed at a hotel and left a personal item in your room.\n\nWrite a letter to the hotel manager. In your letter:\n- describe the item and say where you left it\n- explain why it is important to you\n- say how you would like it to be returned to you\n\nWrite at least **150 words**. Begin your letter with *Dear Sir or Madam,*",
        options: { task: 1 },
        explanation: "Rasmiy xat: «Dear Sir or Madam,» bilan boshlanib «Yours faithfully,» bilan tugaydi. Birinchi gapda xat maqsadini ayting (I am writing to ...). Har bir topshiriq bandiga alohida xatbosh ajrating: buyum tavsifi va qolgan joyi, uning siz uchun ahamiyati, qaytarish usuli (pochta, kuryer, kimdir olib ketishi). Qisqartmalar (I'm, can't) va so'zlashuv iboralaridan qoching, muloyim iboralar ishlating: I would be grateful if you could ...",
        topic: T.writing,
      },
    ],
  },
]);

const tests: SeedTest[] = [
  diagnostic,
  mock1,
  mock2,
  practiceTenses,
  practiceModals,
  practiceCond,
  practiceVocab,
  practiceReading,
  practiceWriting,
];

export default tests;
