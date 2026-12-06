import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Num } from '../lib/calc'
import { DASH, moneyParts, prettyInput, type Currency } from '../lib/format'
import type { ReportView } from '../state'

/* ---------------------------------------------------- Atamalar lug'ati */

export type TermKey = 'CPL' | 'CAC' | 'ROAS' | 'ROI' | 'CTR' | 'CPM' | 'CPC' | 'CRkl' | 'CRls' | 'Chastota' | 'Marja'

export const TERMS: Record<TermKey, { title: string; text: string; formula: string }> = {
  CPL: {
    title: 'CPL — bitta ariza narxi',
    text: 'Bitta ariza (lid) olish uchun reklamaga o\'rtacha qancha pul ketgani. Qancha past bo\'lsa, shuncha yaxshi.',
    formula: 'Byudjet ÷ Arizalar soni',
  },
  CAC: {
    title: 'CAC — bitta xaridor narxi',
    text: 'Bitta haqiqiy xaridor topish uchun reklamaga qancha pul ketgani. Qancha past bo\'lsa, shuncha yaxshi.',
    formula: 'Byudjet ÷ Sotuvlar soni',
  },
  ROAS: {
    title: 'ROAS — reklamaning qaytimi',
    text: 'Reklamaga sarflangan har 1 so\'m qancha savdo olib kelgani. Masalan, 3,5x = har 1 so\'mga 3,5 so\'m savdo.',
    formula: 'Daromad ÷ Byudjet',
  },
  ROI: {
    title: 'ROI — sof foyda foizi',
    text: 'Reklamaga sarflangan pulga nisbatan qancha sof foyda (yoki zarar) qolgani, foizda.',
    formula: '(Daromad × Marja − Byudjet) ÷ Byudjet × 100',
  },
  CTR: {
    title: 'CTR — bosish foizi',
    text: 'Reklamani ko\'rganlarning necha foizi uni bosgani. Kreativ qanchalik qiziqarli ekanini ko\'rsatadi.',
    formula: 'Kliklar ÷ Ko\'rsatuvlar × 100',
  },
  CPM: {
    title: 'CPM — 1000 ko\'rsatuv narxi',
    text: 'Reklamani 1000 marta ko\'rsatish qancha turishi. Auditoriya qanchalik qimmat ekanini ko\'rsatadi.',
    formula: 'Byudjet ÷ Ko\'rsatuvlar × 1000',
  },
  CPC: {
    title: 'CPC — bitta klik narxi',
    text: 'Reklamani bir marta bosish o\'rtacha qancha turishi.',
    formula: 'Byudjet ÷ Kliklar',
  },
  CRkl: {
    title: 'Klik → ariza konversiyasi',
    text: 'Reklamani bosib saytga kirganlarning necha foizi ariza qoldirgani. Sayt va taklif sifatini ko\'rsatadi.',
    formula: 'Arizalar ÷ Kliklar × 100',
  },
  CRls: {
    title: 'Ariza → sotuv konversiyasi',
    text: 'Ariza qoldirganlarning necha foizi haqiqatan xarid qilgani. Sotuv bo\'limi ishini ko\'rsatadi.',
    formula: 'Sotuvlar ÷ Arizalar × 100',
  },
  Chastota: {
    title: 'Chastota',
    text: 'Bitta odam reklamani o\'rtacha necha marta ko\'rgani. 3 dan oshsa, odamlar reklamadan charchay boshlaydi.',
    formula: 'Ko\'rsatuvlar ÷ Qamrov',
  },
  Marja: {
    title: 'Marja',
    text: 'Har bir sotuvdan reklama xarajatisiz qoladigan foyda ulushi (tannarx va boshqa xarajatlar ayirilgandan keyin).',
    formula: 'Foyda ÷ Narx × 100',
  },
}

/** Atama yonidagi "?" — bosilganda oddiy izoh va formula chiqadi. */
export function Hint({ term }: { term: TermKey }) {
  const [open, setOpen] = useState(false)
  const [alignRight, setAlignRight] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const t = TERMS[term]

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const toggle = () => {
    const r = ref.current?.getBoundingClientRect()
    if (r) setAlignRight(r.left > window.innerWidth - 280)
    setOpen((o) => !o)
  }

  return (
    <span className="hint-wrap" ref={ref}>
      <button type="button" className="q" aria-label={`${t.title}: izoh`} aria-expanded={open} onClick={toggle}>
        ?
      </button>
      {open && (
        <span className={'tip' + (alignRight ? ' tip-right' : '')} role="tooltip">
          <b className="tip-title">{t.title}</b>
          <span className="tip-text">{t.text}</span>
          <span className="tip-formula">Formula: {t.formula}</span>
        </span>
      )}
    </span>
  )
}

/** Atama + "?" */
export function T({ term, children }: { term: TermKey; children?: ReactNode }) {
  return (
    <span className="term">
      {children ?? term}
      <Hint term={term} />
    </span>
  )
}

/* ---------------------------------------------------------- Kiritish */

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  suffix?: string
  /** Faqat misol qiymat, masalan "5 000 000" — "masalan: " o'zi qo'shiladi. */
  example?: string
  hint?: string
  term?: TermKey
  text?: boolean
}

