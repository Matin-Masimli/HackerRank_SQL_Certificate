import { Info, Lightbulb, TriangleAlert } from 'lucide-react'
import type { Block } from '../../content/types'
import { Inline } from './Inline'
import { SqlCode } from '../sql/SqlCode'
import { cn } from '../../lib/cn'

const CALLOUT = {
  info: { icon: Info, cls: 'border-info/30 bg-info-soft', iconCls: 'text-info' },
  tip: { icon: Lightbulb, cls: 'border-accent-line bg-accent-soft', iconCls: 'text-accent' },
  warning: { icon: TriangleAlert, cls: 'border-warning/30 bg-warning-soft', iconCls: 'text-warning' },
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-4">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  )
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'p':
      return (
        <p className="text-[15px] leading-[1.75] text-muted">
          <Inline text={block.text} />
        </p>
      )
    case 'h3':
      return <h3 className="pt-2 text-[16px] font-semibold text-fg">{block.text}</h3>
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul'
      return (
        <Tag className={cn('space-y-1.5 pl-5 text-[15px] leading-[1.7] text-muted', block.ordered ? 'list-decimal' : 'list-disc marker:text-subtle')}>
          {block.items.map((item, i) => (
            <li key={i} className="pl-1">
              <Inline text={item} />
            </li>
          ))}
        </Tag>
      )
    }
    case 'callout': {
      const c = CALLOUT[block.tone]
      const Icon = c.icon
      return (
        <div className={cn('flex gap-3 rounded-lg border px-4 py-3', c.cls)}>
          <Icon size={17} className={cn('mt-0.5 shrink-0', c.iconCls)} aria-hidden />
          <div className="text-[14.5px] leading-relaxed text-fg">
            {block.title && <div className="mb-0.5 font-semibold">{block.title}</div>}
            <Inline text={block.text} />
          </div>
        </div>
      )
    }
    case 'code':
      return <SqlCode sql={block.sql} caption={block.caption} />
    case 'table':
      return (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-[13.5px]">
            {block.caption && <caption className="border-b border-line bg-surface-2 px-4 py-2 text-left text-[12.5px] font-medium text-subtle">{block.caption}</caption>}
            <thead className="bg-surface-2">
              <tr>
                {block.headers.map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-2 font-semibold text-fg">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i} className="border-t border-line align-top">
                  {r.map((cell, j) => (
                    <td key={j} className="px-4 py-2 text-muted">
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}
