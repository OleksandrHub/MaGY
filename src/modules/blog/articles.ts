/**
 * Knowledge-base articles (Module 10: Blog & Guides).
 * Content is static Markdown stored in code — nothing lives in the database,
 * so the module works fully offline. Each article has a Ukrainian and an
 * English variant; the UI picks one based on the current app language.
 */

/** Language codes supported by articles (editor dropdown + localization).
 * Add a new code here (plus its `blog.editor.<code>` translation) to support
 * another language — the data model below is keyed by language code. */
export const BLOG_LANGUAGES = ['uk', 'en'] as const;

export type BlogLanguage = (typeof BLOG_LANGUAGES)[number];

export interface BlogArticle {
  id: string;
  /** Optional — admin-authored articles from Firestore have no slug. */
  slug?: string;
  tags: string[];
  /** ISO date, used only for display. */
  createdAt: string;
  /** Localized text keyed by language code (e.g. uk/en). */
  title: Record<string, string>;
  summary: Record<string, string>;
  contentMd: Record<string, string>;
  /** Author display name — only set on admin-authored (Firestore) articles. */
  authorName?: string;
}

export const ARTICLES: BlogArticle[] = [
  {
    id: 'time-blocking',
    slug: 'time-blocking',
    tags: ['Календар', 'Calendar'],
    createdAt: '2026-08-01',
    title: {
      uk: 'Time-Blocking: як планувати день за допомогою Календаря MaGY',
      en: 'Time-Blocking: planning your day with the MaGY Calendar',
    },
    summary: {
      uk: 'Розкладіть день на часові блоки, щоб кожна задача мала своє місце, а перемикання між справами перестало красти фокус.',
      en: 'Split your day into time blocks so every task has its place and context switching stops stealing your focus.',
    },
    contentMd: {
      uk: `# Time-Blocking у Календарі MaGY

Time-blocking — це метод, коли ви заздалегідь призначаєте кожній задачі **конкретний часовий проміжок** у календарі, а не просто тримаєте список справ.

## Як це працює в MaGY

1. **Створіть задачу** з орієнтовною тривалістю (наприклад, 60 хвилин).
2. У **Календарі** перейдіть у режим *День* або *Тиждень* — задача з часом з'явиться як кольоровий блок.
3. **Перетягніть блок** на потрібний час: 9:00–10:00 для глибокої роботи, 13:00 для зустрічей.
4. Виконана робота підсвічується в календарі — наприкінці тижня ви бачите, скільки часу реально вкладено.

## Правила гарного time-blocking

- **Блокуйте спершу важливе**: глибока робота — у ваші найпродуктивніші години.
- **Залишайте буфер** 15–30 хвилин між блоками на перемикання.
- **Не заповнюйте день на 100%** — залиште час на несподіване.
- **Будьте реалістичні**: якщо задача зазвичай займає 90 хвилин, не ставте 45.`,
      en: `# Time-Blocking in the MaGY Calendar

Time-blocking is a method where you assign every task a **specific time slot** in the calendar in advance, instead of keeping a plain to-do list.

## How it works in MaGY

1. **Create a task** with an estimated duration (e.g. 60 minutes).
2. In the **Calendar**, switch to *Day* or *Week* view — a task with a time appears as a colored block.
3. **Drag the block** to the time you want: 9:00–10:00 for deep work, 13:00 for meetings.
4. Completed work is highlighted in the calendar — at the end of the week you can see how much time you actually invested.

## Rules for good time-blocking

- **Block important things first**: deep work goes into your most productive hours.
- **Leave a 15–30 minute buffer** between blocks for context switching.
- **Never fill the day 100%** — leave room for the unexpected.
- **Be realistic**: if a task usually takes 90 minutes, do not schedule 45.`,
    },
  },
  {
    id: 'rule-15-minutes',
    slug: 'rule-15-minutes',
    tags: ['Задачі', 'Tasks'],
    createdAt: '2026-08-05',
    title: {
      uk: 'Правило 15 хвилин: як розбити застряглу задачу',
      en: 'The 15-minute rule: how to break down a stuck task',
    },
    summary: {
      uk: 'Якщо задача відкладається вже кілька разів — розбийте її на дрібні кроки, які можна зробити за 15 хвилин.',
      en: 'If a task keeps getting postponed, split it into small steps you can finish in 15 minutes.',
    },
    contentMd: {
      uk: `# Правило 15 хвилин

Коли задача кілька разів переноситься, проблема зазвичай не в ліні, а в **розмірі**. Велика задача виглядає страшною — мозок відкладає її.

## Як це працює

1. **Помітили застряглу задачу** — MaGY підкаже про це після кількох переносів.
2. **Розбийте її на підзадачі**, кожна з яких займає не більше 15 хвилин.
3. Замість *"Написати курсову"* з'являється:
   - \`Обрати тему та план\`
   - \`Знайти 3 джерела\`
   - \`Написати вступ\`
4. **Виконуйте по одному кроку** — галочка в підзадачі дає дофамін і рух.

## Чому це працює

- **Маленький крок не лякає** — його легко почати.
- **Прогрес видно**: 3 із 5 кроків зроблено — це 60%.
- **Моментум з'являється** після першого виконаного пункту.

> Спробуйте самі: візьміть задачу, яку відкладаєте найдовше, і розпишіть 3 кроки по 15 хвилин.`,
      en: `# The 15-minute rule

When a task gets postponed several times, the problem is usually not laziness — it is **size**. A big task looks scary, so the brain keeps avoiding it.

## How it works

1. **Notice a stuck task** — MaGY will suggest decomposition after a few postponements.
2. **Break it into subtasks**, each taking no more than 15 minutes.
3. Instead of *"Write the thesis"* you get:
   - \`Pick a topic and outline\`
   - \`Find 3 sources\`
   - \`Write the introduction\`
4. **Complete one step at a time** — ticking off a subtask gives you dopamine and momentum.

## Why it works

- **A small step is not scary** — easy to start.
- **Progress is visible**: 3 of 5 steps done means 60%.
- **Momentum builds** after the first completed item.

> Try it yourself: take the task you postpone the most and write down 3 steps of 15 minutes each.`,
    },
  },
  {
    id: 'hot-cold-money',
    slug: 'hot-cold-money',
    tags: ['Гроші', 'Budget'],
    createdAt: '2026-08-10',
    title: {
      uk: 'Гарячі та холодні гроші: чому важливо їх розділяти',
      en: 'Hot and cold money: why separating them matters',
    },
    summary: {
      uk: 'Гарячі гроші — для життя сьогодні, холодні — для заощаджень. Навчіться розрізняти їх у модулі Бюджет.',
      en: 'Hot money is for living today, cold money is for savings. Learn to tell them apart in the Budget module.',
    },
    contentMd: {
      uk: `# Гарячі та холодні гроші

У модулі **Бюджет** кожен гаманець має позначку — гарячий чи холодний. Це не просто ярлик, це спосіб мислення.

## 🔥 Гарячі гроші (Liquid)

- Готівка в кишені, залишок на повсякденній картці.
- **Доступні миттєво** — це ваш бюджет на тиждень.
- МаGY показує їх у віджеті *"Доступно на сьогодні"*.

## ❄️ Холодні гроші (Illiquid)

- Депозити, валютні заощадження, інвестиції, крипта.
- Потребують часу на виведення або конвертацію.
- Враховуються в загальному капіталі, але **не в щоденному бюджеті**.

## Чому це важливо

1. **Ви не випадково витратите заощадження** — вони просто не у "гарячому" бюджеті.
2. **Бачите реальну картину**: капітал великий, але на цей тиждень доступно лише стільки-то.
3. **Податковий резерв не зникне**: накопичена сума податку автоматично віднімається з гарячих грошей.`,
      en: `# Hot and cold money

In the **Budget** module every wallet has a flag — hot or cold. This is not just a label, it is a way of thinking.

## 🔥 Hot money (Liquid)

- Cash in your pocket, balance on your everyday card.
- **Available instantly** — this is your weekly budget.
- MaGY shows it in the *"Available today"* widget.

## ❄️ Cold money (Illiquid)

- Deposits, currency savings, investments, crypto.
- Takes time to withdraw or convert.
- Counts toward total capital, but **not toward the daily budget**.

## Why it matters

1. **You will not accidentally spend your savings** — they are simply not in the "hot" budget.
2. **You see the real picture**: capital is large, but only this much is available this week.
3. **Your tax reserve is protected**: the accumulated tax amount is automatically deducted from hot money.`,
    },
  },
  {
    id: 'pomodoro-setup',
    slug: 'pomodoro-setup',
    tags: ['Помодоро', 'Focus'],
    createdAt: '2026-08-12',
    title: {
      uk: 'Як налаштувати Помодоро під свій ритм роботи',
      en: 'How to tune Pomodoro to your own work rhythm',
    },
    summary: {
      uk: '25/5 — лише стартова точка. Ось як підібрати довжину фокусу, перерв і кількість сесій саме для вас.',
      en: '25/5 is just a starting point. Here is how to pick the focus length, breaks and session count that fit you.',
    },
    contentMd: {
      uk: `# Налаштування Помодоро

Класичний цикл — **25 хвилин фокусу / 5 хвилин перерви / 15 хвилин довга перерва** після 4 сесій. Але ритм у кожного свій.

## Як підібрати свої значення

1. **Фокус (15–50 хв):**
   - Починайте з 25 хв і **експериментуйте**.
   - Якщо постійно перериваєтеся — зменште до 15–20.
   - Якщо входите в потік і не чуєте таймер — збільште до 40–50.

2. **Коротка перерва (3–10 хв):**
   - 5 хвилин — стандарт.
   - Після інтенсивної розумової роботи візьміть 8–10.
   - **Встаньте, потягніться, подивіться вдалину** — не в телефон.

3. **Довга перерва (10–30 хв):**
   - Раз на **3–5 сесій** (налаштовується в модулі).
   - Ідеальна для обіду або прогулянки.

## Прив'язуйте до задач

Перед стартом оберіть задачу зі списку *Сьогодні* — завершені сесії записуються в її час і потрапляють в **Аналітику**. Так ви бачите, скільки реального фокусу пішло на кожну справу.`,
      en: `# Tuning your Pomodoro

The classic cycle is **25 minutes of focus / 5 minutes break / 15 minutes long break** after 4 sessions. But everyone has their own rhythm.

## How to pick your values

1. **Focus (15–50 min):**
   - Start with 25 minutes and **experiment**.
   - If you constantly get interrupted, lower it to 15–20.
   - If you enter flow and never hear the timer, raise it to 40–50.

2. **Short break (3–10 min):**
   - 5 minutes is the standard.
   - After intense mental work take 8–10.
   - **Stand up, stretch, look into the distance** — not at your phone.

3. **Long break (10–30 min):**
   - Every **3–5 sessions** (configurable in the module).
   - Perfect for lunch or a walk.

## Link it to tasks

Pick a task from your *Today* list before starting — completed sessions are recorded into its time and flow into **Analytics**. This way you see how much real focus went into each task.`,
    },
  },
];
