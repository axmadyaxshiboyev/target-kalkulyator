import type { Num, PlanInput, PlanResult } from '../lib/calc'
import { formatCount, formatMoney, formatPct, formatRoas, type Currency } from '../lib/format'
import { buildClientPlanReport, buildPlanReport, planAdvice } from '../lib/report'
import type { PlanFields, ReportView } from '../state'
import { BigMoney, Field, MoreSection, ReportBox, SplitBar, Stats, T, Verdict, type Tone } from './ui'

/** Past qiymat yaxshi bo'lgan ko'rsatkich uchun ton (CPL, CAC). */
function toneLow(v: Num, rec: Num, max: Num): Tone {
  if (v === null || rec === null || max === null) return 'neutral'
  if (v <= rec) return 'good'
  if (v <= max) return 'mid'
  return 'bad'
}
function toneHigh(v: Num, rec: Num, min: Num): Tone {
  if (v === null || rec === null || min === null) return 'neutral'
  if (v >= rec) return 'good'
  if (v >= min) return 'mid'
  return 'bad'
}

interface FormProps {
  fields: PlanFields
  set: (k: keyof PlanFields, v: string) => void
  cur: Currency
  onClear: () => void
  onExample: () => void
}

export function PlanForm({ fields, set, cur, onClear, onExample }: FormProps) {
  const money = cur === 'UZS' ? "so'm" : '$'
  return (
    <>
      <h1 className="title">Reklama rejasi</h1>
      <p className="lead">
        Byudjet va kutilayotgan konversiyalarni kiriting — kalkulyator yaxshi target uchun qanday CPL, CAC va ROAS kerakligini
        hisoblaydi.
      </p>
      <div className="fields">
        <Field label="Reklama byudjeti" value={fields.budget} onChange={(v) => set('budget', v)} suffix={money} example="5 000 000" />
        <Field label="O'rtacha chek (narx)" value={fields.price} onChange={(v) => set('price', v)} suffix={money} example="800 000" />
        <Field label="Marja" term="Marja" value={fields.margin} onChange={(v) => set('margin', v)} suffix="%" example="30" />
        <Field label="CPM" term="CPM" value={fields.cpm} onChange={(v) => set('cpm', v)} suffix={money} example="30 000" hint="1000 ko'rsatuv narxi" />
        <Field label="CTR" term="CTR" value={fields.ctr} onChange={(v) => set('ctr', v)} suffix="%" example="1,5" />
        <Field label="Klik → lid" term="CRkl" value={fields.crkl} onChange={(v) => set('crkl', v)} suffix="%" example="8" />
        <Field label="Lid → sotuv" term="CRls" value={fields.crls} onChange={(v) => set('crls', v)} suffix="%" example="10" />
      </div>
      <MoreSection filled={fields.target.trim() ? 1 : 0}>
        <Field label="Maqsad: necha sotuv kerak" value={fields.target} onChange={(v) => set('target', v)} suffix="dona" example="30" hint="Kerakli byudjetni teskari hisoblaydi" />
      </MoreSection>
      <div className="form-actions">
        <button type="button" className="btn-fill" onClick={onExample}>Namuna qiymatlar</button>
        <button type="button" className="btn-ghost" onClick={onClear}>Tozalash</button>
      </div>
    </>
  )
}

interface ResultsProps {
  input: PlanInput
  plan: PlanResult
  cur: Currency
  client: string
  period: string
  onClient: (v: string) => void
  onPeriod: (v: string) => void
  reportView: ReportView
  onReportView: (v: ReportView) => void
}

