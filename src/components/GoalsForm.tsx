import { useState, type FormEvent } from 'react'
import { api, errorMessage } from '../api'
import type { Goals } from '../types'

const FIELDS: { key: keyof Goals; label: string; unit: string; step: string }[] = [
  { key: 'calories', label: 'Calories', unit: 'kcal', step: '1' },
  { key: 'protein', label: 'Protein', unit: 'g', step: '0.1' },
  { key: 'carbs', label: 'Carbs', unit: 'g', step: '0.1' },
  { key: 'fat', label: 'Fat', unit: 'g', step: '0.1' },
]

type GoalsFields = Record<keyof Goals, string>

export default function GoalsForm({ goals, onSaved }: { goals: Goals; onSaved: () => void }) {
  const [form, setForm] = useState<GoalsFields>(() => ({
    calories: String(goals.calories),
    protein: String(goals.protein),
    carbs: String(goals.carbs),
    fat: String(goals.fat),
  }))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.updateGoals({
        calories: Number(form.calories),
        protein: Number(form.protein),
        carbs: Number(form.carbs),
        fat: Number(form.fat),
      })
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form className="goals-form" onSubmit={handleSubmit}>
      <div className="row numbers">
        {FIELDS.map(({ key, label, unit, step }) => (
          <label key={key}>
            {label}
            <span className="with-unit">
              <input
                type="number"
                min="0"
                step={step}
                required
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              />
              <span className="unit">{unit}</span>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {busy ? 'Saving…' : 'Save goals'}
      </button>
    </form>
  )
}
