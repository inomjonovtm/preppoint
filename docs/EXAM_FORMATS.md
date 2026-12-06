# Exam formats: source of truth for Marra mock tests

Compiled 2026-12-06. This document is the source of truth for rebuilding the Marra mock tests so that each one matches its real exam. Every fact carries its source URL inline.

Markers:
- **[unverified]**: no official source was found, or the figure comes only from a secondary site.
- **[conflict: …]**: sources disagree. The note names both sides and gives the value the app should use.
- **(official)**: the source is the exam owner (College Board, IELTS partners, or Uzbekistan's assessment agency UzBMB at gov.uz / api-portal.gov.uz).
- **(secondary)**: the source is a prep site or news portal.

Some official agency PDFs on `uzbmb.uz` refused connections from the research environment. Where a word-for-word copy of the same agency document was found on another host, that mirror is cited and labelled as a mirror.

---

## 1. Digital SAT (College Board)

### 1.1 Structure and timing

| Order | Section / stage | Questions (operational + pretest) | Time | Notes |
|---|---|---|---|---|
| 1 | Reading and Writing, Module 1 | 27 (25 + 2) | 32 min | Broad mix of easy, medium and hard questions |
| 2 | Reading and Writing, Module 2 | 27 (25 + 2) | 32 min | Routed to the higher- or lower-difficulty module |
| – | **Break** | – | **10 min** | Between the two sections |
| 3 | Math, Module 1 | 22 (20 + 2) | 35 min | Broad mix |
| 4 | Math, Module 2 | 22 (20 + 2) | 35 min | Routed to the higher- or lower-difficulty module |
| | **Total** | **98** (RW 54, Math 44) | **134 min** of testing (2 h 14 min) | Plus the 10-minute break |

Sources:
- Per-module counts and times: College Board, *Digital SAT Suite Specifications Overview*, Table 1 (official; hosted copy at https://corsi.unibo.it/s/3394/p/en/enrolling-clef/digital-sat-test-spec-overview-1.pdf/@@download/file/digital-sat-test-spec-overview%20(1).pdf; the full framework is https://satsuite.collegeboard.org/media/pdf/assessment-framework-for-digital-sat-suite.pdf).
- Totals and the 10-minute break: https://satsuite.collegeboard.org/sat/whats-on-the-test/structure (official).
- 27 and 22 questions per module, as shown in Bluebook: *SAT School Day Bluebook Test Directions, Fall 2026* (official), https://satsuite.collegeboard.org/media/pdf/english-sat-test-directions-bb.pdf.

Rules inside a module (spec overview p.10–11 and Bluebook directions; both official):
- Each module is timed separately. The student can move back and forth and mark questions for review within the current module.
- When the timer reaches 0, Bluebook moves the student on automatically. **A module cannot be reopened once the student has left it.**
- The timer can be hidden. An alert appears when 5 minutes remain.
- "A small number of indistinguishable, unscored items are included in each section." That means 2 pretest questions per module (https://satsuite.collegeboard.org/sat/scores/understanding-scores/how-scores-are-calculated, official). Pretest items are not marked in any way.

### 1.2 Multistage adaptivity (module routing)
- Both sections use a two-stage design. Module 1 is the same mix for everyone. The questions in Module 2 are "either (on average) higher difficulty or lower difficulty than questions in the first module", depending on how the student did in Module 1 (spec overview p.10, official).
- Each section is routed on its own. Reading and Writing performance does not affect Math routing.
- The section score uses all the questions from both modules, weighted by item difficulty through IRT (https://satsuite.collegeboard.org/sat/scores/understanding-scores/how-scores-are-calculated, official).
- **College Board does not publish the routing cutoff.** Practice estimates for Math put the cutoff at about 60–70% correct in Module 1, roughly 13–16 of 22 (https://open-exam-prep.com/study-guides/sat-math/introduction/exam-structure-routing). Applerouth works with about 15 of 22 (https://applerouth.com/blog/first-impressions-of-the-new-digital-sat). **[unverified]**
- No published estimate was found for Reading and Writing routing. **[unverified]**
- Estimates of the score ceiling on the easier Module 2 path disagree, with figures given as "~460" and "570–600" (https://www.tutelaprep.com/blog/adaptive-testing-on-digital-sat-what-module-2-difficulty-tells-you-about-your-score/ and others). **[unverified / conflict]**

### 1.3 Question types
- **Reading and Writing:** every question is discrete four-option multiple choice (A–D) with a single best answer. Each question has its own short passage or passage pair of **25–150 words**, which may include a table or graph.
  - Sources: Bluebook directions (official) and https://satsuite.collegeboard.org/sat/whats-on-the-test/reading-writing (official).
- **Math:** about **75%** four-option multiple choice and about **25%** student-produced response (SPR). About 30% of questions are set in context, i.e. word problems.
  - Sources: spec overview Table 1 (official) and https://satsuite.collegeboard.org/sat/whats-on-the-test/math/overview (official).
- **Calculator:** allowed on every Math question in both modules. Bluebook has a built-in Desmos graphing calculator, and an approved handheld calculator may be used instead (spec overview p.4 and p.10, official). The Desmos tool in Bluebook offers both a graphing and a scientific mode (https://help.desmos.com/hc/en-us/articles/30913914831757).
- **Reference sheet:** available throughout Math. It contains area and volume formulas, special right triangles, "360° in a circle / 2π radians / 180° in a triangle" (Bluebook directions, official).

**SPR entry rules**, verbatim in substance from the Bluebook Math directions (official):
- If you find more than one correct answer, enter only one.
- Up to **5 characters for a positive answer** and **6 for a negative answer** (the minus sign counts).
- A fraction that does not fit: enter its decimal equivalent.
- A decimal that does not fit: **truncate or round at the 4th digit**.
- Mixed numbers: enter as an improper fraction (7/2) or a decimal (3.5). `3 1/2` and `31/2` receive no credit.
- No symbols: no `%`, comma or `$`.
- Accepted examples:
  - 2/3 → `2/3`, `.6666`, `.6667`, `0.666`, `0.667`
  - Not accepted: `0.66`, `.66`, `0.67`, `.67`
  - −1/3 → `-1/3`, `-.3333`, `-0.333`
  - Not accepted: `-.33`, `-0.33`

Ordering inside a module (spec overview p.12 and p.14, official):
- **Reading and Writing** runs domain by domain: Craft and Structure → Information and Ideas → Standard English Conventions → Expression of Ideas. Within C&S, I&I and EoI, questions that test the same skill are grouped and ordered from easiest to hardest. SEC questions are ordered from easiest to hardest whatever the convention.
- **Math** puts all four domains in every module, ordered from easiest to hardest across the module.

### 1.4 Domains and question shares (operational questions per section)

Source: spec overview Tables 2–3 (official).

| Section | Domain | Skills | Share / count |
|---|---|---|---|
| RW | Craft and Structure | Words in Context; Text Structure and Purpose; Cross-Text Connections | ≈28% / 13–15 |
| RW | Information and Ideas | Central Ideas and Details; Command of Evidence (Textual, Quantitative); Inferences | ≈26% / 12–14 |
| RW | Standard English Conventions | Boundaries; Form, Structure, and Sense | ≈26% / 11–15 |
| RW | Expression of Ideas | Rhetorical Synthesis; Transitions | ≈20% / 8–12 |
| Math | Algebra | Linear equations in 1 and 2 variables; linear functions; systems of 2 linear equations; linear inequalities | ≈35% / 13–15 |
| Math | Advanced Math | Equivalent expressions; nonlinear equations and systems; nonlinear functions | ≈35% / 13–15 |
| Math | Problem-Solving and Data Analysis | Ratios/rates/units; percentages; 1-variable data; 2-variable data; probability; inference from samples and margin of error; evaluating statistical claims | ≈15% / 5–7 |
| Math | Geometry and Trigonometry | Area and volume; lines, angles, triangles; right triangles and trigonometry; circles | ≈15% / 5–7 |

### 1.5 Scoring
- Section scores run **200–800** (RW and Math) and the total runs **400–1600**, all in 10-point steps. The total is the arithmetic sum of the two section scores. Subscores and cross-test scores are no longer reported. (Spec overview Table 4, official.)
- No penalty for wrong answers. College Board says it is "better to guess than leave a question blank". Pretest items do not count. Scoring is IRT-based, so two students with the same number correct can receive different scores. (https://satsuite.collegeboard.org/sat/scores/understanding-scores/how-scores-are-calculated, official)
- **No official raw-to-scaled tables exist for the adaptive digital SAT.** The score depends on which items were answered correctly and on which Module 2 the student received. In practice:
  - Bluebook's official full-length practice tests apply the real IRT scoring but publish no table.
  - Prep sites publish *estimated* tables. One extra correct answer is typically worth about 10–20 scaled points, more near the top and when the student is on the hard path (https://magoosh.com/sat/sat-score-calculator/, https://blog.prepscholar.com/digital-sat-scores). **[unverified, approximations only]**
- Benchmarks (official): College and Career Readiness benchmarks are RW **480** and Math **530** (spec overview Table 5).

---

## 2. IELTS Academic and General Training

Listening and Speaking are the same for Academic and General Training. Reading and Writing differ (https://www.cambridgeenglish.org/exams-and-tests/ielts/test-format/, official partner).

On the test day, the order is Listening → Reading → Writing with no breaks between them. Speaking may take place on the same day or within 7 days (https://takeielts.britishcouncil.org/take-ielts/test-format, official partner, via search summary).

### 2.1 Listening (about 30 min, 40 questions)

| Part | Context | Speakers | Questions |
|---|---|---|---|
| 1 | Everyday social | Conversation between 2 people | 1–10 |
| 2 | Everyday social | Monologue | 11–20 |
| 3 | Education / training | Conversation of up to 4, mainly 2 | 21–30 |
| 4 | Academic subject | Monologue (lecture) | 31–40 |

Sources: https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-listening (official) and Cambridge (official).

- The recording is **played once only**. Accents include British, Australian, New Zealand and North American. Questions follow the order of the recording. Each correct answer earns 1 mark.
- **Question types:** multiple choice; matching; plan/map/diagram labelling; form/note/table/flow-chart completion; sentence completion; short-answer questions.
- **Paper test:** the student writes on the question paper during the recording, then gets **10 extra minutes to transfer answers** to the answer sheet (takeielts.britishcouncil.org, official partner, via search).
- **Computer test:** no transfer step. There are **2 minutes at the end to check answers**, and the section takes about 30–34 min in total (https://ielts.idp.com/about/ielts-on-computer, official partner, via search).
- **Word limits:** the instructions set the limit, for example "NO MORE THAN TWO WORDS AND/OR A NUMBER". Going over the limit loses the mark. A misspelling makes the answer wrong. Capitalisation does not matter. A hyphenated word counts as one word. (IDP / ielts.com.au preparation articles, official partner, via search)

### 2.2 Reading (60 min, 40 questions, 3 sections)

| | Academic | General Training |
|---|---|---|
| Texts | 3 long texts from books, journals, magazines and newspapers, for a non-specialist audience; **2,150–2,750 words** in total | S1: everyday texts (notices, adverts, timetables); S2: workplace texts (job descriptions, contracts, training material); S3: one long general-interest text; **2,150–2,375 words** in total |
| Questions | 40 (usually about 13 / 13 / 14) **[unverified split]** | 40 |
| Time | 60 min, *including* transfer time on paper (no extra time) | same |
| Question types | multiple choice; identifying information (**True/False/Not Given**); identifying the writer's views (**Yes/No/Not Given**); matching information; matching headings; matching features; matching sentence endings; sentence completion; summary/note/table/flow-chart completion; diagram label completion; short answer | multiple choice; T/F/NG; matching information; matching headings; matching features; summary/note/sentence/table/flow-chart completion; diagram label completion; short answer (Cambridge also lists Y/N/NG and matching sentence endings for GT on some pages **[unverified]**) |

Sources: Cambridge test-format page (official), and ielts.org Listening and Reading pages ("60 minutes (including transfer time)").

### 2.3 Writing (60 min, 2 tasks)

| Task | Academic | General Training | Minimum words | Suggested time |
|---|---|---|---|---|
| 1 | Describe visual information: graph, table, chart, diagram, process or map | Letter responding to a situation (formal, semi-formal or informal) | 150 | ~20 min |
| 2 | Essay on a point of view, argument or problem | Semi-formal/neutral discursive essay | 250 | ~40 min |

- Source: Cambridge (official).
- **Weighting:** Cambridge says "Task 2 counts twice as much as Task 1". ielts.org says "The assessment of Task 2 carries more weight in marking than Task 1" (https://ielts.org/organisations/ielts-for-organisations/ielts-scoring-in-detail, official).
- **Criteria**, each scored 0–9 and weighted equally within a task:
  - **Task Achievement** (Task 1) or **Task Response** (Task 2)
  - **Coherence and Cohesion**
  - **Lexical Resource**
  - **Grammatical Range and Accuracy**
  - Source: ielts.org scoring in detail (official). The public band descriptors were revised in May 2023 **[date unverified]**.
- **Combining the tasks:** the exact formula and its rounding (commonly cited as (T1 + 2×T2) / 3, then rounded) is **[unverified]**. IELTS does not publish it.

### 2.4 Speaking (11–14 min, face to face with an examiner, recorded)

| Part | What happens | Duration |
|---|---|---|
| 1 | Introduction and interview on familiar topics | 4–5 min |
| 2 | Long turn: task card → **1 min preparation** (pencil and paper) → speak **for up to 2 min** (1–2 min is the target); the examiner may then ask 1–2 rounding-off questions | 3–4 min including preparation |
| 3 | Two-way discussion of more abstract issues linked to the Part 2 topic | 4–5 min |

- Source: Cambridge (official).
- **Criteria**, equally weighted and each 0–9: **Fluency and Coherence; Lexical Resource; Grammatical Range and Accuracy; Pronunciation** (ielts.org, official).
- Speaking is face to face on both the paper and the computer test.

### 2.5 Raw-to-band conversion (Listening and Reading, raw out of 40)

**Official anchor points.** IELTS calls these averages that "vary slightly from test version to test version" (https://ielts.org/take-a-test/your-results/understanding-your-score and https://ielts.org/organisations/ielts-for-organisations/ielts-scoring-in-detail, official):

| Band | Listening | Academic Reading | GT Reading |
|---|---|---|---|
| 4 | – | – | 15 |
| 5 | 16 | 15 | 23 |
| 6 | 23 | 23 | 30 |
| 7 | 30 | 30 | **35** |
| 8 | 35 | 35 | – |

**Full tables** below are the commonly published tables. They match every official anchor above except where marked. All rows other than the anchors are **[unverified, secondary]**. Sources: https://www.pw.live/exams/ielts/ielts-band-score and the IDP/ielts.com.au tables, which matched the 30–31 = 7 and 32–34 = 7.5 Listening rows in search results.

| Band | Listening | Academic Reading | GT Reading |
|---|---|---|---|
| 9 | 39–40 | 39–40 | 40 |
| 8.5 | 37–38 | 37–38 | 39 |
| 8 | 35–36 | 35–36 | 37–38 |
| 7.5 | 32–34 | 33–34 | 36 |
| 7 | 30–31 | 30–32 | 34–35 **[conflict]** |
| 6.5 | 26–29 | 27–29 | 32–33 |
| 6 | 23–25 | 23–26 | 30–31 |
| 5.5 | 18–22 | 19–22 | 27–29 |
| 5 | 16–17 | 15–18 | 23–26 |
| 4.5 | 13–15 | 13–14 | 19–22 |
| 4 | 10–12 | 10–12 | 15–18 |
| 3.5 | 8–9 | 8–9 | 12–14 |
| 3 | 6–7 | 6–7 | 9–11 |
| 2.5 | 4–5 | 4–5 | 6–8 |

**[conflict: GT Reading band 7]** The older published tables give 34–35 = 7. The official anchor is now **35**; ILSC reports that IELTS updated the General Training Reading data on 20 Oct 2025 (https://www.ilsc.com/language-schools/blog/2017/10/whats-in-a-score-breaking-down-your-ielts-results). **The app should use 35 = 7 and 32–34 = 6.5.**

### 2.6 Overall band
- Each skill is reported in whole or half bands from 0 to 9. The overall band is the mean of the four skills, **rounded to the nearest half band**. "If the average … ends in .25, the overall band score is rounded up to the next half band, and if it ends in .75, … rounded up to the next whole band." (https://ielts.org/take-a-test/your-results/understanding-your-score, official)
- Official examples:
  - 6.5 / 6.5 / 5.0 / 7.0 → 6.25 → **6.5**
  - 4.0 / 3.5 / 4.0 / 4.0 → 3.875 → **4.0**
  - 6.5 / 6.5 / 5.5 / 6.0 → 6.125 → **6.0**
- Implementation: `overall = floor(mean * 2 + 0.5) / 2`. With quarter-step means this rounds .25 → .5 and .75 → next whole, and .125 → down and .875 → up, which matches all the official examples.

---

## 3. Milliy sertifikat (national certificate, Bilim va malakalarni baholash agentligi / UzBMB)

### 3.1 Common rules
- **Official specifications** for each subject are listed on gov.uz section "Milliy test tizimi spetsifikatsiyasi" (https://gov.uz/oz/uzbmb/sections/view/49468, last updated 2026-11-17, official). PDF links per subject are given below.
- **Specification text vs. scoring.** No specification states points per task, the number of answer options, a maximum raw score or grade thresholds. Each says only: "Test natijalari xalqaro baholash metodikasi – Rash modeli asosida hisoblanadi" (results are calculated with the Rasch model). Each specification also says it may be amended after piloting.
- **Answer options for closed items:** **4 options (A–D)**, according to the official sample tests as summarised by Infoedu (https://infoedu.uz/milliy-sertifikat-12-fan-namunaviy-testlar; official samples at https://gov.uz/oz/uzbmb/sections/view/49500). (secondary) **[unverified for ona tili, rus tili, kimyo, biologiya]**
- **Matching items (Y-2):** the number of items and options per matching task is not stated anywhere. **[unverified]**
- **Open items with a/b parts:** the student writes a short answer for each of parts a) and b). There are no options.
- **Scaling.** Results have been calculated with the Rasch model since Cabinet of Ministers decision No. 17 of 10 Jan 2024. Certificates issued before 1 Mar 2024 used a 100-point scale. (talimxabarlari.uz / infoedu.uz, secondary via search: https://infoedu.uz/endi-milliy-sertifikat-test-natijalari-xalqaro-metodika-rash-modeli-asosida-hisoblanadi)
  - The certificate score is a Rasch-scaled score with **75** as the practical top of the scale (https://infoedu.uz/matematika-fanidan-milliy-sertifikat-imtihoni-spetsifikatsiyasi, secondary). **[unverified: no official document read states the 75 cap for subject certificates]**
  - It is **not a percentage**. The same raw score can give different scaled scores on different variants.
- **Grade thresholds** (scaled score):

| Grade | Score |
|---|---|
| A+ | ≥ 70 |
| A | 65 – 69.9 |
| B+ | 60 – 64.9 |
| B | 55 – 59.9 |
| C+ | 50 – 54.9 |
| C | 46 – 49.9 |
| No certificate | < 46 |

  Sources: agency results announcements as reported by https://anhor.uz/uzl/news/milliy-sertifikat-imtihoni-natijalari/ and https://infoedu.uz/matematika-fanidan-milliy-sertifikat-imtihoni-spetsifikatsiyasi (secondary). The same bands are reported for Cabinet resolution No. 411 of 29 Jul 2026 (norma.uz / talimxabarlari.uz, via search). **[official text not read]**
- **Admission use** (context only):
  - A+ or A gives the subject's full admission score: 93 points as a 1st subject, 63 as a 2nd, 11 as a mandatory subject.
  - 46–64.9 is credited proportionally as `score / 65 × max`.
  - The certificate is valid for 3 years.
  - Source: https://infoedu.uz/milliy-sertifikat (secondary).
- **Historical note.** A 2023 edition gave fixed points per task. For math: closed items 1.3 or 2.2 points, matching 2.2, open part a 1.5 and part b 1.7 (https://infoedu.uz/matematika-fanidan-milliy-sertifikat-imtihoni-spetsifikatsiyasi, secondary). **This scheme is superseded by Rasch scoring. Use it only as a fallback weighting.** **[unverified]**

### 3.2 Per-subject format (from the official specification PDFs)

Task-type codes:
- **Y-1:** closed, one correct answer (4 options).
- **Y-2:** closed matching (law: case-based closed item instead).
- **O:** open short answer with parts a/b.
- **O-1:** open short answer.
- **O-2:** extended written answer.

| Subject | Tasks | Y-1 | Y-2 | Open short | Extended written | Time | Spec PDF (official) |
|---|---|---|---|---|---|---|---|
| Matematika | 45 | 1–32 | 33–35 (all geometry) | 36–45 (a/b) | – | **150 min** | https://api-portal.gov.uz/uploads/165/2025/04/28/09b16d41-dca4-4d1d-2ba1-9c053525b9cf_media_.pdf |
| Ona tili va adabiyot | 45 | 1–32 | 33–35 | 36–44 (a/b, linguistic and literary analysis) | 45: essay ("Yozma savodxonlik") | **180 min** | https://api-portal.gov.uz/uploads/165/2025/12/12/4c14ca4d-3a55-dea7-c097-e8b6d073f9b2_media_.pdf |
| Rus tili va adabiyot | 45 | 1–32 | 33–35 | 36–44 (a/b) | 45: essay ("Письменная грамотность") | **180 min** | https://api-portal.gov.uz/uploads/165/2025/04/28/4945ea19-5b07-3ea4-1a6d-1cb2ea8cf79a_media_.pdf |
| Tarix | 45 | 1–32 | 33–35 | 36–45 (a/b) | – | **90 min** | https://api-portal.gov.uz/uploads/165/2025/04/28/ac6d0e88-1ffd-9789-64bf-7b29ae261959_media_.pdf |
| Kimyo | 43 | 1–32 | 33–35 | 36–40 | 41–43 (3 written problems) | **180 = 100 + 80 min** | https://api-portal.gov.uz/uploads/165/2025/04/28/f4bf0451-d5d2-48e4-6b81-cc17f4f7a3f5_media_.pdf |
| Biologiya | 43 | 1–32 | 33–35 (logical reasoning) | 36–40 | 41–43 (3 written problems) | **180 = 100 + 80 min** | https://api-portal.gov.uz/uploads/165/2025/04/28/74cc6d5e-d4e4-2af1-14f1-c0d5e8901485_media_.pdf |
| Fizika | 45 | 1–32 | 33–35 | 36–45 (a/b) | – | **150 min** | https://api-portal.gov.uz/uploads/165/2025/04/28/44fc92b7-694b-f917-2a2d-fd41e2dbaeab_media_.pdf |
| Geografiya | 45 | 1–32 (29–32 are map items) | 33–35 | 36–45 (a/b) | – | **150 min** | https://api-portal.gov.uz/uploads/165/2025/04/28/123c89f9-a572-baec-73f6-4a79a6d93303_media_.pdf |
| Huquqshunoslik (law) | 45 | 1–32 | 33–35 **case-based ("vaziyatli") closed, not matching** | 36–45 (short answer, no a/b mentioned) | – | **90 min** | https://api-portal.gov.uz/uploads/165/2026/11/17/3b10f62b-456a-3cd1-17c6-1b535340a062_media_.pdf (issued after Cabinet res. 411 of 29 Jul 2026) |

Notes for each subject:

- **Matematika:** topic map by task number:
  - Numbers: 1–2
  - Algebraic transformations: 3–13
  - Equations and inequalities: 14–19 and 36–37
  - Functions: 20–21 and 38
  - Calculus basics: 22–23 and 39–40
  - Geometry: 24–30, 33–35 and 41–44
  - Sets, logic, data, combinatorics, probability, modelling: 31–32 and 45

  Infoedu reports that the 2026 sessions are computer-based for some subjects. Delivery mode is not stated in the specification. **[unverified]**
- **Ona tili va adabiyot:**
  - Topic map:
    - Spelling: 1–2
    - Vocabulary: 3–4
    - Stylistics: 5–6
    - Grammar: 7–11 (the specification table says "6", but 7–11 is five tasks; the table is internally inconsistent)
    - Punctuation: 12
    - Literary theory and history: 13–17
    - Reading literacy: 18–32 (15 tasks)
    - Matching: 33–35
    - Analysis: 36–44
    - Essay: 45
  - A recommended reading list changes on 1 Apr 2026.
  - **Essay criteria** (official, https://api-portal.gov.uz/uploads/165/2025/09/29/20f52b2f-91dd-0fe0-d551-55af03471120_media_.pdf):
    - **12 criteria × 0 / 0.5 / 1 / 1.5 / 2 points = 24 points maximum**, in 5 groups:
      - Task fulfilment (3 criteria): publicistic style; both viewpoints plus the student's own view; arguments for both views.
      - Text integrity (3): introduction/body/conclusion; logical structure and paragraphs; consistency and no repetition.
      - Literacy (2): spelling; punctuation.
      - Stylistics of language units (2): suffix errors; word-usage errors.
      - Vocabulary (2): lexical variety; no dialect, vulgar, barbarism or filler words.
    - Error-count steps for criteria 5–10 and 12: 0 errors → 2; 1–2 → 1.5; 3–4 → 1; 5–6 → 0.5; 7 or more → 0.
    - **2 points total** if the essay is off-topic, copied, or **under 100 words**.
    - **0 points** if it is not written, only the introduction is written, or it is written entirely in Cyrillic.
    - No plan and no epigraph are allowed. The essay must have three parts.
  - How the 24 essay points combine with the Rasch-scored items is not published. **[unverified]**
- **Rus tili va adabiyot:** same layout as ona tili. The essay criteria are a separate document (https://gov.uz/oz/uzbmb/sections/view/49487 lists it). That document was not read. **[unverified]**
- **Tarix:** the certificate subject is "Tarix" and covers **both Uzbekistan and world history** (ancient, medieval, modern and contemporary periods).
  - Topic map: political history 1–20 and 36–44; socio-economic history 21–26 and 45; culture 27–32; matching 33–35.
  - Formats include map, table, sequence and Euler-Venn items.
  - [conflict: duration] The official specification says **90 min**. Some prep material assumes 150 min. Use 90.
- **Kimyo:**
  - Part 1 is tasks 1–40, **100 min**, Rasch-scored. Part 2 is the written tasks 41–43, **80 min**, scored **25 + 25 + 25 = 75** points:
    - Task 41: general chemistry.
    - Task 42: organic chemistry.
    - Task 43: inorganic chemistry or chemical analysis.
  - Each written task is marked on M (method) and A (arithmetic) by part. An answer without a solution scores 0.
  - Topic map: general 1–13; inorganic 14–19; organic 20–29; chemical analysis 30–32.
  - Answers go on a paper answer sheet ("javoblar varaqasi").
  - The specification does not say whether the 100- and 80-minute blocks are separate sessions. **[unverified]**
  - Use of a periodic table or calculator is not stated. **[unverified]**
- **Biologiya:**
  - Part 1 is tasks 1–40, **100 min**. Part 2 is the written tasks 41–43, **80 min**, scored **30 + 35 + 10 = 75** points, with general biological regularities (genetics, metabolism, cell division) and M/A marking.
- **Fizika:** topic map by task number:
  - Mechanics: 1–10 and 36–38
  - Molecular physics and thermodynamics: 11–15 and 39–40
  - Electricity and magnetism: 16–25 and 41–42
  - Optics and relativity: 26–28 and 43–44
  - Quantum, atomic and nuclear physics: 29–31 and 45
  - Logic / real-life task: 32
  - Matching: 33–35
- **Geografiya:** topics cover physical and economic geography, maps (blank maps, graphs and diagrams) and time zones.
- **Huquqshunoslik:** all 45 tasks are drawn from theory of state and law, constitutional law and branches of law (family, civil, labour, administrative, criminal, environmental). An appendix lists 40 laws. 45 tasks in 90 min is confirmed by https://infoedu.uz/huquqshunoslik-sertifikat-imtihoni-spetsifikatsiya-45-topshiriq (secondary).

### 3.3 Foreign languages (ingliz tili and others)
- The foreign-language national certificate **is the CEFR Multilevel test** (section 4). The agency's sample page for "Chet tilidan milliy sertifikat" lists "Multilevel" samples for English, German, French, Arabic, Turkish, Korean, Dari, Spanish, Italian, Urdu, Japanese, Pashto, Chinese, Persian, Hindi and Uyghur (https://gov.uz/oz/uzbmb/sections/view/49518, official).
- Under Cabinet res. 411 (29 Jul 2026), the multilevel format for 11 more foreign languages starts on 1 Sep 2026 (infoedu.uz / norma.uz, secondary via search).
- The agency also lists separate level exams (B1, B2, C1) and a "written exam, new format" sample (entry 1 on 49518). These are not the multilevel test. **[unverified scope]**

---

## 4. CEFR Multilevel (UzBMB "ko'p darajali test")

Format source: https://gov.uz/oz/uzbmb/sections/view/49512 (official, last updated 2025-10-13). The written part lasts **2 h 45 min** in total: Listening, Reading and Writing. Speaking is held separately.

### 4.1 Listening: 45 min, 6 parts, 35 questions
Each recording is **played twice**. There are 15–30 s to preview questions. The page also mentions **+10 min to fill the answer sheet**.

**[conflict: total time]** 45 + 10 + 60 + 60 = 175 min, which does not equal the stated 2 h 45 min (165 min). The extra 10 minutes is probably inside the 45. **The app should use 45 min in total for Listening, including the transfer.**

| Part | Q# | Input | Questions | Type |
|---|---|---|---|---|
| 1 | 1–8 | 8 short dialogues | 8 | Multiple choice, **3 options** |
| 2 | 9–14 | Monologue, 2–3 min | 6 | Gap fill (one word and/or a number) |
| 3 | 15–18 | 4 short monologues, ~30 s each | 4 | Matching: 6 options, 2 extra |
| 4 | 19–23 | Monologue or dialogue, 2–3 min | 5 | Matching: 8 options, 3 extra (map/plan labelling in samples **[unverified]**) |
| 5 | 24–29 | 3 dialogues, ~60 s each | 6 (2 per dialogue) | Multiple choice, 3 options |
| 6 | 30–35 | Lecture, ~3 min | 6 | Gap fill (one word and/or a number) |

Question numbers are derived by counting through the parts. The source lists parts and counts only.

### 4.2 Reading: 60 min including transfer, 5 parts, 35 questions

| Part | Q# | Text | Questions | Type |
|---|---|---|---|---|
| 1 | 1–6 | Short popular text, ~150 words | 6 | Gap fill (one word) |
| 2 | 7–14 | 8 short adverts or descriptions, ~300 words | 8 | Matching: 10 options, 2 extra |
| 3 | 15–20 | Article, ~600 words | 6 | Matching headings to paragraphs: 8 headings, 2 extra |
| 4 | 21–29 | Article, ~600 words | 9 | 21–24 multiple choice (4 options); 25–29 True/False/Not Given |
| 5 | 30–35 | Article, ~600 words | 6 | 30–33 gap fill (one word and/or a number); 34–35 multiple choice (4 options) |

### 4.3 Writing: 60 min, 3 tasks in 2 parts

Sources:
- Task details: https://api-portal.gov.uz/uploads/165/2025/10/13/99dfbb36-0f1d-2c70-8a4e-e1382a5f255b_media_.pdf (official).
- Criteria: https://api-portal.gov.uz/uploads/165/2025/10/13/b260e792-2fc6-630d-5bfe-399a2a0e55b6_media_.pdf (official).

| Task | What | Words | Target level | Raw scale |
|---|---|---|---|---|
| 1.1 | **Informal email to a friend**, replying to a given transactional email (50–80-word input with 3 action points) | **~50** | B1 | 0–5 |
| 1.2 | **Formal email** to a manager, customer service or similar, on the same input | **120–150** | B2 | 0–5 |
| 2 | **Online post**: blog post, forum post or magazine article, giving an opinion with examples (30–50-word prompt). For example, pros and cons of working online | **180–200** | C1 | 0–6 |

- **Your figures are verified.** Task 1.1 is about 50 words, Task 1.2 is 120–150, and Task 2 is 180–200, with **60 min** in total.
- There are no fixed per-task timers. The agency **recommends about 25 min for Part 1 and about 35 min for Part 2**.
- **[note]** Task 2 is officially a *blog / forum post or article*, not a classic essay. It is discursive, so for/against with an opinion is fine.

**Rubric:** holistic, one band per task. The descriptors cover task fulfilment, register, grammar, spelling and punctuation, vocabulary, and cohesion.
- **1.1 (0–5):**
  - 5 = above B1
  - 4 = higher B1
  - 3 = lower B1
  - 2 = A2, or length ≤ 50% of the required words
  - 1 = A1, memorised or off-topic text
  - 0 = no answer
- **1.2 (0–5):**
  - 5 = C1+
  - 4 = higher B2
  - 3 = lower B2
  - 2 = B1, with 25–60 words allowed
  - 1 = A2, ≤ 24 words
  - 0 = off-topic, written in the native language, blank, or meaningless
- **Part 2 (0–6):**
  - 6 = C2
  - 5 = C1
  - 4 = higher B2
  - 3 = lower B2
  - 2 = B1, 38–90 words
  - 1 = A2, ≤ 37 words
  - 0 = as above

**Raw (0–16) → 0–75 conversion** (official, same task-details PDF). Raw is the sum of the three task scores, averaged across raters in 0.5 steps:

| Raw | 16 | 15.5 | 15 | 14.5 | 14 | 13.5 | 13 | 12.5 | 12 | 11.5 | 11 | 10.5 | 10 | 9.5 | 9 | 8.5 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Score | 75 | 72 | 69 | 67 | 65 | 64 | 63 | 62 | 61 | 59 | 57 | 55 | 53 | 51 | 50 | 48 |

| Raw | 8 | 7.5 | 7 | 6.5 | 6 | 5.5 | 5 | 4.5 | 4 | 3.5 | 3 | 2.5 | 2 | 1.5 | 1 | 0.5 | 0 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Score | 47 | 45 | 43 | 41 | 40 | 38 | 37 | 35 | 33 | 31 | 28 | 25 | 21 | 17 | 14 | 10 | 0 |

**[conflict: writing scale]** An older scheme (approved 16 Mar 2023, re-uploaded on 26 Jan 2026 as https://api-portal.gov.uz/uploads/165/2026/01/26/529855da-9421-d2ef-9021-7a6d28900b08_media_.pdf) used Task 1 = 12 points (33%) and Task 2 = 24 points (67%), 36 raw in total. It came with its own 36 → 75 table, for example 35.1–36 → 75, 29.1–30 → 66, 17.6–18 → 45.
- Infoedu still describes that older scheme with 100–150 / 200–250 words (https://infoedu.uz/multilevel-imtihonida-ball-berish-tartibi-mart-oyidan-boshlab-ozgardi).
- **Use the Oct-2025 "new format" (5 + 5 + 6 = 16) for the current exam.**

### 4.4 Speaking: 4 parts, 8 questions, computer-delivered with chime prompts

Format source: agency document "Ko'p darajali test sinovi gapirish ko'nikmasi yangi formati". The official URL https://uzbmb.uz/upload/file/pdf/phone/Speaking_format.pdf was unreachable. The mirror read was https://static.oliygoh.uz/uploads/7/speaking_format.pdf.

| Part | Q# | Level | Task | Prep | Answer time |
|---|---|---|---|---|---|
| 1.1 | 1–3 | A1–A2 | 3 personal questions on a familiar topic (home, family, friends, interests), asked one after another | **none** | **30 s each** |
| 1.2 | 4–6 | B1 | **Two pictures** on one topic. Q4: describe/compare ("What do you see in these pictures?"); Q5–6: opinion questions on the theme | **none** | **Q4: 45 s; Q5–6: 30 s each** |
| 2 | 7 | B2 | One picture plus 3 questions shown together. Answer all 3; **no need to describe the picture** | **1 min** | **2 min** (for all 3 questions) |
| 3 | 8 | C1 | Topic statement with a **FOR / AGAINST table** (3 points each). Choose 2 from each list and give a balanced argument | **1 min** | **2 min** |

Corrections to the brief:
- **Part 1.2 has no preparation time.** Its timing is 45 s + 30 s + 30 s, not "1 min prep / 2 min talk". Some prep sites say 1 + 2 min, which is wrong against the agency document (for example https://multitest.uz/).
- Part 2 is "picture + 3 questions" with 1 min prep and 2 min talk, as the brief says.
- **Total speaking time** is 3×30 + 45 + 2×30 + (60 + 120) + (60 + 120) = 555 s, about **9 min 15 s**, plus instructions. Secondary sources say "about 15 min" overall. **[unverified]**

**Rating scale** (official text; the official URL https://uzbmb.uz/upload/file/pdf/phone/yangi_format_eng.pdf was unreachable; mirror read: https://static.oliygoh.uz/uploads/7/yangi_format_eng.pdf). Scoring is holistic per block:
- **Q1–3: 0–5.**
  - 5 = above A2
  - 4 = higher A2, all 3 answers on topic
  - 3 = lower A2, 2 answers on topic
  - 2 = higher A1
  - 1 = lower A1
  - 0 = no meaningful language, or memorised answers
- **Q4–6: 0–5.**
  - 5 = above B1
  - 4 = higher B1
  - 3 = lower B1
  - 2 = higher A2
  - 1 = lower A2
  - 0 = below A2
- **Q7: 0–5.**
  - 5 = above B2
  - 4 = higher B2, all 3 questions answered
  - 3 = lower B2, 2 answered
  - 2 = higher B1
  - 1 = lower B1
  - 0 = below B1
- **Q8: 0–6.**
  - 6 = above C1
  - 5 = C1, both sides presented with reasons
  - 4 = higher B2, points from each side
  - 3 = lower B2, only one side
  - 2 = higher B1, heavily dependent on the prompts
  - 1 = lower B1, reads the prompts aloud
  - 0 = below B1
- Each descriptor covers **grammar, vocabulary, pronunciation, fluency (pausing and reformulation) and cohesion**. These are not scored as separate criteria.
- **[conflict]** Some prep sites claim 4 IELTS-style criteria at 25% each (https://multitest.uz/). The official scale is holistic per part.
- **Raw maximum = 5 + 5 + 5 + 6 = 21.** This agrees with https://limetalk.uz/blog/how-multilevel-speaking-is-scored (secondary).
- **Raw 21 → 0–75 table: [unverified].** The official "reyting shkala" PDF (https://uzbmb.uz/upload/file/pdf/phone/reyting_shkala.pdf) could not be retrieved, and no copy was found.

### 4.5 Scoring and levels
Source: official scoring document, approved 16 Mar 2023 and in force since the March 2023 exams (https://api-portal.gov.uz/uploads/165/2026/01/26/529855da-9421-d2ef-9021-7a6d28900b08_media_.pdf).
- **Listening and Reading:** Rasch ability θ is standardised to T = 50 + 10·Z. The scale is capped at **75** because there are no C2 items, and every θ above +2.5 logits gets 75. There is **no fixed raw → score table**; it varies by form.
- **Writing and Speaking:** scored with the rubrics above. The average of the raters' scores is converted to 0–75.
- Each skill is scored **0–75**. **Overall = mean of the 4 skills.** If the skills do not correlate, writing and speaking are re-marked.

| Level | Overall (mean of 4) | Approx. correct of 35 (L/R) |
|---|---|---|
| C1 | 65–75 | 28–35 |
| B2 | 51–64 | 18–27 |
| B1 | 38–50 | 10–17 |
| Below B1 | 1–37 (no certificate) | 1–9 |

Secondary sites add **A2 20–37 / A1 0–19** (https://limetalk.uz/blog/how-multilevel-speaking-is-scored). **[unverified, not official]**

---

## Implementation notes

### Digital SAT
- **Model** an exam as 2 sections × 2 modules. Each module has its own timer: RW 32 min with 27 questions, Math 35 min with 22 questions.
- **Navigation:** free within a module, with mark-for-review. A module locks when it is submitted or its timer expires. Auto-advance at 0.
- **Break:** a 10-minute break screen between RW and Math. Show a timer alert at 5 minutes remaining.
- **Adaptive routing:** store an easy and a hard Module 2 per section. Route on the Module 1 correct count, using an app-defined threshold because the official one is unpublished. Suggested values: Math ≥ 15/22, RW ≥ 18/27 **[app choice]**.
- **Pretest items:** mark 2 items per module as unscored and do not show them as such to the student.
- **Question types:**
  - RW: `single` with 4 options and one 25–150-word passage per question.
  - Math: `single` with 4 options (about 75%) and an SPR `short` answer type with the College Board entry validator (5 or 6 characters, fractions and decimals, equivalence matching for listed forms).
- **Tools:** an embedded Desmos (graphing and scientific) and a reference sheet.
- **Domain tags** per question, so the domain distributions above can be enforced.
- **Scoring:** a per-section estimated scale 200–800 in 10-point steps that depends on the module path (hard path with a higher ceiling). Show it as "estimated". The total is the sum of the two sections.

### IELTS
- **Exam variant flag:** Academic or General Training. It changes Reading texts and the conversion table, and Writing Task 1.
- **Delivery flag:** paper or computer. Listening ends with 10 min transfer on paper or a 2-minute check on computer. Reading is 60 min with no extra time.
- **Listening:** 4 parts × 10 questions, audio played once, a single section timer of about 30 min. Word-limit validator for completion items; spelling must match an accepted-answers list; ignore case.
- **Reading:** 3 sections, 40 questions, one 60-minute timer. Types needed: single, multi, tfng, ynng, matching (headings, information, features, sentence endings), completion (`short`), diagram labelling.
- **Writing:** one 60-minute timer and 2 tasks.
  - Task 1 requires 150 words minimum; Task 2 requires 250. Show a word counter.
  - Rubric with 4 criteria per task, each 0–9. Combine as (T1 + 2·T2)/3, then round to the nearest half band **[app choice]**.
- **Speaking:** 3 parts.
  - Part 1: 4–5 min of Q&A.
  - Part 2: cue card, 60 s prep timer, then a talk timer of up to 120 s, plus 1–2 follow-ups.
  - Part 3: 4–5 min.
  - 4 criteria, each 0–9.
- **Score tables:** Listening, Academic Reading and GT Reading (raw/40 → band) as above, using GT band 7 = 35.
- **Overall:** `round_half(mean)` as defined above.

### Milliy sertifikat
- **Per-subject templates** from the table in 3.2. Use the task counts, number ranges, types and a single timer. Chemistry and biology have two blocks: 100 min for tasks 1–40 and 80 min for written tasks 41–43.
- **Types:**
  - Y-1 → `single` with 4 options.
  - Y-2 → `matching` (law: case-based `single`).
  - O with a/b → two `short` answers per task.
  - O-1 → `short`.
  - O-2 → `writing`:
    - Ona tili essay rubric: 12 × 0–2 = 24 points; under 100 words → 2; Cyrillic script → 0.
    - Chemistry: 25 + 25 + 25 points.
    - Biology: 30 + 35 + 10 points.
- **Scoring:** the real exam uses Rasch with 75 as the practical top, so no exact replica is possible. Use an app-defined estimate, such as weighted percent → 0–75 scaled. Optionally weight harder items more, or use the 2023 points (1.3 / 2.2 / 1.5 / 1.7) as weights. Label the result "taxminiy" (estimated).
- **Grade bands:** A+ ≥ 70, A 65–69.9, B+ 60–64.9, B 55–59.9, C+ 50–54.9, C 46–49.9, below 46 = no certificate.
- **Topic tags** per task number, following each specification's topic map, so mock variants follow the blueprint.
- **Foreign languages:** route to the Multilevel mock.

### CEFR Multilevel
- **Session structure:** a written session of Listening (45 min) → Reading (60 min) → Writing (60 min), followed by a separate Speaking session.
- **Listening:** 6 parts and 35 questions with the structure in 4.1. **Each audio plays twice.** A preview gap of about 15–30 s before each part. Types: single with 3 options, gap fill (`short`, one word and/or number), and matching with distractors.
- **Reading:** 5 parts and 35 questions with the structure in 4.2. Types: gap fill, matching (10 options / 2 extra; 8 headings / 2 extra), single with 4 options, tfng.
- **Writing:** one 60-minute timer with soft guidance of about 25 min for Part 1 and about 35 min for Part 2.
  - Three text areas with word counters: about 50 words, 120–150 words and 180–200 words.
  - Rubric scales 0–5, 0–5 and 0–6. Raw 0–16 converts to 0–75 through the official table.
- **Speaking:** 8 recorded answers driven by per-question timers. **Prep timers exist only for Q7 and Q8 (60 s each).**
  - Q1–3: 30 s each.
  - Q4: 45 s.
  - Q5–6: 30 s each.
  - Q7: 120 s for 3 questions shown together with one picture.
  - Q8: 120 s with a FOR/AGAINST table.
  - Q4–6 need two images; Q7 needs one image.
  - Rubric blocks are 5 / 5 / 5 / 6 points (21 raw). The 21 → 75 conversion is unverified, so use an app-defined monotone map that sends 21 to 75 and puts the level cut points at 38, 51 and 65 **[app choice]**.
- **Listening and Reading scores:** the real exam uses Rasch with no fixed table. Use the official approximate band anchors:
  - 28–35 correct → 65–75
  - 18–27 → 51–64
  - 10–17 → 38–50
  - 0–9 → 0–37

  Interpolate linearly within each band **[app choice]**.
- **Overall:** the mean of the 4 skill scores. Levels: C1 65–75, B2 51–64, B1 38–50, below B1 under 38.

---

## Summary of [unverified] and [conflict] items
1. **SAT:** the module-routing thresholds and the score ceilings on the easier path are not published. Raw-to-scaled conversion exists only as estimates.
2. **IELTS:**
   - Full raw-to-band tables beyond the official anchor points.
   - GT Reading band 7 is 35 officially, against 34–35 in older tables.
   - The formula that combines the two Writing tasks.
   - The Academic Reading per-section question split.
   - Which question types GT Reading includes (Y/N/NG and sentence endings).
3. **Milliy sertifikat:**
   - Options per closed item: 4 is confirmed for math, physics, geography, history and law only.
   - Matching format.
   - Points per task and maximum raw score, which are not published under Rasch.
   - The 75-point cap and grade thresholds, which come from news reports of official announcements rather than an official document read.
   - Whether the chemistry and biology blocks are separate sessions.
   - Essay criteria for Russian.
   - Calculator and periodic-table policy.
   - Delivery mode.
   - The scope of the "new-format written exam" for foreign languages.
4. **Multilevel:**
   - Listening timing (45 min plus 10 min vs. the 2 h 45 min total).
   - Speaking raw (21) → 75 conversion table.
   - Total speaking duration.
   - Writing scale: the 2025 new format (16 raw) vs. the 2023 scheme (36 raw).
   - A2/A1 sub-bands.
