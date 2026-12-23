// What the two of them are planning for, on its own so it reads right however it was worded
export function Goal({ goal }: { goal: string }) {
  if (!goal) return null
  return (
    <p className="mb-8 mt-2 inline-flex flex-wrap items-baseline gap-x-2 rounded-2xl bg-well px-4 py-2.5">
      <span className="text-soft">Planning for</span>
      <span className="font-semibold">{goal}</span>
    </p>
  )
}
