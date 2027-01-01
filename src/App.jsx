import { useCallback, useEffect, useRef, useState } from 'react'
import { freeSpot, matches, NEW_SIZE, parseNotes } from './board.js'
import { makeId, useBoard } from './useBoard.js'
import { useBoards } from './useBoards.js'
import Note from './Note.jsx'
import Tabs from './Tabs.jsx'

const MARGIN = 120

export default function App() {
  const all = useBoards()
  const [message, setMessage] = useState(null)
  // A new key for each board: its own notes, its own undo.
  return <Board key={all.open} all={all} message={message} setMessage={setMessage} />
}

function Board({ all, message, setMessage }) {
  const { boards, open: id, send } = all
  const { board, act, saved } = useBoard(id)
  const { notes } = board
  const [query, setQuery] = useState('')
  const [newest, setNewest] = useState(null)
  const [target, setTarget] = useState(null)
  const surface = useRef(null)
  const search = useRef(null)
  const file = useRef(null)

  function addAt(x, y) {
    const spot = freeSpot(notes, Math.max(0, Math.round(x)), Math.max(0, Math.round(y)))
    const id = makeId()
    setQuery('')
    setNewest(id)
    act({ type: 'add', note: { id, ...spot, color: notes.at(-1)?.color ?? 'yellow' } })
  }

  function addInView() {
    const view = surface.current
    addAt(view.scrollLeft + Math.min(80, view.clientWidth / 8), view.scrollTop + 60)
  }

  function addWhereClicked(event) {
    if (event.target !== event.currentTarget) return
    const box = event.currentTarget.getBoundingClientRect()
    addAt(event.clientX - box.left - NEW_SIZE.width / 2, event.clientY - box.top - 20)
  }

  // A note that is let go over the tab of another board moves there.
  const carry = useCallback((note, event, from) => {
    const tab = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-board]')
    const over = tab && tab.dataset.board !== id ? tab.dataset.board : null
    setTarget(from ? null : over)
    if (!from || !over) return
    if (!send({ ...note, x: from.note.x, y: from.note.y }, over)) return
    act({ type: 'remove', id: note.id, group: from.group })
    setMessage({ text: `Moved to ${tab.textContent}.` })
  }, [act, id, send, setMessage])

  function removeBoard(gone) {
    const back = all.remove(gone.id)
    setMessage({ text: `Deleted the board ${gone.name}.`, back })
  }

  useEffect(() => {
    const shortcuts = (event) => {
      const typing = event.target.matches?.('input, textarea')
      const command = event.ctrlKey || event.metaKey
      if (command && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        act({ type: event.shiftKey ? 'redo' : 'undo' })
      } else if (command && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        act({ type: 'redo' })
      } else if (event.key === 'Escape') {
        setQuery('')
        event.target.blur?.()
      } else if (!typing && !command && event.key === 'n') {
        event.preventDefault()
        addInView()
      } else if (!typing && !command && event.key === '/') {
        event.preventDefault()
        search.current.focus()
      }
    }
    window.addEventListener('keydown', shortcuts)
    return () => window.removeEventListener('keydown', shortcuts)
  })

  function save() {
    const { name } = boards.find((b) => b.id === id)
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ name, notes }, null, 2)], { type: 'application/json' }))
    const link = Object.assign(document.createElement('a'), {
      href: url, download: `sticky-notes-${new Date().toISOString().slice(0, 10)}.json`,
    })
    link.click()
    URL.revokeObjectURL(url)
  }

  async function open(event) {
    const [chosen] = event.target.files
    event.target.value = ''
    if (!chosen) return
    try {
      const text = await chosen.text()
      const loaded = parseNotes(text, makeId)
      const { name } = JSON.parse(text)
      const made = all.add(typeof name === 'string' ? name : chosen.name.replace(/\.json$/i, ''), loaded)
      setMessage({ text: made ? `Opened ${chosen.name} as a new board.`
        : 'This browser has no room for those notes. Delete some others first.' })
    } catch {
      setMessage({ text: 'That file has no sticky notes in it. Choose one that you saved here.' })
    }
  }

  const found = query.trim() ? notes.filter((n) => matches(n, query)).length : null
  const width = Math.max(0, ...notes.map((n) => n.x + n.width)) + MARGIN
  const height = Math.max(0, ...notes.map((n) => n.y + n.height)) + MARGIN

  return (
    <>
      <nav>
        <h1>Sticky notes</h1>
        <button className="main" onClick={addInView} title="New note (N)">New note</button>
        <button onClick={() => act({ type: 'undo' })} disabled={!board.past.length}
          title="Undo (Ctrl+Z)">Undo</button>
        <button onClick={() => act({ type: 'redo' })} disabled={!board.future.length}
          title="Redo (Ctrl+Shift+Z)">Redo</button>
        <button onClick={() => act({ type: 'arrange', width: surface.current.clientWidth })}
          disabled={notes.length < 2}>Tidy up</button>
        <span className="space" />
        <input ref={search} type="search" value={query} placeholder="Search" aria-label="Search notes"
          title="Search (/)" onChange={(event) => setQuery(event.target.value)} />
        {found !== null && <output>{found} found</output>}
        <button onClick={save} disabled={!notes.length}>Save to file</button>
        <button onClick={() => file.current.click()}>Open file</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={open} />
      </nav>
      <Tabs boards={boards} open={id} target={target} onShow={all.show} onRename={all.rename}
        onAdd={() => all.add()} onRemove={removeBoard} />
      {(message || !saved) && (
        <p className="message" role="status">
          {saved ? message.text : 'This browser is not keeping your notes. Save them to a file.'}
          {saved && message.back && (
            <button onClick={() => { all.restore(message.back); setMessage(null) }}>Bring it back</button>
          )}
          {saved && <button onClick={() => setMessage(null)}>Close</button>}
        </p>
      )}
      <main className="board" ref={surface}>
        <div className="mat" style={{ minWidth: width, minHeight: height }}
          onDoubleClick={addWhereClicked}>
          {notes.length === 0 && <p className="empty">Double-click anywhere for a new note.</p>}
          {/* Sorted by id, so that raising a note doesn't move it in the page and lose the focus. */}
          {[...notes.entries()]
            .sort(([, a], [, b]) => (a.id < b.id ? -1 : 1))
            .map(([level, note]) => (
              <div key={note.id} className="layer" style={{ zIndex: level + 1 }}>
                <Note note={note} act={act} autoFocus={note.id === newest} onCarry={carry}
                  dimmed={found !== null && !matches(note, query)} />
              </div>
            ))}
        </div>
      </main>
    </>
  )
}
