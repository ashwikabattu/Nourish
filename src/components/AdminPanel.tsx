import { useEffect, useState } from 'react'
import { api, errorMessage } from '../api'
import type { AdminStats, AdminUser, Role } from '../types'

const SEARCH_DEBOUNCE_MS = 250

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

/** "today", "yesterday", "3 days ago", "2 months ago" */
function ago(iso: string | null): string {
  if (!iso) return 'Never'
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days < 1) return 'Today'
  if (days < 30) return relative.format(-days, 'day')
  if (days < 365) return relative.format(-Math.floor(days / 30), 'month')
  return relative.format(-Math.floor(days / 365), 'year')
}

function Stat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="big">{value.toLocaleString()}</span>
      <span className="muted small">{note}</span>
    </div>
  )
}

/**
 * Account management for admins: site-wide numbers, every account with its
 * activity, and role changes and deletion. The server enforces all of this;
 * the page only decides what to show.
 */
export default function AdminPanel({ currentUserId }: { currentUserId: number }) {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [version, setVersion] = useState(0) // bump to refetch after a change

  useEffect(() => {
    api
      .admin.stats()
      .then(setStats)
      .catch((err: unknown) => setError(errorMessage(err)))
  }, [version])

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => {
      api.admin
        .users(query.trim())
        .then((list) => {
          if (!cancelled) setUsers(list)
        })
        .catch((err: unknown) => {
          if (!cancelled) setError(errorMessage(err))
        })
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, version])

  async function act(user: AdminUser, action: () => Promise<unknown>) {
    setBusyId(user.id)
    setError('')
    try {
      await action()
      setVersion((v) => v + 1)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  function changeRole(user: AdminUser) {
    const role: Role = user.role === 'admin' ? 'user' : 'admin'
    const question =
      role === 'admin'
        ? `Give ${user.email} admin access? They'll be able to see and delete every account.`
        : `Remove admin access from ${user.email}?`
    if (window.confirm(question)) void act(user, () => api.admin.setRole(user.id, role))
  }

  function remove(user: AdminUser) {
    const question = `Delete ${user.email}? This permanently removes the account and all ${user.entryCount} logged foods.`
    if (window.confirm(question)) void act(user, () => api.admin.deleteUser(user.id))
  }

  return (
    <div className="admin">
      <header>
        <span className="eyebrow">Admin</span>
        <h1 className="page-title">Accounts</h1>
      </header>

      {stats && (
        <div className="stats">
          <Stat label="Accounts" value={stats.users} note={`${stats.newUsers7d} new this week`} />
          <Stat label="Active this week" value={stats.activeUsers7d} note="logged at least one food" />
          <Stat label="Foods logged" value={stats.entries} note={`${stats.entries7d.toLocaleString()} this week`} />
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <section className="section">
        <div className="admin-toolbar">
          <h2 className="section-title">All accounts</h2>
          <input
            type="search"
            placeholder="Search by email"
            aria-label="Search accounts by email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {!users ? (
          <p className="loading">Loading…</p>
        ) : users.length === 0 ? (
          <p className="muted empty">{query ? 'No accounts match that email.' : 'No accounts yet.'}</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Role</th>
                  <th className="col-joined">Joined</th>
                  <th className="num">Foods</th>
                  <th>Last active</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isMe = u.id === currentUserId
                  return (
                    <tr key={u.id}>
                      <td className="admin-email">
                        {u.email}
                        {isMe && <span className="you">You</span>}
                        {!u.hasProfile && <div className="muted note">No profile yet</div>}
                      </td>
                      <td className="col-role">
                        <span className={`role ${u.role}`}>{u.role === 'admin' ? 'Admin' : 'User'}</span>
                      </td>
                      <td className="col-joined">{shortDate(u.createdAt)}</td>
                      <td className="num col-foods">{u.entryCount.toLocaleString()}</td>
                      <td className="col-last">{ago(u.lastActiveAt)}</td>
                      <td className="admin-actions">
                        {!isMe && (
                          <>
                            <button className="text-btn small" disabled={busyId === u.id} onClick={() => changeRole(u)}>
                              {u.role === 'admin' ? 'Remove admin' : 'Make admin'}
                            </button>
                            <button
                              className="text-btn small danger"
                              disabled={busyId === u.id}
                              onClick={() => remove(u)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
