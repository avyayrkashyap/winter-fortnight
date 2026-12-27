# Chess openings

A phone-first web app for learning openings: what each one is trying to do, and for every move its idea, the defences to it and its history. No build step and no accounts. Progress stays on the device.

## Run it

```bash
python3 -m http.server 8001
```

Open `http://localhost:8001`. It needs a server, so double-clicking `index.html` does not work. On https it can be installed to the home screen and works offline.

## Add an opening

1. Write `openings/<id>.js` (copy any file there as a start).
2. Add `'<id>'` to the list in `openings/index.js`.
3. Run `node games.mjs` to collect the master game statistics from lichess.org. Optional: the app works without them.

```js
export default {
  id: 'vienna', name: 'Vienna Game', side: 'w', // the side you play
  thumb: 3, // moves of the first line shown in the small diagram (White and Black counted separately)
  view: 4, // moves of the first line shown on the overview board
  principle: {
    goal: 'What you are trying to achieve.',
    target: 'What you attack. Squares you name, like f7, light up on the board.',
    how: 'How the moves get you there.',
    price: 'What it costs you.',
    they: 'What the other side wants.',
  },
  history: 'Where the opening comes from.',
  plans: ['What to do after the opening.'],
  watch: 'The most common accident.',
  lines: [
    {
      name: 'Main line',
      moves: `
        e4 Why this move is played.
        e5 The next move of the line.
        Nc3 Your move again.
          > Bc5 / Nf3 Another answer to the move above, and why. After the slash: a good answer to it.
          > Qh4? / Nf3 A question mark means a mistake.
          @ Vienna Game: The history of the position after the move above.
        Nf6 The answer this line follows.`,
      end: 'What to do from here.',
    },
    {
      name: 'A deeper line',
      from: 'e4 e5 Nc3 Nf6', // start from moves an earlier line has already explained
      moves: `
        f4 The first new move.`,
      end: 'What to do from here.',
    },
  ],
};
```

- In one opening you can only have one move per position for your own side. The other side can have as many as you like.
- Answers (`>`) and history (`@`) belong to the position, so all openings share them. Write each one once.
- Progress is saved under the opening's `id` and the line's `name`. Changing either one resets it.
- A mistake in a file stops the app with a message that names the file, the line and the move.

## Files

| File | What it does |
| --- | --- |
| `app.js` | The screens |
| `js/book.js` | Reads and checks the openings |
| `js/board.js` | The board and the small diagrams |
| `js/progress.js` | When each line is due again |
| `games.mjs`, `games/` | Master game statistics |
| `sw.js`, `manifest.webmanifest` | Offline use and installing |
