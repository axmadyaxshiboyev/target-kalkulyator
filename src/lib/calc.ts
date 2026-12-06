/**
 * Target kalkulyator formulalari.
 * Barcha funksiyalar sof (pure): UI'ga bog'liq emas.
 * Qiymat hisoblab bo'lmasa (nolga bo'lish, kiritilmagan maydon) — null qaytadi,
 * UI uni "—" qilib ko'rsatadi.
 */

/** Xavfsizlik koeffitsiyenti: tavsiya chegaralari zararsizlik chegarasidan shuncha past/yuqori. */
export const SAFETY = 0.7

/** Chastota shu qiymatdan oshsa auditoriya charchagan hisoblanadi. */
export const FREQUENCY_LIMIT = 3

/** Reja bilan taqqoslashda shu ulushgacha farq "teng" hisoblanadi (0,01 = 1%). */
export const COMPARE_TOLERANCE = 0.01

export type Num = number | null

const ok = (v: Num): v is number => v !== null && Number.isFinite(v)

/** Xavfsiz bo'lish: maxraj 0 yoki qiymat yo'q bo'lsa null. */
export function div(a: Num, b: Num): Num {
  if (!ok(a) || !ok(b) || b === 0) return null
  const r = a / b
  return Number.isFinite(r) ? r : null
}

export function mul(...xs: Num[]): Num {
  let r = 1
  for (const x of xs) {
    if (!ok(x)) return null
    r *= x
  }
  return r
}

export function sub(a: Num, b: Num): Num {
  if (!ok(a) || !ok(b)) return null
  return a - b
}

/** Foizni kasrga o'tkazadi: 30 → 0,30 */
export const pct = (v: Num): Num => (ok(v) ? v / 100 : null)

/* ---------------------------------------------------------------- REJA */

export interface PlanInput {
  budget: Num // B
  price: Num // P, o'rtacha chek
  marginPct: Num // m, %
  cpm: Num
  ctrPct: Num // %
  crClickLeadPct: Num // CRkl, %
  crLeadSalePct: Num // CRls, %
  targetSales?: Num // N, ixtiyoriy
}

export interface Thresholds {
  breakEvenRoas: Num
  breakEvenCac: Num
  maxCpl: Num
  recCac: Num
  recCpl: Num
  recRoas: Num
}

export type PlanStatus = 'profit' | 'loss' | 'zero' | null

export interface PlanResult extends Thresholds {
  impressions: Num
  clicks: Num
  cpc: Num
  cpcCheck: Num
  leads: Num
  cpl: Num
  sales: Num
  cac: Num
  revenue: Num
  roas: Num
  grossProfit: Num
  netProfit: Num
  roi: Num // %
  cpm: Num
  ctrPct: Num
  status: PlanStatus
  reverse: {
    requiredLeads: Num
    budgetByRecCac: Num
    budgetByPlanCpl: Num
  } | null
}

/** Zararsizlik va tavsiya chegaralari. m kasrda (0,30), CRls kasrda (0,10). */
export function thresholds(price: Num, m: Num, crls: Num): Thresholds {
  const breakEvenRoas = div(1, m)
  const breakEvenCac = mul(price, m)
  const maxCpl = mul(price, m, crls)
  return {
    breakEvenRoas,
    breakEvenCac,
    maxCpl,
    recCac: mul(SAFETY, breakEvenCac),
    recCpl: mul(SAFETY, maxCpl),
    recRoas: div(breakEvenRoas, SAFETY),
  }
}

export function computePlan(input: PlanInput): PlanResult {
  const B = input.budget
  const m = pct(input.marginPct)
  const ctr = pct(input.ctrPct)
  const crkl = pct(input.crClickLeadPct)
  const crls = pct(input.crLeadSalePct)

  const impressions = mul(div(B, input.cpm), 1000)
  const clicks = mul(impressions, ctr)
  const cpc = div(B, clicks)
  const cpcCheck = div(input.cpm, mul(1000, ctr))
  const leads = mul(clicks, crkl)
  const cpl = div(B, leads)
  const sales = mul(leads, crls)
  const cac = div(B, sales)
  const revenue = mul(sales, input.price)
  const roas = div(revenue, B)
  const grossProfit = mul(revenue, m)
  const netProfit = sub(grossProfit, B)
  const roi = mul(div(netProfit, B), 100)

  const th = thresholds(input.price, m, crls)

  let status: PlanStatus = null
  if (ok(netProfit)) status = netProfit > 0 ? 'profit' : netProfit < 0 ? 'loss' : 'zero'

  let reverse: PlanResult['reverse'] = null
  const N = input.targetSales ?? null
  if (ok(N) && N > 0) {
    const requiredLeads = div(N, crls)
    reverse = {
      requiredLeads,
      budgetByRecCac: mul(N, th.recCac),
      budgetByPlanCpl: mul(requiredLeads, cpl),
    }
  }

  return {
    impressions,
    clicks,
    cpc,
    cpcCheck,
    leads,
    cpl,
    sales,
    cac,
    revenue,
    roas,
    grossProfit,
    netProfit,
    roi,
    cpm: input.cpm,
    ctrPct: input.ctrPct,
    status,
    reverse,
    ...th,
  }
}