export function Field({ label, value, onChange, suffix, example, hint, term, text }: FieldProps) {
  const id = 'f-' + label.replace(/[^a-z0-9]/gi, '').toLowerCase()
  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        {term && <Hint term={term} />}
      </div>
      <div className="field-row">
        <input
          id={id}
          type="text"
          inputMode={text ? 'text' : 'decimal'}
          autoComplete="off"
          value={value}
          placeholder={example ? `masalan: ${example}` : undefined}
          onChange={(e) => onChange(e.target.value)}
          onBlur={text ? undefined : () => onChange(prettyInput(value))}
        />
        {suffix && <span className="suffix">{suffix}</span>}
      </div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  )
}

/** Ixtiyoriy maydonlar uchun yig'iq bo'lim. */
export function MoreSection({ children, filled }: { children: ReactNode; filled: number }) {
  return (
    <details className="more" open={filled > 0 || undefined}>
      <summary>
        Qo'shimcha <span className="more-note">ixtiyoriy maydonlar{filled > 0 ? ` · ${filled} ta to'ldirilgan` : ''}</span>
      </summary>
      <div className="fields more-fields">{children}</div>
    </details>
  )
}

/* ------------------------------------------------------------ Natijalar */

export function Fade({ children, k }: { children: ReactNode; k: string }) {
  return (
    <span key={k} className="fade">
      {children}
    </span>
  )
}

export function BigMoney({ value, cur, negativeRed }: { value: Num; cur: Currency; negativeRed?: boolean }) {
  const p = moneyParts(value, cur)
  if (!p) return <div className="big muted">{DASH}</div>
  const [int, frac] = p.num.split(',')
  const neg = negativeRed && value !== null && value < 0
  return (
    <div className={'big' + (neg ? ' neg' : '')}>
      <Fade k={p.num + cur}>
        {cur === 'USD' && <span className="big-sym pre">$</span>}
        {int}
        {frac && <span className="big-frac">,{frac}</span>}
        {cur === 'UZS' && <span className="big-sym">so'm</span>}
      </Fade>
    </div>
  )
}

export type Tone = 'good' | 'mid' | 'bad' | 'neutral'

/** Kartaning tepasidagi katta rangli hukm bloki. */
export function Verdict({ tone, title, children }: { tone: Tone; title: string; children?: ReactNode }) {
  return (
    <div className={`verdict verdict-${tone}`} role="status">
      <div className="verdict-title">{title}</div>
      {children && <div className="verdict-text">{children}</div>}
    </div>
  )
}

export function SplitBar({ a, b, aLabel, bLabel }: { a: Num; b: Num; aLabel: ReactNode; bLabel: ReactNode }) {
  const av = Math.max(0, a ?? 0)
  const bv = Math.max(0, b ?? 0)
  const total = av + bv
  const aw = total > 0 ? (av / total) * 100 : 50
  return (
    <div className="split">
      <div className="split-bar" role="img" aria-label="Taqqoslash">
        <div className="split-a" style={{ width: `${aw}%` }} />
        <div className="split-b" style={{ width: `${100 - aw}%` }} />
      </div>
      <div className="split-legend">
        <span><i className="dot dot-a" />{aLabel}</span>
        <span><i className="dot dot-b" />{bLabel}</span>
      </div>
    </div>
  )
}

export function Stats({ items }: { items: { term: TermKey; value: string; tone?: Tone }[] }) {
  return (
    <div className="stats">
      {items.map((it) => (
        <div className="stat" key={it.term}>
          <div className="stat-label"><T term={it.term} /></div>
          <div className={'stat-value' + (it.tone ? ' t-' + it.tone : '')}>
            <Fade k={it.value}>{it.value}</Fade>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------- Hisobot */

export function ReportBox({
  clientText, proText, view, onView, client, period, onClient, onPeriod,
}: {
  clientText: string
  proText: string
  view: ReportView
  onView: (v: ReportView) => void
  client: string
  period: string
  onClient: (v: string) => void
  onPeriod: (v: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const text = view === 'client' ? clientText : proText
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }
  return (
    <section className="report">
      <h3 className="section-title">Mijozga hisobot</h3>
      <div className="report-meta">
        <Field label="Mijoz nomi" value={client} onChange={onClient} example="Gulnoza Beauty" text />
        <Field label="Davr" value={period} onChange={onPeriod} example="1–30 noyabr" text />
      </div>
      <div className="segmented" role="tablist" aria-label="Hisobot turi">
        <button role="tab" aria-selected={view === 'client'} className={view === 'client' ? 'active' : ''} onClick={() => onView('client')}>
          Mijoz uchun
        </button>
        <button role="tab" aria-selected={view === 'pro'} className={view === 'pro' ? 'active' : ''} onClick={() => onView('pro')}>
          Targetolog uchun (batafsil)
        </button>
      </div>
      <pre className="report-text">{text}</pre>
      <button type="button" className="btn-primary" onClick={copy}>
        {copied ? 'Nusxa olindi ✓' : 'Nusxa olish'}
      </button>
    </section>
  )
}
