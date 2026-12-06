import type { Num } from './calc'

export type Currency = 'UZS' | 'USD'

export const DASH = '—'

const ok = (v: Num | undefined): v is number => v !== null && v !== undefined && Number.isFinite(v)

/** 5000000 → "5 000 000"; kasr ajratgichi vergul. */
export function groupNumber(n: number, decimals = 0): string {
  const fixed = Math.abs(n).toFixed(decimals)
  const [int, frac] = fixed.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  const sign = n < 0 && Number(fixed) !== 0 ? '−' : ''
  return sign + grouped + (frac ? ',' + frac : '')
}

/** Pul: so'mda butun, USD da kichik summalar uchun 2 kasr. */
export function moneyParts(v: Num, cur: Currency): { num: string; symbol: string } | null {
  if (!ok(v)) return null
  let decimals = 0
  if (cur === 'USD' && Math.abs(v) < 1000 && Math.round(v) !== v) decimals = 2
  if (cur === 'UZS' && Math.abs(v) < 10 && Math.round(v) !== v) decimals = 2
  return { num: groupNumber(v, decimals), symbol: cur === 'UZS' ? "so'm" : '$' }
}

export function formatMoney(v: Num, cur: Currency): string {
  const p = moneyParts(v, cur)
  if (!p) return DASH
  return cur === 'USD' ? (p.num.startsWith('−') ? '−$' + p.num.slice(1) : '$' + p.num) : `${p.num} so'm`
}

/** Dona (ko'rsatuv, klik, lid): butun bo'lsa butun, aks holda 1 kasr. */
export function formatCount(v: Num): string {
  if (!ok(v)) return DASH
  const r = Math.round(v)
  if (Math.abs(v - r) < 0.05 || Math.abs(v) >= 1000) return groupNumber(r)
  return groupNumber(v, 1)
}

/** Foiz 1–2 kasr bilan: 1,5 → "1,5"; 1,333 → "1,33". */
export function formatPctNum(v: Num): string {
  if (!ok(v)) return DASH
  const two = groupNumber(v, 2)
  return two.endsWith('0') ? two.slice(0, -1) : two
}

export function formatPct(v: Num): string {
  const s = formatPctNum(v)
  return s === DASH ? s : s + '%'
}

/** ROAS: 3,2 → "3,20x" */
export function formatRoas(v: Num): string {
  if (!ok(v)) return DASH
  return groupNumber(v, 2) + 'x'
}

/** Foydalanuvchi kiritgan matnni songa: "5 000 000" → 5000000, "1,5" → 1.5 */
export function parseInput(raw: string | undefined): Num {
  if (raw === undefined) return null
  const s = raw.replace(/[\s\u00a0']/g, '').replace(',', '.')
  if (s === '' || s === '-' || s === '.') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/** Kiritish maydonini chiroyli ko'rinishga keltirish (blur paytida). */
export function prettyInput(raw: string): string {
  const n = parseInput(raw)
  if (n === null) return raw.trim()
  const decimals = Math.round(n) === n ? 0 : Math.min(4, (String(n).split('.')[1] ?? '').length)
  return groupNumber(n, decimals).replace('−', '-')
}
