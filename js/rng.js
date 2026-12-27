/* シード乱数。同じシードなら必ず同じ結果になる */
(function (MT) {
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  class Rng {
    constructor(s) { this.s = s >>> 0; }
    next() {
      let t = this.s = (this.s + 0x6D2B79F5) >>> 0;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    int(n) { return Math.floor(this.next() * n); }
    range(a, b) { return a + this.int(b - a + 1); }
    pick(a) { return a[this.int(a.length)]; }
    weighted(items, w) {
      let t = 0; for (const x of items) t += w(x);
      let r = this.next() * t;
      for (const x of items) { r -= w(x); if (r < 0) return x; }
      return items[items.length - 1];
    }
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  }
  MT.hash = hash;
  MT.Rng = Rng;
  // 用途ごとに独立した乱数を作る（戦い方で報酬が変わらないようにする）
  MT.sub = (seed, ...keys) => new Rng(hash([seed, ...keys].join('|')));
})(window.MT = window.MT || {});
