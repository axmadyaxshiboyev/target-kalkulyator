import type { Comparison, Issue, MetricKey, Num, ResultInput, ResultMetrics } from '../lib/calc'
import { formatMoney, formatPct, formatPctNum, formatRoas, DASH, type Currency } from '../lib/format'
import { buildClientResultReport, buildResultReport } from '../lib/report'
import type { PlanFields, ReportView, ResultFields } from '../state'
import { BigMoney, Field, Hint, MoreSection, ReportBox, SplitBar, Stats, T, Verdict, type TermKey, type Tone } from './ui'

interface FormProps {
  fields: ResultFields
  set: (k: keyof ResultFields, v: string) => void
  planFields: PlanFields
  setPlan: (k: keyof PlanFields, v: string) => void
  cur: Currency
  onClear: () => void
  onExample: () => void
}

export function ResultForm({ fields, set, planFields, setPlan, cur, onClear, onExample }: FormProps) {
  const money = cur === 'UZS' ? "so'm" : '$'
  const extra = [fields.revenue, fields.reach].filter((v) => v.trim()).length
  return (
    <>
      <h1 className="title">Reklama natijasi</h1>
      <p className="lead">
        Reklama kabinetidagi haqiqiy raqamlarni kiriting — kalkulyator natija yaxshi yoki yomonligini va muammo qayerdaligini
        ko'rsatadi.
      </p>
      <div className="fields">
        <Field label="Sarflangan byudjet" value={fields.spent} onChange={(v) => set('spent', v)} suffix={money} example="5 000 000" />
        <Field label="Ko'rsatuvlar" value={fields.impressions} onChange={(v) => set('impressions', v)} suffix="dona" example="180 000" />
        <Field label="Kliklar" value={fields.clicks} onChange={(v) => set('clicks', v)} suffix="dona" example="2 700" />
        <Field label="Lidlar (arizalar)" value={fields.leads} onChange={(v) => set('leads', v)} suffix="dona" example="216" />
        <Field label="Sotuvlar" value={fields.sales} onChange={(v) => set('sales', v)} suffix="dona" example="22" />
        <Field label="O'rtacha chek (narx)" value={planFields.price} onChange={(v) => setPlan('price', v)} suffix={money} example="800 000" hint="Reja bilan umumiy" />
        <Field label="Marja" term="Marja" value={planFields.margin} onChange={(v) => setPlan('margin', v)} suffix="%" example="30" hint="Reja bilan umumiy" />
      </div>
      <MoreSection filled={extra}>
        <Field label="Qamrov (reach)" term="Chastota" value={fields.reach} onChange={(v) => set('reach', v)} suffix="kishi" example="120 000" hint="Chastotani hisoblash uchun" />
        <Field label="Daromad" value={fields.revenue} onChange={(v) => set('revenue', v)} suffix={money} example="17 600 000" hint="Bo'sh bo'lsa: sotuvlar × o'rtacha chek" />
      </MoreSection>
      <div className="form-actions">
        <button type="button" className="btn-fill" onClick={onExample}>Namuna qiymatlar</button>
        <button type="button" className="btn-ghost" onClick={onClear}>Tozalash</button>
      </div>
    </>
  )
}

const TERM_OF: Record<MetricKey, TermKey> = {
  cpm: 'CPM', ctr: 'CTR', cpc: 'CPC', crkl: 'CRkl', cpl: 'CPL', crls: 'CRls', cac: 'CAC', roas: 'ROAS',
}

interface ResultsProps {
  input: ResultInput
  r: ResultMetrics
  comps: Comparison[]
  issues: Issue[]
  planFilled: boolean
  onGoPlan: () => void
  cur: Currency
  client: string
  period: string
  onClient: (v: string) => void
  onPeriod: (v: string) => void
  reportView: ReportView
  onReportView: (v: ReportView) => void
}

function fmt(kind: Comparison['kind'], v: Num, cur: Currency) {
  if (kind === 'money') return formatMoney(v, cur)
  if (kind === 'pct') return formatPct(v)
  return formatRoas(v)
}