export function PlanResults({ input, plan, cur, client, period, onClient, onPeriod, reportView, onReportView }: ResultsProps) {
  const m = (v: Num) => formatMoney(v, cur)
  const verdict =
    plan.status === 'profit' ? <Verdict tone="good" title="Reja foydali">{planAdvice(plan, cur)}</Verdict>
    : plan.status === 'loss' ? <Verdict tone="bad" title="Reja zarar keltiradi">{planAdvice(plan, cur)}</Verdict>
    : plan.status === 'zero' ? <Verdict tone="mid" title="Zararsizlik nuqtasi">{planAdvice(plan, cur)}</Verdict>
    : <Verdict tone="neutral" title="Rejani to'ldiring">Chapdagi maydonlarni to'ldiring yoki «Namuna qiymatlar» tugmasini bosing.</Verdict>

  const roiTone: Tone = plan.roi === null ? 'neutral' : plan.roi > 0 ? 'good' : plan.roi < 0 ? 'bad' : 'mid'

  return (
    <>
      {verdict}
      <div className="kicker">Kutilayotgan daromad</div>
      <BigMoney value={plan.revenue} cur={cur} />
      <SplitBar
        a={input.budget}
        b={plan.grossProfit}
        aLabel={<>Byudjet <b>{m(input.budget)}</b></>}
        bLabel={<>Yalpi foyda <b>{m(plan.grossProfit)}</b></>}
      />
      <p className="advice">
        Sof foyda: <b className={plan.netProfit !== null && plan.netProfit < 0 ? 't-bad' : 't-good'}>{m(plan.netProfit)}</b>
      </p>

      <Stats
        items={[
          { term: 'CPL', value: m(plan.cpl), tone: toneLow(plan.cpl, plan.recCpl, plan.maxCpl) },
          { term: 'CAC', value: m(plan.cac), tone: toneLow(plan.cac, plan.recCac, plan.breakEvenCac) },
          { term: 'ROAS', value: formatRoas(plan.roas), tone: toneHigh(plan.roas, plan.recRoas, plan.breakEvenRoas) },
          { term: 'ROI', value: formatPct(plan.roi), tone: roiTone },
        ]}
      />

      <h3 className="section-title">Yaxshi target uchun maqsadli ko'rsatkichlar</h3>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Ko'rsatkich</th><th>Reja</th><th>Zararsiz chegara</th><th>Tavsiya</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><T term="CPL" /></td>
              <td className={'t-' + toneLow(plan.cpl, plan.recCpl, plan.maxCpl)}>{m(plan.cpl)}</td>
              <td>≤ {m(plan.maxCpl)}</td>
              <td className="t-good">≤ {m(plan.recCpl)}</td>
            </tr>
            <tr>
              <td><T term="CAC" /></td>
              <td className={'t-' + toneLow(plan.cac, plan.recCac, plan.breakEvenCac)}>{m(plan.cac)}</td>
              <td>≤ {m(plan.breakEvenCac)}</td>
              <td className="t-good">≤ {m(plan.recCac)}</td>
            </tr>
            <tr>
              <td><T term="ROAS" /></td>
              <td className={'t-' + toneHigh(plan.roas, plan.recRoas, plan.breakEvenRoas)}>{formatRoas(plan.roas)}</td>
              <td>≥ {formatRoas(plan.breakEvenRoas)}</td>
              <td className="t-good">≥ {formatRoas(plan.recRoas)}</td>
            </tr>
            <tr><td><T term="CPC" /></td><td>{m(plan.cpc)}</td><td colSpan={2} className="muted">reja bo'yicha</td></tr>
            <tr><td><T term="CTR" /></td><td>{formatPct(plan.ctrPct)}</td><td colSpan={2} className="muted">reja bo'yicha</td></tr>
            <tr><td><T term="CPM" /></td><td>{m(plan.cpm)}</td><td colSpan={2} className="muted">reja bo'yicha</td></tr>
          </tbody>
        </table>
      </div>
      <p className="note">Tavsiya qiymatlar zararsizlik chegarasidan 30% xavfsizlik zaxirasi bilan hisoblangan.</p>

      <h3 className="section-title">Reja voronkasi</h3>
      <div className="table-wrap">
        <table className="table table-2">
          <tbody>
            <tr><td>Ko'rsatuvlar</td><td>{formatCount(plan.impressions)}</td></tr>
            <tr><td>Kliklar</td><td>{formatCount(plan.clicks)}</td></tr>
            <tr><td>Lidlar (arizalar)</td><td>{formatCount(plan.leads)}</td></tr>
            <tr><td>Sotuvlar</td><td>{formatCount(plan.sales)}</td></tr>
            <tr><td>Daromad</td><td>{m(plan.revenue)}</td></tr>
            <tr><td>Yalpi foyda (daromad × marja)</td><td>{m(plan.grossProfit)}</td></tr>
            <tr><td>Reklamadan sof foyda</td><td className={plan.netProfit !== null && plan.netProfit < 0 ? 't-bad' : ''}>{m(plan.netProfit)}</td></tr>
          </tbody>
        </table>
      </div>

      {plan.reverse && (
        <>
          <h3 className="section-title">Teskari hisob: {formatCount(input.targetSales ?? null)} ta sotuv uchun</h3>
          <div className="table-wrap">
            <table className="table table-2">
              <tbody>
                <tr><td>Kerakli lidlar</td><td>{formatCount(plan.reverse.requiredLeads)}</td></tr>
                <tr><td>Kerakli byudjet (tavsiya CAC bo'yicha)</td><td className="t-good">{m(plan.reverse.budgetByRecCac)}</td></tr>
                <tr><td>Kerakli byudjet (reja CPL bo'yicha)</td><td>{m(plan.reverse.budgetByPlanCpl)}</td></tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      <ReportBox
        clientText={buildClientPlanReport(plan, input.budget, { client, period }, cur)}
        proText={buildPlanReport(plan, input.budget, { client, period }, cur)}
        view={reportView}
        onView={onReportView}
        client={client}
        period={period}
        onClient={onClient}
        onPeriod={onPeriod}
      />
    </>
  )
}
