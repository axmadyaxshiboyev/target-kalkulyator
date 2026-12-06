import { useMemo } from 'react'
import { compareWithPlan, computePlan, computeResult, diagnose, type PlanInput, type ResultInput } from './lib/calc'
import { parseInput } from './lib/format'
import { PlanForm, PlanResults } from './components/PlanView'
import { ResultForm, ResultResults } from './components/ResultView'
import { PLAN_EMPTY, PLAN_EXAMPLE, RESULT_EMPTY, useAppState, type PlanFields, type ResultFields } from './state'

export default function App() {
  const [s, setS] = useAppState()

  const setPlan = (k: keyof PlanFields, v: string) => setS((p) => ({ ...p, plan: { ...p.plan, [k]: v } }))
  const setResult = (k: keyof ResultFields, v: string) => setS((p) => ({ ...p, result: { ...p.result, [k]: v } }))
  const onClient = (v: string) => setS((p) => ({ ...p, client: v }))
  const onPeriod = (v: string) => setS((p) => ({ ...p, period: v }))

  const planInput: PlanInput = useMemo(
    () => ({
      budget: parseInput(s.plan.budget),
      price: parseInput(s.plan.price),
      marginPct: parseInput(s.plan.margin),
      cpm: parseInput(s.plan.cpm),
      ctrPct: parseInput(s.plan.ctr),
      crClickLeadPct: parseInput(s.plan.crkl),
      crLeadSalePct: parseInput(s.plan.crls),
      targetSales: parseInput(s.plan.target),
    }),
    [s.plan],
  )
  const plan = useMemo(() => computePlan(planInput), [planInput])

  const resultInput: ResultInput = useMemo(
    () => ({
      spent: parseInput(s.result.spent),
      impressions: parseInput(s.result.impressions),
      clicks: parseInput(s.result.clicks),
      leads: parseInput(s.result.leads),
      sales: parseInput(s.result.sales),
      revenue: parseInput(s.result.revenue),
      price: planInput.price,
      marginPct: planInput.marginPct,
      reach: parseInput(s.result.reach),
    }),
    [s.result, planInput],
  )
  const result = useMemo(() => computeResult(resultInput), [resultInput])
  const comps = useMemo(() => compareWithPlan(result, plan, planInput), [result, plan, planInput])
  const issues = useMemo(() => diagnose(result, comps), [result, comps])

  const common = { cur: s.currency, client: s.client, period: s.period, onClient, onPeriod }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <a className="logo" href="/" aria-label="Target Kalkulyator">
            <span className="logo-mark" aria-hidden>◎</span>
            Target Kalkulyator
          </a>
          <div className="header-right">
            <nav className="tabs" role="tablist" aria-label="Rejim">
              <button
                role="tab"
                aria-selected={s.mode === 'plan'}
                className={'tab' + (s.mode === 'plan' ? ' active' : '')}
                onClick={() => setS((p) => ({ ...p, mode: 'plan' }))}
              >
                Reja
              </button>
              <button
                role="tab"
                aria-selected={s.mode === 'result'}
                className={'tab' + (s.mode === 'result' ? ' active' : '')}
                onClick={() => setS((p) => ({ ...p, mode: 'result' }))}
              >
                Natija
              </button>
            </nav>
            <div className="currency" role="group" aria-label="Valyuta">
              {(['UZS', 'USD'] as const).map((c) => (
                <button
                  key={c}
                  className={'cur' + (s.currency === c ? ' active' : '')}
                  aria-pressed={s.currency === c}
                  onClick={() => setS((p) => ({ ...p, currency: c }))}
                >
                  {c === 'UZS' ? "so'm" : 'USD'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="col-form">
          {s.mode === 'plan' ? (
            <PlanForm
              fields={s.plan}
              set={setPlan}
              cur={s.currency}
              onClear={() => setS((p) => ({ ...p, plan: PLAN_EMPTY }))}
              onExample={() => setS((p) => ({ ...p, plan: PLAN_EXAMPLE }))}
            />
          ) : (
            <ResultForm
              fields={s.result}
              set={setResult}
              planFields={s.plan}
              setPlan={setPlan}
              cur={s.currency}
              onClear={() => setS((p) => ({ ...p, result: RESULT_EMPTY }))}
            />
          )}
        </section>
        <section className="col-results" aria-live="polite">
          {s.mode === 'plan' ? (
            <PlanResults input={planInput} plan={plan} {...common} />
          ) : (
            <ResultResults input={resultInput} r={result} comps={comps} issues={issues} {...common} />
          )}
        </section>
      </main>

      <footer className="footer">Target Kalkulyator · hisob-kitoblar faqat brauzeringizda bajariladi</footer>
    </div>
  )
}
