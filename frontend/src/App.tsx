import { useEffect, useRef, useState } from 'react'
import { Check, Copy, History as HistoryIcon, Keyboard, X } from 'lucide-react'
import { caption, display, initial, press, type Action } from './calculator'
import { keyboardKey, Keypad } from './Keypad'
import { History } from './History'

const help = [
  ['Numbers', '0–9   .   ,'], ['Arithmetic', '+   −   *   /'],
  ['Calculate', 'Enter or ='], ['Power', '^'], ['Square root', 'R'],
  ['Percent', '%'], ['Change sign', 'N'], ['Delete digit', 'Backspace'], ['All clear', 'Esc'],
]

function CopyButton({ value }: { value: string }) {
  const [status, setStatus] = useState<'Copy value' | 'Copied' | 'Copy failed'>('Copy value')
  useEffect(() => {
    if (status === 'Copy value') return
    const id = window.setTimeout(() => setStatus('Copy value'), 1600)
    return () => window.clearTimeout(id)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Copied')
    } catch {
      setStatus('Copy failed')
    }
  }

  return (
    <button className="icon-button copy" onClick={copy} title={status} aria-label={status}>
      {status === 'Copied' ? <Check size={17} /> : <Copy size={16} />}
      {status !== 'Copy value' && <span role="status">{status}</span>}
    </button>
  )
}

export default function App() {
  const [state, setState] = useState(initial)
  const [waiting, setWaiting] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const queue = useRef(Promise.resolve(initial))

  // Keep quick keystrokes in order even while a chained operation awaits the API.
  function send(key: Action) {
    const task = queue.current.then(previous => press(previous, key))
    queue.current = task
    const timer = window.setTimeout(() => setWaiting(true), 200)
    task.then(next => {
      window.clearTimeout(timer)
      setState(next)
      if (task === queue.current) setWaiting(false)
    })
  }

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || dialog.current?.open) return
      if (event.key === 'Enter' && event.target instanceof HTMLButtonElement &&
          event.target.matches(':focus-visible')) return
      const key = keyboardKey(event.key.length === 1 ? event.key.toLowerCase() : event.key)
      if (key) {
        event.preventDefault()
        // Once typing starts, Enter should evaluate rather than re-click a focused key.
        if (event.target instanceof HTMLButtonElement) event.target.blur()
        send(key)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  const value = display(state)
  const size = value.length > 16 ? 'long' : value.length > 10 ? 'medium' : ''
  return (
    <main>
      <section className="calculator" aria-label="Calculator">
        <header>
          <h1><img src="/forma.svg" width="32" height="32" alt="" />Forma</h1>
          <div className="vents" aria-hidden="true" />
          <a className="icon-button history-link" href="#history" aria-label="View history">
            <HistoryIcon size={20} />
          </a>
          <button className="icon-button keyboard" title="Keyboard shortcuts" aria-label="Keyboard shortcuts"
            onClick={() => dialog.current?.showModal()}>
            <Keyboard size={22} />
          </button>
        </header>
        <div className="screen">
          <div className="context">
            <CopyButton value={value} />
            {state.error
              ? <span role="alert">{state.error}</span>
              : <span>{waiting ? 'Calculating…' : caption(state)}</span>}
          </div>
          <output aria-label="Display" className={size}>{value}</output>
        </div>
        <Keypad onPress={send} selected={state.entry === '' ? state.pending?.operation : undefined} />
      </section>

      <History items={state.history} onPress={send} />

      <dialog ref={dialog} aria-labelledby="shortcuts-heading">
        <div className="paper-heading">
          <h2 id="shortcuts-heading">Keyboard shortcuts</h2>
          <button className="icon-button" aria-label="Close" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </div>
        <dl>{help.map(([label, keys]) => (
          <div key={label}><dt>{label}</dt><dd><kbd>{keys}</kbd></dd></div>
        ))}</dl>
      </dialog>
    </main>
  )
}
