import type { Entry, Goals, MacroRecommendations } from '../types'

type MacroKey = 'protein' | 'carbs' | 'fat'
type Status = 'met' | 'over' | ''

const MACROS: { key: MacroKey; label: string; minimum?: boolean }[] = [
  // Protein's goal is a minimum, so reaching or passing it is good, not "over".
  { key: 'protein', label: 'Protein', minimum: true },
  { key: 'carbs', label: 'Carbohydrate' },
  { key: 'fat', label: 'Fat' },
]

function round(n: number) {
  return Math.round(n * 10) / 10
}

/** 'met' (minimum reached), 'over' (limit passed), or '' (still in progress). */
function statusOf(value: number, goal: number, minimum: boolean): Status {
  if (goal <= 0) return ''
  if (minimum) return value >= goal ? 'met' : ''
  return value > goal ? 'over' : ''
}

function Bar({ value, goal, status }: { value: number; goal: number; status: Status }) {
  const pct = goal > 0 ? Math.min(100, (value / goal) * 100) : 0
  return (
    <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={round(value)}>
      <div className={`bar-fill ${status}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

function recommendedText(key: MacroKey, recommended: MacroRecommendations) {
  if (key === 'protein') return `Recommended: at least ${recommended.protein} g`
  const r = recommended[key]
  return `Recommended: ${r.min}–${r.max} g`
}

interface Props {
  entries: Entry[]
  goals: Goals
  /** From the user's profile, if they've filled it in. */
  recommended?: MacroRecommendations
}

export default function DailySummary({ entries, goals, recommended }: Props) {
  const totals = entries.reduce(
    (t, e) => ({
      calories: t.calories + e.calories,
      protein: t.protein + e.protein,
      carbs: t.carbs + e.carbs,
      fat: t.fat + e.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  )
  const remaining = goals.calories - totals.calories
  const calStatus = statusOf(totals.calories, goals.calories, false)

  return (
    <div className="summary">
      <div className="facts-cal">
        <div>
          <div className="facts-cal-label">Calories</div>
          <div className="muted small">of {goals.calories.toLocaleString()} goal</div>
        </div>
        <div className="facts-cal-num">{totals.calories.toLocaleString()}</div>
      </div>
      <Bar value={totals.calories} goal={goals.calories} status={calStatus} />
      <p className={`facts-left ${calStatus}`}>
        {remaining >= 0 ? `${remaining.toLocaleString()} kcal left` : `${(-remaining).toLocaleString()} kcal over`}
      </p>

      <div className="rule-medium" />
      <div className="facts-dv">% of goal</div>

      {MACROS.map(({ key, label, minimum }) => {
        const status = statusOf(totals[key], goals[key], Boolean(minimum))
        const pct = goals[key] > 0 ? Math.round((totals[key] / goals[key]) * 100) : 0
        return (
          <div key={key} className="facts-row">
            <div className="facts-row-head">
              <span>
                <strong>{label}</strong> {round(totals[key])} g <span className="muted">/ {round(goals[key])} g</span>
              </span>
              <strong className={`facts-pct ${status}`}>
                {status === 'met' && <span aria-hidden="true">✓ </span>}
                {pct}%
              </strong>
            </div>
            <Bar value={totals[key]} goal={goals[key]} status={status} />
            {recommended && <div className="muted note">{recommendedText(key, recommended)}</div>}
          </div>
        )
      })}
    </div>
  )
}
