import type { Comparison, Issue, Num, ResultInput, ResultMetrics } from '../lib/calc'
import { formatMoney, formatPct, formatPctNum, formatRoas, DASH, type Currency } from '../lib/format'
import { buildResultReport } from '../lib/report'
import type { PlanFields, ResultFields } from '../state'
import { BigMoney, Field, Pill, ReportBox, SplitBar, Stats, type Tone } from './ui'

interface FormProps {
  fields: ResultFields
  set: (k: keyof ResultFields, v: string) => void
  planFields: PlanFields
  setPlan: (k: keyof PlanFields, v: string) => void
  cur: Currency
  onClear: () => void
}

export function ResultForm({ fields, set, planFields, setPlan, cur, onClear }: FormProps) {
  const money = cur === 'UZS' ? "so'm" : '$'
  return (
    <>
      <h1 className="title">Reklama natijasi</h1>
      <p className="lead">
        Reklama kabinetidagi haqiqiy raqamlarni kiriting — kalkulyator natija yaxshi yoki yomonligini va muammo qayerdaligini
        ko'rsatadi.
      </p>
      <div className="fields">
        <Field label="Sarflangan byudjet" value={fields.spent} onChange={(v) => set('spent', v)} suffix={money} placeholder="5 000 000" />
        <Field label="Ko'rsatuvlar" value={fields.impressions} onChange={(v) => set('impressions', v)} suffix="dona" placeholder="166 667" />
        <Field label="Kliklar" value={fields.clicks} onChange={(v) => set('clicks', v)} suffix="dona" placeholder="2 500" />
        <Field label="Lidlar" value={fields.leads} onChange={(v) => set('leads', v)} suffix="dona" placeholder="200" />
        <Field label="Sotuvlar" value={fields.sales} onChange={(v) => set('sales', v)} suffix="dona" placeholder="20" />
        <Field
          label="Daromad (ixtiyoriy)"
          value={fields.revenue}
          onChange={(v) => set('revenue', v)}
          suffix={money}
          placeholder="Bo'sh bo'lsa: sotuv × chek"
        />
        <Field label="O'rtacha chek (narx)" value={planFields.price} onChange={(v) => setPlan('price', v)} suffix={money} placeholder="800 000" hint="Reja bilan umumiy" />
        <Field label="Marja" value={planFields.margin} onChange={(v) => setPlan('margin', v)} suffix="%" placeholder="30" hint="Reja bilan umumiy" />
        <Field label="Qamrov / reach (ixtiyoriy)" value={fields.reach} onChange={(v) => set('reach', v)} suffix="kishi" placeholder="50 000" hint="Chastotani hisoblash uchun" />
      </div>
      <div className="form-actions">
        <button type="button" className="btn-ghost" onClick={onClear}>Tozalash</button>
      </div>
    </>
  )
}

interface ResultsProps {
  input: ResultInput
  r: ResultMetrics
  comps: Comparison[]
  issues: Issue[]
  cur: Currency
  client: string
  period: string
  onClient: (v: string) => void
  onPeriod: (v: string) => void
}

function fmt(kind: Comparison['kind'], v: Num, cur: Currency) {
  if (kind === 'money') return formatMoney(v, cur)
  if (kind === 'pct') return formatPct(v)
  return formatRoas(v)
}

export function ResultResults({ input, r, comps, issues, cur, client, period, onClient, onPeriod }: ResultsProps) {
  const m = (v: Num) => formatMoney(v, cur)
  const hasData = input.spent !== null
  const verdictPill =
    r.verdict === 'good' ? <Pill tone="good">YAXSHI</Pill>
    : r.verdict === 'mid' ? <Pill tone="mid">O'RTACHA (kam foyda)</Pill>
    : r.verdict === 'bad' ? <Pill tone="bad">YOMON (zarar)</Pill>
    : <Pill tone="neutral">Ma'lumot yetarli emas</Pill>

  const roasTone: Tone = r.verdict === 'good' ? 'good' : r.verdict === 'mid' ? 'mid' : r.verdict === 'bad' ? 'bad' : 'neutral'
  const tone = (k: string): Tone | undefined => {
    const c = comps.find((x) => x.key === k)
    return c?.better === true ? 'good' : c?.better === false ? 'bad' : undefined
  }

  return (
    <>
      <div className="kicker">Sof foyda</div>
      <BigMoney value={r.netProfit} cur={cur} negativeRed />
      <SplitBar
        a={input.spent}
        b={r.grossProfit}
        aLabel={<>Sarflangan <b>{m(input.spent)}</b></>}
        bLabel={<>Yalpi foyda <b>{m(r.grossProfit)}</b></>}
      />
      <div className="status">
        {verdictPill}
        <span className="status-text">
          Daromad: <b>{m(r.revenue)}</b>
          {r.revenueEstimated && <span className="muted"> (sotuv × chek)</span>}
        </span>
      </div>
      <p className="advice">
        Zararsizlik ROAS: <b>{formatRoas(r.breakEvenRoas)}</b> · Yaxshi natija: <b>{formatRoas(r.recRoas)}</b> va undan yuqori
        {r.frequency !== null && <> · Chastota: <b>{formatPctNum(r.frequency)}</b></>}
      </p>

      <Stats
        items={[
          { label: 'CPL', value: m(r.cpl), tone: tone('cpl') },
          { label: 'CAC', value: m(r.cac), tone: tone('cac') },
          { label: 'ROAS', value: formatRoas(r.roas), tone: roasTone },
          { label: 'ROI', value: formatPct(r.roi), tone: r.roi === null ? undefined : r.roi >= 0 ? 'good' : 'bad' },
        ]}
      />

      <h3 className="section-title">Reja bilan taqqoslash</h3>
      {comps.length === 0 ? (
        <p className="empty">Natija raqamlarini kiriting — ko'rsatkichlar shu yerda rejaga solishtiriladi.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Ko'rsatkich</th><th>Reja</th><th>Natija</th><th>Farq</th></tr>
            </thead>
            <tbody>
              {comps.map((c) => (
                <tr key={c.key}>
                  <td>{c.label}</td>
                  <td className="muted">{fmt(c.kind, c.plan, cur)}</td>
                  <td>{fmt(c.kind, c.actual, cur)}</td>
                  <td className={c.better === null ? 'muted' : c.better ? 't-good' : 't-bad'}>
                    {c.better !== null && <i className={'mark ' + (c.better ? 'mark-good' : 'mark-bad')} />}
                    {c.diffPct === null ? DASH : (c.diffPct > 0 ? '+' : '') + formatPct(c.diffPct)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3 className="section-title">Muammo qayerda?</h3>
      {!hasData ? (
        <p className="empty">Tahlil uchun kamida sarflangan byudjet va voronka raqamlarini kiriting.</p>
      ) : issues.length === 0 ? (
        <p className="empty ok">
          {r.verdict === 'good'
            ? 'Jiddiy muammo topilmadi — ko\'rsatkichlar reja darajasida yoki undan yaxshi.'
            : 'Aniq muammo topilmadi. Ko\'proq ma\'lumot kiritsangiz, tahlil aniqroq bo\'ladi.'}
        </p>
      ) : (
        <ul className="issues">
          {issues.map((i) => (
            <li key={i.key}>
              <div className="issue-title">{i.title}</div>
              <div className="issue-advice">→ {i.advice}</div>
            </li>
          ))}
        </ul>
      )}

      <ReportBox
        text={buildResultReport(input, r, issues, { client, period }, cur)}
        client={client}
        period={period}
        onClient={onClient}
        onPeriod={onPeriod}
      />
    </>
  )
}
