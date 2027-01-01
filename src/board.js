// Everything that can happen to the board, as one pure function.

export const COLORS = ['yellow', 'pink', 'blue', 'green', 'orange', 'white']
export const MIN_SIZE = { width: 150, height: 120 }
export const NEW_SIZE = { width: 210, height: 190 }
const HISTORY = 100
const TOGETHER_MS = 800 // typing within this time is undone in one go
const GAP = 24

export const emptyBoard = { notes: [], past: [], future: [], last: null }

const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

/** Changes to a note: the order of the list is the order on the board, last on top. */
function change(notes, action) {
  switch (action.type) {
    case 'add':
      return [...notes, { ...NEW_SIZE, text: '', color: 'yellow', ...action.note }]
    case 'edit':
      return notes.map((n) => (n.id === action.id ? { ...n, ...fit(n, action.values) } : n))
    case 'remove':
      return notes.filter((n) => n.id !== action.id)
    case 'arrange':
      return arrange(notes, action.width)
    case 'load':
      return action.notes
    default:
      throw new Error(`Unknown action ${action.type}`)
  }
}

function fit(note, values) {
  const made = { ...values }
  if ('x' in made) made.x = Math.max(0, Math.round(made.x))
  if ('y' in made) made.y = Math.max(0, Math.round(made.y))
  if ('width' in made) made.width = clamp(Math.round(made.width), MIN_SIZE.width, 900)
  if ('height' in made) made.height = clamp(Math.round(made.height), MIN_SIZE.height, 900)
  return made
}

export function boardReducer(board, action) {
  if (action.type === 'undo' || action.type === 'redo') {
    const [from, to] = action.type === 'undo' ? ['past', 'future'] : ['future', 'past']
    if (!board[from].length) return board
    return {
      ...board,
      notes: board[from].at(-1),
      [from]: board[from].slice(0, -1),
      [to]: [...board[to], board.notes],
      last: null,
    }
  }
  if (action.type === 'raise') {
    // Putting a note on top isn't worth an undo step of its own.
    const note = board.notes.find((n) => n.id === action.id)
    if (!note || board.notes.at(-1) === note) return board
    return { ...board, notes: [...board.notes.filter((n) => n !== note), note] }
  }
  if (action.type === 'sync') return { ...emptyBoard, notes: action.notes }

  const notes = change(board.notes, action)
  const last = { key: action.group, at: action.at }
  const together =
    action.group && board.last?.key === action.group && action.at - board.last.at < TOGETHER_MS
  return {
    notes,
    past: together ? board.past : [...board.past, board.notes].slice(-HISTORY),
    future: [],
    last,
  }
}

/** Rows from left to right, in the order you would read them now. */
export function arrange(notes, width) {
  const reading = [...notes].sort((a, b) => a.y - b.y || a.x - b.x)
  const placed = new Map()
  let x = GAP
  let y = GAP
  let tallest = 0
  for (const note of reading) {
    if (x > GAP && x + note.width + GAP > width) {
      x = GAP
      y += tallest + GAP
      tallest = 0
    }
    placed.set(note.id, { x, y })
    x += note.width + GAP
    tallest = Math.max(tallest, note.height)
  }
  return notes.map((n) => ({ ...n, ...placed.get(n.id) }))
}

/** A free spot for a new note: a bit to the side of any note that is already there. */
export function freeSpot(notes, x, y) {
  while (notes.some((n) => Math.abs(n.x - x) < 16 && Math.abs(n.y - y) < 16)) {
    x += 26
    y += 26
  }
  return { x, y }
}

/** The notes in a saved file or in storage. Anything that isn't a note is left out. */
export function parseNotes(text, makeId) {
  const data = JSON.parse(text)
  const list = Array.isArray(data) ? data : data?.notes
  if (!Array.isArray(list)) throw new Error('There are no notes in that file.')
  const used = new Set()
  return list
    .filter((n) => n && typeof n.text === 'string')
    .map((n) => {
      const id = typeof n.id === 'string' && !used.has(n.id) ? n.id : makeId()
      used.add(id)
      const number = (value, otherwise) => (Number.isFinite(value) ? value : otherwise)
      return {
        id,
        text: n.text,
        color: COLORS.includes(n.color) ? n.color : 'yellow',
        ...fit(n, {
          x: number(n.x, GAP),
          y: number(n.y, GAP),
          width: number(n.width, NEW_SIZE.width),
          height: number(n.height, NEW_SIZE.height),
        }),
      }
    })
}

export const matches = (note, query) =>
  note.text.toLowerCase().includes(query.trim().toLowerCase())
