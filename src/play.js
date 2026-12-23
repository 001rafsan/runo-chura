// What RUNO Chura shows: everyone's height and peg, this turn's climb, and the careful / reach / leap / peg buttons
import { MOVES } from './engine.js';
import { COL } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), CN = ['লাল', 'নীল', 'সবুজ', 'হলুদ'];
export default {
  tapRolls: false,
  badge: (G, p) => bn(G.pos[p]),
  made: (G, p) => G.pos[p] > 0 && G.pos[p] === Math.max(...G.pos),
  color: (G, p) => COL[p],
  status(G, p, me, on) { if (G.home[p]) return 'চূড়ায়!'; if (on && !G.over) return 'উঠছে'; return `খুঁটি ${bn(G.peg[p])}-এ`; },
  score(G, name, me) {
    const gain = G.pos[me] - G.peg[me], campBelow = G.camp(G.peg[me]);
    let h = `<b>চূড়া ${bn(G.H)}</b> · রাউন্ড ${bn(G.round)} · তুমি (${CN[me]}) ${bn(G.pos[me])}-এ · খুঁটি ${bn(G.peg[me])}-এ`;
    if (!G.over && G.turn === me) h += gain > 0 ? `<br>এই পালায় +${bn(gain)} উঠেছ: পিছলালে খুঁটিতে (লাফে পিছলালে ক্যাম্প ${bn(campBelow)}-এ) ফিরবে` : '<br>ওঠো, তারপর খুঁটি গেঁথে পালা শেষ করো';
    return h;
  },
  buttons(G, me) {
    if (G.over || G.turn !== me) return [];
    const tip = { safe: '১-২ ঘর · ঝুঁকি কম', reach: '২-৪ ঘর · মাঝারি', leap: '৪-৬ ঘর · ঝুঁকি বেশি' }, cls = { safe: 'green', reach: '', leap: 'red' };
    const b = Object.entries(MOVES).map(([k, m]) => ({ html: `${m.name}<small>${tip[k]}</small>`, a: { t: 'climb', k }, cls: cls[k] }));
    if (G.pos[me] > G.peg[me]) b.unshift({ html: `খুঁটি গাঁথো<small>${bn(G.pos[me])}-এ থেমে যাও</small>`, a: { t: 'peg' }, cls: 'blue' });
    return b;
  },
  botWait: () => 600,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    if (res.t === 'climb') {
      if (res.slip) { sfx.lose(); ctx.say(p, res.torn ? 'খুঁটি উপড়ে গেল! ক্যাম্পে পড়লাম' : res.from === res.to ? 'পিছলে গেলাম! পালা শেষ' : `পিছলে ${bn(res.from - res.to)} ঘর নিচে!`, 'cry'); ctx.act(p, 'cry', 1.5); }
      else { sfx.hit(res.up); if (res.slide) { sfx.no(); ctx.say(p, `বরফে পিছলে ${bn(res.slide)} ঘর নামলাম`, 'cry'); } else if (res.k === 'leap') ctx.say(p, `বিশাল লাফ! +${bn(res.up)}`, 'joy'); }
      if (res.top) { sfx.win(); ctx.burst('চূড়া!', COL[p]); }
    } else if (res.t === 'peg') { sfx.play(); ctx.say(p, `${bn(res.at)}-এ খুঁটি গাঁথলাম`, ''); }
    await ctx.sleep(100);
  },
  end(G) { const rows = [...Array(G.n).keys()].sort((a, b) => G.pos[b] - G.pos[a]).map(p => [p, G.winners.includes(p) ? 'জয়ী' : `${bn(G.pos[p])} ঘর`, `${bn(G.falls[p])} বার পিছলেছে`]); return { rows, goal: 'সবার আগে চূড়ায় ওঠো' }; },
};
