/* セーブ。周回（ノード単位）とメタ進行を別のキーに分ける。どちらも版番号つき */
(function (MT) {
  const RUN = 'mahou-toshokan:run', META = 'mahou-toshokan:meta', VER = 1;
  const store = () => { try { return window.localStorage; } catch (e) { return null; } };
  const newMeta = () => ({ v: VER, unlock: 0, runs: 0, wins: 0, maxDiff: 0, best: 0, seen: { cards: {}, relics: {}, enemies: {}, marks: {} }, daily: {}, tut: false,
    set: { sound: true, vol: 0.6, speed: 1, skip: false, calm: false } });
  // 将来版を上げるときは MIG[古い版] = データ => 1つ新しいデータ を足す
  const MIG = {};
  function read(key) {
    const s = store(); let raw = null;
    try { raw = s && s.getItem(key); if (!raw) return null;
      let d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || !(d.v >= 1) || d.v > VER) throw new Error('version');
      while (d.v < VER) { d = MIG[d.v](d); }
      return d;
    } catch (e) { // 壊れた・新しすぎるセーブは退避して新しく始める
      try { if (s && raw) { s.setItem(key + ':broken', raw); s.removeItem(key); } } catch (_) { /* 保存できない環境 */ }
      MT.Save.broken = true; return null;
    }
  }
  function write(key, d) { try { store().setItem(key, JSON.stringify(d)); return true; } catch (e) { MT.Save.failed = true; return false; } }
  MT.Save = {
    broken: false, failed: false, stopped: false,
    loadMeta() {
      const d = read(META), n = newMeta(); if (!d) return n;
      const m = Object.assign(n, d, { seen: Object.assign(n.seen, d.seen), set: Object.assign(n.set, d.set) });
      return m;
    },
    saveMeta(m) { return !this.stopped && write(META, m); },
    loadRun() {
      const d = read(RUN); if (!d) return null;
      const r = d.run, ok = r && Array.isArray(r.deck) && Array.isArray(r.map) && r.deck.every(c => MT.CARD[c.id]) && r.relics.every(x => MT.RELIC[x]) && r.marks.every(x => MT.MARK[x]);
      if (!ok) { this.broken = true; this.clearRun(); return null; }
      return r;
    },
    saveRun(r) { return !this.stopped && write(RUN, { v: VER, run: r }); },
    clearRun() { if (this.stopped) return; try { store().removeItem(RUN); } catch (e) { /* 保存できない環境 */ } },
    resetAll() { try { store().removeItem(RUN); store().removeItem(META); } catch (e) { /* 保存できない環境 */ } },
    /* 別のタブで開いたら、古いほうを止める（上書きし合わないため） */
    guard(onStop) {
      const K = 'mahou-toshokan:tab', me = Date.now() + '-' + Math.random();
      try { store().setItem(K, me); } catch (e) { return; }
      window.addEventListener('storage', e => { if (e.key === K && e.newValue && e.newValue !== me) { MT.Save.stopped = true; onStop(); } });
    },
  };
  /* 周回が終わったときのメタ更新。戦闘に1回以上勝った周回で解放が1段階進む */
  MT.finishRun = function (m, r) {
    const res = { unlocked: 0 };
    m.runs++; m.best = Math.max(m.best, r.stat.floor);
    if (r.over === 'win') { m.wins++; if (!r.daily) { const next = Math.min(5, r.diff + 1); if (next > m.maxDiff) { m.maxDiff = next; res.newDiff = next; } } }
    if (r.stat.won >= 1 && m.unlock < MT.CONFIG.unlockMax) { m.unlock++; res.unlocked = m.unlock; }
    if (r.daily) { const d = m.daily[r.daily] || { floor: 0, win: false }; m.daily = { [r.daily]: { floor: Math.max(d.floor, r.stat.floor), win: d.win || r.over === 'win' } }; }
    return res;
  };
})(window.MT = window.MT || {});
