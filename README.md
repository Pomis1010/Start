# Start

New to github.

## Rookery chess

A chess site that runs entirely in the browser. Twelve bird opponents, all unlocked, and free reviews of any game.

- **Play** against a bird, or share the board with a friend. Optional clock, take-backs and hints.
- **Review** any game: accuracy, a grade and a short explanation for each move, a winning-chances graph, and practice on the weak moves.
- **Find a player** by chess.com or Lichess username and see their games. Filter by win, draw, loss or other, show only games with brilliant or tricky moves, and sort by accuracy.
- **Bring your own games** by pasting a PGN or opening a `.pgn` file. Several games at once is fine.
- **Games** keeps everything you finish or import, and can review the lot in one go.

Games are saved in your browser only. Use "Copy all as PGN" on the Games page to back them up.

### Put it online with GitHub Pages

1. Merge this branch into `main`.
2. In the repository, open **Settings**, then **Pages**.
3. Under "Build and deployment", choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.

GitHub shows the address on that page after a minute or two.

### Install it as an app

Open the site and press **Install Rookery** under the birds. On an iPhone or iPad, tap Share, then "Add to Home Screen". The app opens full screen, and the birds and reviews work without internet. Player search still needs a connection.

Updates arrive by themselves the next time the app is opened with a connection. On iPhones and iPads the app keeps its own saved games, separate from Safari.

If you add a new file to `js/`, add its name to the list at the top of `sw.js` as well, or it will be missing offline.

### Run it on your computer

Opening `index.html` directly will not work, because browsers block the chess engine on local files. Serve the folder instead:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

### Where things are

| File | What it does |
| --- | --- |
| `js/bots.js` | The birds: personalities, strength, and how each one picks a move |
| `js/birds.js`, `js/pieces.js` | The drawings of the birds and pieces |
| `js/scenes.js` | Each bird's habitat: the picture behind the page and the colours that go with it |
| `js/board.js` | The board: dragging, clicking, keyboard, arrows |
| `js/play.js`, `js/review.js`, `js/games.js` | The three pages |
| `js/players.js` | Finds a player's public games on chess.com and Lichess |
| `js/analysis.js` | Accuracy, move grades and explanations |
| `js/engine.js` | Talks to the chess engine |
| `js/install.js`, `sw.js`, `manifest.json` | The installable app: install button, offline copy, name and icon |

### Credits

- `vendor/stockfish`: [Stockfish.js 19](https://github.com/nmrugg/stockfish.js), lite single-threaded build, unmodified. GPLv3, see `vendor/stockfish/Copying.txt`. If you share copies of this site, that licence applies to the engine files.
- `vendor/chess.js`: [chess.js 1.4](https://github.com/jhlywa/chess.js). BSD 2-Clause, see `vendor/chess.LICENSE.txt`.
- `fonts`: [Gabarito](https://github.com/naipefoundry/gabarito) and [Caprasimo](https://github.com/docrepair-fonts/caprasimo-fonts). SIL Open Font License, see the licence files in `fonts`.
- Player search uses the public game feeds of [chess.com](https://www.chess.com/news/view/published-data-api) and [Lichess](https://lichess.org/api). It needs no account or key.

Rookery is an independent project and is not connected to chess.com or Lichess. The name, birds, pieces and page design are original.
