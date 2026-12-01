import type { Entry, Meal } from '../types'

const MEALS: { key: Meal; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snacks' },
]

const g = (n: number) => Math.round(n * 10) / 10

export default function EntryList({ entries, onDelete }: { entries: Entry[]; onDelete: (id: number) => void }) {
  if (entries.length === 0) {
    return <p className="muted empty">Nothing logged for this day yet. Search for a food above to start.</p>
  }

  const total = entries.reduce((sum, e) => sum + e.calories, 0)

  return (
    <div className="log">
      <div className="log-row log-cols" aria-hidden="true">
        <span>Food</span>
        <span className="num macro">Protein</span>
        <span className="num macro">Carbs</span>
        <span className="num macro">Fat</span>
        <span className="num">kcal</span>
        <span />
      </div>
      {MEALS.map(({ key, label }) => {
        const items = entries.filter((e) => e.meal === key)
        if (items.length === 0) return null
        const subtotal = items.reduce((sum, e) => sum + e.calories, 0)
        return (
          <div key={key} className="meal">
            <div className="meal-head">
              <h3>{label}</h3>
              <span className="num">{subtotal.toLocaleString()}</span>
            </div>
            <ul>
              {items.map((e) => (
                <li key={e.id} className="log-row">
                  <span className="food">
                    <span className="food-name">{e.name}</span>
                    <span className="food-macros muted small">
                      P {g(e.protein)} g · C {g(e.carbs)} g · F {g(e.fat)} g
                    </span>
                  </span>
                  <span className="num macro">{g(e.protein)} g</span>
                  <span className="num macro">{g(e.carbs)} g</span>
                  <span className="num macro">{g(e.fat)} g</span>
                  <span className="num kcal">{e.calories.toLocaleString()}</span>
                  <button
                    className="remove"
                    onClick={() => onDelete(e.id)}
                    aria-label={`Delete ${e.name}`}
                    title="Delete"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      <div className="log-row log-total">
        <span>Total</span>
        <span className="macro" />
        <span className="macro" />
        <span className="macro" />
        <span className="num kcal">{total.toLocaleString()}</span>
        <span />
      </div>
    </div>
  )
}
