import { useEffect, useState } from 'react'
import type { Currency } from './lib/format'

export type Mode = 'plan' | 'result'

export interface PlanFields {
  budget: string
  price: string
  margin: string
  cpm: string
  ctr: string
  crkl: string
  crls: string
  target: string
}

export interface ResultFields {
  spent: string
  impressions: string
  clicks: string
  leads: string
  sales: string
  revenue: string
  reach: string
}

export interface AppState {
  mode: Mode
  currency: Currency
  plan: PlanFields
  result: ResultFields
  client: string
  period: string
}

export const PLAN_EXAMPLE: PlanFields = {
  budget: '5 000 000',
  price: '800 000',
  margin: '30',
  cpm: '30 000',
  ctr: '1,5',
  crkl: '8',
  crls: '10',
  target: '',
}

export const PLAN_EMPTY: PlanFields = {
  budget: '', price: '', margin: '', cpm: '', ctr: '', crkl: '', crls: '', target: '',
}

export const RESULT_EMPTY: ResultFields = {
  spent: '', impressions: '', clicks: '', leads: '', sales: '', revenue: '', reach: '',
}

const DEFAULT_STATE: AppState = {
  mode: 'plan',
  currency: 'UZS',
  plan: PLAN_EXAMPLE,
  result: RESULT_EMPTY,
  client: '',
  period: '',
}

const KEY = 'target-kalkulyator:v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_STATE
    const s = JSON.parse(raw) as Partial<AppState>
    return {
      ...DEFAULT_STATE,
      ...s,
      plan: { ...DEFAULT_STATE.plan, ...s.plan },
      result: { ...DEFAULT_STATE.result, ...s.result },
    }
  } catch {
    return DEFAULT_STATE
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* saqlab bo'lmasa ham ishlayveradi */
    }
  }, [state])
  return [state, setState] as const
}
