# Start

New to github.

## Rookery chess

A chess site that runs entirely in the browser. Twelve bird opponents and five coaches, all unlocked, and free reviews of any game.

- **Play** against a bird, or share the board with a friend. Optional clock, take-backs and hints.
- **Learn with a coach.** Hazel (400), Rosa (1000), Captain Brisk (1400), Tock (1800) and Professor Marrow (2300) grade every move while you play, say what they think of it out loud, and let you try again.
- **Review** any game: accuracy, a grade and a short explanation for each move, a winning-chances graph, and practice on the weak moves.
- **Find a player** by chess.com or Lichess username and see their games. Filter by win, draw, loss or other, show only games with brilliant or tricky moves, and sort by accuracy.
- **Bring your own games** by pasting a PGN or opening a `.pgn` file. Several games at once is fine.
- **Games** keeps everything you finish or import, and can review the lot in one go.
- **Accounts** are optional. Register with an email and password to have your games and reviews on every device.

Without an account, games are saved in your browser only. Use "Copy this list as PGN" on the Games page to back them up.

### How moves are graded

Each move is compared with the engine's choice. What counts is how much winning chance it gives away, in points out of 100:

| Grade | Cost |
| --- | --- |
| Best move | The engine's own choice |
| Excellent | Less than 2 |
| Good | 2 to 5 |
| Inaccuracy | 5 to 10 |
| Mistake | 10 to 20 |
| Blunder | 20 or more |

These are the limits [chess.com publishes](https://support.chess.com/en/articles/8572705). The special grades need more than that:

- **Brilliant** gives up a piece on purpose, for no more than a pawn or two. It does not count if the piece was lost anyway, came straight back, or if you were winning easily without it, unless it forces mate.
- **Great** is the only good move, when anything else would have been a blunder. Taking a free piece or moving an attacked one to safety does not count.
- **Tricky** costs less than 2 points and leaves the other side one good reply that is easy to miss.

The accuracy figure was set against chess.com's own figures for 38 public games. It lands about 3 points away on average. How chess.com turns an engine score into a winning chance, and how it uses your rating, is not public, so single moves can still get a different grade there.

### The coaches' voices

The coaches speak with the voices that are already on the player's device, so there are no sound files. That means a coach sounds different on an iPad than on a Windows laptop, and on a device without English voices the accent will be wrong. Everything they say is also written in the speech bubble. "Voice on" beside the board switches the speech off, and so does "Sound on" at the top.

The lines, and the voices each coach prefers, are in `js/coaches.js`. Each grade needs at least one line.

### Put it online with GitHub Pages

1. Merge this branch into `main`.
2. In the repository, open **Settings**, then **Pages**.
3. Under "Build and deployment", choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.

GitHub shows the address on that page after a minute or two.

### Install it as an app

Open the site and press **Install Rookery** under the birds. On an iPhone or iPad, tap Share, then "Add to Home Screen". The app opens full screen, and the birds and reviews work without internet. Player search still needs a connection.

Updates arrive by themselves the next time the app is opened with a connection. On iPhones and iPads the app keeps its own saved games, separate from the browser. Signing in with the same account in both brings them together.

If you add a new file to `js/`, add its name to the list at the top of `sw.js` as well, or it will be missing offline.

### Accounts

Accounts and online games are kept in a Firebase project, on its free plan. To set it up:

1. In the [Firebase console](https://console.firebase.google.com), open **Authentication** and switch on **Email/Password**.
2. Open **Firestore**, create a database in production mode, and open its **Rules** tab. Replace everything there with the contents of `firestore.rules`, then press **Publish**.

The rules are what keep each person's games private, so paste them again whenever that file changes. The key in `js/cloud.js` is not a secret: every site that uses Firebase shows it. Passwords, private keys and service account files never belong in this repository.

What is stored, and how people delete it, is explained in `privacy.html`. Keep that page true if you change what is saved.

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
| `js/coaches.js`, `js/voice.js` | The coaches: strength, style and lines, and reading the lines aloud |
| `js/birds.js`, `js/pieces.js`, `js/badges.js` | The drawings of the birds, the pieces and the grade badges |
| `js/scenes.js` | Each bird's habitat: the picture behind the page and the colours that go with it |
| `js/board.js` | The board: dragging, clicking, keyboard, arrows |
| `js/play.js`, `js/review.js`, `js/games.js` | The three pages |
| `js/players.js` | Finds a player's public games on chess.com and Lichess |
| `js/analysis.js` | Accuracy, move grades and explanations |
| `js/engine.js` | Talks to the chess engine |
| `js/account.js`, `js/cloud.js`, `js/sync.js` | The account page, the connection to Firebase, and keeping games the same on every device |
| `firestore.rules`, `privacy.html` | Who can reach which games online, and the privacy page |
| `js/install.js`, `sw.js`, `manifest.json` | The installable app: install button, offline copy, name and icon |

### Credits

- `vendor/stockfish`: [Stockfish.js 19](https://github.com/nmrugg/stockfish.js), lite single-threaded build, unmodified. GPLv3, see `vendor/stockfish/Copying.txt`. If you share copies of this site, that licence applies to the engine files.
- `vendor/chess.js`: [chess.js 1.4](https://github.com/jhlywa/chess.js). BSD 2-Clause, see `vendor/chess.LICENSE.txt`.
- `fonts`: [Gabarito](https://github.com/naipefoundry/gabarito) and [Caprasimo](https://github.com/docrepair-fonts/caprasimo-fonts). SIL Open Font License, see the licence files in `fonts`.
- Player search uses the public game feeds of [chess.com](https://www.chess.com/news/view/published-data-api) and [Lichess](https://lichess.org/api). It needs no account or key.

Rookery is an independent project and is not connected to chess.com or Lichess. The name, birds, pieces and page design are original.