/* -------------------------------------------------------------- NATIJA */

export interface ResultInput {
  spent: Num
  impressions: Num
  clicks: Num
  leads: Num
  sales: Num
  revenue: Num // kiritilmasa sales × price
  price: Num // revenue yo'q bo'lsa ishlatiladi
  marginPct: Num
  reach: Num // ixtiyoriy
}

export type Verdict = 'bad' | 'mid' | 'good' | null

export interface ResultMetrics {
  cpm: Num
  ctrPct: Num
  cpc: Num
  crClickLeadPct: Num
  cpl: Num
  crLeadSalePct: Num
  cac: Num
  revenue: Num
  revenueEstimated: boolean
  roas: Num
  grossProfit: Num
  netProfit: Num
  roi: Num
  frequency: Num
  breakEvenRoas: Num
  recRoas: Num
  verdict: Verdict
}

export function computeResult(input: ResultInput): ResultMetrics {
  const S = input.spent
  const m = pct(input.marginPct)
  const revenueEstimated = !ok(input.revenue)
  const revenue = ok(input.revenue) ? input.revenue : mul(input.sales, input.price)

  const cpm = mul(div(S, input.impressions), 1000)
  const ctrPct = mul(div(input.clicks, input.impressions), 100)
  const cpc = div(S, input.clicks)
  const crClickLeadPct = mul(div(input.leads, input.clicks), 100)
  const cpl = div(S, input.leads)
  const crLeadSalePct = mul(div(input.sales, input.leads), 100)
  const cac = div(S, input.sales)
  const roas = div(revenue, S)
  const grossProfit = mul(revenue, m)
  const netProfit = sub(grossProfit, S)
  const roi = mul(div(netProfit, S), 100)
  const frequency = div(input.impressions, input.reach)

  const breakEvenRoas = div(1, m)
  const recRoas = div(breakEvenRoas, SAFETY)

  return {
    cpm,
    ctrPct,
    cpc,
    crClickLeadPct,
    cpl,
    crLeadSalePct,
    cac,
    revenue,
    revenueEstimated: revenueEstimated && ok(revenue),
    roas,
    grossProfit,
    netProfit,
    roi,
    frequency,
    breakEvenRoas,
    recRoas,
    verdict: verdictFor(roas, breakEvenRoas, recRoas),
  }
}

/** Umumiy hukm ROAS bo'yicha. */
export function verdictFor(roas: Num, breakEven: Num, rec: Num): Verdict {
  if (!ok(roas) || !ok(breakEven) || !ok(rec)) return null
  if (roas < breakEven) return 'bad'
  if (roas < rec) return 'mid'
  return 'good'
}

/* ---------------------------------------------------- Reja bilan taqqoslash */

export type MetricKey = 'cpm' | 'ctr' | 'cpc' | 'crkl' | 'cpl' | 'crls' | 'cac' | 'roas'

export interface Comparison {
  key: MetricKey
  label: string
  kind: 'money' | 'pct' | 'roas'
  lowerIsBetter: boolean
  plan: Num
  actual: Num
  diffPct: Num // (natija − reja) / reja × 100
  better: boolean | null // natija rejadan yaxshimi (yoki teng)
}

const METRICS: { key: MetricKey; label: string; kind: Comparison['kind']; lower: boolean }[] = [
  { key: 'cpm', label: 'CPM', kind: 'money', lower: true },
  { key: 'ctr', label: 'CTR', kind: 'pct', lower: false },
  { key: 'cpc', label: 'CPC', kind: 'money', lower: true },
  { key: 'crkl', label: 'Klik→lid (CRkl)', kind: 'pct', lower: false },
  { key: 'cpl', label: 'CPL', kind: 'money', lower: true },
  { key: 'crls', label: 'Lid→sotuv (CRls)', kind: 'pct', lower: false },
  { key: 'cac', label: 'CAC', kind: 'money', lower: true },
  { key: 'roas', label: 'ROAS', kind: 'roas', lower: false },
]

