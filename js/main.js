/* 画面の切り替えと入力 */
(function (MT) {
  const V = MT.V, R = MT.Run, S = MT.Save, B = MT.Battle, Snd = MT.Sound, $ = s => document.querySelector(s);
  const G = MT.G = { meta: S.loadMeta(), saved: S.loadRun(), run: null, C: null, screen: 'title', depart: null, tab: null, ended: null, endInfo: null };
  MT.today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 日本時間の日付
  let modal = null, bgKey = null;

  const see = (k, id) => { if (id && !G.meta.seen[k][id]) { G.meta.seen[k][id] = 1; G.dirty = true; } };
  function saw() { // いま画面に出ているものを図鑑に記録する
    const r = G.run; if (!r) return;
    r.deck.forEach(c => see('cards', c.id)); r.relics.forEach(x => see('relics', x)); r.marks.forEach(x => see('marks', x));
    const n = r.node; if (n) { (n.cards || []).forEach(x => see('cards', x)); (n.relics || []).forEach(x => see('relics', x)); see('marks', n.mark); (n.enemies || []).forEach(x => see('enemies', x)); (n.items || []).forEach(i => see(i.type + 's', i.id)); }
    if (G.dirty) { G.dirty = false; S.saveMeta(G.meta); }
  }
  function save() { S.saveRun(G.run); saw(); }
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); }
  MT.toast = toast;
  MT.refreshTop = () => { const t = $('#top'); t.hidden = !G.run; if (G.run) { const h = V.top(); if (t._h !== h) { t.innerHTML = h; t._h = h; } } };

  /* ---- 描画 ---- */
  function setBg(k) { if (k === bgKey) return; bgKey = k; const d = document.createElement('div'); d.className = 'bgl'; d.innerHTML = MT.Assets.bg(k); $('#bg').appendChild(d); requestAnimationFrame(() => d.classList.add('on')); setTimeout(() => { while ($('#bg').children.length > 1 && $('#bg').lastChild === d) $('#bg').firstChild.remove(); }, 900); }
  function render() {
    hideTip(); $('#fx').innerHTML = ''; // 前の画面の演出を残さない
    const r = G.run;
    document.body.dataset.screen = r ? r.phase : G.screen;
    setBg(!r ? 'bg_title' : r.phase === 'combat' && r.node.kind === 'boss' ? 'bg_boss' : MT.AREA[r.area].bg);
    MT.refreshTop();
    if (r) MT.Assets.preloadArea(r.area);
    if (r && r.phase === 'combat') { if (!G.C) fight(); return; }
    $('#view').innerHTML = r ? V[r.phase]() : V[G.screen]();
    $('#view').scrollTop = 0;
  }
  function fight() {
    const r = G.run; G.C = R.combat(r, true); G.C.ev = [];
    MT.refreshTop();
    B.start(G.C, { commit() {
      R.finishCombat(r, G.C);
      const ended = r.phase === 'over'; if (ended) endRun(); else save();
      return () => { G.C = null; if (ended) { G.run = null; G.screen = 'over'; } render(); };
    } });
    const k = r.node.kind; if (k !== 'fight') MT.Fx.banner(k === 'boss' ? MT.ENEMY[r.node.enemies[0]].name : 'エリート', k === 'boss' ? 'ボス戦' : '強敵。倒せば必ず遺物が手に入る');
  }
  function endRun() { saw(); G.ended = G.run; G.endInfo = MT.finishRun(G.meta, G.run); G.saved = null; S.saveMeta(G.meta); S.clearRun(); }
  function go(screen) { G.run = null; G.C = null; B.stop(); G.screen = screen; close(); render(); }

  /* ---- 重ねて出す窓 ---- */
  function open(html, o) { modal = o || {}; $('#modal').innerHTML = html; $('#modal').hidden = false; hideTip(); const f = $('#modal .btn.main, #modal .btn'); if (f) f.focus({ preventScroll: true }); }
  function close() { modal = null; $('#modal').hidden = true; $('#modal').innerHTML = ''; }
  MT.openPick = (o, ok) => { o.sel = []; open(V.pick(o), { pick: o, ok }); };
  function pickDeck(title, idx, n, ok, up, okText) { MT.openPick({ title, n, ok: okText, note: up ? 'カードの下は強化後の効果です。' : '', items: idx.map(i => ({ c: G.run.deck[i], key: i, after: up ? { id: G.run.deck[i].id, up: true } : null })) }, ok); }
  function rePick() { const sc = $('#modal .scroll').scrollTop; $('#modal').innerHTML = V.pick(modal.pick); $('#modal .scroll').scrollTop = sc; }

  /* ---- 操作 ---- */
  const step = (ok, snd) => { if (!ok) { Snd.no(); return; } if (snd) snd(); save(); render(); };
  const ACT = {
    // タイトルまわり
    new() { if (G.saved) return open(V.confirm('進行中の周回があります。はじめからにすると、その周回は消えます。', 'newYes', 'はじめから')); ACT.newYes(); },
    newYes() { close(); G.depart = { school: null, diff: Math.min(G.meta.lastDiff || 0, G.meta.maxDiff) }; go('depart'); },
    daily() { if (G.saved) return open(V.confirm('進行中の周回があります。デイリーを始めると、その周回は消えます。', 'dailyYes', 'デイリーを始める')); ACT.dailyYes(); },
    dailyYes() { close(); G.depart = { school: null, diff: 0, daily: MT.today() }; go('depart'); },
    school(a) { G.depart.school = a; Snd.tap(); render(); }, diff(a) { G.depart.diff = +a; render(); },
    start() {
      const o = G.depart; if (!o.school) return;
      if (!o.daily) G.meta.lastDiff = o.diff;
      G.saved = null; G.run = R.create({ seed: o.daily ? 'daily-' + o.daily : Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), daily: o.daily, diff: o.diff, school: o.school, unlock: G.meta.unlock });
      S.saveMeta(G.meta); save(); Snd.relic(); render(); MT.Fx.banner(MT.AREA[0].name, 'エリア1');
    },
    continue() { G.run = G.saved; G.saved = null; Snd.tap(); render(); },
    title() { Snd.tap(); go('title'); }, codex() { Snd.tap(); go('codex'); }, tab(a) { G.tab = a; Snd.tap(); render(); },
    settings() { open(V.settings(false)); }, menu() { open(V.settings(!!G.run)); }, help() { open(V.help()); }, close() { close(); },
    toTitle() { const r = G.run; S.saveRun(r); go('title'); G.saved = r; render(); },
    giveup() { open(V.confirm('この周を終わりにします。ここまでの進行はもどせません。', 'giveupYes', 'あきらめる')); },
    giveupYes() { close(); const r = G.run; r.over = 'lose'; r.gaveUp = true; r.phase = 'over'; B.stop(); G.C = null; endRun(); G.run = null; G.screen = 'over'; render(); },
    reset() { open(V.confirm('解放・図鑑・設定・進行中の周回を、すべて消します。もとにはもどせません。', 'resetYes', 'すべて消す')); },
    resetYes() { S.resetAll(); G.meta = S.loadMeta(); G.saved = null; applySet(); go('title'); toast('記録を消しました。'); },
    // 進行
    enter(a) {
      if (!R.enter(G.run, a)) return; Snd.card(); save(); render(); },
    takeCard(a) { if (R.takeCard(G.run, +a)) { +a < 0 ? Snd.tap() : Snd.draw(); if (G.run.phase === 'reward' && G.run.node.kind !== 'boss' && !(G.run.node.mark && !G.run.node.markTaken)) R.leave(G.run); save(); render(); } },
    takeRelic(a) { step(R.takeRelic(G.run, +a), Snd.relic); },
    takeMark() { if (G.run.marks.length >= MT.CONFIG.player.markSlots) return open(V.swapMark(G.run.node.mark)); step(R.takeMark(G.run), Snd.coin); },
    swap(a) { close(); step(R.takeMark(G.run, +a), Snd.coin); },
    leave() { const a = G.run.area; if (!R.leave(G.run)) return; Snd.tap(); save(); render(); if (G.run.area !== a) MT.Fx.banner(MT.AREA[G.run.area].name, 'エリア2'); },
    openChest() { step(R.openChest(G.run), Snd.relic); },
    restHeal() { step(R.rest(G.run, 'heal'), Snd.heal); },
    restUp() { pickDeck('強化するカードを選ぶ', R.upgradable(G.run), 1, k => step(R.rest(G.run, 'up', k[0]), Snd.relic), true, '強化する'); },
    buy(a) { step(R.buy(G.run, +a), Snd.coin); },
    shopRemove() { pickDeck('削除するカードを選ぶ', G.run.deck.map((_, i) => i), 1, k => step(R.removeAtShop(G.run, k[0]), Snd.card), false, '削除する'); },
    choose(a) {
      const fx = MT.EVENT[G.run.node.id].c[+a].fx, go2 = p => step(R.choose(G.run, +a, p), fx.relic ? Snd.relic : fx.hp ? Snd.hurt : Snd.buff);
      if (fx.upgrade) return pickDeck('強化するカードを選ぶ', R.upgradable(G.run), Math.min(fx.upgrade, R.upgradable(G.run).length), go2, true, '強化する');
      if (fx.remove) return pickDeck('削除するカードを選ぶ', G.run.deck.map((_, i) => i), fx.remove, go2, false, '削除する');
      go2();
    },
    // 戦闘
    end() { B.end(); }, enemy(a) { B.enemy(a); }, mark(a) { if (G.C) B.mark(+a); }, pile(a) { if (!B.busy) open(V.pile(a === 'draw' ? '山札' : '捨て札', G.C[a], a === 'draw' ? '引く順番は分かりません。' : '')); },
    guideNext() { B.guideNext(); }, guideOff() { B.guideOff(); },
    speed() { const s = G.meta.set; if (s.skip) { s.skip = false; s.speed = 1; } else if (s.speed === 2) s.skip = true; else s.speed = 2; S.saveMeta(G.meta); MT.refreshTop(); },
    deck() { if (G.run) open(V.pile('デッキ', G.run.deck, 'カードを選ぶと、強化後の効果が見られます。')); },
    showCard(a) { open(V.showCard(a)); },
    // 選ぶ窓
    pick(a) { const o = modal.pick, i = +a, at = o.sel.indexOf(i); if (at >= 0) o.sel.splice(at, 1); else { if (o.sel.length >= o.n) o.sel.shift(); o.sel.push(i); } Snd.tap(); rePick(); },
    pickOk() { const o = modal.pick, ok = modal.ok; if (!o || o.sel.length !== o.n) return; const ks = o.sel.map(i => o.items[i].key); close(); ok(ks); },
    // 設定
    sound() { const s = G.meta.set; if (s.sound && Snd.state() === 'wait') return Snd.unlock(); s.sound = !s.sound; applySet(); S.saveMeta(G.meta); if (s.sound) { Snd.unlock(); setTimeout(Snd.tap, 60); } },
    setSpeed(a) { const s = G.meta.set; s.skip = a === '0'; if (+a) s.speed = +a; S.saveMeta(G.meta); reSet(); MT.refreshTop(); },
    calm(a) { G.meta.set.calm = a === '1'; S.saveMeta(G.meta); applySet(); reSet(); },
  };
  const reSet = () => open(V.settings(!!G.run));
  function applySet() { const s = G.meta.set; Snd.set(s.sound, s.vol); document.body.classList.toggle('calm', !!s.calm); }
  Snd.onState(() => document.querySelectorAll('.snd').forEach(b => { b.textContent = V.sndText(); }));

  // 最初のクリック・キー操作で必ず音を有効にする（画面のどこを押してもよい）
  let fresh = false;
  const wake = () => { if (Snd.state() === 'wait') { fresh = true; Snd.unlock(); } };
  for (const t of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(t, wake, { capture: true });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); const woke = fresh; fresh = false;
    if (!b || b.disabled || S.stopped) return;
    if (!$('#modal').hidden && !b.closest('#modal')) return;
    if (b.dataset.act === 'sound' && woke) return; // このクリックで音が有効になった。続けてオフにはしない
    ACT[b.dataset.act](b.dataset.arg);
  });
  $('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') close(); });
  document.addEventListener('contextmenu', e => { if (G.C && B.cancel()) e.preventDefault(); });
  document.addEventListener('input', e => { if (e.target.matches('[data-vol]')) { G.meta.set.vol = e.target.value / 100; applySet(); S.saveMeta(G.meta); } });
  document.addEventListener('change', e => { if (e.target.matches('[data-vol]')) Snd.tap(); });
  document.addEventListener('keydown', e => {
    fresh = false;
    if (e.ctrlKey || e.metaKey || e.altKey || S.stopped || e.repeat) return;
    if (e.target.matches('input') && e.key !== 'Escape') return;
    const inM = !$('#modal').hidden, scope = inM ? $('#modal') : document, k = e.key;
    if (k === 'Escape') {
      if (inM) close(); else if (G.C && B.cancel()) { /* 選択をやめた */ } else if (G.run) ACT.menu(); else if (G.screen !== 'title') ACT.title();
      e.preventDefault(); return;
    }
    if (!inM && G.C && B.key(k)) { e.preventDefault(); return; }
    // ボタンにフォーカスがあるときの Enter / Space は、そのボタン自身に任せる
    if ((k === 'Enter' || k === ' ') && e.target.closest('[data-act]') && scope.contains(e.target)) { if (e.target.tagName !== 'BUTTON') { e.preventDefault(); e.target.click(); } return; }
    const el = [...scope.querySelectorAll('[data-k]')].find(x => !x.disabled && (x.dataset.k === k || x.dataset.k === k.toUpperCase()) && (inM || !x.closest('#modal')));
    if (el) { e.preventDefault(); ACT[el.dataset.act](el.dataset.arg); }
  });

  /* ---- 説明の吹き出し ---- */
  const tip = $('#tip'); function hideTip() { tip.hidden = true; }
  function showTip(e) {
    const el = e.target.closest && e.target.closest('[data-tip]'); if (!el || !el.dataset.tip || el.classList.contains('drag')) return hideTip();
    tip.innerHTML = V.mark(el.dataset.tip); tip.hidden = false;
    const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    let x = r.right + 10, y = r.top; if (!el.matches('.card')) { x = r.left + r.width / 2 - t.width / 2; y = r.bottom + 8; if (y + t.height > H) y = r.top - t.height - 8; }
    else if (x + t.width > W) x = r.left - t.width - 10;
    tip.style.left = Math.max(6, Math.min(W - t.width - 6, x)) + 'px'; tip.style.top = Math.max(6, Math.min(H - t.height - 6, y)) + 'px';
  }
  document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') showTip(e); });
  document.addEventListener('focusin', e => { if (e.target.matches('.relic,.mk')) showTip(e); });
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && e.target.closest('.relic,.st,.in,.mk,.node:not(.can)')) showTip(e); else hideTip(); });
  window.addEventListener('resize', () => { if (G.C) B.sync(G.C); });

  /* ---- 開始 ---- */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && !G.meta.runs) G.meta.set.calm = true;
  S.guard(() => { B.stop(); Snd.set(false, 0); open('<div class="win"><h2>別のタブで開かれました</h2><p>セーブを上書きし合わないように、このタブは止めています。こちらで続けるときは、ページを読み込み直してください。</p></div>'); });
  applySet();
  if (S.broken) setTimeout(() => toast('セーブデータの一部が読めなかったため、退避して新しく始めました。'), 300);
  render();
})(window.MT = window.MT || {});
