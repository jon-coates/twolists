# Two Lists

A free tool for couples. You each put the same priorities in order, on your own, then see where you agree and what to talk about. It used to be Align, at joncoates.com.au/align.

## How it works

1. The first person says what they're planning for, makes a character, adds a few priorities and sends a link.
2. The second person makes a character, adds what's missing, ranks the list and sends a link back.
3. The first person ranks it too, and the results show: a score, what they share, their gaps, and a place to write down a decision.

There's no database. The whole plan is compressed into the part of the link after the `#`, which browsers don't send to the server. Links made by Align still open.

## Running it

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run typecheck` | Types |
| `npm test` | Unit tests: links, scoring, characters, occasions |
| `npm run build && npm run test:e2e` | Browser tests against the real build, on desktop and phone sizes |

## Settings

All optional. See `.env.example`.

- `OPENROUTER_API_KEY` turns on the AI features. Set a budget on the key: the rate limit in `src/lib/ai.ts` is only a light brake.
- `NEXT_PUBLIC_SITE_URL` is the address used in share images and the sitemap.

The name, tagline and address are in `src/lib/site.ts`.

## Where things are

| Path | What's there |
|---|---|
| `src/lib/plan.ts` | What a plan is, and how it goes in and out of a link |
| `src/lib/compare.ts` | The score, gaps, shared top three and areas of life. No AI. |
| `src/lib/occasions.ts` | The eight `/for/…` pages: ideas, questions and sample couples |
| `src/components/character/` | The 3D characters |
| `src/components/scenes/` | Characters in pairs, acting out a step |
| `src/components/plan/` | Each person's turn |
| `src/components/results/` | The results page |
| `src/app/api/` | The AI routes |

## The characters

Each person is a simple figure dressed in their own colour. They're built in code with three.js, so there are no model files. One renderer draws every scene on a page.

- `figure.ts` builds a person from the choices in `src/lib/character.ts`.
- `shape.ts` has the body shapes. Faces, hair and hats ask it where the surface is, so everything fits every shape.
- `paint.ts` has the flat colour, its one edge of shade and the patterns on clothes, which are all one shader.
- `poses.ts` holds the moods (ongoing: thinking, carrying, hiding their eyes) and the acts (one-off: a wave, a clap, a high five). To add one, say where the hands and face go.
- `props.ts` has the things they hold and what floats around them.
- `Cast.tsx` puts them on a page. A ref gives you `play`, `toss`, `burst` and `emit`.

If a device can't keep up, they're drawn with fewer pixels, then less often. With reduced motion turned on, they hold a pose. Without WebGL, the space stays empty and everything else works.

## The AI

Everything works without it. When it's on, it goes through OpenRouter:

| Route | What it does | What's sent |
|---|---|---|
| `/api/ideas` | Priorities and a prop for a goal someone typed | The goal |
| `/api/character` | Turns a description into a character | The description |
| `/api/extract` | Turns free writing into a list to check | The writing and the current list |
| `/api/categorise` | Sorts priorities into areas of life, with Jev | The priorities they wrote |
| `/api/talk` | Questions, middle ground and a draft decision | The goal, shared priorities and gaps with places, no names |

Writing uses DeepSeek V4.1 Flash and falls back to Claude Haiku 5.5. Requests are limited to providers that don't keep or train on what they're sent, which rules out most free models. If you change what's sent, update `src/app/privacy/page.tsx`.
