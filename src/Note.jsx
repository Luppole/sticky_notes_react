import { memo, useRef } from 'react'
import { COLORS } from './board.js'

const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

function Note({ note, dimmed, act, autoFocus }) {
  const drag = useRef(null)
  const edit = (values, group) => act({ type: 'edit', id: note.id, values, group })

  // Follows the pointer, also outside the note and the window, until it is let go.
  const grab = (kind) => ({
    onPointerDown(event) {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      const scroll = event.currentTarget.closest('.board')
      drag.current = {
        kind, scroll, group: `${kind}-${note.id}-${event.timeStamp}`, note,
        x: event.clientX + scroll.scrollLeft, y: event.clientY + scroll.scrollTop,
      }
    },
    onPointerMove(event) {
      const from = drag.current
      if (!from) return
      const dx = event.clientX + from.scroll.scrollLeft - from.x
      const dy = event.clientY + from.scroll.scrollTop - from.y
      edit(
        from.kind === 'move'
          ? { x: from.note.x + dx, y: from.note.y + dy }
          : { width: from.note.width + dx, height: from.note.height + dy },
        from.group,
      )
    },
    onPointerUp: () => (drag.current = null),
    onPointerCancel: () => (drag.current = null),
  })

  function moveWithKeys(event) {
    const step = STEP[event.key]
    if (!step) return
    event.preventDefault()
    const by = event.shiftKey ? 50 : 10
    edit({ x: note.x + step[0] * by, y: note.y + step[1] * by }, `keys-${note.id}`)
  }

  const name = note.text.split('\n')[0].slice(0, 40) || 'empty note'
  return (
    <article
      className={`note ${note.color}${dimmed ? ' dimmed' : ''}`}
      style={{ left: note.x, top: note.y, width: note.width, height: note.height }}
      onPointerDownCapture={() => act({ type: 'raise', id: note.id })}
    >
      <header>
        <button className="grip" {...grab('move')} onKeyDown={moveWithKeys}
          aria-label={`Move ${name}. Use the arrow keys.`} />
        <div className="tools">
          {COLORS.map((color) => (
            <button key={color} className={`dot ${color}`} aria-label={`Make it ${color}`}
              aria-pressed={color === note.color} onClick={() => edit({ color })} />
          ))}
        </div>
        <button className="remove" aria-label={`Delete ${name}`} title="Delete"
          onClick={() => act({ type: 'remove', id: note.id })}>
          <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
        </button>
      </header>
      <textarea
        value={note.text} dir="auto" aria-label="Text of the note" placeholder="Write something"
        autoFocus={autoFocus} spellCheck={false}
        onChange={(event) => edit({ text: event.target.value }, `text-${note.id}`)}
      />
      <span className="corner" {...grab('resize')} title="Drag to resize" />
    </article>
  )
}

export default memo(Note)
