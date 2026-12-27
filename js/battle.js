/* 戦闘画面。中身の計算は combat.js が行い、ここは表示と操作だけを受け持つ */
(function (MT) {
  const K = MT.Combat, V = MT.V, Fx = MT.Fx, Snd = MT.Sound, $ = s => document.querySelector(s);
  const G = () => MT.G;
  let sel = null, aim = null, busy = false, skipNow = false, drag = null, done = null, token = 0;
  const wait = ms => new Promise(r => window.setTimeout(r, ms));
  const enemyEl = u => document.querySelector(`.enemy[data-uid="${u}"]`);
  const who = u => u === 'p' ? $('#me') : enemyEl(u);

  function start(C, onEnd) {
    token++; done = onEnd; sel = aim = null; busy = false; drag = null;
    const n = C.enemies.length;
    $('#view').innerHTML = `<section class="battle n${n}"><div class="field"><div id="me"><div class="forecast"></div>${MT.Assets.hero()}<div class="bars"></div><div class="sts"></div></div>
<div class="foes-row">${C.enemies.map(e => `<div class="enemy k-${MT.ENEMY[e.id].kind}" data-uid="${e.uid}" data-act="enemy" data-arg="${e.uid}" role="button" tabindex="0" aria-label="${MT.ENEMY[e.id].name}"><div class="intent"></div>${MT.Assets.enemy(e.id)}<b class="nm">${MT.ENEMY[e.id].name}</b><div class="bars"></div><div class="sts"></div></div>`).join('')}</div></div>
<div id="guide"></div><div class="desk"><div class="left"><div class="energy" data-tip="エネルギー。カードの左上の数だけ使う"></div><button class="pilebtn draw" data-act="pile" data-arg="draw" data-k="A"></button></div><div id="hand"></div><div class="right"><button class="endbtn" data-act="end" data-k="E">ターン終了<kbd>E</kbd></button><button class="pilebtn disc" data-act="pile" data-arg="discard" data-k="S"></button></div></div></section>`;
    sync(C); guide(C); Snd.turn();
  }

  /* ---- 表示の更新 ---- */
  function bars(hp, max, block, dot) {
    const p = x => Math.max(0, Math.min(100, x / max * 100));
    return `<div class="bar"><i style="width:${p(hp)}%"></i>${dot ? `<u style="left:${p(hp - dot)}%;width:${p(Math.min(dot, hp))}%"></u>` : ''}<span>${hp}/${max}</span></div>${block ? `<b class="blk" data-tip="${MT.KEYWORD.ブロック}">🛡${block}</b>` : ''}`;
  }
  const dotOf = st => st.burn + st.poison;
  const sts = (st, pow) => Object.keys(MT.STATUS).filter(k => st[k]).map(k => `<span class="st ${k}" data-tip="${V.esc(`【${MT.STATUS[k].name} ${st[k]}】${MT.STATUS[k].text}`)}">${MT.STATUS[k].icon}${st[k]}</span>`).join('') + (pow ? Object.keys(pow).map(k => `<span class="st pow" data-tip="${V.esc(`【${MT.POWER[k].name}】${MT.POWER[k].text(pow[k])}`)}">✦${MT.POWER[k].name}${pow[k] > 1 ? pow[k] : ''}</span>`).join('') : '');
  const set = (el, h) => { if (el && el._h !== h) { el.innerHTML = h; el._h = h; } };
  function intentHtml(C, e) {
    const i = K.intent(C, e), p = [], t = [];
    if (i.dmg != null) { p.push(`<span class="atk">⚔️${i.dmg}${i.times > 1 ? `×${i.times}` : ''}</span>`); t.push(`${i.dmg}ダメージ${i.times > 1 ? `を${i.times}回` : ''}の攻撃`); }
    if (i.block) { p.push(`<span class="def">🛡${i.block}</span>`); t.push(`${i.allies ? '敵全員が' : ''}ブロック${i.block}を得る`); }
    if (i.str) { p.push(`<span class="buf">💪${i.str}</span>`); t.push(`${i.allies ? '敵全員が' : ''}力${i.str}を得る`); }
    for (const k of ['burn', 'poison', 'chill', 'vuln']) if (i[k]) { p.push(`<span class="deb">${MT.STATUS[k].icon}${i[k]}</span>`); t.push(`あなたに${MT.STATUS[k].name}${i[k]}`); }
    if (i.ink) { p.push(`<span class="deb">🖋${i.ink}</span>`); t.push(`捨て札に「インク染み」を${i.ink}枚混ぜる`); }
    return `<div class="in" data-tip="${V.esc(`次の行動「${i.name}」\n${t.join('、')}`)}"><small>${i.name}</small><div>${p.join('')}</div></div>`;
  }
  function forecast(C) { // 今ターン終了したら受ける攻撃の合計
    let n = 0; for (const e of K.alive(C)) if (dotOf(e.st) < e.hp) { const i = K.intent(C, e); n += (i.dmg || 0) * (i.times || 0); }
    const b = C.p.block + (C.p.pow.crystal || 0), rest = Math.max(0, n - b);
    return C.over || !n ? '' : `<span class="${rest >= C.p.hp ? 'dead' : rest ? 'hurt' : 'safe'}" data-tip="いまターンを終えたときに受ける攻撃の予想">次の攻撃 合計${n}${rest ? ` → ${rest}ダメージ` : ' → 防げる'}</span>`;
  }
  function sync(C) {
    for (const e of C.enemies) {
      const el = enemyEl(e.uid); if (!el) continue;
      el.classList.toggle('dead', e.hp <= 0);
      set(el.querySelector('.bars'), bars(e.hp, e.maxHp, e.block, dotOf(e.st))); set(el.querySelector('.sts'), sts(e.st));
      set(el.querySelector('.intent'), e.hp > 0 && !busy ? intentHtml(C, e) : '');
    }
    set($('#me .bars'), bars(C.p.hp, C.p.maxHp, C.p.block, dotOf(C.p.st))); set($('#me .sts'), sts(C.p.st, C.p.pow)); set($('#me .forecast'), busy ? '' : forecast(C));
    set($('.energy'), `<b>${C.p.energy}</b>`); $('.energy').classList.toggle('zero', !C.p.energy);
    set($('.pilebtn.draw'), `山札<b>${C.draw.length}</b><kbd>A</kbd>`); set($('.pilebtn.disc'), `捨て札<b>${C.discard.length}</b><kbd>S</kbd>`);
    const eb = $('.endbtn'); eb.disabled = busy || !!C.over; eb.classList.toggle('ready', !busy && !C.over && !C.hand.some(c => K.canPlay(C, c)));
    hand(C); aimMarks(C); MT.refreshTop();
  }
  function hand(C) {
    const box = $('#hand'), old = {}; for (const el of box.children) if (!el.classList.contains('out')) old[el.dataset.uid] = el;
    const n = C.hand.length, port = window.innerWidth < window.innerHeight, w = port ? 28.5 : 50, cw = port ? 8.4 : 9.6, step = n > 1 ? Math.min(cw * 0.96, (w - cw) / (n - 1)) : 0;
    const target = aim && C.enemies.find(e => e.uid === aim);
    C.hand.forEach((c, i) => {
      let el = old[c.uid]; delete old[c.uid];
      if (!el) { el = document.createElement('div'); el.dataset.uid = c.uid; el.tabIndex = -1; box.appendChild(el); el.classList.add('new'); }
      const mid = i - (n - 1) / 2, ok = !busy && K.canPlay(C, c), on = sel === c.uid;
      el.className = V.cardCls(c) + ' inhand' + (ok ? ' ok' : '') + (on ? ' sel' : '') + (el.classList.contains('drag') ? ' drag' : '');
      el.style.setProperty('--x', (mid * step).toFixed(2) + 'rem'); el.style.setProperty('--y', (port ? 0 : Math.abs(mid) * Math.abs(mid) * 0.12).toFixed(2) + 'rem'); el.style.setProperty('--r', (port ? 0 : mid * 2).toFixed(1) + 'deg'); el.style.zIndex = i + 1;
      el.dataset.tip = V.kwTip(c);
      set(el, V.cardInner(c, op => K.cardDamage(C, op, c.up, MT.CARD[c.id].target === 'one' && on ? target : null)) + (i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''));
    });
    for (const u in old) { const el = old[u]; el.classList.remove('ok', 'sel', 'drag'); el.classList.add('out'); el.style.transform = ''; window.setTimeout(() => el.remove(), 260); }
  }
  function aimMarks(C) {
    const c = C.hand.find(x => x.uid === sel), d = c && MT.CARD[c.id];
    for (const e of C.enemies) { const el = enemyEl(e.uid); if (!el) continue; const can = !!d && d.target === 'one' && e.hp > 0; el.classList.toggle('can', can); el.classList.toggle('aim', can && aim === e.uid); }
    $('.battle').classList.toggle('aiming', !!d && d.target === 'one');
  }

  /* ---- 初回の案内 ---- */
  let gstep = 0;
  function guide(C) {
    const m = G().meta, g = $('#guide'); if (m.tut) { set(g, ''); return; }
    const c = C.hand.find(x => x.uid === sel);
    if (gstep === 0 && C.stat.cards) gstep = 2;
    if (gstep === 2 && C.turn > 1) gstep = 4;
    let t;
    if (gstep === 0) t = c ? ['2', '光っている敵をクリックすると、カードを使います。'] : ['1', '「本の角」など、赤い帯のアタックをクリック。（カードの左下の数字キーでも選べます）'];
    else if (gstep === 2) t = ['3', '敵の頭上の表示が、敵の次の行動。⚔️は攻撃の数値です。「表紙の盾」でブロックすると、その分を防げます。'];
    else if (gstep === 3) t = ['4', '左の丸がエネルギー。使えるカードがなくなったら「ターン終了」（Eキー）。'];
    else t = ['5', 'その調子。敵のHPを0にすれば勝ちです。勝つと、新しいカードを1枚選べます。'];
    if (gstep === 2 && !C.hand.some(x => K.canPlay(C, x))) t = ['4', 'エネルギーを使い切ったら「ターン終了」（Eキー）。敵は頭上の表示どおりに動きます。'];
    set(g, `<div class="guide"><i>${t[0]}</i><p>${t[1]}</p>${gstep === 2 ? V.btn('guideNext', '次へ') : ''}${V.btn('guideOff', '案内を閉じる')}</div>`);
    if (C.over === 'win') { m.tut = true; MT.Save.saveMeta(m); }
  }

  /* ---- 演出 ---- */
  function show(e, C) {
    const el = e.who && who(e.who);
    switch (e.t) {
      case 'hit': {
        const kind = e.src === 'burn' || e.src === 'poison' ? e.src : e.src || 'none';
        if (e.n > 0) { Fx.float(el, e.n, 'dmg' + (e.n >= 20 ? ' huge' : '')); Fx.burst(el, Fx.COLOR[kind] || '#fff', Math.min(12, 4 + e.n / 3)); Fx.kick(el, 'hitk'); if (e.n >= 15) Fx.shake(e.n >= 28); Snd.hit(kind, e.n); }
        else { Fx.float(el, '防がれた', 'blk'); Snd.guard(); }
        break;
      }
      case 'hurt':
        if (e.n > 0) { Fx.float(el, '-' + e.n, 'dmg me' + (e.n >= 15 ? ' huge' : '')); Fx.kick(el, 'hitk'); Fx.shake(e.n >= 12); Snd.hurt(); } else { Fx.float(el, '防いだ', 'blk'); Snd.guard(); }
        break;
      case 'die': Fx.burst(el, '#f6ead2', 16); el && el.classList.add('dead'); Snd.die(); break;
      case 'block': Fx.float(el, `🛡+${e.n}`, 'blk'); Snd.block(); break;
      case 'eblock': if (e.n) { Fx.float(el, `🛡+${e.n}`, 'blk'); Snd.block(); } break;
      case 'heal': Fx.float(el, '+' + e.n, 'heal'); Snd.heal(); break;
      case 'st': if (e.n) { const s = MT.STATUS[e.k]; Fx.float(el, `${s.icon}${s.name}+${e.n}`, s.bad ? 'deb' : 'buf'); (s.bad ? Snd.debuff : Snd.buff)(); } break;
      case 'energy': Fx.kick($('.energy'), 'pop'); Fx.float($('.energy'), '+' + e.n, 'buf'); break;
      case 'pow': Snd.buff(); Fx.float($('#me'), MT.POWER[e.id].name, 'buf'); break;
      case 'revive': Fx.banner('身代わり人形', 'もう一度立ち上がった'); Snd.relic(); break;
      case 'ink': Fx.float($('.pilebtn.disc'), `インク染み+${e.n}`, 'deb'); Snd.debuff(); break;
      case 'shuffle': Snd.draw(); break;
      case 'play': Snd.card(); break;
    }
  }
  // 自分の操作：結果はすぐ反映し、演出は追いかけて流す（待たせない）
  function flash(C) {
    const ev = C.ev, my = token; C.ev = []; let t = 0;
    for (const e of ev) { if (['draw', 'discard', 'win', 'lose', 'turn'].includes(e.t)) continue; window.setTimeout(() => { if (my === token) show(e, C); }, t); if (e.t === 'hit' || e.t === 'block' || e.t === 'st') t += 70; }
    return t;
  }
  // 敵のターン：順番に見せる
  async function playback(C) {
    const ev = C.ev, my = token; C.ev = []; const set0 = G().meta.set; skipNow = set0.skip;
    const ms = n => skipNow ? 0 : n / (set0.speed || 1);
    for (const e of ev) {
      if (my !== token) return;
      if (skipNow) continue;
      const el = e.who && who(e.who);
      if (e.t === 'end') { Snd.end(); await wait(ms(160)); continue; }
      if (e.t === 'act') { Fx.kick(el, e.atk ? 'lunge' : 'cast'); Fx.float(el, e.name, 'name'); await wait(ms(330)); continue; }
      if (e.t === 'draw' || e.t === 'win' || e.t === 'lose' || e.t === 'discard') continue;
      if (e.t === 'turn') { set($('#me .bars'), bars(C.p.hp, C.p.maxHp, e.block, 0)); await wait(ms(120)); continue; }
      show(e, C);
      if (e.hp != null && el) { const max = e.who === 'p' ? C.p.maxHp : C.enemies.find(x => x.uid === e.who).maxHp; set(el.querySelector('.bars'), bars(e.hp, max, e.block != null ? e.block : 0, 0)); }
      if (e.st && el) set(el.querySelector('.sts'), sts(e.st, e.who === 'p' ? C.p.pow : null));
      const quiet = e.t === 'st' && !e.n || e.t === 'eblock' && !e.n;
      if (!quiet) await wait(ms(e.t === 'hurt' || e.t === 'hit' ? 230 : 190));
    }
  }
  function finish(C) {
    if (!C.over) return false;
    const cb = done; done = null; if (!cb) return true;
    sel = aim = null; const my = token, show0 = cb.commit(); // 結果は演出より先に保存する
    if (C.over === 'win') Snd.win(); else Snd.lose();
    if (C.over === 'win') Fx.banner('勝利');
    window.setTimeout(() => { if (my === token) show0(); }, G().meta.set.skip ? 250 : 950 / (G().meta.set.speed || 1));
    return true;
  }

  /* ---- 操作 ---- */
  const firstAlive = C => (K.alive(C)[0] || {}).uid;
  function select(uid) {
    const C = G().C, c = C.hand.find(x => x.uid === uid); if (busy || C.over || !c) return;
    if (MT.CARD[c.id].unplayable) { MT.toast('このカードは使えません。'); Snd.no(); return; }
    if (!K.canPlay(C, c)) { MT.toast('エネルギーが足りません。'); Snd.no(); Fx.kick($('.energy'), 'pop'); return; }
    sel = uid; if (!aim || !K.alive(C).some(e => e.uid === aim)) aim = firstAlive(C);
    Snd.tap(); sync(C); guide(C);
  }
  function cancel() { if (sel == null) return false; sel = null; sync(G().C); guide(G().C); return true; }
  function use(uid, target) {
    const C = G().C, i = C.hand.findIndex(x => x.uid === uid), c = C.hand[i]; if (busy || C.over || !c) return;
    if (!K.canPlay(C, c)) return select(uid);
    const go = picks => {
      const at = C.hand.findIndex(x => x.uid === uid);
      if (!K.play(C, at, target, picks)) { Snd.no(); return; }
      sel = null; sync(C); flash(C); guide(C); finish(C);
    };
    const need = K.needPick(C, c);
    if (!need) return go();
    MT.openPick({ title: need.from === 'hand' ? `捨てる手札を${need.n}枚選ぶ` : `捨て札から${need.n}枚選ぶ`, n: need.n, items: need.pool.map(x => ({ c: x, key: x.uid })) }, ks => go(ks));
  }
  async function end() {
    const C = G().C; if (busy || C.over) return;
    const my = token; sel = null; busy = true; C.ev = [];
    K.endTurn(C);
    // 演出中に閉じても困らないよう、勝敗は先に確定させる
    for (const el of [...$('#hand').children]) { el.classList.add('out'); window.setTimeout(() => el.remove(), 240); }
    $('.endbtn').disabled = true; $('.battle').classList.add('enemyturn'); set($('#me .forecast'), '');
    if (C.over && done) { const cb = done, res = cb.commit(); done = { commit: () => res }; }
    await playback(C); if (my !== token) return;
    busy = false; $('.battle').classList.remove('enemyturn'); sync(C); guide(C);
    if (!finish(C)) Snd.turn();
  }
  function mark(i) {
    const C = G().C; if (busy || C.over || !C.marks[i]) return;
    K.useMark(C, i); Snd.relic(); sel = null; sync(C); flash(C); finish(C);
  }
  function key(k) {
    const C = G().C; if (!C) return false;
    if (busy) { skipNow = true; return true; }
    if (/^[0-9]$/.test(k)) {
      const c = C.hand[(+k + 9) % 10]; if (!c) return true;
      if (sel === c.uid || (MT.CARD[c.id].target !== 'one' && K.canPlay(C, c) && sel === c.uid)) use(c.uid, aim); else select(c.uid);
      return true;
    }
    if ((k === 'Enter' || k === ' ') && sel != null) { use(sel, aim); return true; }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && sel != null) { const a = K.alive(C).map(e => e.uid), i = a.indexOf(aim); aim = a[(i + (k === 'ArrowRight' ? 1 : a.length - 1)) % a.length]; Snd.tap(); sync(C); return true; }
    const m = { z: 0, x: 1, c: 2 }[k.toLowerCase()]; if (m != null) { mark(m); return true; }
    return false;
  }
  function enemy(u) { if (sel != null) use(sel, u); else if (!busy) MT.toast('先に手札のカードを選んでください。'); }

  /* ---- マウス・タッチ：クリックとドラッグ ---- */
  document.addEventListener('pointerdown', e => {
    if (busy) { skipNow = true; return; }
    const el = e.target.closest('#hand .card'); if (!el || !G().C || e.button) return;
    drag = { uid: +el.dataset.uid, el, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== 'mouse', was: sel === +el.dataset.uid };
  });
  document.addEventListener('pointermove', e => {
    const C = G() && G().C;
    if (!drag) { // 狙っている間は、マウスを乗せた敵で実際のダメージを表示する
      const en = C && sel != null && !busy && e.target.closest && e.target.closest('.enemy:not(.dead)'); if (en && en.dataset.uid !== aim) { aim = en.dataset.uid; sync(C); } return;
    }
    if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
      const c = C.hand.find(x => x.uid === drag.uid); if (!c || !K.canPlay(C, c)) { select(drag.uid); drag = null; return; }
      drag.on = true; sel = drag.uid; if (!aim) aim = firstAlive(C); sync(C); drag.el.classList.add('drag');
    }
    if (drag.on) {
      const r = $('#hand').getBoundingClientRect(); drag.el.style.setProperty('--px', e.clientX - (r.left + r.width / 2) + 'px'); drag.el.style.setProperty('--py', e.clientY - r.bottom + 'px');
      const en = under(e); if (en && en !== aim) { aim = en; sync(C); drag.el.classList.add('drag'); }
    }
  });
  const under = e => { const t = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('.enemy:not(.dead)')).find(Boolean); return t && t.dataset.uid; };
  function drop(e, cancelled) {
    if (!drag) return; const d = drag, C = G().C; drag = null; if (!C) return;
    const c = C.hand.find(x => x.uid === d.uid); d.el.classList.remove('drag'); if (!c) return;
    const one = MT.CARD[c.id].target === 'one';
    if (d.on) {
      const u = !cancelled && under(e);
      if (!cancelled && (one ? u : e.clientY < $('#hand').getBoundingClientRect().top)) use(d.uid, u); else cancel();
      return;
    }
    if (cancelled) return;
    if (one) d.was ? cancel() : select(d.uid);
    else if (d.touch && !d.was) select(d.uid); // タッチは1回目で拡大、2回目で使う
    else use(d.uid, null);
  }
  document.addEventListener('pointerup', e => drop(e, false));
  document.addEventListener('pointercancel', e => drop(e, true));

  MT.Battle = { start, sync, key, cancel, end, mark, enemy, select, use, guideNext() { gstep = 3; guide(G().C); }, guideOff() { G().meta.tut = true; MT.Save.saveMeta(G().meta); guide(G().C); }, guideReset() { gstep = 0; }, stop() { token++; busy = false; sel = null; done = null; }, get busy() { return busy; }, get sel() { return sel; } };
})(window.MT = window.MT || {});
