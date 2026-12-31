import { History as HistoryIcon, ReceiptText, Trash2 } from 'lucide-react'
import { format, type RecordItem, type Action } from './calculator'

interface Props {
  items: RecordItem[]
  onPress: (action: Action) => void
}

export function History({ items, onPress }: Props) {
  return (
    <aside className="paper" id="history" aria-label="Calculation history" tabIndex={-1}>
      <div className="paper-heading">
        <h2><HistoryIcon size={21} />History</h2>
        {items.length > 0 && (
          <button className="icon-button" aria-label="Clear history" title="Clear history"
            onClick={() => onPress('clearHistory')}>
            <Trash2 size={17} />
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <div className="empty">
          <div className="receipt"><ReceiptText size={36} strokeWidth={1.5} /></div>
          <p>No calculations yet</p>
          <span>Your results will appear here.</span>
        </div>
      ) : (
        <>
          <ol>
            {items.map(({ expression, value }, index) => (
              <li key={items.length - index}>
                <button className="record" title="Use this result" onClick={() => onPress({ recall: value })}>
                  <span>{expression} =</span>
                  <strong>{format(value)}</strong>
                </button>
              </li>
            ))}
          </ol>
          <p className="hint">Select a result to use it again.</p>
        </>
      )}
    </aside>
  )
}
