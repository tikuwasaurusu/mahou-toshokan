/* 1周の進行。状態 r はそのままJSONで保存できる。報酬や敵はノードごとの乱数で決まるので、読み込み直しても変わらない */
(function (MT) {
  const CF = MT.CONFIG;
  const relicFlag = (r, k, base) => r.relics.reduce((s, id) => { const f = MT.RELIC[id].flag; return f && f[k] ? (base === 1 ? s * f[k] : s + f[k]) : s; }, base || 0);

  /* ---- マップ ---- */
  function makeMap(seed, area) {
    const F = CF.floors, W = CF.cols;
    for (let tryNo = 0; ; tryNo++) {
      const g = MT.sub(seed, 'map', area, tryNo);
      const nodes = {}, key = (f, c) => f + '-' + c;
      const edges = [];
      for (let p = 0; p < CF.paths; p++) {
        let c = g.int(W);
        if (p === 1) while (nodes[key(0, c)]) c = g.int(W); // 最初の分かれ道を必ず作る
        for (let f = 0; f < F - 1; f++) {
          nodes[key(f, c)] = nodes[key(f, c)] || { id: key(f, c), f, c, to: [] };
          if (f === F - 2) { if (!nodes[key(f, c)].to.includes('boss')) nodes[key(f, c)].to.push('boss'); break; }
          const opt = [c - 1, c, c + 1].filter(x => x >= 0 && x < W && !edges.some(e => e[0] === f && ((e[1] < c && e[2] > x) || (e[1] > c && e[2] < x)))); // 道を交差させない
          const nx = g.pick(opt);
          edges.push([f, c, nx]);
          const t = key(f + 1, nx);
          if (!nodes[key(f, c)].to.includes(t)) nodes[key(f, c)].to.push(t);
          c = nx;
        }
      }
      const list = Object.values(nodes).sort((a, b) => a.f - b.f || a.c - b.c);
      const kinds = Object.keys(CF.nodeWeight);
      for (const n of list) {
        const from = list.filter(m => m.to.includes(n.id));
        if (n.f === 0) n.kind = 'fight';
        else if (n.f === 5) n.kind = 'chest';
        else if (n.f === F - 2) n.kind = 'rest';
        else {
          const ok = kinds.filter(k => !(n.f < 3 && (k === 'elite' || k === 'rest')) && !(n.f === F - 3 && k === 'rest') && !(k !== 'fight' && k !== 'event' && from.some(m => m.kind === k)));
          n.kind = g.weighted(ok, k => CF.nodeWeight[k]);
        }
      }
      list.push({ id: 'boss', f: F - 1, c: (W - 1) / 2, to: [], kind: 'boss' });
      const has = k => list.some(n => n.kind === k);
      if ((has('shop') && has('elite') && has('event')) || tryNo > 50) return list;
    }
  }

  function create(o) {
    const r = {
      seed: String(o.seed), daily: o.daily || null, diff: o.diff || 0, school: o.school, unlock: o.daily ? CF.unlockMax : o.unlock || 0,
      area: 0, at: null, path: [], map: null, hp: CF.player.hp, maxHp: CF.player.hp, gold: CF.startGold,
      deck: [], relics: [], marks: [], phase: 'map', node: null, revived: false, fights: 0, events: [], met: [],
      removed: 0, over: null, stat: { fights: 0, won: 0, turns: 0, cards: 0, elites: 0, floor: 0 },
    };
    const intro = MT.CARDS.find(c => c.school === o.school && c.intro).id;
    for (let i = 0; i < 5; i++) r.deck.push({ id: 'strike', up: false });
    for (let i = 0; i < 4; i++) r.deck.push({ id: 'guard', up: false });
    r.deck.push({ id: intro, up: false });
    r.map = makeMap(r.seed, 0);
    return r;
  }
  const nodeOf = (r, id) => r.map.find(n => n.id === id);
  const nexts = r => r.phase !== 'map' ? [] : r.at ? nodeOf(r, r.at).to.map(id => nodeOf(r, id)).sort((a, b) => a.c - b.c) : r.map.filter(n => n.f === 0);
  const nodeRng = (r, use) => MT.sub(r.seed, r.area, r.at, use);

  /* ---- 報酬の抽選 ---- */
  const cardPool = (r, rar) => MT.CARDS.filter(c => c.rar === rar && c.unlock <= r.unlock);
  function rollCard(r, g, table, not) {
    const rar = typeof table === 'string' ? table : g.weighted(['c', 'u', 'r'], k => table[k]);
    const free = k => cardPool(r, k).filter(c => !not.includes(c.id));
    let pool = free(rar);
    for (const k of ['r', 'u', 'c']) if (!pool.length) pool = free(k); // 解放前はレアが4種だけ。出し切ったら、ほかのレアリティで補う
    return g.weighted(pool, c => c.school === r.school ? CF.schoolWeight : 1).id;
  }
  function rollCards(r, g, table, n) { const a = []; while (a.length < n) a.push(rollCard(r, g, table, a)); return a; }
  function rollRelic(r, g, not, rar) {
    let pool = MT.RELICS.filter(x => x.unlock <= r.unlock && !r.relics.includes(x.id) && !(not || []).includes(x.id));
    const want = rar || g.weighted(['c', 'u', 'r'], k => CF.relicWeight[k]);
    const p2 = pool.filter(x => x.rar === want);
    if (p2.length) pool = p2;
    return pool.length ? g.pick(pool).id : null;
  }
  function gainRelic(r, id) { if (!id) return; r.relics.push(id); const x = MT.RELIC[id]; if (x.get) x.get(r); }
  const gainMark = (r, id) => { if (r.marks.length >= CF.player.markSlots) return false; r.marks.push(id); return true; };

  /* ---- ノードに入る ---- */
  function enter(r, id) {
    const n = nexts(r).find(x => x.id === id);
    if (!n) return false;
    r.at = id; r.path.push(id); r.stat.floor = r.area * CF.floors + n.f + 1;
    const g = nodeRng(r, 'node');
    if (['fight', 'elite', 'boss'].includes(n.kind)) {
      const enc = MT.ENCOUNTERS[r.area];
      let pool = n.kind === 'boss' ? [enc.boss] : n.kind === 'elite' ? enc.elite : r.fights < 3 ? enc.easy : enc.hard;
      const fresh = pool.filter(x => !r.met.includes(x.join())); // 同じ組はなるべく続けて出さない
      if (fresh.length) pool = fresh;
      const es = g.pick(pool); r.met.push(es.join());
      r.phase = 'combat'; r.node = { kind: n.kind, enemies: es };
    } else if (n.kind === 'chest') { r.phase = 'chest'; r.node = { kind: 'chest', relic: rollRelic(r, g), open: false }; }
    else if (n.kind === 'rest') { r.phase = 'rest'; r.node = { kind: 'rest', done: null }; }
    else if (n.kind === 'event') {
      let pool = MT.EVENTS.filter(e => e.area === r.area && !r.events.includes(e.id));
      if (!pool.length) pool = MT.EVENTS.filter(e => e.area === r.area);
      const e = g.pick(pool); r.events.push(e.id);
      r.phase = 'event'; r.node = { kind: 'event', id: e.id, done: null };
    } else if (n.kind === 'shop') {
      const cards = rollCards(r, g, CF.rarity.shop, 5), relics = [], marks = [];
      for (let i = 0; i < 2; i++) { const x = rollRelic(r, g, relics); if (x) relics.push(x); }
      for (let i = 0; i < 2; i++) marks.push(g.pick(MT.MARKS).id);
      const j = () => 0.9 + g.next() * 0.2;
      r.phase = 'shop';
      r.node = { kind: 'shop', removed: false, items: [
        ...cards.map(id => ({ type: 'card', id, base: CF.price[MT.CARD[id].rar] * j() })),
        ...relics.map(id => ({ type: 'relic', id, base: CF.price.relic[MT.RELIC[id].rar] * j() })),
        ...marks.map(id => ({ type: 'mark', id, base: CF.price.mark * j() }))] };
    }
    return true;
  }

  /* ---- 戦闘 ---- */
  const combat = (r, log) => MT.Combat.create({ seed: [r.seed, r.area, r.at].join('|'), enemies: r.node.enemies, area: r.area, diff: r.diff, deck: r.deck, relics: r.relics, marks: r.marks, hp: r.hp, maxHp: r.maxHp, revived: r.revived, log });
  function finishCombat(r, C) {
    if (!C.over || r.phase !== 'combat') return false;
    const kind = r.node.kind;
    r.hp = C.p.hp; r.marks = C.marks.slice(); r.revived = C.revived;
    r.stat.fights++; r.stat.turns += C.turn; r.stat.cards += C.stat.cards;
    if (C.over === 'lose') { r.killer = r.node.enemies[0]; r.phase = 'over'; r.over = 'lose'; return true; }
    r.fights++; r.stat.won++; if (kind === 'elite') r.stat.elites++;
    r.maxHp += relicFlag(r, 'winMax'); r.hp = Math.min(r.maxHp, r.hp + relicFlag(r, 'winMax') + relicFlag(r, 'winHeal'));
    if (kind === 'boss' && r.area === CF.areas - 1) { r.phase = 'over'; r.over = 'win'; return true; }
    const g = nodeRng(r, 'reward'), rw = { kind, table: CF.rarity[kind] };
    rw.gold = Math.round(g.range(...CF.gold[kind]) * relicFlag(r, 'gold', 1));
    r.gold += rw.gold;
    rw.cards = rollCards(r, g, CF.rarity[kind], 3); rw.cardTaken = null;
    const mk = g.next(), mid = g.pick(MT.MARKS).id;
    if (kind === 'fight' && (relicFlag(r, 'mark') || mk < CF.markChance)) rw.mark = mid;
    if (kind === 'elite') { rw.relic = rollRelic(r, g); gainRelic(r, rw.relic); }
    if (kind === 'boss') { rw.relics = []; for (let i = 0; i < 3; i++) { const x = rollRelic(r, g, rw.relics, 'r'); if (x) rw.relics.push(x); } rw.relicTaken = null; }
    r.phase = 'reward'; r.node = rw;
    return true;
  }
  function takeCard(r, i) { // i=-1 で見送り
    const w = r.node; if (!w.cards || w.cardTaken != null) return false;
    w.cardTaken = i; if (i >= 0) r.deck.push({ id: w.cards[i], up: false });
    return true;
  }
  function takeMark(r, swap) {
    const w = r.node; if (!w.mark || w.markTaken) return false;
    if (swap != null) r.marks.splice(swap, 1);
    if (!gainMark(r, w.mark)) return false;
    w.markTaken = true; return true;
  }
  function takeRelic(r, i) { const w = r.node; if (!w.relics || w.relicTaken != null) return false; w.relicTaken = i; gainRelic(r, w.relics[i]); return true; }
  function leave(r) {
    if (r.phase === 'reward') {
      if (r.node.cards && r.node.cardTaken == null) return false;
      if (r.node.relics && r.node.relics.length && r.node.relicTaken == null) return false;
      if (r.node.kind === 'boss') {
        r.area++; r.fights = 0; r.map = makeMap(r.seed, r.area); r.at = null; r.path = [];
        r.hp = Math.min(r.maxHp, r.hp + Math.round(r.maxHp * CF.bossHeal));
      }
    } else if (!['chest', 'rest', 'event', 'shop'].includes(r.phase)) return false;
    else if ((r.phase === 'rest' || r.phase === 'event') && !r.node.done) return false;
    r.phase = 'map'; r.node = null; return true;
  }

  /* ---- 休憩・宝箱・ショップ・イベント ---- */
  const restAmount = r => Math.min(r.maxHp - r.hp, Math.round(r.maxHp * CF.restHeal) + relicFlag(r, 'restHeal'));
  const upgradable = r => r.deck.map((c, i) => i).filter(i => !r.deck[i].up);
  function rest(r, what, i) {
    if (r.phase !== 'rest' || r.node.done) return false;
    if (what === 'heal') { const n = restAmount(r); r.hp += n; r.node.done = `HPが${n}回復した。`; }
    else { if (!r.deck[i] || r.deck[i].up) return false; r.deck[i].up = true; r.node.done = `「${MT.cardName(r.deck[i])}」に強化した。`; }
    return true;
  }
  function openChest(r) { if (r.phase !== 'chest' || r.node.open) return false; r.node.open = true; gainRelic(r, r.node.relic); return true; }
  const price = (r, it) => Math.max(1, Math.round(it.base * relicFlag(r, 'shop', 1)));
  const removePrice = r => Math.round((CF.price.remove + CF.price.removeStep * r.removed) * relicFlag(r, 'shop', 1));
  function buy(r, i) {
    const it = r.node.items[i], p = it && price(r, it);
    if (r.phase !== 'shop' || !it || it.sold || r.gold < p) return false;
    if (it.type === 'mark' && !gainMark(r, it.id)) return false;
    if (it.type === 'card') r.deck.push({ id: it.id, up: false });
    if (it.type === 'relic') gainRelic(r, it.id);
    it.sold = true; it.paid = p; r.gold -= p; return true;
  }
  function removeAtShop(r, i) {
    const p = removePrice(r);
    if (r.phase !== 'shop' || r.node.removed || r.gold < p || !r.deck[i] || r.deck.length <= 1) return false;
    r.gold -= p; r.deck.splice(i, 1); r.removed++; r.node.removed = true; return true;
  }
  /* 選べない理由。選べるなら '' */
  function choiceBlock(r, fx) {
    if (fx.gold < 0 && r.gold < -fx.gold) return '金貨が足りない';
    if (fx.hp < 0 && r.hp <= -fx.hp) return 'HPが足りない';
    if (fx.upgrade && !upgradable(r).length) return '強化できるカードがない';
    if (fx.mark && r.marks.length >= CF.player.markSlots) return '栞がいっぱい';
    return '';
  }
  // picks: 強化・削除するカードの位置
  function choose(r, i, picks) {
    if (r.phase !== 'event' || r.node.done) return false;
    const ch = MT.EVENT[r.node.id].c[i], fx = ch.fx, g = nodeRng(r, 'event' + i), got = [];
    if (choiceBlock(r, fx)) return false;
    picks = picks || [];
    if (fx.upgrade) { const n = Math.min(fx.upgrade, upgradable(r).length); if (new Set(picks).size !== n || picks.some(k => !r.deck[k] || r.deck[k].up)) return false; }
    if (fx.remove && (picks.length !== fx.remove || !r.deck[picks[0]])) return false;
    if (fx.hp) r.hp += fx.hp;
    if (fx.gold) r.gold += fx.gold;
    if (fx.maxHp) { r.maxHp += fx.maxHp; r.hp += fx.maxHp; }
    if (fx.heal) { const n = Math.min(r.maxHp - r.hp, Math.round(r.maxHp * fx.heal)); r.hp += n; got.push(`HPが${n}回復した`); }
    if (fx.upgrade) for (const k of picks) { r.deck[k].up = true; got.push(`「${MT.cardName(r.deck[k])}」に強化した`); }
    if (fx.upgradeRandom) for (let k = 0; k < fx.upgradeRandom; k++) { const u = upgradable(r); if (u.length) { const c = r.deck[g.pick(u)]; c.up = true; got.push(`「${MT.cardName(c)}」に強化した`); } }
    if (fx.remove) { const c = r.deck.splice(picks[0], 1)[0]; got.push(`「${MT.cardName(c)}」を削除した`); }
    if (fx.relic) { const id = rollRelic(r, g); gainRelic(r, id); if (id) { got.push(`遺物「${MT.RELIC[id].name}」を手に入れた`); r.node.relic = id; } }
    if (fx.mark) for (let k = 0; k < fx.mark; k++) { const m = g.pick(MT.MARKS); got.push(gainMark(r, m.id) ? `「${m.name}」を手に入れた` : `「${m.name}」は枠がいっぱいで持てなかった`); }
    r.node.done = { i, text: ch.r, got };
    if (fx.cards) { r.node.cards = rollCards(r, g, fx.cards, 3); r.node.cardTaken = null; }
    return true;
  }
  const eventLeavable = r => !r.node.cards || r.node.cardTaken != null;

  MT.Run = { create, nexts, nodeOf, enter, combat, finishCombat, takeCard, takeMark, takeRelic, leave: r => (r.phase === 'event' && r.node.done && !eventLeavable(r)) ? false : leave(r),
    rest, restAmount, upgradable, openChest, price, removePrice, buy, removeAtShop, choiceBlock, choose, makeMap, cardPool, rollCards, relicFlag };
})(window.MT = window.MT || {});
