import { useSyncExternalStore } from 'react'
import { createStore } from '../lib/storage'

export type ThemeSetting = 'dark' | 'light' | 'system'

export interface Settings {
  theme: ThemeSetting
  editorFontSize: number
  /** Show SQL Server equivalents in lessons. */
  showDialectNotes: boolean
}

const DEFAULTS: Settings = { theme: 'dark', editorFontSize: 14, showDialectNotes: true }

export const settingsStore = createStore<Settings>('querylab.settings.v1', DEFAULTS, (raw) => ({
  ...DEFAULTS,
  ...(raw && typeof raw === 'object' ? (raw as Partial<Settings>) : {}),
}))

export function useSettings(): Settings {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get)
}

export function updateSettings(patch: Partial<Settings>) {
  settingsStore.set((s) => ({ ...s, ...patch }))
}

export function resolvedTheme(theme: ThemeSetting): 'dark' | 'light' {
  if (theme !== 'system') return theme
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function applyTheme(theme: ThemeSetting) {
  document.documentElement.dataset.theme = resolvedTheme(theme)
}
