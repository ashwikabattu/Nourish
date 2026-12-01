import { useState, type FormEvent } from 'react'
import { api, errorMessage } from '../api'
import type { User } from '../types'

export default function AuthForm({ onAuthenticated }: { onAuthenticated: (user: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isLogin = mode === 'login'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const user = isLogin ? await api.login(email, password) : await api.register(email, password)
      onAuthenticated(user)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      <div className="auth-intro">
        <h1 className="brand">Nourish</h1>
        <p>
          A food log that knows what you need. Personalized daily targets from the Dietary Reference Intakes, and
          nutrition for 400,000+ foods from the USDA.
        </p>
      </div>

      <form className="facts auth-card" onSubmit={handleSubmit}>
        <h2 className="facts-title">{isLogin ? 'Sign In' : 'Create Account'}</h2>
        <div className="rule-heavy" />
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {!isLogin && <p className="hint">At least 8 characters.</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
        </button>
        <div className="rule-medium" />
        <button
          type="button"
          className="text-btn"
          onClick={() => {
            setMode(isLogin ? 'register' : 'login')
            setError('')
          }}
        >
          {isLogin ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </form>
    </main>
  )
}
