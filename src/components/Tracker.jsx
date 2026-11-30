import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { addDays, formatMonthDay, todayISO, weekdayLong } from '../dates.js'
import DailySummary from './DailySummary.jsx'
import EntryForm from './EntryForm.jsx'
import EntryList from './EntryList.jsx'
import GoalsForm from './GoalsForm.jsx'
import NeedsReport from './NeedsReport.jsx'
import ProfileForm from './ProfileForm.jsx'
import WeekChart from './WeekChart.jsx'

export default function Tracker({ user, onSignOut }) {
  const [view, setView] = useState('log') // 'log' | 'needs'
  const [date, setDate] = useState(todayISO)
  const [data, setData] = useState(null) // { entries, goals, week } for `date`
  const [personal, setPersonal] = useState(null) // { profile, recommendations } or { profile: null }
  const [editingProfile, setEditingProfile] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0) // bump to refetch after a change
  const [editingGoals, setEditingGoals] = useState(false)

  const refresh = () => setVersion((v) => v + 1)

  useEffect(() => {
    let cancelled = false
    Promise.all([api.listEntries(date), api.summary(addDays(date, -6), date)])
      .then(([entries, summary]) => {
        if (cancelled) return
        setData({ entries, goals: summary.goals, week: summary.days })
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [date, version])

  useEffect(() => {
    api
      .getProfile()
      .then(setPersonal)
      .catch((err) => setError(err.message))
  }, [])

  async function handleDelete(id) {
    try {
      await api.deleteEntry(id)
      refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  function handleProfileSaved({ profile, recommendations }) {
    setPersonal({ profile, recommendations })
    setEditingProfile(false)
    refresh() // goals may have changed
  }

  const isToday = date === todayISO()
  const hasProfile = Boolean(personal?.profile)

  return (
    <div className="app">
      <header className="masthead">
        <div className="masthead-row">
          <span className="brand">Nourish</span>
          <div className="account">
            <span className="muted small account-email">{user.email}</span>
            <button className="text-btn small" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
        <nav className="tabs" aria-label="Sections">
          <button className={view === 'log' ? 'on' : ''} aria-current={view === 'log'} onClick={() => setView('log')}>
            Food log
          </button>
          <button
            className={view === 'needs' ? 'on' : ''}
            aria-current={view === 'needs'}
            onClick={() => setView('needs')}
          >
            My needs
          </button>
        </nav>
      </header>

      {error && (
        <p className="error banner" role="alert">
          {error}
        </p>
      )}

      {view === 'needs' ? (
        !personal ? (
          <p className="loading">Loading…</p>
        ) : !hasProfile || editingProfile ? (
          <section className="panel narrow">
            <h1 className="page-title">{hasProfile ? 'Edit your profile' : 'Personalize your goals'}</h1>
            <p className="muted intro">
              Daily calorie, macronutrient, vitamin, and mineral targets for your body, from the Dietary Reference
              Intakes.
            </p>
            <ProfileForm
              profile={personal.profile}
              onSaved={handleProfileSaved}
              onCancel={hasProfile ? () => setEditingProfile(false) : null}
            />
          </section>
        ) : (
          <NeedsReport
            profile={personal.profile}
            recommendations={personal.recommendations}
            onEdit={() => setEditingProfile(true)}
          />
        )
      ) : (
        <>
          {personal && !hasProfile && (
            <section className="setup-prompt">
              <div>
                <strong>Personalize your goals</strong>
                <p className="muted small">
                  Answer a few questions to get calorie and nutrient targets for your age, size, and activity level.
                </p>
              </div>
              <button className="primary" onClick={() => setView('needs')}>
                Get started
              </button>
            </section>
          )}

          {!data ? (
            <p className="loading">Loading…</p>
          ) : (
            <>
              <nav className="date-nav" aria-label="Choose day">
                <div className="date-heading">
                  <span className="eyebrow">{isToday ? 'Today' : weekdayLong(date)}</span>
                  <h1 className="page-title">{formatMonthDay(date)}</h1>
                </div>
                <div className="date-controls">
                  <button className="square" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">
                    ←
                  </button>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => e.target.value && setDate(e.target.value)}
                    aria-label="Date"
                  />
                  <button className="square" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">
                    →
                  </button>
                  {!isToday && (
                    <button className="text-btn small" onClick={() => setDate(todayISO())}>
                      Back to today
                    </button>
                  )}
                </div>
              </nav>
              <main className="layout">
                <aside className="side">
                  <section className="facts" aria-labelledby="facts-title">
                    <h2 id="facts-title" className="facts-title">
                      Daily Totals
                    </h2>
                    <p className="facts-sub">
                      {data.entries.length} {data.entries.length === 1 ? 'item' : 'items'} logged
                    </p>
                    <div className="rule-heavy" />
                    {editingGoals ? (
                      <GoalsForm
                        goals={data.goals}
                        onSaved={() => {
                          setEditingGoals(false)
                          refresh()
                        }}
                      />
                    ) : (
                      <DailySummary
                        entries={data.entries}
                        goals={data.goals}
                        recommended={personal?.recommendations?.macros}
                      />
                    )}
                    <div className="rule-heavy thin" />
                    <button className="text-btn small facts-edit" onClick={() => setEditingGoals((v) => !v)}>
                      {editingGoals ? 'Cancel' : 'Edit goals'}
                    </button>
                  </section>

                  <section className="section">
                    <h2 className="section-title">Last 7 days</h2>
                    <WeekChart days={data.week} goal={data.goals.calories} selected={date} onSelect={setDate} />
                  </section>
                </aside>

                <div className="main-col">
                  <section className="section">
                    <h2 className="section-title">Add food</h2>
                    <EntryForm date={date} onAdded={refresh} />
                  </section>

                  <section className="section">
                    <h2 className="section-title">Log</h2>
                    <EntryList entries={data.entries} onDelete={handleDelete} />
                  </section>
                </div>
              </main>
            </>
          )}
        </>
      )}
    </div>
  )
}
