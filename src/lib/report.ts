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

/* ------------------------------------------------------------------
 * MIJOZ UCHUN hisobot: oddiy tilda, texnik atamalarsiz (CTR, ROAS, CAC...).
 * ------------------------------------------------------------------ */

/** "📊 Reklama hisoboti — Mijoz, Davr"; bo'sh qismlar tashlab yuboriladi. */
export function clientHeader(title: string, meta: ReportMeta): string {
  const parts = [meta.client.trim(), meta.period.trim()].filter(Boolean)
  return parts.length ? `📊 ${title} — ${parts.join(', ')}` : `📊 ${title}`
}

/** 3,52 → "3,52"; valyutaga qarab "so'm" yoki "dollar". */
function perUnit(roas: number | null, cur: Currency): string {
  if (roas === null || !Number.isFinite(roas)) return ''
  const unit = cur === 'UZS' ? "so'm" : 'dollar'
  return `Har 1 ${unit} reklamaga ${formatRoas(roas).replace('x', '')} ${unit} savdo qaytdi`
}

const approx = (v: number | null, cur: Currency) => (v === null ? DASH : '~' + formatMoney(v, cur))
const absApprox = (v: number | null, cur: Currency) => (v === null ? DASH : '~' + formatMoney(Math.abs(v), cur))

/** Muammo turiga qarab mijozga tushunarli keyingi qadam. */
const CLIENT_STEPS: Record<string, string> = {
  creative: 'Reklama rasm va videolarini yangilab, ko\'proq odamni qiziqtiramiz.',
  audienceCost: 'Reklamani kengroq odamlarga ko\'rsatib, uning narxini arzonlashtiramiz.',
  landing: 'Ariza qoldirish sahifasini soddalashtirib, ko\'proq ariza olamiz.',
  sales: 'Arizalarga tezroq javob berish va sotuv suhbatini kuchaytirish kerak.',
  fatigue: 'Reklama bir xil odamlarga ko\'p ko\'rsatildi — yangi rasm va video tayyorlaymiz.',
  priceMargin: 'Arizalar va xaridlar yetarli, foydani oshirish uchun narx yoki paketlarni ko\'rib chiqamiz.',
}

export function buildClientResultReport(
  input: ResultInput,
  r: ResultMetrics,
  issues: Issue[],
  meta: ReportMeta,
  cur: Currency,
): string {
  let verdict: string
  if (r.verdict === 'good') verdict = `✅ Natija: Reklama foyda keltirdi: ${approx(r.netProfit, cur)} sof foyda`
  else if (r.verdict === 'mid')
    verdict = `⚠️ Natija: Reklama o'zini oqladi, lekin foyda kam: ${approx(r.netProfit, cur)} sof foyda`
  else if (r.verdict === 'bad') verdict = `❌ Natija: Reklama hozircha zarar keltirdi: ${absApprox(r.netProfit, cur)} zarar`
  else verdict = 'Natija: hisoblash uchun ma\'lumot yetarli emas'

  const step = issues[0]
    ? CLIENT_STEPS[issues[0].key]
    : r.verdict === 'good'
      ? 'Natija yaxshi — byudjetni asta-sekin oshirib, ko\'proq mijoz olamiz.'
      : 'Eng zaif bosqichni topib, uni yaxshilaymiz.'

  const roasLine = perUnit(r.roas, cur)
  return [
    clientHeader('Reklama hisoboti', meta),
    `💰 Reklamaga sarflandi: ${formatMoney(input.spent, cur)}`,
    `📩 ${formatCount(input.leads)} ta ariza keldi (har biriga ${approx(r.cpl, cur)})`,
    `🛒 ${formatCount(input.sales)} kishi xarid qildi (har bir xaridorga ${approx(r.cac, cur)})`,
    `💵 Savdo: ${formatMoney(r.revenue, cur)}${roasLine ? '. ' + roasLine : ''}`,
    verdict,
    `➡️ Keyingi qadam: ${step}`,
  ].join('\n')
}

export function buildClientPlanReport(plan: PlanResult, budget: number | null, meta: ReportMeta, cur: Currency): string {
  let verdict: string
  let step: string
  if (plan.status === 'profit') {
    verdict = `✅ Natija: Reja bo'yicha ${approx(plan.netProfit, cur)} sof foyda kutilmoqda`
    step = 'Reklamani boshlaymiz va birinchi haftadan keyin natijani rejaga solishtiramiz.'
  } else if (plan.status === 'loss') {
    verdict = `❌ Natija: Hozirgi raqamlarda reklama ${absApprox(plan.netProfit, cur)} zarar keltirishi mumkin`
    step = 'Har bir ariza narxini arzonlashtirish yoki ko\'proq arizani xaridga aylantirish ustida ishlaymiz.'
  } else if (plan.status === 'zero') {
    verdict = '⚠️ Natija: Reja bo\'yicha reklama o\'zini zo\'rg\'a qoplaydi'
    step = 'Arizalarni arzonroq olish yo\'llarini topib, foydani oshiramiz.'
  } else {
    verdict = 'Natija: hisoblash uchun ma\'lumot yetarli emas'
    step = 'Rejani to\'liq to\'ldiramiz.'
  }
  const roasLine = plan.roas === null ? '' : perUnit(plan.roas, cur).replace('qaytdi', 'qaytishi kutilmoqda')
  return [
    clientHeader('Reklama rejasi', meta),
    `💰 Reklama byudjeti: ${formatMoney(budget, cur)}`,
    `📩 Taxminan ${formatCount(plan.leads)} ta ariza kutilmoqda (har biriga ${approx(plan.cpl, cur)})`,
    `🛒 Taxminan ${formatCount(plan.sales)} kishi xarid qiladi (har bir xaridorga ${approx(plan.cac, cur)})`,
    `💵 Kutilayotgan savdo: ${formatMoney(plan.revenue, cur)}${roasLine ? '. ' + roasLine : ''}`,
    verdict,
    `➡️ Keyingi qadam: ${step}`,
  ].join('\n')
}
