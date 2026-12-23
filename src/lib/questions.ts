// The question under each gap in the results. Every built-in priority has its own, so it always
// fits. Anything people type themselves gets one that only relies on where they each ranked it.
// These have to read properly whichever of the two ranked it higher.

const OWN: Record<string, string> = {
  // The next 5 years
  'Living in the right area': 'Which areas would each of you be happy to live in, and what makes them right?',
  'A place of our own': 'What would having your own place let you do that you can’t do now?',
  'More time together': 'When do you get time together now, and what tends to get in the way?',
  'Living close to family': 'How often would you each like to see family, and how far away is too far?',
  'Having children': 'What do you each hope for here, and is there a time you have in mind?',
  'One big trip': 'Where would you each want to go, and how long would you be away?',
  'Keeping weekends free': 'What would you each do with a free weekend, and what fills them up now?',
  'Getting fit and well': 'What would you each like to be able to do, and what would help you get there?',
  'A proper savings buffer': 'How much would each of you need in the bank to feel comfortable?',
  'Paying off debt': 'Which debt would you each clear first, and how quickly?',
  'Freedom to change jobs': 'What would you each do for work if the pay didn’t matter for a year?',
  'Starting a business': 'What would the first year look like, and how much money could you both live with putting in?',
  // Buying a home
  'A short commute': 'How long a trip to work would each of you put up with, and how many days a week?',
  'Outdoor space': 'What would you each use it for, and would a balcony or a nearby park do?',
  'A spare room': 'Who or what would the room be for, and how often would it get used?',
  'Nothing to renovate': 'Which jobs would you each be happy to take on, and which would put you off a place?',
  'Natural light': 'Which rooms need good light, and would either of you turn down a darker home you otherwise liked?',
  'A quiet street': 'What kind of noise would bother each of you, and at what time of day?',
  'Good schools nearby': 'When would you need a school, and would you move again for one?',
  'Cafes and shops on foot': 'Which places would you each want to be able to walk to in an ordinary week?',
  'Room to have people over': 'How often would you have people over, and how many at a time?',
  'A comfortable mortgage': 'What monthly repayment would each of you be comfortable with?',
  'Money left over for life': 'What would you each want to keep spending on after the mortgage is paid each month?',
  // Starting a family
  'More space at home': 'What do you each need more space for, and how soon?',
  'Settling in one place': 'Where would you each like to settle, and for how long?',
  'Having family nearby to help': 'Who would you ask for help, and what would you want them to do?',
  'Sharing the load evenly': 'Which jobs would each of you do on a normal weekday?',
  'One of us at home early on': 'Who would stay home, for how long, and what would that mean for your income?',
  'Good childcare': 'What kind of childcare would each of you be happy with, and from what age?',
  'Time for just the two of us': 'What would you each want to keep doing as a couple, and who could look after the baby?',
  'Travelling first': 'Where would you each want to go first, and how long would you wait to do it?',
  'Keeping up with friends': 'Which friends do you each want to keep seeing often, and how would you make the time?',
  'Savings before we start': 'How much would each of you want saved, and how long would that take?',
  'Good health cover': 'What would you each want covered, and do you know what your current cover includes?',
  'Both keeping our careers': 'How much time off would each of you want to take, and what would you want to go back to?',
  'Flexible working hours': 'What hours would suit each of you, and have you asked your employers?',
  // Getting to retirement
  'Staying in our home': 'What would you each miss most if you moved, and what might make the house hard to stay in?',
  'Moving somewhere smaller': 'What could each of you happily get rid of, and what would you need to keep room for?',
  'Living by the coast': 'Which part of the coast do you each have in mind, and who would you be further away from?',
  'Time with grandchildren': 'How often would you each want to see them, and would you look after them regularly?',
  'Helping the kids financially': 'What would you each want to help with, and how much could you give without worrying?',
  'Travelling while we’re fit': 'Which trips would each of you want to do first, and what’s stopping you doing one now?',
  'Time for hobbies': 'Which hobbies would you each do more of, and which would you do together?',
  'Staying healthy': 'What does each of you do for your health now, and what would you like to change?',
  'Never worrying about money': 'What income would each of you need to stop worrying?',
  'Being debt free': 'What do you still owe, and would each of you rather pay it off sooner or save more?',
  'Stopping work early': 'What age do you each have in mind, and what would you do in the first year?',
  'Easing off gradually': 'How many days a week would each of you want to work, and from when?',
  'Work we enjoy, part time': 'What work would each of you do for enjoyment, and how much would you need to earn from it?',
  // The year ahead
  'Fixing up the house': 'Which room or job would each of you start with?',
  'Getting organised at home': 'What bothers each of you most at home, and which bit would you sort out first?',
  'A regular night for us': 'Which night would work for both of you, and what would you each like to do with it?',
  'Seeing family more': 'Who would you each like to see more of, and how often?',
  'Seeing friends more': 'Which friends would you each like to see more of, together or on your own?',
  'A proper holiday': 'What does a proper holiday look like to each of you, and when could you both take the time off?',
  'Learning something new': 'What would each of you like to learn, and when would you fit it in?',
  'More weekends with no plans': 'How many free weekends a month would suit each of you, and what would you say no to?',
  'Spending less': 'What would each of you cut back on first, and what would you want to keep?',
  'Building up savings': 'What are you each saving for, and how much could you put away each month?',
  'A new job': 'What would each of you want a new job to change?',
  'Working fewer hours': 'How many hours would each of you like to work, and what would you do with the extra time?',
  // A big move
  'Better weather': 'What weather would each of you like to live in, and what would you do more of there?',
  'More space for the money': 'What would you each do with the extra space, and how far out would you go for it?',
  'Walking to most things': 'What would each of you want within walking distance?',
  'Staying close to family': 'How often would you each want to visit family, and how long a trip is too long?',
  'A good place for kids': 'What would make a place good for kids, for each of you?',
  'Making new friends easily': 'How did each of you make the friends you have now, and how would you meet people there?',
  'An adventure': 'What would feel like an adventure to each of you, and how long would you want it to last?',
  'Nature on the doorstep': 'What would you each want nearby, such as a beach, bush or mountains, and how often would you go?',
  'A slower pace': 'What would each of you like to do less of, and could you change any of it where you live now?',
  'Lower cost of living': 'Which costs do you each most want to bring down, and what would you do with the money?',
  'Being able to move back': 'What would each of you want to keep in place in case you came back?',
  'Good work for both of us': 'What work could each of you find there, and what would you do if only one of you had a job?',
  'Saying yes to one job': 'What would the job mean for the person taking it, and what would the other person do?',
  // Planning a wedding
  'A venue we love': 'What does each of you picture when you think of the venue?',
  'Everyone we love there': 'Who has to be there for each of you, and how many people does that make?',
  'Keeping it small': 'What number feels small to each of you, and who would be hard to leave out?',
  'Keeping both families happy': 'What does each family expect, and which of those things are you both happy to do?',
  'Kids being welcome': 'Which kids would you each want there, and for the whole day or part of it?',
  'Great food and drink': 'What would each of you want to eat and drink, and would you choose a sit-down meal?',
  'A packed dance floor': 'Would you each choose a band, a DJ or a playlist, and what has to be on it?',
  'Good photos': 'Which photos would each of you want to have, and how long would you spend taking them?',
  'A long honeymoon': 'Where would you each want to go, and could it wait until later in the year?',
  'Personal vows': 'How does each of you feel about writing your own and reading them out?',
  'Sticking to a budget': 'What total would each of you be comfortable with, and who’s paying for what?',
  'No debt afterwards': 'What could you pay for from savings, and is there anything either of you would borrow for?',
  'A stress-free day': 'What are you each most worried about on the day, and who could look after it for you?',
  // Renovating our home
  'A better kitchen': 'What annoys each of you about the kitchen now?',
  'A new bathroom': 'What’s wrong with the bathroom now, and would fixing part of it be enough?',
  'More light': 'Which rooms feel too dark to each of you, and at what time of day?',
  'More storage': 'What do you each have nowhere to put, and could any of it go?',
  'A warmer home in winter': 'Which rooms are coldest, and what have you each done about it so far?',
  'An outdoor area': 'What would each of you use it for, and in which months?',
  'Adding resale value': 'When might you sell, and would you each choose anything differently if you weren’t going to?',
  'Space for the kids': 'What do the kids need space for now, and what will they need in five years?',
  'A room for guests': 'Who would stay, how often, and could the room do another job the rest of the time?',
  'Finishing it quickly': 'Is there a date either of you needs it done by, and what would you leave out to make it?',
  'Staying on budget': 'What’s the most each of you would spend, and what would you drop first if it ran over?',
  'Money left at the end': 'How much would each of you want left, and what would it be for?',
  'Somewhere to work': 'How often does each of you work from home, and does it need to be a separate room?',
  // The example
  'Paying off the car': 'How much is left on the car, and what would you each do with the money once it’s paid off?',
  'Living near the beach': 'How often would each of you go to the beach, and how close is close enough?',
  'Being closer to my sister': 'How often would you like to see her, and would more visits do as well as living closer?',
  'A dog': 'Who would walk it, and who would look after it when you’re away?',
}

const norm = (s: string) => s.trim().toLowerCase().replaceAll("'", '’')
const KNOWN = new Map(Object.entries(OWN).map(([text, q]) => [norm(text), q]))
export const ownQuestion = (text: string) => KNOWN.get(norm(text))

export const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`

type Side = { name: string; place: number }
// True of any priority: whoever put it lower always put something else ahead of it
const ANY = [
  (hi: Side, lo: Side) => `${hi.name}, what made you put this ${nth(hi.place)}? ${lo.name}, what did you put ahead of it, and why?`,
  (hi: Side, lo: Side) => `You ranked this ${lo.place - hi.place} places apart. What did each of you have in mind when you placed it?`,
  (hi: Side, lo: Side) => `${lo.name}, what do you think made ${hi.name} put this ${nth(hi.place)}? ${hi.name}, is that right?`,
]

export function gapQuestion(text: string, i: number, a: Side, b: Side): string {
  const [hi, lo] = a.place < b.place ? [a, b] : [b, a]
  return ownQuestion(text) ?? ANY[i % ANY.length](hi, lo)
}
