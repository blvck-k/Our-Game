# Cozy Crossword

A slick, vibrant, two-player crossword you can host for free on GitHub Pages or Netlify.
No backend required — players connect peer-to-peer (via [PeerJS](https://peerjs.com/), which
uses a free public signaling broker), so cell edits and chat sync live.

## How it works

1. Player 1 clicks **Host New Game** and gets a 4-character room code.
2. Player 1 shares the code (text, chat, whatever).
3. Player 2 enters the code under **Join a Game**.
4. Once connected, both players see each other's typing live, plus a chat panel.
5. When the grid is fully correct, a celebration overlay appears.

Your letters appear in coral, your friend's in teal.

## Running locally

Just open `index.html` in a browser, or serve it with any static server, e.g.:

```bash
npx serve .
```

(WebRTC works fine on `localhost`.)

## Deploying

**GitHub Pages**: push this folder to a repo and enable Pages on the `main` branch (root).

**Netlify**: drag-and-drop the folder onto Netlify, or connect the repo — no build step needed.

## Adding your own puzzle

Edit `puzzle.js`. Each puzzle is a grid of rows where `#` is a black square and any other
character is the answer letter. Add clue text per number/direction in `clues`. Numbering and
word extraction are computed automatically.

```js
{
  title: "My Puzzle",
  rows: [
    "##G#L##",
    "CARPETS",
    "##A#M##",
    "TOPMOST",
    "##E#N##",
  ],
  clues: {
    across: { 3: "Floor coverings", 4: "Highest in position" },
    down: { 1: "Fruit on a vine", 2: "Sour citrus fruit" },
  },
}
```

## Notes

- PeerJS's free public broker is great for casual play but can occasionally be slow/unavailable.
  For heavier use, you can self-host a [PeerServer](https://github.com/peers/peerjs-server) and
  point `new Peer(...)` at it.
