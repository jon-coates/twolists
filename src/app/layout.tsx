import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { SITE } from '@/lib/site'
import './globals.css'

const display = localFont({ src: '../fonts/wix-madefor-display-latin-wght-normal.woff2', variable: '--font-madefor-display', weight: '400 800' })
const text = localFont({ src: '../fonts/wix-madefor-text-latin-wght-normal.woff2', variable: '--font-madefor-text', weight: '400 800' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}: rank your priorities as a couple`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { type: 'website', siteName: SITE.name, locale: 'en_AU' },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8faf6' },
    { media: '(prefers-color-scheme: dark)', color: '#101a15' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  )
}
