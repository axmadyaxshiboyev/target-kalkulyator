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

export type ReportView = 'client' | 'pro'

export interface AppState {
  mode: Mode
  currency: Currency
  reportView: ReportView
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

/** Haqiqatga yaqin natija namunasi (ROAS ≈ 3,5). Chek va marja reja bilan umumiy. */
export const RESULT_EXAMPLE: ResultFields = {
  spent: '5 000 000', impressions: '180 000', clicks: '2 700', leads: '216', sales: '22', revenue: '', reach: '120 000',
}
export const RESULT_EXAMPLE_SHARED: Pick<PlanFields, 'price' | 'margin'> = { price: '800 000', margin: '30' }

const DEFAULT_STATE: AppState = {
  mode: 'plan',
  currency: 'UZS',
  reportView: 'client',
  plan: PLAN_EMPTY,
  result: RESULT_EMPTY,
  client: '',
  period: '',
}

const KEY = 'target-kalkulyator:v2'
const OLD_KEY = 'target-kalkulyator:v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    // Eski versiyadan faqat kiritilgan raqamlar ko'chiriladi; valyuta standart "so'm" bo'ladi.
    const old = raw ? null : localStorage.getItem(OLD_KEY)
    if (!raw && !old) return DEFAULT_STATE
    const s = JSON.parse((raw ?? old) as string) as Partial<AppState>
    if (old) delete s.currency
    return {
      ...DEFAULT_STATE,
      ...s,
      currency: s.currency === 'USD' ? 'USD' : 'UZS',
      reportView: s.reportView === 'pro' ? 'pro' : 'client',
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
