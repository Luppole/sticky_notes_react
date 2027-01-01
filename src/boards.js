// The list of boards. Each has an id and a name, and its notes are stored under a key of its own.

export const FIRST = 'first' // the board from before there were several
const NAME_LENGTH = 40

export const notesKey = (id) => (id === FIRST ? 'sticky-notes' : `sticky-notes:${id}`)

const tidy = (name) => name.replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH).trim()

/** A name that no other board has: Work, Work 2, Work 3. */
export function freeName(boards, wanted = 'Board') {
  const name = tidy(wanted) || 'Board'
  const used = new Set(boards.map((b) => b.name))
  let made = name
  for (let n = 2; used.has(made); n++) made = `${name} ${n}`
  return made
}

export const addBoard = (boards, id, name) => [...boards, { id, name: freeName(boards, name) }]

/** An empty name keeps the old one. */
export function renameBoard(boards, id, name) {
  if (!tidy(name)) return boards
  const others = boards.filter((b) => b.id !== id)
  return boards.map((b) => (b.id === id ? { ...b, name: freeName(others, name) } : b))
}

/** The last board stays. */
export const removeBoard = (boards, id) =>
  boards.length > 1 ? boards.filter((b) => b.id !== id) : boards

/** The board to show once this one is gone: the one before it, or the next. */
export function neighbour(boards, id) {
  const at = boards.findIndex((b) => b.id === id)
  return (boards[at - 1] ?? boards[at + 1] ?? boards[0]).id
}

export function parseBoards(text) {
  const start = [{ id: FIRST, name: 'My board' }]
  try {
    const seen = new Set()
    const list = JSON.parse(text).filter((b) => {
      if (typeof b?.id !== 'string' || typeof b.name !== 'string' || seen.has(b.id)) return false
      return seen.add(b.id)
    })
    return list.length ? list.map(({ id, name }) => ({ id, name })) : start
  } catch {
    return start
  }
}
