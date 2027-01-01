# Sticky notes

A board of sticky notes in the browser. Nothing to sign up for and no server: the notes stay in your own browser.

**[Try it](https://sticky-notes-react-chi.vercel.app)**

![A green cutting mat with sticky notes in six colors, one of them a checklist, and tabs for three boards](docs/board.png)

## What it does

- Double-click anywhere to add a note, drag it by its top edge, and pull the corner to resize it
- Several boards, one tab for each. Press the open tab to rename it, and drop a note on another tab to move it there
- Checklists: press the list button on a note, or start it with `[ ]`. Enter makes the next item
- Six colors, in the bar on top of each note
- Undo and redo for everything, including deleted notes. Typing is undone in one go, not letter by letter
- Search dims the notes that don't match, so the others stay where you remember them
- **Tidy up** puts all notes in rows, in the order you would read them
- Save a board to a file and open it on another computer. It opens as a new board, so nothing is replaced
- A deleted board can be brought back with one click
- Two tabs with the board open always show the same notes
- Works with touch, and writes Hebrew and Arabic from right to left

| Key | Action |
| --- | --- |
| `N` | New note |
| `/` | Search |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo and redo |
| Arrow keys, on the top edge of a note | Move it, with `Shift` for bigger steps |
| `Esc` | Clear the search or leave the note |

## Run it

```bash
npm install
npm run dev
```

## How it works

- `src/board.js` holds all the rules of the board as one pure function: it takes the board and an action, and returns the next board. Undo, tidying up and reading files live here, and this is what the tests cover.
- `src/boards.js` and `src/useBoards.js` hold the list of boards. Every board has its own key in `localStorage`, and the notes from before there were several are the first board.
- `src/checklist.js` reads and writes checklists. They stay plain text inside (`[x] bread`), so searching, undoing and files need nothing special.
- `src/useBoard.js` connects that function to React and to `localStorage`, and follows changes from other tabs.
- `src/Note.jsx` is a single note, or a checklist with `src/Checklist.jsx`, with dragging and resizing through pointer events.
- `src/App.jsx` is the toolbar, the search and the keyboard shortcuts.

The order of the list of notes is also the order on the board: the last one is on top.

## Development

```bash
npm test
npm run lint
npm run build
```
