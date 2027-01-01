import { useCallback, useEffect, useState } from 'react'
import { addBoard, neighbour, notesKey, parseBoards, removeBoard, renameBoard } from './boards.js'
import { parseNotes } from './board.js'
import { makeId } from './useBoard.js'

const LIST = 'sticky-boards'
const OPEN = 'sticky-board' // the board that was open last

const read = (key) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

/** All the boards and which one is open. The list is the same in every open tab. */
export function useBoards() {
  const [boards, setBoards] = useState(() => parseBoards(read(LIST)))
  const [wanted, setWanted] = useState(() => read(OPEN))
  const open = boards.some((b) => b.id === wanted) ? wanted : boards[0].id

  useEffect(() => {
    const follow = (event) => event.key === LIST && setBoards(parseBoards(event.newValue))
    window.addEventListener('storage', follow)
    return () => window.removeEventListener('storage', follow)
  }, [])

  const keep = (list) => {
    setBoards(list)
    write(LIST, JSON.stringify(list))
  }
  const show = (id) => {
    setWanted(id)
    write(OPEN, id)
  }

  /** Returns false when the browser has no room for the notes. */
  function add(name, notes = []) {
    const id = makeId()
    if (!write(notesKey(id), JSON.stringify(notes))) return false
    keep(addBoard(boards, id, name))
    show(id)
    return true
  }

  /** Returns what it takes to bring the board back. */
  function remove(id) {
    const gone = { boards, id, notes: read(notesKey(id)) }
    if (id === open) show(neighbour(boards, id))
    keep(removeBoard(boards, id))
    write(notesKey(id), null)
    return gone
  }

  function restore(gone) {
    if (gone.notes !== null) write(notesKey(gone.id), gone.notes)
    const old = gone.boards.find((b) => b.id === gone.id)
    const at = gone.boards.indexOf(old)
    keep(boards.toSpliced(at, 0, old))
    show(gone.id)
  }

  const send = useCallback((note, id) => {
    let notes = []
    try {
      notes = parseNotes(read(notesKey(id)) ?? '[]', makeId)
    } catch {
      // Unreadable. Start again with this note.
    }
    return write(notesKey(id), JSON.stringify([...notes, { ...note, id: makeId() }]))
  }, [])

  return { boards, open, show, add, remove, restore, send,
    rename: (id, name) => keep(renameBoard(boards, id, name)) }
}
