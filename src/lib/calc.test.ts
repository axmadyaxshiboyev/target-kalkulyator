import { describe, expect, it } from 'vitest'
import { compareWithPlan, computePlan, computeResult, diagnose, div, type PlanInput } from './calc'
import { formatMoney, formatPct, formatRoas, parseInput } from './format'
import { buildPlanReport, buildResultReport, planAdvice } from './report'

const example: PlanInput = {
  budget: 5_000_000,
  price: 800_000,
  marginPct: 30,
  cpm: 30_000,
  ctrPct: 1.5,
  crClickLeadPct: 8,
  crLeadSalePct: 10,
}

describe('REJA: test misoli', () => {
  const p = computePlan(example)

  it('voronka', () => {
    expect(p.impressions).toBeCloseTo(166_666.67, 1)
    expect(Math.round(p.impressions!)).toBe(166_667)
    expect(p.clicks).toBeCloseTo(2_500, 6)
    expect(p.cpc).toBeCloseTo(2_000, 6)
    expect(p.cpcCheck).toBeCloseTo(2_000, 6)
    expect(p.leads).toBeCloseTo(200, 6)
    expect(p.cpl).toBeCloseTo(25_000, 6)
    expect(p.sales).toBeCloseTo(20, 6)
    expect(p.cac).toBeCloseTo(250_000, 6)
  })

  it('daromad va foyda', () => {
    expect(p.revenue).toBeCloseTo(16_000_000, 4)
    expect(p.roas).toBeCloseTo(3.2, 9)
    expect(p.grossProfit).toBeCloseTo(4_800_000, 4)
    expect(p.netProfit).toBeCloseTo(-200_000, 4)
    expect(p.roi).toBeCloseTo(-4, 9)
  })

  it('zararsizlik va tavsiya chegaralari', () => {
    expect(p.breakEvenRoas).toBeCloseTo(3.333, 3)
    expect(p.breakEvenCac).toBeCloseTo(240_000, 6)
    expect(p.maxCpl).toBeCloseTo(24_000, 6)
    expect(p.recCpl).toBeCloseTo(16_800, 6)
    expect(p.recCac).toBeCloseTo(168_000, 6)
    expect(p.recRoas).toBeCloseTo(4.762, 3)
  })

  it('hukm: Reja zarar keltiradi', () => {
    expect(p.status).toBe('loss')
    const report = buildPlanReport(p, example.budget, { client: '', period: '' }, 'UZS')
    expect(report).toContain('Reja zarar keltiradi')
    expect(planAdvice(p, 'UZS')).toContain("CPL ni 24 000 so'mdan pastga")
  })

  it('teskari hisob', () => {
    const r = computePlan({ ...example, targetSales: 30 }).reverse!
    expect(r.requiredLeads).toBeCloseTo(300, 6)
    expect(r.budgetByRecCac).toBeCloseTo(30 * 168_000, 4)
    expect(r.budgetByPlanCpl).toBeCloseTo(300 * 25_000, 4)
  })

  it('foydali reja', () => {
    expect(computePlan({ ...example, crLeadSalePct: 15 }).status).toBe('profit')
  })
})

describe('nolga bo\'lish', () => {
  it('div null qaytaradi', () => {
    expect(div(5, 0)).toBeNull()
    expect(div(null, 5)).toBeNull()
  })
  it('CPM = 0 yoki bo\'sh — NaN/Infinity yo\'q', () => {
    const p = computePlan({ ...example, cpm: 0 })
    for (const v of Object.values(p)) {
      if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true)
    }
    expect(p.cpl).toBeNull()
    expect(formatMoney(p.cpl, 'UZS')).toBe('—')
  })
})

describe('NATIJA', () => {
  const base = {
    spent: 5_000_000,
    impressions: 166_667,
    clicks: 2_500,
    leads: 200,
    sales: 20,
    revenue: null,
    price: 800_000,
    marginPct: 30,
    reach: null,
  }

  it('formulalar va daromad fallback', () => {
    const r = computeResult(base)
    expect(r.revenue).toBe(16_000_000)
    expect(r.revenueEstimated).toBe(true)
    expect(r.ctrPct).toBeCloseTo(1.5, 3)
    expect(r.cpc).toBe(2_000)
    expect(r.crClickLeadPct).toBe(8)
    expect(r.cpl).toBe(25_000)
    expect(r.crLeadSalePct).toBe(10)
    expect(r.cac).toBe(250_000)
    expect(r.roas).toBeCloseTo(3.2)
    expect(r.netProfit).toBeCloseTo(-200_000)
    expect(r.roi).toBeCloseTo(-4)
    expect(r.frequency).toBeNull()
    expect(r.verdict).toBe('bad')
  })

  it('hukm chegaralari', () => {
    expect(computeResult({ ...base, revenue: 20_000_000 }).verdict).toBe('mid') // 4,0x
    expect(computeResult({ ...base, revenue: 25_000_000 }).verdict).toBe('good') // 5,0x
  })

  it('reja bilan taqqoslash va muammo tahlili', () => {
    const plan = computePlan(example)
    // CTR yaxshi, lekin klik→lid past
    const r = computeResult({ ...base, leads: 100, sales: 10, reach: 40_000 })
    const comps = compareWithPlan(r, plan, example)
    const crkl = comps.find((c) => c.key === 'crkl')!
    expect(crkl.plan).toBe(8)
    expect(crkl.actual).toBe(4)
    expect(crkl.diffPct).toBeCloseTo(-50)
    expect(crkl.better).toBe(false)
    const keys = diagnose(r, comps).map((i) => i.key)
    expect(keys).toContain('landing')
    expect(keys).toContain('fatigue') // 166 667 / 40 000 ≈ 4,2
  })

  it('kiritilmagan ko\'rsatkichlar chiqarib tashlanadi', () => {
    const r = computeResult({ ...base, sales: null, revenue: null })
    const comps = compareWithPlan(r, computePlan(example), example)
    expect(comps.map((c) => c.key)).not.toContain('cac')
    expect(comps.map((c) => c.key)).not.toContain('roas')
  })

  it('hisobot 12 qatordan oshmaydi', () => {
    const r = computeResult(base)
    const text = buildResultReport(base, r, [], { client: 'Mijoz', period: 'Dekabr' }, 'UZS')
    expect(text.split('\n').length).toBeLessThanOrEqual(12)
    expect(text).toContain('📊 Target hisoboti: Mijoz · Dekabr')
    expect(text).toContain('❌ Natija zarar')
  })
})

describe('format', () => {
  it('raqamlar', () => {
    expect(formatMoney(5_000_000, 'UZS')).toBe("5 000 000 so'm")
    expect(formatMoney(5_000, 'USD')).toBe('$5 000')
    expect(formatRoas(3.2)).toBe('3,20x')
    expect(formatPct(1.5)).toBe('1,5%')
    expect(formatPct(4.7619)).toBe('4,76%')
    expect(parseInput('5 000 000')).toBe(5_000_000)
    expect(parseInput('1,5')).toBe(1.5)
    expect(parseInput('')).toBeNull()
  })
})
