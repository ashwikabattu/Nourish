import type { Units } from './types'

export const CM_PER_INCH = 2.54
export const KG_PER_LB = 0.45359237

export function cmToFeetInches(cm: number) {
  const totalInches = Math.round(cm / CM_PER_INCH)
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 }
}

export function kgToLb(kg: number) {
  return Math.round((kg / KG_PER_LB) * 10) / 10
}

export function formatHeight(cm: number, units: Units) {
  if (units === 'metric') return `${Math.round(cm)} cm`
  const { feet, inches } = cmToFeetInches(cm)
  return `${feet} ft ${inches} in`
}

export function formatWeight(kg: number, units: Units) {
  return units === 'metric' ? `${Math.round(kg * 10) / 10} kg` : `${kgToLb(kg)} lb`
}

export function formatNumber(n: number) {
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

/** Live BMI for the profile form. Uses the same formula and categories as server/src/dri.ts. */
export function bmiOf(heightCm: number | null, weightKg: number | null) {
  if (heightCm === null || weightKg === null) return null
  if (!(heightCm >= 90 && heightCm <= 250 && weightKg >= 25 && weightKg <= 300)) return null
  const value = Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10
  const exact = weightKg / (heightCm / 100) ** 2
  const category = exact < 18.5 ? 'Underweight' : exact < 25 ? 'Healthy weight' : exact < 30 ? 'Overweight' : 'Obesity'
  return { value, category }
}
