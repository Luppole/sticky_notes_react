import { useEffect, useRef, useState } from 'react'
import { fromItems, joinItem, sortItems, splitItem, toItems } from './checklist.js'

/** The items of a note that is a checklist. `write(text, typing)` stores the new text. */
export default function Checklist({ text, write, autoFocus }) {
  const items = toItems(text)
  const done = items.filter((item) => item.done).length
  const list = useRef(null)
  const [caret, setCaret] = useState(autoFocus ? { at: 0, place: items[0].text.length } : null)

  useEffect(() => {
    if (!caret) return
    const field = list.current.querySelectorAll('textarea')[caret.at]
    field?.focus()
    field?.setSelectionRange(caret.place, caret.place)
  }, [caret])

  const put = (next, typing) => write(fromItems(next), typing)

  function type(at, value) {
    // Pasted lines become items of their own.
    const [first, ...rest] = value.split('\n')
    put(items.toSpliced(at, 1, { ...items[at], text: first }, ...rest.map((t) => ({ done: false, text: t }))), true)
    if (rest.length) setCaret({ at: at + rest.length, place: rest.at(-1).length })
  }

  function keys(event, at) {
    const { selectionStart: from, selectionEnd: to, value } = event.target
    const go = (next, place) => {
      event.preventDefault()
      setCaret({ at: next, place })
    }
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      put(splitItem(items, at, from, to))
      go(at + 1, 0)
    } else if (event.key === 'Backspace' && from === 0 && to === 0 && at > 0) {
      put(joinItem(items, at))
      go(at - 1, items[at - 1].text.length)
    } else if (event.key === 'ArrowUp' && from === 0 && at > 0) {
      go(at - 1, items[at - 1].text.length)
    } else if (event.key === 'ArrowDown' && from === value.length && at < items.length - 1) {
      go(at + 1, 0)
    }
  }

  return (
    <div className="checklist">
      <ul ref={list}>
        {items.map((item, at) => (
          <li key={at} className={item.done ? 'done' : undefined}>
            <input type="checkbox" checked={item.done} aria-label={item.text || 'Empty item'}
              onChange={() => put(items.with(at, { ...item, done: !item.done }))} />
            {/* The copy in data-text makes the field as tall as its text. */}
            <span className="grow" data-text={item.text} dir="auto">
              <textarea rows={1} value={item.text} dir="auto" spellCheck={false}
                aria-label={`Item ${at + 1}`} placeholder={items.length === 1 ? 'First item' : undefined}
                onChange={(event) => type(at, event.target.value)} onKeyDown={(event) => keys(event, at)} />
            </span>
          </li>
        ))}
      </ul>
      <footer>
        {done} of {items.length} done
        {done > 0 && done < items.length && (
          <button onClick={() => put(sortItems(items))}>Put done last</button>
        )}
      </footer>
    </div>
  )
}
