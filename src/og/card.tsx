import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

// The picture shown when a page is shared: its title over the two bars, with the two of them on top
export const ogSize = { width: 1200, height: 630 }

export async function ogCard(title: string, overlap = 0.62) {
  const [display, pair] = await Promise.all([readFile(join(process.cwd(), 'public/fonts/Display-Bold.ttf')), readFile(join(process.cwd(), 'src/og/pair.png'))])
  const bar = 560
  const left = 40 + (overlap * bar) / 2
  const top = 480
  const block = (x: number, w: number, background: string) => <div style={{ position: 'absolute', left: x, top, width: w, height: 190, borderRadius: 44, background }} />
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: 'flex', background: '#f8faf6', color: '#13271d', fontFamily: 'Display', position: 'relative' }}>
        <div style={{ position: 'absolute', left: 64, top: 56, width: 1072, display: 'flex', fontSize: title.length > 42 ? 72 : 92, lineHeight: 1.02, letterSpacing: -3.5, whiteSpace: 'pre-wrap' }}>{title}</div>
        {block(left, bar, '#ffd23f')}
        {block(left + (1 - overlap) * bar, bar, '#7cc4f8')}
        {block(left + (1 - overlap) * bar, overlap * bar, '#62bd68')}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${pair.toString('base64')}`} alt="" width={400} height={240} style={{ position: 'absolute', left: 400, top: 252 }} />
        <div style={{ position: 'absolute', left: 0, width: 1200, top: 526, display: 'flex', justifyContent: 'center', fontSize: 50, letterSpacing: -1.5 }}>Two Lists</div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: 'Display', data: display, weight: 700, style: 'normal' }] },
  )
}
