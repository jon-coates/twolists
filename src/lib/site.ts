// The name and address live here only, so changing either is a one-line job
export const SITE = {
  name: 'Two Lists',
  tagline: 'Rank what matters. See where you meet.',
  description:
    'Two Lists is a free tool for couples. You each put the same priorities in order, on your own, then see where you agree and what to talk about.',
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://twolists.app')
  ).replace(/\/$/, ''),
}

export const HOST = new URL(SITE.url).host
