// RUNO Chura (চূড়া): a push-your-luck climb up a cliff face. Pure rules: no screen, no network.
// On your turn keep climbing, one move at a time: careful (1-2 up), reach (2-4) or leap (4-6), each with one die. A slip
// drops you back to your last peg; a slip on a leap tears the peg out and drops you to the last camp. Land on ice and you
// may slide down. Hammer in a peg to keep your height and end your turn. First to the summit wins (the round is played
// out, so everyone gets the same turns; the highest wins). 2 to 4 players.
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// what a die does for each kind of move: 0 = slip, otherwise ledges climbed
export const MOVES = { safe: { name: 'সাবধানে', up: [0, 1, 1, 1, 2, 2] }, reach: { name: 'এগিয়ে', up: [0, 0, 2, 2, 3, 4] }, leap: { name: 'লাফ', up: [0, 0, 0, 4, 5, 6] } };
export const RULES = { classic: { H: 36, camp: 9 }, quick: { H: 24, camp: 8 } };

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = Math.max(2, Math.min(4, n | 0)); const R = RULES[rules] || RULES.classic;
    Object.assign(this, { n, rnd, rules, H: R.H, campEvery: R.camp, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'climb', die: 0, last: null });
    // ice ledges: a few on every stretch between camps, never on a camp
    this.ice = Array(this.H + 1).fill(false); for (let k = 3; k < this.H; k++) if (k % this.campEvery && rnd() < .2) this.ice[k] = true;
    this.pos = Array(n).fill(0); this.peg = Array(n).fill(0); this.best = Array(n).fill(0); this.falls = Array(n).fill(0); this.home = Array(n).fill(false); this.gain = 0;
    this.turn = Math.floor(rnd() * n); this.first = this.turn;
  }
  camp(x) { return Math.floor(x / this.campEvery) * this.campEvery; }
  moves() { if (this.over) return []; const m = Object.keys(MOVES).map(k => ({ t: 'climb', k })); if (this.pos[this.turn] > this.peg[this.turn] || this.gain === 0) m.push({ t: 'peg' }); return m; }
  act(p, a) {
    if (this.over || p !== this.turn || !a) return false;
    if (a.t === 'peg') { const res = { t: 'peg', at: this.pos[p] }; this.peg[p] = this.pos[p]; this.gain = 0; this.last = { p, ...res }; this.pass(res); return res; }
    if (a.t !== 'climb' || !MOVES[a.k]) return false;
    const d = 1 + Math.floor(this.rnd() * 6), up = MOVES[a.k].up[d - 1], from = this.pos[p]; this.die = d;
    const res = { t: 'climb', k: a.k, die: d, from };
    if (!up) { // a slip
      const to = a.k === 'leap' ? this.camp(this.peg[p]) : this.peg[p];
      res.slip = true; res.torn = a.k === 'leap' && to < this.peg[p]; res.to = to; this.pos[p] = to; this.peg[p] = to; this.falls[p]++; this.gain = 0;
      this.last = { p, ...res }; this.pass(res); return res;
    }
    let to = Math.min(this.H, from + up); res.up = up;
    if (this.ice[to] && to < this.H) { const s = 1 + Math.floor(this.rnd() * 6); res.ice = s; if (s <= 2) { const back = Math.max(this.peg[p], to - 3); res.slide = to - back; to = back; } }
    res.to = to; this.pos[p] = to; this.best[p] = Math.max(this.best[p], to); this.gain += to - from;
    if (to >= this.H) { this.home[p] = true; this.peg[p] = to; res.top = true; this.gain = 0; this.last = { p, ...res }; this.pass(res); return res; }
    this.last = { p, ...res }; return res; // keep climbing (or peg)
  }
  pass(res) {
    let q = this.turn;
    for (let i = 0; i < this.n; i++) { q = (q + 1) % this.n; if (q === this.first) { this.round++; if (this.home.some(Boolean)) { const w = [...Array(this.n).keys()].filter(p => this.home[p]); this.finish(w); res.end = true; return; } }
      if (!this.home[q]) break; }
    this.turn = q; this.gain = 0;
  }
  finish(w) { this.phase = 'over'; this.over = true; this.winners = w; this.winner = w[0]; this.turn = this.winner; this.gained = 40 + Math.max(0, 20 - this.round) * 2; this.prize = this.gained; }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : g.moves(); }
// bots: climb until this turn's gain is worth protecting (less when the fall would be long), leap only when little is at stake
export function think(g, rnd = Math.random) {
  if (g.over) return null; const p = g.turn, gain = g.pos[p] - g.peg[p], lead = Math.max(...g.pos.filter((_, q) => q !== p)) - g.pos[p], late = Math.max(...g.pos) >= g.H - 8;
  const enough = (late && lead > 0 ? 8 : 5) + Math.floor(rnd() * 3) - (g.H - g.pos[p] <= 6 ? -3 : 0);
  if (g.pos[p] + 6 >= g.H && gain <= 2) return { t: 'climb', k: g.H - g.pos[p] >= 4 ? 'leap' : 'reach' };
  if (gain >= enough && g.pos[p] > g.peg[p]) return { t: 'peg' };
  if (gain === 0 && g.pos[p] - g.camp(g.best[p]) <= 1 && rnd() < .35) return { t: 'climb', k: 'leap' };
  return { t: 'climb', k: gain <= 1 && rnd() < .5 ? 'reach' : rnd() < .6 ? 'reach' : 'safe' };
}
export function applyMove(g, p, a) { if (!a || (a.t !== 'climb' && a.t !== 'peg')) return false; return g.act(p, a); }
export function sanitize(m) { const t = String(m?.t || ''); if (t === 'peg') return { t }; if (t === 'climb' && MOVES[m.k]) return { t, k: m.k }; return null; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return res?.slip ? 1600 : 1100; }
export const GAME = { id: 'chura', min: 2, max: 4, modes: [2, 3, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
