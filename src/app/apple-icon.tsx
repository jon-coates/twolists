import { ImageResponse } from 'next/og'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

const ROWS = [
  [24, 82, 62, 94, 34],
  [24, 64, 72, 84, 16],
  [24, 108, 46, 110, 86],
]

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: 180, height: 180, display: 'flex', background: '#f8faf6', position: 'relative' }}>
        {ROWS.flatMap(([a, aw, b, bw, both], i) => {
          const bar = (left: number, width: number, background: string, k: string) => (
            <div key={k + i} style={{ position: 'absolute', top: 34 + i * 40, left, width, height: 30, borderRadius: Math.min(15, width / 2), background }} />
          )
          return [bar(a, aw, '#ffd23f', 'a'), bar(b, bw, '#7cc4f8', 'b'), bar(b, both, '#62bd68', 'c')]
        })}
      </div>
    ),
    size,
  )
}
