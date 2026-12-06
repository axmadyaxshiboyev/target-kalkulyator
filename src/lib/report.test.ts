import { describe, expect, it } from 'vitest'
import { compareWithPlan, computePlan, computeResult, diagnose } from './calc'
import { buildClientPlanReport, buildClientResultReport, clientHeader } from './report'

const JARGON = /CTR|ROAS|ROI|CAC|CPL|CPM|chastota|maks\./i

// Sahifadagi NATIJA namunasi
const sample = {
  spent: 5_000_000, impressions: 180_000, clicks: 2_700, leads: 216, sales: 22,
  revenue: null, price: 800_000, marginPct: 30, reach: 120_000,
}

describe('mijoz uchun hisobot', () => {
  it('sarlavha: bo\'sh qismlar tashlanadi', () => {
    expect(clientHeader('Reklama hisoboti', { client: '', period: '' })).toBe('📊 Reklama hisoboti')
    expect(clientHeader('Reklama hisoboti', { client: 'Ali', period: '' })).toBe('📊 Reklama hisoboti — Ali')
    expect(clientHeader('Reklama hisoboti', { client: ' Ali ', period: 'Noyabr' })).toBe('📊 Reklama hisoboti — Ali, Noyabr')
  })

  it('NATIJA namunasi: ROAS ≈ 3,5, oddiy til', () => {
    const r = computeResult(sample)
    expect(r.roas).toBeCloseTo(3.52, 2)
    expect(r.verdict).toBe('mid')
    const plan = computePlan({ budget: 5e6, price: 8e5, marginPct: 30, cpm: 3e4, ctrPct: 1.5, crClickLeadPct: 8, crLeadSalePct: 10 })
    const issues = diagnose(r, compareWithPlan(r, plan, null))
    const text = buildClientResultReport(sample, r, issues, { client: 'Ali', period: 'Noyabr' }, 'UZS')
    expect(text).not.toMatch(JARGON)
    expect(text).toContain('216 ta ariza keldi')
    expect(text).toContain('22 kishi xarid qildi')
    expect(text).toContain("Har 1 so'm reklamaga 3,52 so'm savdo qaytdi")
    expect(text.split('\n').length).toBe(7)
  })

  it('REJA: maks. qiymatlar va atamalar yo\'q', () => {
    const plan = computePlan({ budget: 5e6, price: 8e5, marginPct: 30, cpm: 3e4, ctrPct: 1.5, crClickLeadPct: 8, crLeadSalePct: 10 })
    const text = buildClientPlanReport(plan, 5e6, { client: '', period: '' }, 'UZS')
    expect(text).not.toMatch(JARGON)
    expect(text.startsWith('📊 Reklama rejasi\n')).toBe(true)
    expect(text).toContain('zarar')
  })
})
