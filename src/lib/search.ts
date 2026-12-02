import { EXERCISES, LESSONS, LESSON_BY_ID, MODULE_BY_ID } from '../content/curriculum'
import { TABLE_DOCS } from '../content/tableDocs'
import { NAV_ITEMS } from '../components/layout/nav'

export type SearchKind = 'page' | 'lesson' | 'topic' | 'exercise' | 'table' | 'column'

export interface SearchItem {
  kind: SearchKind
  title: string
  subtitle: string
  href: string
  haystack: string
}

let cache: SearchItem[] | null = null

export function searchIndex(): SearchItem[] {
  if (cache) return cache
  const items: SearchItem[] = []
  for (const n of NAV_ITEMS) items.push({ kind: 'page', title: n.label, subtitle: 'Page', href: n.to, haystack: n.label.toLowerCase() })
  for (const l of LESSONS) {
    const mod = MODULE_BY_ID[l.moduleId]
    items.push({
      kind: 'lesson',
      title: `${l.number} ${l.title}`,
      subtitle: `Lesson · ${mod?.title ?? ''}`,
      href: `/lessons/${l.id}`,
      haystack: [l.title, l.summary, ...l.topics, mod?.title].join(' ').toLowerCase(),
    })
    for (const c of l.concepts) {
      items.push({
        kind: 'topic',
        title: c.title,
        subtitle: `Section in ${l.number} ${l.title}`,
        href: `/lessons/${l.id}#${c.id}`,
        haystack: [c.title, l.title].join(' ').toLowerCase(),
      })
    }
  }
  for (const e of EXERCISES) {
    const l = LESSON_BY_ID[e.lessonId]
    items.push({
      kind: 'exercise',
      title: e.title,
      subtitle: `Exercise · ${e.difficulty} · ${l?.title ?? e.topic}`,
      href: `/practice/${e.id}`,
      haystack: [e.title, e.topic, e.difficulty, e.statement, l?.title].join(' ').toLowerCase(),
    })
  }
  for (const t of TABLE_DOCS) {
    items.push({ kind: 'table', title: t.name, subtitle: `Table · ${t.description}`, href: `/explorer/${t.name}`, haystack: `${t.name} ${t.description}`.toLowerCase() })
    for (const [col, desc] of Object.entries(t.columns)) {
      items.push({ kind: 'column', title: `${t.name}.${col}`, subtitle: `Column · ${desc}`, href: `/explorer/${t.name}`, haystack: `${col} ${t.name}.${col} ${desc}`.toLowerCase() })
    }
  }
  cache = items
  return items
}

const KIND_WEIGHT: Record<SearchKind, number> = { page: 6, lesson: 5, topic: 3, exercise: 2, table: 4, column: 1 }

export function search(query: string, limit = 30): SearchItem[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return searchIndex()
    .map((item) => {
      if (!words.every((w) => item.haystack.includes(w))) return null
      const title = item.title.toLowerCase()
      let score = KIND_WEIGHT[item.kind]
      if (title.startsWith(words[0])) score += 8
      if (words.every((w) => title.includes(w))) score += 6
      return { item, score }
    })
    .filter((x): x is { item: SearchItem; score: number } => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item)
}
