/**
 * Runs small example programs for real, sealed inside a sandboxed frame.
 * The frame has no access to this app, its saved progress or the network.
 */
export interface Program { html?: string; scripts?: Record<string, string> }
export interface TestResult { name: string; ok: boolean; error?: string; file?: string; line?: number }
export interface Run { results: TestResult[]; logs: string[]; problem?: string }
export interface AppTest { name: string; code: string }

export const SANDBOX = 'allow-scripts allow-forms'
const POLICY = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'"

/* This function is turned into text and runs inside the frame, never in the app itself. */
const HARNESS = `(() => {
  const setup = SETUP, tests = [], logs = [], real = console.log
  let problem = ""
  const show = (v) => typeof v === "string" ? JSON.stringify(v) : v && typeof v === "object" ? JSON.stringify(v) : String(v)
  const fail = (text) => { throw Object.assign(new Error(text), { plain: true }) }
  const expect = (got) => ({
    toBe: (want) => { if (!Object.is(got, want)) fail("expected " + show(want) + " but received " + show(got)) },
    toEqual: (want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail("expected " + show(want) + " but received " + show(got)) },
  })
  const test = (name, fn) => { tests.push({ name, fn }) }
  const find = (what) => document.querySelector(what) || fail("could not find " + what + " on the page")
  const kit = {
    test, expect, find,
    all: (what) => [...document.querySelectorAll(what)],
    text: (what) => find(what).textContent.replace(/\\s+/g, " ").trim(),
    type: (what, value) => { const box = find(what); box.value = value; box.dispatchEvent(new Event("input", { bubbles: true })); box.dispatchEvent(new Event("change", { bubbles: true })) },
    press: (what) => { (typeof what === "string" ? find(what) : what).click() },
  }
  Object.defineProperty(window, "academy", { value: kit })
  console.log = (...a) => { if (logs.length < 60) logs.push(a.map((v) => typeof v === "string" ? v : show(v)).join(" ")); real.apply(console, a) }
  window.addEventListener("error", (e) => { if (!problem) problem = e.message + (setup.html && e.lineno > setup.skip ? " (line " + (e.lineno - setup.skip) + ")" : "") })
  const place = (e) => {
    const found = [...String(e.stack || "").matchAll(/([\\w-]+(?:\\.test)?\\.js):(\\d+)/g)].map((m) => ({ file: m[1], line: Number(m[2]) })).filter((x) => x.file in setup.scripts)
    return found.find((x) => !x.file.includes(".test.")) || found[0] || {}
  }
  const load = (code, name) => { const s = document.createElement("script"); s.textContent = code + "\\n//# sourceURL=" + name; document.head.append(s) }
  window.addEventListener("load", async () => {
    if (!setup.id) return
    if (!setup.html) { window.test = test; window.expect = expect }
    for (const name in setup.scripts) if (name.endsWith(".js")) load(setup.scripts[name], name)
    for (const t of setup.tests) load("academy.test(" + JSON.stringify(t.name) + ", ({ expect, find, all, text, type, press }) => {" + t.code + "\\n})", "check.js")
    const results = []
    for (const t of tests) {
      try { await t.fn(kit); results.push({ name: t.name, ok: true }) }
      catch (e) { results.push({ name: t.name, ok: false, error: e && e.plain ? e.message : String(e), ...(e && e.plain ? {} : place(e)) }) }
    }
    parent.postMessage({ academy: setup.id, results, logs, problem }, "*")
  })
})()`

const HEAD = `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLICY}"><script>`
/** With an id the page reports test results. Without one it is just a live preview. */
export function pageFor(program: Program, id = '', tests: AppTest[] = []): string {
  const setup = { id, html: !!program.html, scripts: program.scripts ?? {}, tests, skip: HARNESS.split('\n').length - 1 }
  // Function replacers, so "$" inside a learner's code is never treated as a pattern.
  return HEAD + HARNESS.replace('SETUP', () => JSON.stringify(setup).replace(/</g, '\\u003c')) + '</script>' + (program.html ?? '<body>')
}

let n = 0
function once(program: Program, tests: AppTest[], wait: number): Promise<Run> {
  return new Promise((done) => {
    const id = `run-${++n}-${Date.now()}`, frame = document.createElement('iframe')
    frame.setAttribute('sandbox', SANDBOX); frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1; frame.title = 'Test run'
    Object.assign(frame.style, { position: 'fixed', left: '-2000px', top: '0', width: '700px', height: '500px', border: '0', visibility: 'hidden' })
    const finish = (r: Run) => { clearTimeout(timer); window.removeEventListener('message', hear); frame.remove(); done(r) }
    const hear = (e: MessageEvent) => { if (e.source === frame.contentWindow && e.data?.academy === id) finish({ results: e.data.results, logs: e.data.logs, problem: e.data.problem || undefined }) }
    const timer = setTimeout(() => finish({ results: [], logs: [], problem: 'The tests did not finish. Look for a loop that never ends, or a <script> or <style> that is never closed.' }), wait)
    window.addEventListener('message', hear)
    frame.srcdoc = pageFor(program, id, tests)
    document.body.append(frame)
  })
}
/** Script projects bring their own test file. */
export const runScripts = (scripts: Record<string, string>, wait = 6000) => once({ scripts }, [], wait)
/** Pages get a fresh copy for every test, so one test can never affect the next. */
export async function runApp(html: string, tests: AppTest[], wait = 6000): Promise<Run> {
  const runs = await Promise.all(tests.map((t) => once({ html }, [t], wait)))
  return { results: runs.map((r, i) => r.results[0] ?? { name: tests[i].name, ok: false, error: r.problem ?? 'The page stopped before this test could run' }), logs: [], problem: runs.find((r) => r.problem)?.problem }
}
export const passed = (r: Run | null) => !!r && r.results.length > 0 && r.results.every((x) => x.ok) && !r.problem
