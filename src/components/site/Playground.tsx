'use client'

import { useState } from 'react'
import { scoreOf } from '@/lib/compare'
import { SAM, YOU } from '@/lib/sample'
import type { Character } from '@/lib/character'
import DragList from '../chart/DragList'
import Meeting from '../chart/Meeting'
import TwoLists from '../chart/TwoLists'

const ENTRIES = [
  { id: 'time', text: 'More time together' },
  { id: 'savings', text: 'A savings buffer' },
  { id: 'trip', text: 'One big trip' },
  { id: 'home', text: 'A place by the beach' },
  { id: 'work', text: 'Starting a business' },
]
const SAMS = ['time', 'work', 'savings', 'home', 'trip']
const FACES: [Character, Character] = [YOU, SAM]
const NAMES: [string, string] = ['You', 'Sam']

// The whole idea in five rows: put yours in order and watch the bars, the ribbons and the two of
// you respond
export default function Playground() {
  const [order, setOrder] = useState(['time', 'trip', 'savings', 'home', 'work'])
  const [held, setHeld] = useState<string | null>(null)
  const score = scoreOf(order, SAMS)
  const row = 'h-14'
  return (
    <div>
      <Meeting score={score} names={NAMES} characters={FACES} lifting={held !== null} />
      <div className="mt-8 md:mt-10">
        <TwoLists
          entries={ENTRIES}
          orders={[order, SAMS]}
          names={['Yours. Drag to reorder.', 'Sam’s']}
          row={row}
          held={held}
          left={<DragList entries={ENTRIES} order={order} onOrder={setOrder} onHold={(on, id) => setHeld(on ? id : null)} person={0} row={row} compact />}
        />
      </div>
    </div>
  )
}
