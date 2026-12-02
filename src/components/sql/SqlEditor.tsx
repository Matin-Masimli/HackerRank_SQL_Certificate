import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import {
  EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers,
  placeholder as placeholderExt,
} from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { bracketMatching, indentOnInput, syntaxHighlighting } from '@codemirror/language'
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete'
import { PostgreSQL, sql } from '@codemirror/lang-sql'
import { classHighlighter } from '@lezer/highlight'
import { cn } from '../../lib/cn'

export interface SqlEditorHandle {
  focus(): void
  insert(text: string): void
  /** Selected text, or the whole document when nothing is selected. */
  getSelectionOrAll(): string
}

export interface SqlEditorProps {
  value: string
  onChange?: (value: string) => void
  onRun?: () => void
  /** table name -> column names, used for autocomplete. */
  schema?: Record<string, string[]>
  fontSize?: number
  readOnly?: boolean
  ariaLabel?: string
  placeholder?: string
  className?: string
  minHeight?: number
  autoFocus?: boolean
}

export const SqlEditor = forwardRef<SqlEditorHandle, SqlEditorProps>(function SqlEditor(
  { value, onChange, onRun, schema, fontSize = 14, readOnly, ariaLabel = 'SQL editor', placeholder, className, minHeight = 180, autoFocus },
  ref,
) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const onChangeRef = useRef(onChange)
  const onRunRef = useRef(onRun)
  onChangeRef.current = onChange
  onRunRef.current = onRun
  const langConf = useRef(new Compartment())
  const themeConf = useRef(new Compartment())
  const readOnlyConf = useRef(new Compartment())

  useEffect(() => {
    if (!host.current) return
    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        autocompletion({ icons: false }),
        syntaxHighlighting(classHighlighter),
        langConf.current.of(sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true })),
        themeConf.current.of(EditorView.theme({ '&': { fontSize: `${fontSize}px` } })),
        readOnlyConf.current.of([EditorState.readOnly.of(!!readOnly), EditorView.editable.of(!readOnly)]),
        Prec.highest(
          keymap.of([
            {
              key: 'Mod-Enter',
              run: () => {
                onRunRef.current?.()
                return true
              },
            },
            {
              key: 'Shift-Enter',
              run: () => {
                onRunRef.current?.()
                return true
              },
            },
          ]),
        ),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
        placeholder ? placeholderExt(placeholder) : [],
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel, 'aria-multiline': 'true' }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) onChangeRef.current?.(u.state.doc.toString())
        }),
      ],
    })
    view.current = new EditorView({ state, parent: host.current })
    if (autoFocus) view.current.focus()
    return () => {
      view.current?.destroy()
      view.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the document in sync when the value changes from outside (reset, load solution).
  useEffect(() => {
    const v = view.current
    if (!v) return
    const current = v.state.doc.toString()
    if (current !== value) v.dispatch({ changes: { from: 0, to: current.length, insert: value } })
  }, [value])

  useEffect(() => {
    view.current?.dispatch({ effects: langConf.current.reconfigure(sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true })) })
  }, [schema])

  useEffect(() => {
    view.current?.dispatch({ effects: themeConf.current.reconfigure(EditorView.theme({ '&': { fontSize: `${fontSize}px` } })) })
  }, [fontSize])

  useEffect(() => {
    view.current?.dispatch({
      effects: readOnlyConf.current.reconfigure([EditorState.readOnly.of(!!readOnly), EditorView.editable.of(!readOnly)]),
    })
  }, [readOnly])

  useImperativeHandle(ref, () => ({
    focus: () => view.current?.focus(),
    insert: (text: string) => {
      const v = view.current
      if (!v) return
      const { from, to } = v.state.selection.main
      v.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length } })
      v.focus()
    },
    getSelectionOrAll: () => {
      const v = view.current
      if (!v) return value
      const { from, to } = v.state.selection.main
      return from === to ? v.state.doc.toString() : v.state.sliceDoc(from, to)
    },
  }))

  return (
    <div
      ref={host}
      className={cn('ql-editor overflow-auto', className)}
      style={{ minHeight }}
      data-testid="sql-editor"
    />
  )
})
