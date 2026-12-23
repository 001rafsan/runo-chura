// The Chura cliff on the table: a rock face leaning back, a zigzag path of ledges up to the summit flag, wooden camps,
// icy ledges, a climber for every player and their peg flags. Climbers hop up, slide on ice and tumble down on a slip.
import { THREE, PI, V, INK, ink, lights, piece, clock, hop, pulse, boardRoot, slab, sign, inkText, rr, canvas, die as makeDie } from './kit3d.js';
import { toTexture } from './cards.js';
import { L } from './scene.js';

export const COL = ['#e5233a', '#1f78e0', '#1a9c48', '#f2b705'];
const WW = 5.2, WH = 4.1, R = 6, TILT = .98;
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .3), C = clock();
  slab(root, 6.2, 2.2, (g, w, h) => { g.fillStyle = '#6b5a45'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.06)'; g.beginPath(); g.arc((i * 131) % w, (i * 71) % h, 8 + i % 14, 0, 7); g.fill(); } g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, h - 10); }, { edge: '#3b2e20' });
  const wall = new THREE.Group(); wall.position.set(0, .14, .55); wall.rotation.x = -TILT; root.add(wall);
  let H = 36, camp = 9, built = '';
  const uv = k => { if (k >= H) return [0, WH - .32]; const r = Math.floor(k / R), c = r % 2 ? R - 1 - k % R : k % R; return [(c - (R - 1) / 2) * .78, .3 + r * (WH - .9) / (Math.ceil(H / R) - 1 || 1)]; };
  const local = k => { const [u, v] = uv(k); return V(u, v, .16); };
  const world = (k, lift = 0) => { root.updateMatrixWorld(true); const p = wall.localToWorld(local(k).add(V(0, .05, 0))); const q = root.worldToLocal(p); q.y += .02 + lift; return q; };
  const face = new THREE.Group(); wall.add(face);
  function build(G) {
    H = G.H; camp = G.campEvery; face.clear(); built = G.rules + G.H;
    const [k2, g] = canvas(1024, Math.round(1024 * WH / WW)), w = k2.width, h = k2.height, P = ([u, v]) => [(u / WW + .5) * w, (1 - v / WH) * h];
    const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, '#9aa3ad'); grad.addColorStop(.25, '#8a8f8f'); grad.addColorStop(1, '#6e6250'); g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f8ff'; g.beginPath(); g.moveTo(w * .3, 0); g.lineTo(w * .5, h * .12); g.lineTo(w * .7, 0); g.fill();
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(0,0,0,${.08 + (i % 4) * .03})`; g.lineWidth = 3 + i % 4; g.beginPath(); const x = (i * 211) % w, y = (i * 97) % h; g.moveTo(x, y); g.lineTo(x + (i % 7 - 3) * 14, y + 40 + i % 30); g.lineTo(x + (i % 5 - 2) * 20, y + 80); g.stroke(); }
    g.setLineDash([12, 10]); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 5; g.beginPath(); g.moveTo(...P(uv(0))); for (let k = 1; k <= H; k++) g.lineTo(...P(uv(k))); g.stroke(); g.setLineDash([]);
    g.font = '700 26px "Anek Bangla","Hind Siliguri",sans-serif'; g.textAlign = 'center'; for (let k = 3; k < H; k += 3) { const [x, y] = P(uv(k)); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(String(k).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), x, y + 40); }
    g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, h - 10);
    const rock = new THREE.Mesh(new THREE.BoxGeometry(WW, WH, .25), [0, 1, 2, 3].map(() => new THREE.MeshLambertMaterial({ color: '#5d554a' })).concat([new THREE.MeshLambertMaterial({ map: toTexture(k2) }), new THREE.MeshLambertMaterial({ color: '#5d554a' })])); rock.position.set(0, WH / 2, 0); face.add(rock);
    for (let k = 0; k < H; k++) { const isCamp = k % camp === 0, ice = G.ice[k], geo = new THREE.BoxGeometry(isCamp ? .62 : .44, .07, .3), m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: isCamp ? '#9c6b34' : ice ? '#bfe9ff' : '#a7a29a' })), o = new THREE.Mesh(geo, ink); o.scale.setScalar(1.08); m.add(o); m.position.copy(local(k)).add(V(0, 0, 0)); m.rotation.x = TILT; face.add(m);
      if (isCamp && k) { const tent = new THREE.Mesh(new THREE.ConeGeometry(.12, .16, 4), new THREE.MeshLambertMaterial({ color: '#f2b705' })); tent.position.copy(local(k)).add(V(.22, .12, .05)); face.add(tent); } }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, .1, .4), new THREE.MeshLambertMaterial({ color: '#f4f8ff' })); top.position.copy(local(H)); top.rotation.x = TILT; face.add(top);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .5, 6), new THREE.MeshLambertMaterial({ color: '#eee' })), flag = new THREE.Mesh(new THREE.PlaneGeometry(.26, .16), new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide }));
    const fg = new THREE.Group(); fg.add(pole); flag.position.set(.13, .17, 0); fg.add(flag); root.add(fg); fg.position.copy(world(H, .25)); fg.name = 'flag'; face.userData.flag = fg;
  }
  const men = COL.map(c => { const o = piece(c, 'pawn', { scale: .55 }); root.add(o); return o; });
  const pegs = COL.map(c => { const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .3, 6), new THREE.MeshLambertMaterial({ color: '#ddd' })), f = new THREE.Mesh(new THREE.PlaneGeometry(.14, .09), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); pole.position.y = .15; f.position.set(.07, .25, 0); g.add(pole, f); root.add(g); return g; });
  const dice = makeDie(root, C, { size: .3 }); dice.mesh.position.set(-2.7, .3, .75);
  let state = null, me = 0;
  const offs = [V(-.1, 0, 0), V(.1, 0, 0), V(-.03, 0, .06), V(.03, 0, -.06)];
  const spot = (G, p) => { const same = [...Array(G.n).keys()].filter(q => G.pos[q] === G.pos[p]); return world(G.pos[p]).add(same.length > 1 ? offs[same.indexOf(p)] : V(0, 0, 0)); };
  function place(G) {
    if (built !== G.rules + G.H) build(G);
    for (let p = 0; p < 4; p++) { const o = men[p], f = pegs[p]; o.visible = f.visible = p < G.n; if (p >= G.n) continue; o.position.copy(spot(G, p)); o.rotation.z = 0; f.visible = G.peg[p] > 0 && G.peg[p] < G.H; if (f.visible) f.position.copy(world(G.peg[p])).add(V(-.18 + p * .05, 0, -.02)); }
    men.forEach(o => { o.userData.ring.visible = false; }); if (!G.over) men[G.turn].userData.ring.visible = true;
  }
  return {
    root,
    async sync(G, viewer, { instant = false, res } = {}) {
      me = viewer;
      if (!instant && res && state) {
        const p = state.turn, o = men[p];
        if (res.t === 'climb' && !res.slip) { place(state); const top = res.slide ? res.to + res.slide : res.to; for (let k = res.from + 1; k <= top; k++) await hop(C, o, world(k), { h: .18, dur: .16 });
          if (res.slide) { const a = o.position.clone(), b = world(res.to); await C.tween(.45, e => { o.position.lerpVectors(a, b, e); o.rotation.z = Math.sin(e * PI * 4) * .3; }); o.rotation.z = 0; } }
        else if (res.slip) { place(state); const a = o.position.clone(), b = world(res.to); await C.tween(.12, e => { o.position.y = a.y + e * .12; });
          await C.tween(.6, e => { o.position.lerpVectors(a, b, e * e); o.position.y += Math.sin(PI * e) * .2; o.rotation.z = e * PI * 2; }); o.rotation.z = 0; }
        else if (res.t === 'peg') { const f = pegs[p]; f.visible = true; f.position.copy(world(res.at)).add(V(-.18 + p * .05, 0, -.02)); await C.tween(.3, e => { f.scale.setScalar(.3 + e * .7); }); }
      }
      state = G; place(G);
    },
    hilite(G, viewer) { me = viewer; state = G; place(G); },
    pointer(type) { return type === 'move' ? '' : false; },
    async roll(v, ms) { await dice.roll(v, ms); },
    show(v) { dice.show(v); },
    update(dt, T) { root.scale.setScalar(L.tall ? .78 : 1); root.position.z = L.tall ? -.1 : .3; C.update(dt); pulse(men, T); },
    clear() {},
  };
}
