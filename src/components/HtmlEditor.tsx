import { useEffect, useRef } from 'react'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { basicSetup, EditorView } from 'codemirror'
import { html } from '@codemirror/lang-html'

// Uses the theme's own colours, so code stays readable in light and dark
const colors = HighlightStyle.define([{ tag: [t.tagName, t.keyword], color: 'var(--clay)' }, { tag: [t.string, t.attributeValue], color: 'var(--good)' }, { tag: [t.attributeName, t.propertyName, t.number, t.color, t.unit, t.atom, t.bool, t.variableName, t.definition(t.variableName)], color: 'var(--ink)' }, { tag: [t.comment, t.meta, t.angleBracket, t.documentMeta, t.processingInstruction], color: 'var(--soft)' }])
/** Starts with `initial`. To replace the text later, call the function handed to `onReady`. */
export function HtmlEditor({ initial, onChange, onReady, className = 'h-[430px]' }: { initial: string; onChange: (text: string) => void; onReady?: (replace: (text: string) => void) => void; className?: string }) {
  const host = useRef<HTMLDivElement>(null), tell = useRef(onChange); tell.current = onChange
  useEffect(() => { const v = new EditorView({ doc: initial, parent: host.current!, extensions: [basicSetup, html(), syntaxHighlighting(colors), EditorView.lineWrapping, EditorView.contentAttributes.of({ 'aria-label': 'HTML editor' }), EditorView.updateListener.of((u) => { if (u.docChanged) tell.current(u.state.doc.toString()) })] }); onReady?.((text) => v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: text } })); return () => v.destroy() }, [])
  return <div ref={host} className={className} />
}
