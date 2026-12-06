import type { Num, PlanInput, PlanResult } from '../lib/calc'
import { formatCount, formatMoney, formatPct, formatRoas, type Currency } from '../lib/format'
import { buildPlanReport, planAdvice } from '../lib/report'
import type { PlanFields } from '../state'
import { BigMoney, Field, Pill, ReportBox, SplitBar, Stats, type Tone } from './ui'

interface Props {
  fields: PlanFields
  set: (k: keyof PlanFields, v: string) => void
  input: PlanInput
  plan: PlanResult
  cur: Currency
  client: string
  period: string
  onClient: (v: string) => void
  onPeriod: (v: string) => void
  onClear: () => void
  onExample: () => void
}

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

export function PlanForm({ fields, set, cur, onClear, onExample }: Pick<Props, 'fields' | 'set' | 'cur' | 'onClear' | 'onExample'>) {
  const money = cur === 'UZS' ? "so'm" : '$'
  return (
    <>
      <h1 className="title">Reklama rejasi</h1>
      <p className="lead">
        Byudjet va kutilayotgan konversiyalarni kiriting — kalkulyator yaxshi target uchun qanday CPL, CAC va ROAS kerakligini
        hisoblaydi.
      </p>
      <div className="fields">
        <Field label="Reklama byudjeti" value={fields.budget} onChange={(v) => set('budget', v)} suffix={money} placeholder="5 000 000" />
        <Field label="O'rtacha chek (narx)" value={fields.price} onChange={(v) => set('price', v)} suffix={money} placeholder="800 000" />
        <Field label="Marja" value={fields.margin} onChange={(v) => set('margin', v)} suffix="%" placeholder="30" hint="Reklamadan oldingi sof foyda ulushi" />
        <Field label="CPM (1000 ko'rsatuv narxi)" value={fields.cpm} onChange={(v) => set('cpm', v)} suffix={money} placeholder="30 000" />
        <Field label="CTR" value={fields.ctr} onChange={(v) => set('ctr', v)} suffix="%" placeholder="1,5" />
        <Field label="Klik → lid konversiyasi" value={fields.crkl} onChange={(v) => set('crkl', v)} suffix="%" placeholder="8" />
        <Field label="Lid → sotuv konversiyasi" value={fields.crls} onChange={(v) => set('crls', v)} suffix="%" placeholder="10" />
        <Field label="Maqsad: necha sotuv kerak (ixtiyoriy)" value={fields.target} onChange={(v) => set('target', v)} suffix="dona" placeholder="30" />
      </div>
      <div className="form-actions">
        <button type="button" className="btn-ghost" onClick={onClear}>Tozalash</button>
        <button type="button" className="btn-link" onClick={onExample}>Namuna qiymatlar</button>
      </div>
    </>
  )
}

export function PlanResults({ input, plan, cur, client, period, onClient, onPeriod }: Omit<Props, 'fields' | 'set' | 'onClear' | 'onExample'>) {
  const m = (v: Num) => formatMoney(v, cur)
  const statusPill =
    plan.status === 'profit' ? <Pill tone="good">Reja foydali</Pill>
    : plan.status === 'loss' ? <Pill tone="bad">Reja zarar keltiradi</Pill>
    : plan.status === 'zero' ? <Pill tone="mid">Zararsizlik nuqtasi</Pill>
    : <Pill tone="neutral">Ma'lumot yetarli emas</Pill>

  const roiTone: Tone = plan.roi === null ? 'neutral' : plan.roi > 0 ? 'good' : plan.roi < 0 ? 'bad' : 'mid'

  return (
    <>
      <div className="kicker">Kutilayotgan daromad</div>
      <BigMoney value={plan.revenue} cur={cur} />
      <SplitBar
        a={input.budget}
        b={plan.grossProfit}
        aLabel={<>Byudjet <b>{m(input.budget)}</b></>}
        bLabel={<>Yalpi foyda <b>{m(plan.grossProfit)}</b></>}
      />
      <div className="status">
        {statusPill}
        <span className="status-text">
          Sof foyda: <b className={plan.netProfit !== null && plan.netProfit < 0 ? 't-bad' : 't-good'}>{m(plan.netProfit)}</b>
        </span>
      </div>
      <p className="advice">{planAdvice(plan, cur)}</p>

      <Stats
        items={[
          { label: 'CPL', value: m(plan.cpl), tone: toneLow(plan.cpl, plan.recCpl, plan.maxCpl) },
          { label: 'CAC', value: m(plan.cac), tone: toneLow(plan.cac, plan.recCac, plan.breakEvenCac) },
          { label: 'ROAS', value: formatRoas(plan.roas), tone: toneHigh(plan.roas, plan.recRoas, plan.breakEvenRoas) },
          { label: 'ROI', value: formatPct(plan.roi), tone: roiTone },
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
              <td>CPL</td>
              <td className={'t-' + toneLow(plan.cpl, plan.recCpl, plan.maxCpl)}>{m(plan.cpl)}</td>
              <td>≤ {m(plan.maxCpl)}</td>
              <td className="t-good">≤ {m(plan.recCpl)}</td>
            </tr>
            <tr>
              <td>CAC</td>
              <td className={'t-' + toneLow(plan.cac, plan.recCac, plan.breakEvenCac)}>{m(plan.cac)}</td>
              <td>≤ {m(plan.breakEvenCac)}</td>
              <td className="t-good">≤ {m(plan.recCac)}</td>
            </tr>
            <tr>
              <td>ROAS</td>
              <td className={'t-' + toneHigh(plan.roas, plan.recRoas, plan.breakEvenRoas)}>{formatRoas(plan.roas)}</td>
              <td>≥ {formatRoas(plan.breakEvenRoas)}</td>
              <td className="t-good">≥ {formatRoas(plan.recRoas)}</td>
            </tr>
            <tr><td>CPC</td><td>{m(plan.cpc)}</td><td colSpan={2} className="muted">reja bo'yicha</td></tr>
            <tr><td>CTR</td><td>{formatPct(plan.ctrPct)}</td><td colSpan={2} className="muted">reja bo'yicha</td></tr>
            <tr><td>CPM</td><td>{m(plan.cpm)}</td><td colSpan={2} className="muted">reja bo'yicha</td></tr>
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
            <tr><td>Lidlar</td><td>{formatCount(plan.leads)}</td></tr>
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
        text={buildPlanReport(plan, input.budget, { client, period }, cur)}
        client={client}
        period={period}
        onClient={onClient}
        onPeriod={onPeriod}
      />
    </>
  )
}
