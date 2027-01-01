import { useState } from 'react'

/** One tab for each board. Pressing the open one again renames it. */
export default function Tabs({ boards, open, target, onShow, onRename, onAdd, onRemove }) {
  const [renaming, setRenaming] = useState(false)

  function finish(event) {
    if (renaming) onRename(open, event.target.value)
    setRenaming(false)
  }

  return (
    <div className="tabs" role="group" aria-label="Boards">
      {boards.map((board) => {
        const current = board.id === open
        if (current && renaming) {
          return (
            <input key={board.id} className="name" defaultValue={board.name} autoFocus maxLength={40}
              aria-label="Name of the board" onFocus={(event) => event.target.select()} onBlur={finish}
              onKeyDown={(event) => {
                if (event.key === 'Enter') finish(event)
                if (event.key === 'Escape') setRenaming(false)
              }} />
          )
        }
        return (
          <span key={board.id} className={`tab${current ? ' open' : ''}${target === board.id ? ' target' : ''}`}
            data-board={board.id}>
            <button aria-current={current || undefined} title={current ? 'Rename' : undefined}
              onClick={() => (current ? setRenaming(true) : onShow(board.id))}>{board.name}</button>
            {current && boards.length > 1 && (
              <button className="drop" aria-label={`Delete the board ${board.name}`} title="Delete this board"
                onClick={() => onRemove(board)}>
                <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
              </button>
            )}
          </span>
        )
      })}
      <button className="add" onClick={onAdd}>New board</button>
    </div>
  )
}
