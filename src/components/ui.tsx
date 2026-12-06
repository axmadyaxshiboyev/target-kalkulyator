import { useState, type ReactNode } from 'react'
import type { Num } from '../lib/calc'
import { DASH, moneyParts, prettyInput, type Currency } from '../lib/format'

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  suffix?: string
  placeholder?: string
  hint?: string
  text?: boolean
}

export function Field({ label, value, onChange, suffix, placeholder, hint, text }: FieldProps) {
  const id = 'f-' + label.replace(/[^a-z0-9]/gi, '').toLowerCase()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-row">
        <input
          id={id}
          type="text"
          inputMode={text ? 'text' : 'decimal'}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onBlur={text ? undefined : () => onChange(prettyInput(value))}
        />
        {suffix && <span className="suffix">{suffix}</span>}
      </div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  )
}

/** Matn o'zgarganda yengil fade. */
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
        {cur === 'UZS' && <span className="big-sym">{p.symbol}</span>}
      </Fade>
    </div>
  )
}

export type Tone = 'good' | 'mid' | 'bad' | 'neutral'

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>
}

/** Ikki rangli yupqa progress bar. */
export function SplitBar({
  a, b, aLabel, bLabel,
}: { a: Num; b: Num; aLabel: ReactNode; bLabel: ReactNode }) {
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

export function Stats({ items }: { items: { label: string; value: string; tone?: Tone }[] }) {
  return (
    <div className="stats">
      {items.map((it) => (
        <div className="stat" key={it.label}>
          <div className="stat-label">{it.label}</div>
          <div className={'stat-value' + (it.tone ? ' t-' + it.tone : '')}>
            <Fade k={it.value}>{it.value}</Fade>
          </div>
        </div>
      ))}
    </div>
  )
}

export function ReportBox({
  text, client, period, onClient, onPeriod,
}: {
  text: string
  client: string
  period: string
  onClient: (v: string) => void
  onPeriod: (v: string) => void
}) {
  const [copied, setCopied] = useState(false)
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
        <Field label="Mijoz nomi" value={client} onChange={onClient} placeholder="Masalan: Gulnoza Beauty" text />
        <Field label="Davr" value={period} onChange={onPeriod} placeholder="Masalan: 1–30 noyabr" text />
      </div>
      <pre className="report-text">{text}</pre>
      <button type="button" className="btn-primary" onClick={copy}>
        {copied ? 'Nusxa olindi ✓' : 'Nusxa olish'}
      </button>
    </section>
  )
}