function planValue(key: MetricKey, plan: PlanResult | null, planInput: PlanInput | null): Num {
  if (!plan) return null
  switch (key) {
    case 'cpm': return plan.cpm
    case 'ctr': return plan.ctrPct
    case 'cpc': return plan.cpc
    case 'crkl': return planInput?.crClickLeadPct ?? null
    case 'cpl': return plan.cpl
    case 'crls': return planInput?.crLeadSalePct ?? null
    case 'cac': return plan.cac
    case 'roas': return plan.roas
  }
}

function actualValue(key: MetricKey, r: ResultMetrics): Num {
  switch (key) {
    case 'cpm': return r.cpm
    case 'ctr': return r.ctrPct
    case 'cpc': return r.cpc
    case 'crkl': return r.crClickLeadPct
    case 'cpl': return r.cpl
    case 'crls': return r.crLeadSalePct
    case 'cac': return r.cac
    case 'roas': return r.roas
  }
}

/** Natija kiritilmagan ko'rsatkichlar ro'yxatdan chiqariladi. */
export function compareWithPlan(
  r: ResultMetrics,
  plan: PlanResult | null,
  planInput: PlanInput | null,
): Comparison[] {
  const out: Comparison[] = []
  for (const mt of METRICS) {
    const actual = actualValue(mt.key, r)
    if (!ok(actual)) continue
    const p = planValue(mt.key, plan, planInput)
    const diffPct = mul(div(sub(actual, p), p), 100)
    // Yaxlitlash shovqini sababli ±1% farq "rejaga teng" hisoblanadi.
    const better = ok(p)
      ? mt.lower
        ? actual <= p * (1 + COMPARE_TOLERANCE)
        : actual >= p * (1 - COMPARE_TOLERANCE)
      : null
    out.push({ key: mt.key, label: mt.label, kind: mt.kind, lowerIsBetter: mt.lower, plan: p, actual, diffPct, better })
  }
  return out
}

/* ------------------------------------------------------ Muammo qayerda? */

export type IssueKey = 'creative' | 'audienceCost' | 'landing' | 'sales' | 'fatigue' | 'priceMargin'

export interface Issue {
  key: IssueKey
  title: string
  advice: string
}

export function diagnose(r: ResultMetrics, comps: Comparison[]): Issue[] {
  const get = (k: MetricKey) => comps.find((c) => c.key === k)
  const isLow = (k: MetricKey) => get(k)?.better === false
  const isOk = (k: MetricKey) => get(k)?.better === true

  const issues: Issue[] = []
  const ctrLow = isLow('ctr')
  const cpmHigh = isLow('cpm') // CPM uchun "yomon" = yuqori

  if (ctrLow) {
    issues.push({
      key: 'creative',
      title: cpmHigh
        ? 'CTR rejadan past, CPM esa yuqori — kreativ yoki auditoriya muammosi'
        : 'CTR rejadan past — kreativ e\'tiborni tortmayapti',
      advice: 'Yangi kreativlarni (3–5 ta variant) sinab ko\'ring va auditoriya sozlamalarini qayta ko\'rib chiqing.',
    })
  } else if (cpmHigh) {
    issues.push({
      key: 'audienceCost',
      title: 'CPM rejadan yuqori — auditoriya qimmat yoki juda tor',
      advice: 'Auditoriyani kengaytiring yoki boshqa joylashuvlarni (placements) sinab ko\'ring.',
    })
  }

  if (!ctrLow && isLow('crkl')) {
    issues.push({
      key: 'landing',
      title: 'CTR yaxshi, lekin klik→lid konversiyasi past — sayt/landing yoki taklif muammosi',
      advice: 'Landing sahifani soddalashtiring, formani qisqartiring va taklifni aniqroq qiling.',
    })
  }

  if (isOk('crkl') && isLow('crls')) {
    issues.push({
      key: 'sales',
      title: 'Lidlar yetarli, lekin sotuvga aylanmayapti — sotuv bo\'limi yoki lid sifati muammosi',
      advice: 'Lidlarga javob tezligini tekshiring (5 daqiqagacha) va sotuv skriptini yaxshilang.',
    })
  }

  if (r.frequency !== null && r.frequency > FREQUENCY_LIMIT) {
    issues.push({
      key: 'fatigue',
      title: `Chastota ${r.frequency.toFixed(1).replace('.', ',')} — auditoriya charchagan`,
      advice: 'Kreativni almashtiring yoki yangi auditoriya qo\'shing.',
    })
  }

  const funnelIssue = issues.some((i) => i.key !== 'fatigue')
  if (!funnelIssue && (r.verdict === 'bad' || r.verdict === 'mid')) {
    issues.push({
      key: 'priceMargin',
      title: 'Voronka yaxshi ishlayapti, lekin ROAS past — narx yoki marja muammosi',
      advice: 'O\'rtacha chekni oshiring (paket, upsell) yoki marjani qayta hisoblang.',
    })
  }

  return issues
}
