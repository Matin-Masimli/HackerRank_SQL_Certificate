import { useState } from 'react'
import { Check, Play, X } from 'lucide-react'
import type { Mistake } from '../../content/types'
import { Inline } from './Inline'
import { SqlCode } from '../sql/SqlCode'
import { RunResult, type RunState } from '../sql/RunResult'
import { Button } from '../ui/Button'
import { dbClient } from '../../db/client'

export function MistakeCard({ mistake, index }: { mistake: Mistake; index: number }) {
  const [wrong, setWrong] = useState<RunState>({ status: 'idle' })
  const [fixed, setFixed] = useState<RunState>({ status: 'idle' })
  const runBoth = async () => {
    if (mistake.wrongSql) {
      setWrong({ status: 'running' })
      const o = await dbClient.runReference(mistake.wrongSql, 100)
      setWrong({ status: 'done', outcome: o, sql: mistake.wrongSql })
    }
    if (mistake.fixedSql) {
      setFixed({ status: 'running' })
      const o = await dbClient.runReference(mistake.fixedSql, 100)
      setFixed({ status: 'done', outcome: o, sql: mistake.fixedSql })
    }
  }
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <h3 className="flex items-start gap-2 text-[15.5px] font-semibold text-fg">
        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-warning-soft text-[11px] font-bold text-warning">{index + 1}</span>
        {mistake.title}
      </h3>
      <p className="mt-2 text-[15px] leading-[1.75] text-muted">
        <Inline text={mistake.explanation} />
      </p>
      {(mistake.wrongSql || mistake.fixedSql) && (
        <div className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-2">
          {mistake.wrongSql && (
            <div className="min-w-0 space-y-2">
              <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-danger">
                <X size={14} aria-hidden /> Incorrect
              </div>
              <SqlCode sql={mistake.wrongSql} caption="Incorrect" tone="wrong" lineNumbers={false} />
              {wrong.status !== 'idle' && <RunResult state={wrong} maxHeight={220} />}
            </div>
          )}
          {mistake.fixedSql && (
            <div className="min-w-0 space-y-2">
              <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-success">
                <Check size={14} aria-hidden /> Corrected
              </div>
              <SqlCode sql={mistake.fixedSql} caption="Corrected" tone="right" lineNumbers={false} />
              {fixed.status !== 'idle' && <RunResult state={fixed} maxHeight={220} />}
            </div>
          )}
        </div>
      )}
      {mistake.runnable && (
        <Button className="mt-3" size="sm" variant="secondary" icon={<Play size={13} />} onClick={runBoth} loading={wrong.status === 'running' || fixed.status === 'running'}>
          Run both and compare the real results
        </Button>
      )}
    </div>
  )
}
