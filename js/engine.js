// A small promise wrapper round the Stockfish worker.
// Scores are whole numbers from White's side: centipawns, or +/-(100000 - n) for mate in n.
export const MATE = 100000;

export function parseInfo(line, whiteToMove) {
  const m = /^info .*?\bdepth (\d+).*? score (cp|mate) (-?\d+)(?! (?:upper|lower)bound).*? pv (.+)$/.exec(line);
  if (!m || /(upper|lower)bound/.test(line)) return null;
  const n = +m[3];
  const own = m[2] === 'cp' ? n : n > 0 ? MATE - n : -MATE - n;
  const k = / multipv (\d+)/.exec(line);
  return { rank: k ? +k[1] : 1, depth: +m[1], score: whiteToMove ? own : -own, pv: m[4].trim().split(' ') };
}

export class Engine {
  constructor(makeWorker = browserWorker) {
    this.makeWorker = makeWorker;
    this.queue = Promise.resolve();
    this.run = 0;
    this.options = {};
  }

  start() {
    return this.ready ??= new Promise((ok, fail) => {
      const w = this.worker = this.makeWorker();
      const timer = setTimeout(() => fail(new Error('The chess engine took too long to load.')), 45000);
      w.onerror = e => { clearTimeout(timer); fail(new Error(e.message || 'The chess engine could not load.')); };
      w.onmessage = e => {
        if (e.data === 'uciok') { clearTimeout(timer); ok(); } else this.onLine?.(String(e.data));
      };
      w.postMessage('uci');
    });
  }

  set(name, value) {
    if (this.options[name] === value) return;
    this.options[name] = value;
    this.worker.postMessage(`setoption name ${name} value ${value}`);
  }

  // Drops queued searches and ends the one that is running.
  cancel() { this.run++; if (this.onLine) this.worker.postMessage('stop'); }

  // Resolves to { lines, best }, or null if it was cancelled.
  search(o) {
    const run = this.run;
    const job = this.queue.then(() => run === this.run ? this.#go(o, run) : null);
    this.queue = job.catch(() => {});
    return job;
  }

  async #go({ fen, moves = [], depth, movetime, multipv = 1, elo = 0, whiteToMove, onInfo }, run) {
    await this.start();
    if (run !== this.run) return null;
    this.set('MultiPV', multipv);
    this.set('UCI_LimitStrength', elo > 0);
    if (elo) this.set('UCI_Elo', elo);
    return new Promise(done => {
      const lines = [];
      this.onLine = text => {
        if (text.startsWith('info')) {
          const i = parseInfo(text, whiteToMove);
          if (i) { lines[i.rank - 1] = i; onInfo?.(lines.filter(Boolean)); }
        } else if (text.startsWith('bestmove')) {
          this.onLine = null;
          const best = text.split(' ')[1];
          done(run === this.run ? { lines: lines.filter(Boolean), best: best === '(none)' ? null : best } : null);
        }
      };
      this.worker.postMessage(`position ${fen ? 'fen ' + fen : 'startpos'}${moves.length ? ' moves ' + moves.join(' ') : ''}`);
      this.worker.postMessage('go' + (depth ? ` depth ${depth}` : '') + (movetime ? ` movetime ${movetime}` : ''));
    });
  }
}

function browserWorker() {
  const js = new URL('../vendor/stockfish/stockfish.js', import.meta.url);
  const wasm = new URL('../vendor/stockfish/stockfish.wasm', import.meta.url);
  return new Worker(js.href + '#' + encodeURIComponent(wasm.href));
}