export function ResultResults(p: ResultsProps) {
  const { input, r, comps, issues, planFilled, onGoPlan, cur } = p
  const m = (v: Num) => formatMoney(v, cur)
  const hasData = input.spent !== null

  const verdict =
    r.verdict === 'good' ? <Verdict tone="good" title="YAXSHI">Reklama foyda keltirdi: {m(r.netProfit)} sof foyda.</Verdict>
    : r.verdict === 'mid' ? <Verdict tone="mid" title="O'RTACHA">Reklama o'zini oqladi, lekin foyda kam: {m(r.netProfit)}.</Verdict>
    : r.verdict === 'bad' ? <Verdict tone="bad" title="YOMON (zarar)">Reklama zarar keltirdi: {m(r.netProfit)}.</Verdict>
    : <Verdict tone="neutral" title="Natijani kiriting">Chapdagi maydonlarni to'ldiring yoki «Namuna qiymatlar» tugmasini bosing.</Verdict>

  const roasTone: Tone = r.verdict === 'good' ? 'good' : r.verdict === 'mid' ? 'mid' : r.verdict === 'bad' ? 'bad' : 'neutral'
  const tone = (k: string): Tone | undefined => {
    const c = comps.find((x) => x.key === k)
    return c?.better === true ? 'good' : c?.better === false ? 'bad' : undefined
  }

  return (
    <>
      {verdict}
      <div className="kicker">Sof foyda</div>
      <BigMoney value={r.netProfit} cur={cur} negativeRed />
      <SplitBar
        a={input.spent}
        b={r.grossProfit}
        aLabel={<>Sarflangan <b>{m(input.spent)}</b></>}
        bLabel={<>Yalpi foyda <b>{m(r.grossProfit)}</b></>}
      />
      <p className="advice">
        Daromad: <b>{m(r.revenue)}</b>
        {r.revenueEstimated && <span className="muted"> (sotuv × chek)</span>}
        {' · '}Zararsiz <T term="ROAS" />: <b>{formatRoas(r.breakEvenRoas)}</b> · Yaxshi: <b>{formatRoas(r.recRoas)}</b> dan
        {r.frequency !== null && (
          <> · <T term="Chastota" />: <b className={r.frequency > 3 ? 't-bad' : ''}>{formatPctNum(r.frequency)}</b></>
        )}
      </p>

      <Stats
        items={[
          { term: 'CPL', value: m(r.cpl), tone: tone('cpl') },
          { term: 'CAC', value: m(r.cac), tone: tone('cac') },
          { term: 'ROAS', value: formatRoas(r.roas), tone: roasTone },
          { term: 'ROI', value: formatPct(r.roi), tone: r.roi === null ? undefined : r.roi >= 0 ? 'good' : 'bad' },
        ]}
      />

      <h3 className="section-title">Reja bilan taqqoslash</h3>
      {!planFilled ? (
        <div className="callout">
          <p>Avval REJA bo'limini to'ldiring, shunda reja va natija taqqoslanadi.</p>
          <button type="button" className="btn-link" onClick={onGoPlan}>REJA bo'limiga o'tish →</button>
        </div>
      ) : null}
      {comps.length === 0 ? (
        <p className="empty">Natija raqamlarini kiriting — ko'rsatkichlar shu yerda chiqadi.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              {planFilled
                ? <tr><th>Ko'rsatkich</th><th>Reja</th><th>Natija</th><th>Farq</th></tr>
                : <tr><th>Ko'rsatkich</th><th>Natija</th></tr>}
            </thead>
            <tbody>
              {comps.map((c) => (
                <tr key={c.key}>
                  <td><span className="term">{c.label}<Hint term={TERM_OF[c.key]} /></span></td>
                  {planFilled && <td className="muted">{fmt(c.kind, c.plan, cur)}</td>}
                  <td>{fmt(c.kind, c.actual, cur)}</td>
                  {planFilled && (
                    <td className={c.better === null ? 'muted' : c.better ? 't-good' : 't-bad'}>
                      {c.better !== null && <i className={'mark ' + (c.better ? 'mark-good' : 'mark-bad')} />}
                      {c.diffPct === null ? DASH : (c.diffPct > 0 ? '+' : '') + formatPct(c.diffPct)}
                    </td>
                  )}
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
            ? 'Jiddiy muammo topilmadi — ko\'rsatkichlar yaxshi.'
            : planFilled
              ? 'Aniq muammo topilmadi. Ko\'proq ma\'lumot kiritsangiz, tahlil aniqroq bo\'ladi.'
              : 'Aniqroq tahlil uchun REJA bo\'limini to\'ldiring — natija rejaga solishtiriladi.'}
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
        clientText={buildClientResultReport(input, r, issues, { client: p.client, period: p.period }, cur)}
        proText={buildResultReport(input, r, issues, { client: p.client, period: p.period }, cur)}
        view={p.reportView}
        onView={p.onReportView}
        client={p.client}
        period={p.period}
        onClient={p.onClient}
        onPeriod={p.onPeriod}
      />
    </>
  )
}
