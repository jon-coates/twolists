// The things couples plan for. Each has its own page at /for/<slug>, and its priorities are the
// ideas shown in the tool when that goal is picked, so those never need the AI.

import { CATEGORIES, type Category } from './plan'

export type Idea = { text: string; cat: number }

export type Occasion = {
  slug: string
  goal: string // the goal as it's written into the plan
  short: string // for lists of links
  title: string
  description: string
  intro: string
  ideas: Idea[]
  talk: { question: string; why: string }[]
  // A made-up couple's orders of the first six ideas, for the page's picture
  sample: { names: [string, string]; a: number[]; b: number[] }
}

const ideas = (groups: Partial<Record<Category, string[]>>, order: string[]): Idea[] => {
  const all = Object.entries(groups).flatMap(([cat, texts]) => texts.map((text) => ({ text, cat: CATEGORIES.indexOf(cat as Category) })))
  return [...all].sort((x, y) => rank(order, x.text) - rank(order, y.text))
}
const rank = (order: string[], text: string) => (order.includes(text) ? order.indexOf(text) : order.length)

export const OCCASIONS: Occasion[] = [
  {
    slug: 'the-next-five-years',
    goal: 'The next 5 years',
    short: 'The next five years',
    title: 'Plan the next five years together',
    description: 'Rank what you each want from the next five years, on your own, then compare. Free, with no sign-up.',
    intro:
      'Five years is long enough to move house, change careers or have a child, and probably not all three at once. Ranking the options shows which one each of you would do first.',
    ideas: ideas(
      {
        Home: ['Living in the right area', 'A place of our own'],
        Family: ['More time together', 'Living close to family', 'Having children'],
        Lifestyle: ['One big trip', 'Keeping weekends free', 'Getting fit and well'],
        Security: ['A proper savings buffer', 'Paying off debt'],
        Career: ['Freedom to change jobs', 'Starting a business'],
      },
      ['More time together', 'A proper savings buffer', 'One big trip', 'Freedom to change jobs', 'Living in the right area', 'Living close to family'],
    ),
    talk: [
      { question: 'Which of these has to happen first for the others to work?', why: 'A new job might have to come before a home loan, for example.' },
      { question: 'What would you give up this year to get your number one?', why: 'It could be money, weekends or something else on your list.' },
      { question: 'Is anything on the list there because you think you should want it?', why: 'If so, try moving it down and see if either of you minds.' },
    ],
    sample: { names: ['Priya', 'Tom'], a: [0, 1, 4, 5, 2, 3], b: [0, 3, 1, 2, 4, 5] },
  },
  {
    slug: 'buying-a-home',
    goal: 'Buying a home',
    short: 'Buying a home',
    title: 'Agree on what matters before you buy a home',
    description: 'Rank location, space, budget and the rest on your own, then see where the two of you agree before the next inspection.',
    intro:
      'Most homes you can afford will be missing something. If you each know which things the other would trade away, you can rule places in or out without having the whole argument in someone else’s kitchen.',
    ideas: ideas(
      {
        Home: ['A short commute', 'Outdoor space', 'A spare room', 'Nothing to renovate', 'Natural light', 'A quiet street'],
        Family: ['Good schools nearby', 'Living close to family'],
        Lifestyle: ['Cafes and shops on foot', 'Room to have people over'],
        Security: ['A comfortable mortgage', 'Money left over for life'],
      },
      ['A comfortable mortgage', 'A short commute', 'Outdoor space', 'Good schools nearby', 'A spare room', 'Nothing to renovate'],
    ),
    talk: [
      { question: 'What’s the most you’d each be happy paying every month?', why: 'A bank may offer to lend you more than you’d want to repay.' },
      { question: 'Which would you take: the right house in the wrong area, or the other way round?', why: 'You can change most things about a house apart from where it is.' },
      { question: 'How long do you each picture living there?', why: 'If it’s only a few years, you may not need as many bedrooms.' },
    ],
    sample: { names: ['Alex', 'Mina'], a: [0, 2, 1, 4, 5, 3], b: [0, 3, 1, 4, 2, 5] },
  },
  {
    slug: 'starting-a-family',
    goal: 'Starting a family',
    short: 'Starting a family',
    title: 'Talk through starting a family',
    description: 'Rank what matters to each of you about starting a family, on your own, then see what to talk about first.',
    intro:
      'You might agree on the big question and still picture very different years after it: who’s at home, who’s nearby to help and how much of your current life carries on. This gets those pictures out where you can compare them.',
    ideas: ideas(
      {
        Home: ['More space at home', 'Settling in one place'],
        Family: ['Having family nearby to help', 'Sharing the load evenly', 'One of us at home early on', 'Good childcare'],
        Lifestyle: ['Time for just the two of us', 'Travelling first', 'Keeping up with friends'],
        Security: ['Savings before we start', 'Good health cover'],
        Career: ['Both keeping our careers', 'Flexible working hours'],
      },
      ['Sharing the load evenly', 'Savings before we start', 'Having family nearby to help', 'Both keeping our careers', 'Time for just the two of us', 'More space at home'],
    ),
    talk: [
      { question: 'What did your own parents do that you’d like to repeat, or avoid?', why: 'You may not know much about how things worked in each other’s homes growing up.' },
      { question: 'What does sharing the load look like on an ordinary Tuesday?', why: 'You might both say “evenly” and mean different things.' },
      { question: 'What would you want to have done before you start?', why: 'It might be a trip, a course or a few more months of saving.' },
    ],
    sample: { names: ['Grace', 'Eli'], a: [0, 2, 3, 1, 4, 5], b: [0, 1, 5, 4, 2, 3] },
  },
  {
    slug: 'getting-to-retirement',
    goal: 'Getting to retirement',
    short: 'Getting to retirement',
    title: 'Compare what you each want from retirement',
    description: 'Rank when, where and how you’d each like to retire, on your own, then see where your pictures of it match.',
    intro:
      'You can spend decades saving for the same retirement and be picturing two different ones. Ranking what matters shows whether one of you is thinking of a caravan and the other a garden.',
    ideas: ideas(
      {
        Home: ['Staying in our home', 'Moving somewhere smaller', 'Living by the coast'],
        Family: ['Time with grandchildren', 'Helping the kids financially'],
        Lifestyle: ['Travelling while we’re fit', 'Time for hobbies', 'Staying healthy'],
        Security: ['Never worrying about money', 'Being debt free', 'Stopping work early'],
        Career: ['Easing off gradually', 'Work we enjoy, part time'],
      },
      ['Never worrying about money', 'Travelling while we’re fit', 'Stopping work early', 'Staying in our home', 'Time with grandchildren', 'Time for hobbies'],
    ),
    talk: [
      { question: 'Would you both stop work at the same time?', why: 'If not, one of you could be home alone on weekdays for a few years.' },
      { question: 'What would a normal week look like?', why: 'Talk about who you’d see, what you’d do and how much of it you’d do together.' },
      { question: 'How much money would be enough?', why: 'Try working out what you’d each want to live on for a year, then compare.' },
    ],
    sample: { names: ['Helen', 'Raj'], a: [0, 1, 4, 3, 5, 2], b: [2, 0, 1, 5, 3, 4] },
  },
  {
    slug: 'the-year-ahead',
    goal: 'The year ahead',
    short: 'The year ahead',
    title: 'Set your priorities for the year ahead',
    description: 'Rank what you each want from this year, on your own, then agree on the few things you’ll both put first.',
    intro:
      'A year fits two or three big things alongside work and everything else. If you each choose yours separately, you can see which ones you’d both pick and settle the rest before the calendar fills up.',
    ideas: ideas(
      {
        Home: ['Fixing up the house', 'Getting organised at home'],
        Family: ['A regular night for us', 'Seeing family more', 'Seeing friends more'],
        Lifestyle: ['A proper holiday', 'Getting fit and well', 'Learning something new', 'More weekends with no plans'],
        Security: ['Spending less', 'Building up savings'],
        Career: ['A new job', 'Working fewer hours'],
      },
      ['A regular night for us', 'Building up savings', 'A proper holiday', 'Getting fit and well', 'Fixing up the house', 'A new job'],
    ),
    talk: [
      { question: 'If only one thing on the list happened, which would make it a good year?', why: 'If it isn’t the one you ranked first, you may want to change your order.' },
      { question: 'What didn’t you get to last year?', why: 'If it still matters to you, put a date in the calendar for it now.' },
      { question: 'What could you both say no to this year?', why: 'It might be a regular commitment, a project or a trip you’re only half keen on.' },
    ],
    sample: { names: ['Noah', 'Isla'], a: [0, 2, 3, 1, 5, 4], b: [0, 1, 2, 4, 3, 5] },
  },
  {
    slug: 'a-big-move',
    goal: 'A big move',
    short: 'A big move',
    title: 'Decide on a big move together',
    description: 'Moving city or country? Rank what matters to each of you, on your own, then see whether the move suits you both.',
    intro:
      'When you move for one person’s job or one person’s family, the other can end up agreeing without saying what they’d miss. Ranking separately gives you both a place to put it.',
    ideas: ideas(
      {
        Home: ['Better weather', 'More space for the money', 'Walking to most things'],
        Family: ['Staying close to family', 'A good place for kids', 'Making new friends easily'],
        Lifestyle: ['An adventure', 'Nature on the doorstep', 'A slower pace'],
        Security: ['Lower cost of living', 'Being able to move back'],
        Career: ['Good work for both of us', 'Saying yes to one job'],
      },
      ['Good work for both of us', 'Staying close to family', 'An adventure', 'Lower cost of living', 'Better weather', 'Making new friends easily'],
    ),
    talk: [
      { question: 'What would you each miss most?', why: 'You can plan for some of it, like booking regular trips home.' },
      { question: 'How long would you give it before deciding it isn’t working?', why: 'Pick a date to check in with each other, and agree what you’d do if one of you isn’t happy.' },
      { question: 'Who is this move for?', why: 'If it’s mostly for one of you, talk about what the other would want from it.' },
    ],
    sample: { names: ['Jess', 'Omar'], a: [2, 0, 4, 5, 3, 1], b: [0, 1, 3, 2, 4, 5] },
  },
  {
    slug: 'planning-a-wedding',
    goal: 'Planning a wedding',
    short: 'Planning a wedding',
    title: 'Agree on what matters most for your wedding',
    description: 'Rank the food, the guest list, the budget and the rest on your own, then see where to spend and what to skip.',
    intro:
      'Every supplier will tell you their part is the important one. Rank the parts yourselves first, then spend on what’s near the top of both lists and go easy on the rest.',
    ideas: ideas(
      {
        Home: ['A venue we love'],
        Family: ['Everyone we love there', 'Keeping it small', 'Keeping both families happy', 'Kids being welcome'],
        Lifestyle: ['Great food and drink', 'A packed dance floor', 'Good photos', 'A long honeymoon', 'Personal vows'],
        Security: ['Sticking to a budget', 'No debt afterwards'],
        Other: ['A stress-free day'],
      },
      ['Everyone we love there', 'Sticking to a budget', 'Great food and drink', 'A venue we love', 'A packed dance floor', 'Good photos'],
    ),
    talk: [
      { question: 'Which part will you still care about in ten years?', why: 'You could spend more of the budget there and less on the rest.' },
      { question: 'Whose expectations are you planning around?', why: 'Your parents may care about things that neither of you ranked highly.' },
      { question: 'What could go wrong on the day without bothering you?', why: 'You can spend less time and money on those things.' },
    ],
    sample: { names: ['Sofia', 'Ben'], a: [0, 3, 5, 2, 4, 1], b: [0, 2, 1, 4, 3, 5] },
  },
  {
    slug: 'renovating',
    goal: 'Renovating our home',
    short: 'Renovating',
    title: 'Agree on what comes first before you renovate',
    description: 'Rank the rooms, the budget and how long you’ll live with dust, on your own, then see where you agree before you get quotes.',
    intro:
      'Quotes come in higher than you hoped and something has to go. It’s easier to choose what when you already know how each of you ranked the kitchen, the bathroom and having money left at the end.',
    ideas: ideas(
      {
        Home: ['A better kitchen', 'A new bathroom', 'More light', 'More storage', 'A warmer home in winter', 'An outdoor area', 'Adding resale value'],
        Family: ['Space for the kids'],
        Lifestyle: ['A room for guests', 'Finishing it quickly'],
        Security: ['Staying on budget', 'Money left at the end'],
        Career: ['Somewhere to work'],
      },
      ['A better kitchen', 'Staying on budget', 'More light', 'More storage', 'Finishing it quickly', 'An outdoor area'],
    ),
    talk: [
      { question: 'Are you doing this to live in or to sell?', why: 'If you plan to sell soon, think about what a buyer would want as well.' },
      { question: 'How long could you each live in a building site?', why: 'Your answers will help you choose between doing it all at once and doing one room at a time.' },
      { question: 'What gets cut if it runs over?', why: 'Decide now, before anything has been ordered.' },
    ],
    sample: { names: ['Kim', 'Dan'], a: [0, 2, 3, 1, 5, 4], b: [1, 0, 2, 4, 3, 5] },
  },
]

// For any other goal, until (or unless) tailored ideas arrive
export const GENERAL_IDEAS = OCCASIONS[0].ideas

const norm = (s: string) => s.trim().toLowerCase()
export const occasionFor = (goal: string) => OCCASIONS.find((o) => norm(o.goal) === norm(goal))

// Built-in priorities already know their area, so they're never sent to the AI
const KNOWN = new Map(OCCASIONS.flatMap((o) => o.ideas.map((i) => [norm(i.text), i.cat] as const)))
export const knownCategory = (text: string) => KNOWN.get(norm(text))
