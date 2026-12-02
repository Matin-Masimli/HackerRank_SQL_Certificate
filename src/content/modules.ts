import type { ModuleInfo } from './types'

export const MODULES: ModuleInfo[] = [
  {
    id: 'joins',
    number: 1,
    title: 'Complex Joins',
    scope: 'certification',
    description: 'Combine rows from several tables: inner, outer, self and cross joins, multi-table joins, ON vs WHERE, and the duplicate-row trap.',
    scopeNote: 'Complex joins are one of the three topics HackerRank lists for the SQL (Intermediate) certification.',
  },
  {
    id: 'set-operations',
    number: 2,
    title: 'Set Operations',
    scope: 'certification',
    description: 'Stack the results of several queries with UNION and UNION ALL, and compare result sets with INTERSECT and EXCEPT.',
    scopeNote: 'Unions are a stated certification topic. INTERSECT and EXCEPT are closely related extras.',
  },
  {
    id: 'subqueries',
    number: 3,
    title: 'Subqueries and Nested Queries',
    scope: 'certification',
    description: 'Use queries inside queries: in WHERE, SELECT and FROM, with IN, EXISTS, ANY/ALL, correlated subqueries and the NULL traps.',
    scopeNote: 'Sub-queries are a stated certification topic and also a skill in the Intermediate Skills Directory.',
  },
  {
    id: 'aggregation',
    number: 4,
    title: 'Grouping and Aggregation',
    scope: 'skills-directory',
    description: 'Summarise data by one or more columns, filter groups with HAVING, and combine aggregation with joins and subqueries.',
    scopeNote: 'Listed in HackerRank’s Intermediate Skills Directory. Certification questions about joins and subqueries very often need it too.',
  },
  {
    id: 'supporting',
    number: 5,
    title: 'Supporting SQL Knowledge',
    scope: 'supporting',
    description: 'CASE expressions, NULL handling, dates, strings, arithmetic, sorting and filtering: the everyday tools inside bigger queries.',
    scopeNote: 'Not a separate test topic, but you will use these tools inside almost every join, union and subquery answer.',
  },
  {
    id: 'advanced',
    number: 6,
    title: 'Views, Indexes and Transactions',
    scope: 'skills-directory',
    description: 'Save queries as views, speed up lookups with indexes, and group changes safely with BEGIN, COMMIT and ROLLBACK.',
    scopeNote: 'Listed in the Intermediate Skills Directory, but not among the three topics the certification states. Treat this as extra knowledge.',
  },
]

export const SCOPE_LABELS: Record<ModuleInfo['scope'], { label: string; description: string }> = {
  certification: { label: 'Certification topic', description: 'One of the topics HackerRank states for the SQL (Intermediate) test: complex joins, unions and sub-queries.' },
  'skills-directory': { label: 'Skills Directory', description: 'Listed in HackerRank’s SQL Intermediate Skills Directory, but not one of the stated test topics.' },
  supporting: { label: 'Supporting', description: 'General SQL skills used inside intermediate queries.' },
}

/** Facts from the official pages, with the date they were checked. */
export const CERTIFICATION_FACTS = {
  checkedOn: '2026-12-02',
  durationMinutes: 35,
  questionCount: 2,
  statedTopics: ['Complex joins', 'Unions', 'Sub-queries'],
  skillsDirectory: ['Subqueries and nested queries', 'Grouping and aggregating data', 'Indexes', 'Views', 'Transactions'],
}
