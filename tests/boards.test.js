import { expect, it } from 'vitest'
import { addBoard, FIRST, freeName, neighbour, notesKey, parseBoards, removeBoard, renameBoard } from '../src/boards.js'

const two = [{ id: 'a', name: 'Home' }, { id: 'b', name: 'Work' }]
const names = (boards) => boards.map((b) => b.name)

it('keeps the notes from before there were several boards', () => {
  expect(parseBoards(null)).toEqual([{ id: FIRST, name: 'My board' }])
  expect(notesKey(FIRST)).toBe('sticky-notes')
  expect(notesKey('a')).toBe('sticky-notes:a')
})

it('never gives two boards the same name', () => {
  expect(names(addBoard(two, 'c', ' Work '))).toEqual(['Home', 'Work', 'Work 2'])
  expect(freeName([{ name: 'Board' }, { name: 'Board 2' }])).toBe('Board 3')
  expect(names(renameBoard(two, 'a', 'Work'))).toEqual(['Work 2', 'Work'])
  expect(names(renameBoard(two, 'a', 'Home'))).toEqual(['Home', 'Work'])
})

it('keeps the old name when the new one is empty', () => {
  expect(renameBoard(two, 'a', '  ')).toBe(two)
})

it('removes a board, but not the last one', () => {
  expect(names(removeBoard(two, 'a'))).toEqual(['Work'])
  expect(removeBoard([two[0]], 'a')).toEqual([two[0]])
  expect([neighbour(two, 'a'), neighbour(two, 'b')]).toEqual(['b', 'a'])
})

it('reads a damaged list', () => {
  expect(parseBoards('[{"id":"a","name":"Home"},{"id":"a","name":"Twice"},null,{"id":5}]')).toEqual([two[0]])
  for (const text of ['{}', 'hello', '[]', '5']) expect(parseBoards(text)[0].id).toBe(FIRST)
})
