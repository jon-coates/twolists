import type { NextConfig } from 'next'

const dev = process.env.NODE_ENV === 'development'

// connect-src 'self' is the one that backs up the privacy page: nothing on a page can send
// what people write to any other site.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
        ],
      },
    ]
  },
  // Where the tool lived when it was called Align. Browsers carry the #fragment across a
  // redirect, so links people already have still open.
  async redirects() {
    return [{ source: '/align', destination: '/plan', permanent: true }]
  },
}

export default config
