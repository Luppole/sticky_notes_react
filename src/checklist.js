// A checklist is a note whose text starts with a box: "[ ] milk" or "[x] bread", one on each line.
// It stays plain text, so searching, undoing and saving to a file work as for any other note.

const BOX = /^\[([ xX])\] ?/

export const isList = (text) => BOX.test(text)

export const toItems = (text) =>
  text.split('\n').map((line) => {
    const box = BOX.exec(line)
    return { done: !!box && box[1] !== ' ', text: line.slice(box?.[0].length ?? 0) }
  })

export const fromItems = (items) =>
  items.map((item) => `[${item.done ? 'x' : ' '}] ${item.text}`).join('\n')

/** Lines become items and back. Empty lines are left out of a list. */
export function toggleList(text) {
  const items = toItems(text)
  if (isList(text)) return items.map((item) => item.text).join('\n')
  const filled = items.filter((item) => item.text.trim())
  return fromItems(filled.length ? filled : [{ done: false, text: '' }])
}

/** Enter in the middle of an item splits it. */
export function splitItem(items, at, from, to = from) {
  const { done, text } = items[at]
  return items.toSpliced(at, 1, { done, text: text.slice(0, from) }, { done: false, text: text.slice(to) })
}

/** Backspace at the start of an item joins it to the one above. */
export function joinItem(items, at) {
  const above = items[at - 1]
  return items.toSpliced(at - 1, 2, { ...above, text: above.text + items[at].text })
}

/** What is left to do first, in the same order otherwise. */
export const sortItems = (items) => [...items.filter((i) => !i.done), ...items.filter((i) => i.done)]
