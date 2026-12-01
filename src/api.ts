import type {
  AdminStats,
  AdminUser,
  Entry,
  Food,
  Goals,
  NewEntry,
  Personalized,
  ProfileInput,
  ProfileResponse,
  Role,
  Summary,
  User,
} from './types'

const TOKEN_KEY = 'nourish.token'

let unauthorizedHandler: (() => void) | null = null

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

function setToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // storage unavailable (private mode); the session just won't persist
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore
  }
}

/** Called when the server rejects our token, so the app can return to the sign-in screen. */
export function onUnauthorized(handler: () => void) {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

interface ErrorBody {
  error?: string
  details?: { path: string; message: string }[]
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

async function request<T>(path: string, { method = 'GET', body }: { method?: Method; body?: unknown } = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.')
  }

  if (res.status === 204) return undefined as T
  const data: unknown = await res.json().catch(() => ({}))

  if (!res.ok) {
    if (res.status === 401 && token) {
      clearToken()
      unauthorizedHandler?.()
    }
    const { error, details } = data as ErrorBody
    throw new Error(details?.[0]?.message ?? error ?? `Request failed (${res.status})`)
  }
  return data as T
}

/** The message to show for anything caught from an api call. */
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

async function authenticate(path: string, email: string, password: string): Promise<User> {
  const { token, user } = await request<{ token: string; user: User }>(path, {
    method: 'POST',
    body: { email, password },
  })
  setToken(token)
  return user
}

export const api = {
  register: (email: string, password: string) => authenticate('/auth/register', email, password),
  login: (email: string, password: string) => authenticate('/auth/login', email, password),
  me: () => request<{ user: User }>('/auth/me').then((d) => d.user),

  listEntries: (date: string) => request<{ entries: Entry[] }>(`/entries?date=${date}`).then((d) => d.entries),
  createEntry: (entry: NewEntry) =>
    request<{ entry: Entry }>('/entries', { method: 'POST', body: entry }).then((d) => d.entry),
  deleteEntry: (id: number) => request<void>(`/entries/${id}`, { method: 'DELETE' }),

  updateGoals: (goals: Goals) => request<{ goals: Goals }>('/goals', { method: 'PUT', body: goals }).then((d) => d.goals),
  summary: (from: string, to: string) => request<Summary>(`/summary?from=${from}&to=${to}`),

  searchFoods: (q: string) =>
    request<{ foods: Food[] }>(`/foods/search?q=${encodeURIComponent(q)}`).then((d) => d.foods),

  getProfile: () => request<ProfileResponse>('/profile'),
  saveProfile: (profile: ProfileInput) => request<Personalized>('/profile', { method: 'PUT', body: profile }),

  admin: {
    stats: () => request<{ stats: AdminStats }>('/admin/stats').then((d) => d.stats),
    users: (q = '') =>
      request<{ users: AdminUser[] }>(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`).then((d) => d.users),
    setRole: (id: number, role: Role) =>
      request<{ user: Pick<AdminUser, 'id' | 'email' | 'role'> }>(`/admin/users/${id}`, {
        method: 'PATCH',
        body: { role },
      }).then((d) => d.user),
    deleteUser: (id: number) => request<void>(`/admin/users/${id}`, { method: 'DELETE' }),
  },
}
