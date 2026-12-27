/* 演出：数字が跳ねる・画面が揺れる・粒が散る */
(function (MT) {
  const layer = () => document.getElementById('fx');
  const calm = () => MT.G && MT.G.meta.set.calm;
  function add(html, cls, x, y, ms) {
    const d = document.createElement('div'); d.className = cls; d.innerHTML = html; d.style.left = x + 'px'; d.style.top = y + 'px';
    layer().appendChild(d); window.setTimeout(() => d.remove(), ms); return d;
  }
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; };
  let n = 0;
  MT.Fx = {
    float(el, text, cls) { if (!el) return; const [x, y] = mid(el), j = n++ % 5 - 2; add(text, 'float ' + cls, x + j * 16, y + Math.abs(j) * 10, 950); },
    burst(el, color, k) {
      if (!el || calm()) return; const [x, y] = mid(el);
      for (let i = 0; i < k; i++) { const a = Math.random() * 6.28, r = 40 + Math.random() * 70, d = add('', 'spark', x, y, 560); d.style.setProperty('--dx', Math.cos(a) * r + 'px'); d.style.setProperty('--dy', Math.sin(a) * r + 'px'); d.style.background = color; }
    },
    shake(big) { if (calm()) return; const v = document.getElementById('view'); v.classList.remove('shake', 'shake2'); void v.offsetWidth; v.classList.add(big ? 'shake2' : 'shake'); },
    kick(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); },
    banner(text, sub) { add(`<b>${text}</b>${sub ? `<small>${sub}</small>` : ''}`, 'banner', window.innerWidth / 2, window.innerHeight * 0.36, 1500); },
    COLOR: { fire: '#ff8a3c', ice: '#9fdcff', bolt: '#ffe066', dark: '#b07be0', none: '#f6ead2', poison: '#8fd06a', burn: '#ff8a3c' },
  };
})(window.MT = window.MT || {});
