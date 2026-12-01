import type { ActivityLevel } from './types'

export const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; description: string }[] = [
  { value: 'inactive', label: 'Inactive', description: 'Daily living only, like housework or walking to the car.' },
  {
    value: 'low_active',
    label: 'Low active',
    description: 'Daily living plus about 30–60 minutes of moderate activity, like brisk walking.',
  },
  {
    value: 'active',
    label: 'Active',
    description: 'Daily living plus 1–2 hours of moderate activity, or shorter vigorous workouts.',
  },
  {
    value: 'very_active',
    label: 'Very active',
    description: 'Several hours of activity a day, a physically demanding job, or intense training.',
  },
]
