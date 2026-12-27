/* 戦闘エンジン。画面には依存しない。状態 C はただのデータなので、複製して先読みもできる。
   C.ev が配列なら出来事を記録し、画面側がそれを順に演出する */
(function (MT) {
  const CF = MT.CONFIG, v = MT.v;
  const say = (C, e) => { if (C.ev) C.ev.push(e); };
  const alive = C => C.enemies.filter(e => e.hp > 0);
  const flag = (C, k) => { let s = 0; for (const id of C.relics) { const f = MT.RELIC[id].flag; if (f && f[k]) s += f[k]; } return s; };
  const blank = () => ({ burn: 0, poison: 0, chill: 0, vuln: 0, str: 0, thorns: 0 });

  /* ---- ダメージ計算（表示と実行で同じ関数を使う） ---- */
  function cardDamage(C, op, up, e) {
    let n = v(op.n, up);
    if (op.chain) n += (v(op.chain, up) + flag(C, 'chain')) * C.played;
    if (op.perDiscard) n += op.perDiscard * C.discard.length;
    if (op.perBlock) n += op.perBlock * C.p.block;
    if (op.perBurn && e) n += op.perBurn * e.st.burn;
    n += C.p.st.str + flag(C, 'atk');
    if (op.vsChill && e && e.st.chill) n *= op.vsChill;
    if (op.vsVuln && e && e.st.vuln) n *= op.vsVuln;
    if (C.p.st.chill) n *= CF.chillMul;
    if (e && e.st.vuln) n *= CF.vulnMul;
    return Math.max(0, Math.floor(n + 1e-9));
  }
  function enemyDamage(C, e, base) {
    let n = base * C.atkMul + e.st.str;
    if (e.st.chill) n *= flag(C, 'chill') ? CF.chillMulRelic : CF.chillMul;
    if (C.p.st.vuln) n *= CF.vulnMul;
    return Math.max(0, Math.floor(n + 1e-9) - flag(C, 'guard'));
  }
  const moveOf = e => { const d = MT.ENEMY[e.id]; return (e.phase2 ? d.phase2 : d.seq)[e.next]; };
  /* 意図：頭上に出す内容。敵のターンに実際に起きることと一致する */
  function intent(C, e) {
    const m = moveOf(e), i = { name: m.n };
    if (m.atk) { i.dmg = enemyDamage(C, e, m.atk); i.times = m.x || 1; }
    for (const k of ['block', 'str', 'burn', 'poison', 'chill', 'vuln', 'ink', 'allies']) if (m[k]) i[k] = m[k];
    return i;
  }

  /* ---- 基本操作 ---- */
  function hitEnemy(C, e, n, src) {
    if (e.hp <= 0) return;
    const b = Math.min(e.block, n); e.block -= b;
    const d = Math.min(e.hp, n - b); e.hp -= d;
    C.stat.dealt += d;
    say(C, { t: 'hit', who: e.uid, n: n - b, blocked: b, hp: e.hp, block: e.block, src });
    if (e.hp <= 0) say(C, { t: 'die', who: e.uid });
  }
  function dotEnemy(C, e, n, src) {
    const d = Math.min(e.hp, n); e.hp -= d; C.stat.dealt += d;
    say(C, { t: 'hit', who: e.uid, n, blocked: 0, hp: e.hp, block: e.block, src });
    if (e.hp <= 0) say(C, { t: 'die', who: e.uid });
  }
  function hurt(C, n, src, direct) {
    if (C.over) return;
    const b = direct ? 0 : Math.min(C.p.block, n); C.p.block -= b;
    const d = Math.min(C.p.hp, n - b); C.p.hp -= d; C.stat.taken += d;
    say(C, { t: 'hurt', who: 'p', n: n - b, blocked: b, hp: C.p.hp, block: C.p.block, src });
    if (C.p.hp <= 0) {
      const r = flag(C, 'revive');
      if (r && !C.revived) {
        C.revived = true; C.p.hp = Math.floor(C.p.maxHp * r);
        say(C, { t: 'revive', who: 'p', hp: C.p.hp });
      } else { C.over = 'lose'; say(C, { t: 'lose' }); }
    }
  }
  function block(C, n) {
    if (n <= 0) return;
    C.p.block += n; say(C, { t: 'block', who: 'p', n, block: C.p.block });
    if (C.p.pow.queen) { const a = alive(C); if (a.length) hitEnemy(C, C.rng.pick(a), C.p.pow.queen, 'ice'); }
    checkWin(C);
  }
  function apply(C, e, k, n) { // プレイヤーから敵へ
    if (e.hp <= 0 || n <= 0) return;
    if (k === 'burn' || k === 'poison') n += flag(C, k);
    e.st[k] += n; say(C, { t: 'st', who: e.uid, k, n, st: Object.assign({}, e.st) });
  }
  const allEnemies = (C, k, n) => { for (const e of alive(C)) apply(C, e, k, n); };
  const self = (C, k, n) => { C.p.st[k] += n; say(C, { t: 'st', who: 'p', k, n, st: Object.assign({}, C.p.st) }); };
  const heal = (C, n) => { const d = Math.min(n, C.p.maxHp - C.p.hp); C.p.hp += d; if (d > 0) say(C, { t: 'heal', who: 'p', n: d, hp: C.p.hp }); };
  const energy = (C, n) => { C.p.energy += n; say(C, { t: 'energy', n }); };
  function draw(C, n) {
    for (let i = 0; i < n; i++) {
      if (C.hand.length >= CF.player.handMax) return;
      if (!C.draw.length) {
        if (!C.discard.length) return;
        C.draw = C.rng.shuffle(C.discard); C.discard = []; say(C, { t: 'shuffle' });
      }
      C.hand.push(C.draw.pop()); say(C, { t: 'draw' });
    }
  }
  const hitAll = (C, n, src) => { for (const e of alive(C)) hitEnemy(C, e, n, src); checkWin(C); };
  function shrink(C, r) { for (const e of C.enemies) e.hp -= Math.floor(e.hp * r); }
  function checkWin(C) { if (!C.over && !alive(C).length) { C.over = 'win'; say(C, { t: 'win' }); } return !!C.over; }
  const A = { block, self, allEnemies, heal, energy, draw, hitAll, shrink };

  /* ---- カード ---- */
  // 効果で捨てる。捨てられたときの効果もここで起きる
  function discardCard(C, i) {
    const c = C.hand.splice(i, 1)[0];
    C.discard.push(c); say(C, { t: 'discard', card: c.id });
    const od = MT.CARD[c.id].onDiscard;
    if (od) runOps(C, od, c, null, []);
  }
  function runOps(C, ops, c, target, picks) {
    const d = MT.CARD[c.id], up = c.up;
    for (const op of ops) {
      if (C.over) return;
      const n = v(op.n, up), to = op.to || d.target;
      const each = () => to === 'all' ? alive(C) : target && target.hp > 0 ? [target] : [];
      switch (op.op) {
        case 'dmg': {
          const times = v(op.times, up) || 1;
          for (let i = 0; i < times; i++) {
            const ts = to === 'rand' ? (alive(C).length ? [C.rng.pick(alive(C))] : []) : each();
            for (const e of ts) {
              hitEnemy(C, e, cardDamage(C, op, up, e), d.school);
              if (C.p.pow.venom) apply(C, e, 'poison', C.p.pow.venom);
            }
          }
          checkWin(C); break;
        }
        case 'block': block(C, n); break;
        case 'burn': case 'poison': case 'chill': case 'vuln': for (const e of each()) apply(C, e, op.op, n); break;
        case 'draw': draw(C, n); break;
        case 'energy': energy(C, n); break;
        case 'nextEnergy': C.nextEnergy += n; break;
        case 'energyIf': if (C.played >= op.played) energy(C, n); break;
        case 'heal': heal(C, n); break;
        case 'mulBurn': case 'mulPoison': {
          const k = op.op === 'mulBurn' ? 'burn' : 'poison';
          for (const e of each()) if (e.st[k]) { const g = e.st[k] * (n - 1); e.st[k] += g; say(C, { t: 'st', who: e.uid, k, n: g, st: Object.assign({}, e.st) }); }
          break;
        }
        case 'detonate':
          for (const e of alive(C)) if (e.st.burn) { const b = e.st.burn; e.st.burn = 0; say(C, { t: 'st', who: e.uid, k: 'burn', n: 0, st: Object.assign({}, e.st) }); hitEnemy(C, e, b * n, 'fire'); }
          checkWin(C); break;
        case 'pick': {
          const src = op.from === 'hand' ? C.hand : C.discard;
          const uids = picks.slice(0, n);
          for (const u of uids) {
            const i = src.findIndex(x => x.uid === u);
            if (i < 0) continue;
            if (op.from === 'hand') discardCard(C, i);
            else if (C.hand.length < CF.player.handMax) C.hand.push(src.splice(i, 1)[0]);
          }
          break;
        }
        case 'pow': C.p.pow[op.id] = op.id === 'frost' || op.id === 'eternal' ? 1 : (C.p.pow[op.id] || 0) + n; say(C, { t: 'pow', id: op.id }); break;
      }
    }
  }
  /* そのカードで選ぶ必要がある枚数 {from, n} / なければ null */
  function needPick(C, c) {
    const op = MT.CARD[c.id].fx.find(o => o.op === 'pick');
    if (!op) return null;
    const pool = op.from === 'hand' ? C.hand.filter(x => x.uid !== c.uid) : C.discard;
    const n = Math.min(v(op.n, c.up), pool.length);
    return n > 0 ? { from: op.from, n, pool } : null;
  }
  function canPlay(C, c) {
    if (C.over || MT.CARD[c.id].unplayable) return false;
    return MT.cardCost(c) <= C.p.energy;
  }
  /* 手札の i 番目を使う。target=敵の番号(uid)、picks=選んだカードのuid */
  function play(C, i, target, picks) {
    const c = C.hand[i];
    if (!c || !canPlay(C, c)) return false;
    const d = MT.CARD[c.id];
    let e = null;
    if (d.target === 'one') { e = C.enemies.find(x => x.uid === target); if (!e || e.hp <= 0) return false; }
    const need = needPick(C, c);
    if (need && (!picks || new Set(picks).size !== need.n || picks.some(u => !need.pool.some(x => x.uid === u)))) return false;
    C.p.energy -= MT.cardCost(c);
    C.hand.splice(i, 1);
    say(C, { t: 'play', card: c.id, target });
    runOps(C, d.fx, c, e, picks || []);
    C.played++; C.stat.cards++;
    if (d.type === 'atk') C.atkPlayed++;
    if (d.type === 'pow') { /* パワーは場に残るので、どの山にも行かない */ }
    else if (d.exhaust) C.exhaust.push(c);
    else C.discard.push(c);
    if (!C.over && C.p.pow.rod && C.played % 3 === 0) hitAll(C, C.p.pow.rod, 'bolt');
    for (const id of C.relics) if (!C.over && MT.RELIC[id].play) MT.RELIC[id].play(C, A, d);
    checkWin(C);
    return true;
  }
  function useMark(C, i) {
    const id = C.marks[i];
    if (!id || C.over) return false;
    C.marks.splice(i, 1); say(C, { t: 'mark', id });
    MT.MARK[id].use(C, A); checkWin(C);
    return true;
  }

  /* ---- ターン進行 ---- */
  function chooseMove(C, e) {
    const d = MT.ENEMY[e.id];
    if (d.phase2 && !e.phase2 && e.hp <= e.maxHp / 2) { e.phase2 = true; e.next = 0; return; }
    e.next = (e.next + 1) % (e.phase2 ? d.phase2 : d.seq).length;
  }
  function startTurn(C) {
    C.turn++; C.played = 0; C.atkPlayed = 0;
    if (!C.p.pow.frost) C.p.block = 0;
    const s = C.p.st;
    say(C, { t: 'turn', turn: C.turn, block: C.p.block });
    if (s.burn) { hurt(C, s.burn, 'burn', true); s.burn = Math.floor(s.burn / 2); say(C, { t: 'st', who: 'p', k: 'burn', n: 0, st: Object.assign({}, s) }); }
    if (C.over) return;
    if (s.poison) { hurt(C, s.poison, 'poison', true); s.poison--; say(C, { t: 'st', who: 'p', k: 'poison', n: 0, st: Object.assign({}, s) }); }
    if (C.over) return;
    C.p.energy = CF.player.energy + C.nextEnergy + (C.p.pow.raijin || 0) + (C.turn === 1 ? flag(C, 'firstEnergy') : 0);
    C.nextEnergy = 0;
    for (const id of C.relics) { const r = MT.RELIC[id]; if (C.turn === 1 && r.start) r.start(C, A); if (r.turn && !C.over) r.turn(C, A); }
    if (C.over) return;
    if (C.p.pow.phoenix) { heal(C, C.p.pow.phoenix); allEnemies(C, 'burn', C.p.pow.phoenix); }
    draw(C, CF.player.draw + flag(C, 'draw') + (C.p.pow.flash || 0) + (C.turn === 1 ? flag(C, 'firstDraw') : 0));
  }
  function endTurn(C) {
    if (C.over) return;
    say(C, { t: 'end' });
    if (C.p.pow.wick) allEnemies(C, 'burn', C.p.pow.wick);
    if (C.p.pow.crystal) block(C, C.p.pow.crystal);
    if (C.over) return;
    for (const c of C.hand) (MT.CARD[c.id].ethereal ? C.exhaust : C.discard).push(c);
    C.hand = [];
    if (C.p.st.chill) { C.p.st.chill--; say(C, { t: 'st', who: 'p', k: 'chill', n: 0, st: Object.assign({}, C.p.st) }); }

    // 敵のターン：燃焼・毒 → 行動
    for (const e of alive(C)) {
      if (e.block) { e.block = 0; say(C, { t: 'eblock', who: e.uid, block: 0 }); }
      if (e.st.burn) { dotEnemy(C, e, e.st.burn, 'burn'); e.st.burn = Math.floor(e.st.burn / 2); }
      if (e.hp > 0 && e.st.poison) { dotEnemy(C, e, e.st.poison, 'poison'); if (!C.p.pow.eternal) e.st.poison--; }
      say(C, { t: 'st', who: e.uid, k: 'dot', n: 0, st: Object.assign({}, e.st) });
    }
    if (checkWin(C)) return;
    // 強化と状態異常は全員の行動が終わってから効く。先に動いた敵のせいで、後の敵の攻撃が頭上の表示からずれるのを防ぐ
    const later = [];
    for (const e of alive(C)) {
      if (e.hp <= 0) continue;
      const m = moveOf(e);
      say(C, { t: 'act', who: e.uid, name: m.n, atk: !!m.atk });
      if (m.atk) {
        const n = enemyDamage(C, e, m.atk);
        for (let i = 0; i < (m.x || 1) && !C.over; i++) {
          hurt(C, n, 'atk');
          if (C.p.st.thorns && !C.over) hitEnemy(C, e, C.p.st.thorns, 'thorns');
          if (e.hp <= 0) break;
        }
        if (C.over) return;
        if (e.hp <= 0) continue; // 反撃で倒れたら、残りの行動は起きない
      }
      if (m.block) for (const x of m.allies ? alive(C) : [e]) { x.block += m.block; say(C, { t: 'eblock', who: x.uid, n: m.block, block: x.block }); }
      later.push([e, m]);
    }
    if (checkWin(C)) return;
    for (const e of alive(C)) for (const k of ['chill', 'vuln']) if (e.st[k]) e.st[k]--;
    if (C.p.st.vuln) C.p.st.vuln--;
    for (const [e, m] of later) {
      if (m.str) for (const x of m.allies ? alive(C) : [e]) if (x.hp > 0) { x.st.str += m.str; say(C, { t: 'st', who: x.uid, k: 'str', n: m.str, st: Object.assign({}, x.st) }); }
      for (const k of ['burn', 'poison', 'chill', 'vuln']) if (m[k]) self(C, k, m[k]);
      if (m.ink) { for (let i = 0; i < m.ink; i++) C.discard.push({ id: 'ink', up: false, uid: C.uid++ }); say(C, { t: 'ink', n: m.ink }); }
    }
    for (const e of alive(C)) chooseMove(C, e);
    startTurn(C);
  }

  /* o: {seed, enemies:[id], area, diff, deck, relics, marks, hp, maxHp, revived, log} */
  function create(o) {
    const rng = MT.sub(o.seed, 'combat');
    const diff = CF.difficulty.slice(0, o.diff || 0);
    const sum = k => diff.reduce((s, d) => s + (d[k] || 0), 0);
    const C = {
      p: { hp: o.hp, maxHp: o.maxHp, block: 0, energy: 0, st: blank(), pow: {} },
      enemies: [], draw: [], hand: [], discard: [], exhaust: [], relics: o.relics.slice(), marks: (o.marks || []).slice(),
      turn: 0, played: 0, atkPlayed: 0, nextEnergy: 0, revived: !!o.revived, over: null, rng, uid: 1,
      atkMul: CF.enemyAtk[o.area] * (1 + sum('atk')), stat: { dealt: 0, taken: 0, cards: 0 }, ev: o.log ? [] : null,
    };
    const same = {};
    o.enemies.forEach((id, i) => {
      const d = MT.ENEMY[id], big = d.kind !== 'normal';
      const hp = Math.round(rng.range(d.hp[0], d.hp[1]) * CF.enemyHp[o.area] * (1 + sum('hp') + (big ? sum('bigHp') : 0)));
      const e = { uid: 'e' + i, id, hp, maxHp: hp, block: 0, st: blank(), next: 0, phase2: false };
      // 同じ敵が並ぶときは、行動が重ならないように順番をずらす
      e.next = (same[id] = (same[id] || 0) + 1) > 1 ? (same[id] - 1) % d.seq.length : 0;
      e.st.str = sum('str');
      C.enemies.push(e);
    });
    C.draw = rng.shuffle(o.deck.map(c => ({ id: c.id, up: !!c.up, uid: C.uid++ })));
    startTurn(C);
    return C;
  }
  function clone(C) {
    const st = s => ({ burn: s.burn, poison: s.poison, chill: s.chill, vuln: s.vuln, str: s.str, thorns: s.thorns });
    return Object.assign({}, C, {
      p: Object.assign({}, C.p, { st: st(C.p.st), pow: Object.assign({}, C.p.pow) }),
      enemies: C.enemies.map(e => Object.assign({}, e, { st: st(e.st) })),
      draw: C.draw.slice(), hand: C.hand.slice(), discard: C.discard.slice(), exhaust: C.exhaust.slice(), marks: C.marks.slice(),
      rng: new MT.Rng(C.rng.s), stat: Object.assign({}, C.stat), ev: null,
    });
  }
  MT.Combat = { create, clone, play, useMark, endTurn, canPlay, needPick, intent, alive, cardDamage, enemyDamage, flag, A };
})(window.MT = window.MT || {});
