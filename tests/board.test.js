import { describe, expect, it } from 'vitest'
import { arrange, boardReducer, emptyBoard, freeSpot, parseNotes } from '../src/board.js'

const run = (...actions) => actions.reduce(boardReducer, emptyBoard)
const add = (id, x = 0, y = 0) => ({ type: 'add', note: { id, x, y } })
const write = (id, text, at) => ({ type: 'edit', id, values: { text }, group: `text-${id}`, at })
const ids = (board) => board.notes.map((n) => n.id).join('')

describe('undo and redo', () => {
  it('brings a deleted note back', () => {
    const board = run(add('a'), add('b'), { type: 'remove', id: 'a' }, { type: 'undo' })
    expect(ids(board)).toBe('ab')
    expect(ids(boardReducer(board, { type: 'redo' }))).toBe('b')
  })

  it('undoes typing in one go, until there is a pause', () => {
    const board = run(add('a'), write('a', 'H', 1000), write('a', 'Hi', 1300), write('a', 'Hi!', 5000))
    const once = boardReducer(board, { type: 'undo' })
    expect(once.notes[0].text).toBe('Hi')
    expect(boardReducer(once, { type: 'undo' }).notes[0].text).toBe('')
  })

  it('does nothing when there is nothing to undo', () => {
    expect(boardReducer(emptyBoard, { type: 'undo' })).toBe(emptyBoard)
  })

  it('forgets what was undone after a new change', () => {
    expect(run(add('a'), { type: 'undo' }, add('b')).future).toEqual([])
  })
})

it('puts a note on top without an undo step', () => {
  const board = run(add('a'), add('b'), { type: 'raise', id: 'a' })
  expect(ids(board)).toBe('ba')
  expect(board.past).toHaveLength(2)
})

it('keeps notes on the board and big enough to use', () => {
  const values = { x: -50, y: 10.6, width: 20, height: 5000 }
  const [note] = run(add('a'), { type: 'edit', id: 'a', values }).notes
  expect(note).toMatchObject({ x: 0, y: 11, width: 150, height: 900 })
})

it('tidies up in reading order without overlaps', () => {
  const size = { width: 200, height: 100 }
  const notes = [
    { id: 'c', x: 5, y: 500, ...size }, { id: 'a', x: 0, y: 0, ...size, height: 300 },
    { id: 'b', x: 400, y: 0, ...size },
  ]
  const placed = Object.fromEntries(arrange(notes, 500).map((n) => [n.id, [n.x, n.y]]))
  expect(placed).toEqual({ a: [24, 24], b: [248, 24], c: [24, 348] })
})

it('finds a free spot next to other notes', () => {
  expect(freeSpot([{ x: 10, y: 10 }, { x: 36, y: 36 }], 10, 10)).toEqual({ x: 62, y: 62 })
})

describe('reading notes', () => {
  const makeId = () => 'new'

  it('repairs what it can and leaves out the rest', () => {
    const notes = parseNotes(
      JSON.stringify({ notes: [
        { id: 'a', text: 'one', color: 'red', x: 'left' }, { id: 'a', text: 'two', x: 5, y: 6 }, 7, {},
      ] }), makeId)
    expect(notes).toMatchObject([
      { id: 'a', text: 'one', color: 'yellow', x: 24 }, { id: 'new', text: 'two', x: 5, y: 6 },
    ])
  })

  it('refuses other files', () => {
    expect(() => parseNotes('{"a": 1}', makeId)).toThrow()
    expect(() => parseNotes('hello', makeId)).toThrow()
  })
})
