import { describe, expect, it } from 'vitest'
import { fromItems, isList, joinItem, sortItems, splitItem, toggleList, toItems } from '../src/checklist.js'

const list = '[ ] milk\n[x] bread\n[ ] tea'

it('reads and writes the same text', () => {
  expect(isList(list)).toBe(true)
  expect(isList('milk')).toBe(false)
  expect(toItems(list)[1]).toEqual({ done: true, text: 'bread' })
  expect(fromItems(toItems(list))).toBe(list)
})

it('treats a line without a box as something left to do', () => {
  expect(fromItems(toItems('[x] one\ntwo'))).toBe('[x] one\n[ ] two')
})

describe('turning a note into a list', () => {
  it('makes an item of every line that has text', () => {
    expect(toggleList('milk\n\nbread')).toBe('[ ] milk\n[ ] bread')
    expect(toggleList(list)).toBe('milk\nbread\ntea')
  })

  it('gives an empty note one empty item', () => {
    expect(toggleList('')).toBe('[ ] ')
    expect(toggleList('[ ] ')).toBe('')
  })
})

it('splits and joins items', () => {
  const items = toItems(list)
  expect(fromItems(splitItem(items, 1, 2))).toBe('[ ] milk\n[x] br\n[ ] ead\n[ ] tea')
  expect(fromItems(joinItem(items, 1))).toBe('[ ] milkbread\n[ ] tea')
})

it('moves what is done to the end', () => {
  expect(fromItems(sortItems(toItems(list)))).toBe('[ ] milk\n[ ] tea\n[x] bread')
})
