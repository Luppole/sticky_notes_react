import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { boardReducer, emptyBoard, parseNotes } from './board.js'
import { FIRST, notesKey } from './boards.js'

export const makeId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

const welcome = [
  { id: 'welcome-1', x: 60, y: 48, width: 250, height: 190, color: 'yellow',
    text: 'Hello!\nDouble-click anywhere on the board for a new note.' },
  { id: 'welcome-2', x: 340, y: 96, width: 230, height: 180, color: 'blue',
    text: 'Drag a note by its top edge. Pull the corner to make it bigger.' },
]

function load(id) {
  const fresh = id === FIRST ? welcome : []
  try {
    const saved = localStorage.getItem(notesKey(id))
    return { ...emptyBoard, notes: saved === null ? fresh : parseNotes(saved, makeId) }
  } catch {
    return { ...emptyBoard, notes: fresh }
  }
}

/** One board, kept in this browser and the same in every open tab. */
export function useBoard(id) {
  const key = notesKey(id)
  const [board, dispatch] = useReducer(boardReducer, id, load)
  const [saved, setSaved] = useState(true)
  const known = useRef(null)

  useEffect(() => {
    const text = JSON.stringify(board.notes)
    if (known.current === null || known.current === text) {
      known.current = text
      return
    }
    known.current = text
    try {
      localStorage.setItem(key, text)
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [board.notes, key])

  useEffect(() => {
    const follow = (event) => {
      if (event.key !== key || !event.newValue) return
      try {
        const notes = parseNotes(event.newValue, makeId)
        known.current = JSON.stringify(notes)
        dispatch({ type: 'sync', notes })
      } catch {
        // Another tab wrote something unreadable. Keep what is here.
      }
    }
    window.addEventListener('storage', follow)
    return () => window.removeEventListener('storage', follow)
  }, [key])

  const act = useCallback((action) => dispatch({ at: Date.now(), ...action }), [])
  return { board, act, saved }
}
