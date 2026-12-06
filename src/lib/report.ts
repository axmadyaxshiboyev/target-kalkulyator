import type { Issue, PlanResult, ResultInput, ResultMetrics } from './calc'
import { DASH, formatCount, formatMoney, formatPctNum, formatRoas, type Currency } from './format'

/** "24 000 so'm" + "dan" → "24 000 so'mdan" (o'zbekcha qo'shimcha qo'shilib yoziladi). */
const withSuffix = (s: string, suf: string) => (s.endsWith("so'm") ? s + suf : `${s} ${suf}`)

export interface ReportMeta {
  client: string
  period: string
}

function header(title: string, meta: ReportMeta): string {
  const parts = [meta.client.trim(), meta.period.trim()].filter(Boolean)
  return parts.length ? `📊 ${title}: ${parts.join(' · ')}` : `📊 ${title}`
}

/** Reja holati uchun "nima o'zgarsa foydali bo'ladi" jumlasi. */
export function planAdvice(plan: PlanResult, cur: Currency): string {
  if (plan.status === 'loss') {
    return `Foydali bo'lishi uchun CPL ni ${withSuffix(formatMoney(plan.maxCpl, cur), 'dan')} pastga tushirish kerak (hozir ${formatMoney(plan.cpl, cur)}).`
  }
  if (plan.status === 'zero') {
    return `Reja zararsizlik nuqtasida. CPL ni ${formatMoney(plan.recCpl, cur)} gacha tushirsangiz, xavfsiz foyda bo'ladi.`
  }
  if (plan.status === 'profit') {
    if (plan.cpl !== null && plan.recCpl !== null && plan.cpl > plan.recCpl) {
      return `Foyda zaxirasi kichik: CPL ni ${formatMoney(plan.recCpl, cur)} atrofida ushlab turish tavsiya etiladi.`
    }
    return `CPL ${withSuffix(formatMoney(plan.maxCpl, cur), 'dan')} oshmaguncha reklama foydali bo'lib qoladi.`
  }
  return 'Hisoblash uchun barcha maydonlarni to\'ldiring.'
}

export function buildPlanReport(plan: PlanResult, budget: number | null, meta: ReportMeta, cur: Currency): string {
  const status =
    plan.status === 'profit' ? '✅ Reja foydali' : plan.status === 'loss' ? '❌ Reja zarar keltiradi' : plan.status === 'zero' ? '⚠️ Reja zararsizlik nuqtasida' : DASH
  const lines = [
    header('Target rejasi', meta),
    `💰 Byudjet: ${formatMoney(budget, cur)}`,
    `📩 Kutilayotgan lidlar: ${formatCount(plan.leads)} (1 lid = ${formatMoney(plan.cpl, cur)})`,
    `🛒 Kutilayotgan sotuvlar: ${formatCount(plan.sales)} (1 sotuv = ${formatMoney(plan.cac, cur)})`,
    `💵 Kutilayotgan daromad: ${formatMoney(plan.revenue, cur)}`,
    `📈 Sof foyda: ${formatMoney(plan.netProfit, cur)} · ROAS: ${formatRoas(plan.roas)}`,
    `🎯 Maqsadli CPL: ${formatMoney(plan.recCpl, cur)} gacha (maks. ${formatMoney(plan.maxCpl, cur)})`,
    `🎯 Maqsadli CAC: ${formatMoney(plan.recCac, cur)} gacha (maks. ${formatMoney(plan.breakEvenCac, cur)})`,
    status,
    `➡️ Keyingi qadam: ${planAdvice(plan, cur)}`,
  ]
  return lines.join('\n')
}

function resultConclusion(r: ResultMetrics, issues: Issue[]): string {
  const main = issues[0]
  if (main) return main.title + '.'
  if (r.verdict === 'good') return 'Reklama foydali, asosiy ko\'rsatkichlar reja darajasida yoki undan yaxshi.'
  if (r.verdict === null) return 'Xulosa uchun ma\'lumot yetarli emas.'
  return 'Reklama kutilganidan kam foyda keltirdi.'
}

function resultNextStep(r: ResultMetrics, issues: Issue[]): string {
  if (issues[0]) return issues[0].advice
  if (r.verdict === 'good') return 'Byudjetni bosqichma-bosqich (20–30%) oshirib, natijani kuzatib boring.'
  return 'Ko\'rsatkichlarni rejaga solishtirib, eng zaif bosqichni yaxshilang.'
}

export function buildResultReport(
  input: ResultInput,
  r: ResultMetrics,
  issues: Issue[],
  meta: ReportMeta,
  cur: Currency,
): string {
  const verdictLine =
    r.verdict === 'good' ? '✅ Natija yaxshi' : r.verdict === 'mid' ? '⚠️ Natija o\'rtacha' : r.verdict === 'bad' ? '❌ Natija zarar' : DASH
  const pctOrDash = (v: number | null) => (v === null ? DASH : formatPctNum(v) + '%')
  const lines = [
    header('Target hisoboti', meta),
    `💰 Sarflandi: ${formatMoney(input.spent, cur)}`,
    `👁 Ko'rsatuv: ${formatCount(input.impressions)} · Klik: ${formatCount(input.clicks)} (CTR ${pctOrDash(r.ctrPct)})`,
    `📩 Lidlar: ${formatCount(input.leads)} (1 lid = ${formatMoney(r.cpl, cur)})`,
    `🛒 Sotuvlar: ${formatCount(input.sales)} (1 sotuv = ${formatMoney(r.cac, cur)})`,
    `💵 Daromad: ${formatMoney(r.revenue, cur)}${r.revenueEstimated ? ' (taxminiy)' : ''}`,
    `📈 ROAS: ${formatRoas(r.roas)} · ROI: ${pctOrDash(r.roi)}`,
    verdictLine,
    `🔎 Asosiy xulosa: ${resultConclusion(r, issues)}`,
    `➡️ Keyingi qadam: ${resultNextStep(r, issues)}`,
  ]
  return lines.join('\n')
}
