/* 効果音はすべてWebAudioで合成する（音源ファイルなし）。ブラウザの決まりで、最初のクリックかキー操作までは鳴らせない */
(function (MT) {
  let ctx = null, out = null, on = true, vol = 0.6, dead = false; const subs = [];
  const SC = [0, 2, 4, 7, 9], note = n => 392 * Math.pow(2, (SC[n % 5] + 12 * Math.floor(n / 5)) / 12);
  const state = () => dead ? 'ng' : !on ? 'off' : ctx && ctx.state === 'running' ? 'on' : 'wait';
  const tell = () => subs.forEach(f => f(state()));
  function unlock() {
    if (!on || dead) return;
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.connect(ctx.destination); ctx.onstatechange = tell; gain(); }
      if (ctx.state !== 'running') ctx.resume().then(tell, tell); else tell();
    } catch (e) { dead = true; tell(); }
  }
  const gain = () => { if (out) out.gain.value = on ? vol * vol * 0.6 : 0; };
  const ready = () => on && ctx && ctx.state === 'running';
  function tone(f, at, len, type, v, to) {
    if (!ready()) return;
    const t = ctx.currentTime + (at || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v || 0.5, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  function noise(len, freq, v, type) {
    if (!ready()) return;
    const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f); f.connect(g); g.connect(out); s.start();
  }
  const arp = (a, n, gap) => { for (let i = 0; i < n; i++) tone(note(a + i), i * gap, 0.35); };
  MT.Sound = {
    unlock, state, onState: f => subs.push(f),
    set(v, l) { on = v; vol = l; gain(); if (v && ctx) unlock(); tell(); },
    tap: () => tone(560, 0, 0.06, 'sine', 0.3),
    card: () => noise(0.12, 3200, 0.5, 'highpass'),
    draw: () => noise(0.05, 4200, 0.22, 'highpass'),
    hit(school, n) {
      noise(0.14, 500 + Math.min(n, 30) * 45, Math.min(1, 0.45 + n / 40));
      if (school === 'fire') noise(0.35, 900, 0.4); else if (school === 'ice') { tone(1500, 0, 0.25, 'sine', 0.3); tone(2100, 0.04, 0.2, 'sine', 0.2); } else if (school === 'bolt') tone(1400, 0, 0.12, 'sawtooth', 0.25, 180); else if (school === 'dark' || school === 'poison') tone(180, 0, 0.3, 'sawtooth', 0.2, 80); else tone(170, 0, 0.12, 'square', 0.2, 90);
    },
    hurt: () => { noise(0.22, 420, 0.9); tone(120, 0, 0.25, 'sawtooth', 0.3, 60); },
    guard: () => { tone(330, 0, 0.12, 'square', 0.18); tone(495, 0.03, 0.18, 'triangle', 0.3); },
    block: () => { tone(260, 0, 0.14, 'triangle', 0.4); tone(390, 0.05, 0.16, 'triangle', 0.35); },
    buff: () => arp(3, 3, 0.05), debuff: () => { tone(300, 0, 0.25, 'triangle', 0.35, 190); },
    heal: () => arp(5, 3, 0.07), die: () => { noise(0.4, 700, 0.6); tone(300, 0, 0.45, 'triangle', 0.4, 70); },
    turn: () => { tone(note(2), 0, 0.2); tone(note(4), 0.09, 0.3); }, end: () => tone(220, 0, 0.2, 'sine', 0.35),
    coin: () => { tone(988, 0, 0.08, 'square', 0.18); tone(1319, 0.07, 0.25, 'square', 0.18); },
    win: () => arp(0, 7, 0.08), relic: () => arp(4, 6, 0.07),
    lose: () => [4, 3, 1, 0].forEach((n, i) => tone(note(n) / 2, i * 0.22, 0.5, 'triangle', 0.45)), no: () => tone(160, 0, 0.12, 'square', 0.18),
  };
})(window.MT = window.MT || {});
