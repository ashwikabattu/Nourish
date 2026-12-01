// Shapes of the JSON the API sends and accepts. These mirror the server's types
// (server/src/dri.ts, foods.ts, routes/*), so a change there should be made here too.

export type Role = 'user' | 'admin'

export interface User {
  id: number
  email: string
  role: Role
}

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface Macros {
  calories: number
  protein: number
  carbs: number
  fat: number
}

export type Goals = Macros

export interface Entry extends Macros {
  id: number
  name: string
  meal: Meal
  /** YYYY-MM-DD */
  date: string
  createdAt: string
}

export type NewEntry = Omit<Entry, 'id' | 'createdAt'>

export interface DayTotals extends Macros {
  date: string
  entryCount: number
}

export interface Summary {
  goals: Goals
  days: DayTotals[]
}

export interface Portion {
  label: string
  /** Size of one portion in the food's base unit. */
  amount: number
}

export interface Food {
  fdcId: number
  name: string
  brand: string | null
  source: 'generic' | 'branded'
  baseUnit: 'g' | 'ml'
  per100: Macros
  portions: Portion[]
}

export type Sex = 'female' | 'male'
export type ActivityLevel = 'inactive' | 'low_active' | 'active' | 'very_active'
export type Units = 'imperial' | 'metric'

export interface Profile {
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  activity: ActivityLevel
  units: Units
}

/** What the profile form submits. Blank fields go as null and the server reports what's missing. */
export interface ProfileInput {
  sex: Sex | null
  age: number | null
  heightCm: number | null
  weightKg: number | null
  activity: ActivityLevel | null
  units: Units
  applyToGoals: boolean
}

export interface Range {
  min: number
  max: number
}

export interface Nutrient {
  key: string
  name: string
  unit: 'g' | 'mg' | 'mcg'
  amount: number | null
  upperLimit: number | null
  note?: string
}

export interface Recommendations {
  bmi: { value: number; category: string }
  calories: number
  macros: {
    carbs: Range
    fiber: number
    protein: number
    fat: Range
    alphaLinolenicAcid: number
    linoleicAcid: number
    waterLiters: number
  }
  vitamins: Nutrient[]
  minerals: Nutrient[]
}

export type MacroRecommendations = Recommendations['macros']

export interface Personalized {
  profile: Profile
  recommendations: Recommendations
}

export type ProfileResponse = Personalized | { profile: null; recommendations?: undefined }

export interface AdminUser {
  id: number
  email: string
  role: Role
  createdAt: string
  hasProfile: boolean
  entryCount: number
  lastActiveAt: string | null
}

export interface AdminStats {
  users: number
  admins: number
  newUsers7d: number
  entries: number
  entries7d: number
  activeUsers7d: number
}
