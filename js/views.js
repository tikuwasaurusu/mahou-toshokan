/* 各画面のHTMLを作る。操作は data-act、キーは data-k で main.js が受ける */
(function (MT) {
  const CF = MT.CONFIG, As = MT.Assets, Run = MT.Run;
  const G = () => MT.G;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KW = new RegExp(Object.keys(MT.KEYWORD).join('|'), 'g');
  const mark = s => esc(s).replace(KW, '<em>$&</em>').replace(/\[\+(\d+)\+\]/g, '<b class="up">$1</b>').replace(/\[-(\d+)-\]/g, '<b class="down">$1</b>').replace(/\n/g, '<br>');
  const btn = (act, label, o) => { o = o || {}; return `<button class="btn ${o.cls || ''}" data-act="${act}"${o.arg != null ? ` data-arg="${o.arg}"` : ''}${o.k ? ` data-k="${o.k}"` : ''}${o.off ? ' disabled' : ''}${o.tip ? ` data-tip="${esc(o.tip)}"` : ''}>${label}${o.k ? `<kbd>${o.k}</kbd>` : ''}</button>`; };

  function cardInner(c, live) {
    const d = MT.CARD[c.id], cost = MT.cardCost(c);
    return `<b class="cost">${cost == null ? '−' : cost}</b><span class="nm">${MT.cardName(c)}</span>${As.card(c.id)}<span class="ty">${MT.TYPE[d.type]}・${MT.SCHOOL[d.school].name}<i class="gem ${d.rar}"></i></span><p class="tx">${mark(MT.cardText(c, live))}</p>`;
  }
  const cardCls = c => { const d = MT.CARD[c.id]; return `card ${d.school} ${d.type} r-${d.rar}${c.up ? ' upd' : ''}`; };
  // カードの説明に出てくる用語の解説
  function kwTip(c) { const t = MT.cardText(c), d = MT.CARD[c.id]; const ks = Object.keys(MT.KEYWORD).filter(k => t.includes(k) || (k === 'パワー' && d.type === 'pow')); return ks.map(k => `【${k}】${MT.KEYWORD[k]}`).join('\n'); }
  const card = (c, attr) => `<button class="${cardCls(c)}" ${attr || ''} data-tip="${esc(kwTip(c))}">${cardInner(c)}</button>`;
  const relic = (id, attr) => { const r = MT.RELIC[id]; return `<span class="relic r-${r.rar}" ${attr || ''} tabindex="0" data-tip="${esc(`【${r.name}】（${MT.RAR[r.rar]}）\n${r.text}`)}">${r.icon}</span>`; };
  const odds = t => ['c', 'u', 'r'].map(k => `${MT.RAR[k]}${t[k]}%`).join(' / ');

  /* ---- 上の帯 ---- */
  const sndText = () => ({ on: '🔊 音オン', off: '🔇 音オフ', wait: '🔈 クリックで音が出ます', ng: '🔇 音は使えません' })[MT.Sound.state()];
  function top() {
    const r = G().run, C = G().C, m = G().meta;
    const hp = C ? C.p.hp : r.hp, mx = C ? C.p.maxHp : r.maxHp, marks = C ? C.marks : r.marks;
    const slots = Array.from({ length: CF.player.markSlots }, (_, i) => { const id = marks[i], k = MT.MARK[id]; return id ? `<button class="mk" data-act="mark" data-arg="${i}" data-tip="${esc(`【${k.name}】${k.text}\n${C ? 'クリックで使う' : '戦闘中に使える'}（${'ZXC'[i]}キー）`)}">${k.icon}</button>` : '<span class="mk none" data-tip="栞の空き枠"></span>'; }).join('');
    return `<div class="stat"><span class="hp" data-tip="HP。0になると敗北">❤ <b>${hp}</b>/${mx}</span><span class="gold" data-tip="金貨。ショップで使う">🪙 <b>${r.gold}</b></span><span class="where">${MT.AREA[r.area].name} ${r.at ? Run.nodeOf(r, r.at).f + 1 : 0}/${CF.floors}階${r.diff ? `・難易度${r.diff}` : ''}${r.daily ? '・デイリー' : ''}</span></div>
<div class="marks" aria-label="栞">${slots}</div><div class="relics" aria-label="遺物">${r.relics.map(x => relic(x)).join('')}</div>
<div class="tools">${btn('deck', `デッキ${r.deck.length}`, { k: 'D' })}${C ? btn('speed', m.set.skip ? '演出なし' : m.set.speed === 2 ? '速度2倍' : '速度1倍', { cls: 'spd', tip: '敵のターンの速さ：1倍 → 2倍 → 演出なし' }) : ''}${btn('sound', sndText(), { cls: 'snd' })}${btn('menu', '≡', { cls: 'mn', tip: 'メニュー（Esc）' })}</div>`;
  }

  /* ---- タイトル・出発 ---- */
  function title() {
    const m = G().meta, r = G().saved;
    return `<section class="title"><h1><small>魔法図書館</small>禁書庫の栞</h1><p>迷い込んだ司書見習いは、栞を武器に最上階を目指す。</p>
<div class="menu">${r ? btn('continue', `つづきから<small>${MT.AREA[r.area].name}・${MT.SCHOOL[r.school].name}・HP${r.hp}</small>`, { k: '1', cls: 'main' }) : ''}${btn('new', 'はじめから', { k: r ? '2' : '1', cls: r ? '' : 'main' })}${btn('daily', `デイリーの書架<small>${m.daily[MT.today()] ? `今日の最高 ${m.daily[MT.today()].win ? 'クリア' : m.daily[MT.today()].floor + '階'}` : '今日だけの共通マップ'}</small>`, { k: r ? '3' : '2' })}${btn('codex', '図鑑', { k: r ? '4' : '3' })}${btn('settings', '設定', { k: r ? '5' : '4' })}${btn('help', '遊びかた', { k: r ? '6' : '5' })}</div>
<div class="foot"><span>解放 ${m.unlock}/${CF.unlockMax}段階</span><span>周回 ${m.runs}・クリア ${m.wins}</span>${btn('sound', sndText(), { cls: 'snd' })}</div></section>`;
  }
  function depart() {
    const g = G(), o = g.depart, m = g.meta;
    return `<section class="depart"><h2>${o.daily ? `デイリーの書架 ${o.daily}` : '入門書を1冊えらぶ'}</h2><p class="lead">${o.daily ? 'マップ・敵・報酬の並びが、今日は全員同じです。解放の進み具合に関係なく、全カード・全遺物が出ます。' : '選んだ学派のカードが最初のデッキに1枚入り、報酬にも出やすくなります。ほかの学派も混ぜられます。'}</p>
<div class="schools">${['fire', 'ice', 'bolt', 'dark'].map((s, i) => { const c = MT.CARDS.find(x => x.school === s && x.intro); return `<button class="school ${s}${o.school === s ? ' on' : ''}" data-act="school" data-arg="${s}" data-k="${i + 1}"><h3>${MT.SCHOOL[s].name}の学派</h3><small>${MT.SCHOOL[s].role}</small><span class="${cardCls({ id: c.id })}">${cardInner({ id: c.id })}</span><p>${MT.SCHOOL[s].desc}</p></button>`; }).join('')}</div>
${!o.daily && m.maxDiff ? `<div class="diff"><span>難易度</span>${Array.from({ length: m.maxDiff + 1 }, (_, i) => btn('diff', i ? String(i) : '通常', { arg: i, cls: o.diff === i ? 'on' : '' })).join('')}<small>${o.diff ? CF.difficulty.slice(0, o.diff).map(d => d.text).join('、') : '基本の強さ'}</small></div>` : ''}
<div class="row">${btn('title', 'もどる', { k: 'Esc' })}${btn('start', '出発する', { k: 'Enter', cls: 'main', off: !o.school })}</div></section>`;
  }

  /* ---- マップ ---- */
  const NODE = { fight: ['⚔️', '戦闘'], elite: ['👹', 'エリート'], event: ['❓', 'イベント'], rest: ['🛏️', '休憩所'], shop: ['🛒', 'ショップ'], chest: ['🎁', '宝箱'], boss: ['👑', 'ボス'] };
  function map() {
    const r = G().run, nx = Run.nexts(r), X = n => 10 + (n.c / (CF.cols - 1)) * 80, Y = n => 95 - (n.f / (CF.floors - 1)) * 88;
    // 見た目だけ少しずらして手描きの地図らしくする
    const jit = n => n.kind === 'boss' ? 0 : ((MT.hash(r.seed + r.area + n.id) % 100) / 100 - 0.5) * 7;
    const lines = r.map.flatMap(n => n.to.map(t => { const b = Run.nodeOf(r, t), i = r.path.indexOf(n.id), used = i >= 0 && r.path[i + 1] === t, can = r.at === n.id; return `<line x1="${X(n) + jit(n)}" y1="${Y(n)}" x2="${X(b) + jit(b)}" y2="${Y(b)}" class="${used ? 'used' : can ? 'can' : ''}"/>`; })).join('');
    const nodes = r.map.map(n => { const i = nx.indexOf(n), done = r.path.includes(n.id); return `<button class="node ${n.kind}${i >= 0 ? ' can' : ''}${done ? ' done' : ''}${r.at === n.id ? ' here' : ''}" style="left:${X(n) + jit(n)}%;top:${Y(n)}%" ${i >= 0 ? `data-act="enter" data-arg="${n.id}" data-k="${i + 1}"` : 'tabindex="-1"'} aria-label="${n.f + 1}階 ${NODE[n.kind][1]}" data-tip="${n.f + 1}階：${NODE[n.kind][1]}${n.kind === 'boss' ? `（${MT.ENEMY[MT.ENCOUNTERS[r.area].boss[0]].name}）` : ''}">${NODE[n.kind][0]}${i >= 0 ? `<kbd>${i + 1}</kbd>` : ''}</button>`; }).join('');
    return `<section class="mapv"><div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
<aside><h2>${MT.AREA[r.area].name}</h2><p class="lead">${r.at ? '光っている場所を選んで、上へ進もう。' : '最初の場所を選ぼう。光っているところをクリックすると進みます。'}</p><ul class="legend">${Object.entries(NODE).map(([, v]) => `<li><span>${v[0]}</span>${v[1]}</li>`).join('')}</ul><p class="note">1か所終えるごとに自動でセーブされます。</p></aside></section>`;
  }

  /* ---- 報酬・場所 ---- */
  function threeCards(w) {
    const r = G().run;
    return w.cardTaken == null ? `<div class="cards">${w.cards.map((id, i) => `<div class="pickc">${card({ id }, `data-act="takeCard" data-arg="${i}" data-k="${i + 1}"`)}<kbd>${i + 1}</kbd></div>`).join('')}</div>${w.table ? `<p class="note">1枚ごとの出現率：${odds(w.table)}。${MT.SCHOOL[r.school].name}のカードは、ほかの学派1つと比べて${CF.schoolWeight}倍出やすい。</p>` : ''}${btn('takeCard', 'カードを取らない', { arg: -1, k: '0' })}` : `<p class="got">${w.cardTaken < 0 ? 'カードは取らなかった。' : `「${MT.CARD[w.cards[w.cardTaken]].name}」をデッキに加えた。`}</p>`;
  }
  function reward() {
    const r = G().run, w = r.node, needR = w.relics && w.relics.length && w.relicTaken == null;
    let h = `<section class="panel reward"><h2>${w.kind === 'boss' ? 'ボスを倒した！' : w.kind === 'elite' ? 'エリートを倒した！' : '勝利！'}</h2><div class="gains"><span>🪙 金貨+${w.gold}</span>${w.relic ? `<span>${relic(w.relic)} ${MT.RELIC[w.relic].name}：${MT.RELIC[w.relic].text}</span>` : ''}${w.mark && !w.markTaken ? btn('takeMark', `${MT.MARK[w.mark].icon} ${MT.MARK[w.mark].name}を受け取る`, { k: 'B', tip: MT.MARK[w.mark].text }) : w.mark ? `<span>${MT.MARK[w.mark].icon} ${MT.MARK[w.mark].name}を受け取った</span>` : ''}</div>`;
    if (needR) h += `<h3>遺物を1つ選ぶ</h3><div class="bigrelics">${w.relics.map((id, i) => `<button class="bigrelic" data-act="takeRelic" data-arg="${i}" data-k="${i + 1}"><span class="relic r-r">${MT.RELIC[id].icon}</span><b>${MT.RELIC[id].name}</b><small>${MT.RELIC[id].text}</small><kbd>${i + 1}</kbd></button>`).join('')}</div>`;
    else h += (w.cardTaken == null ? '<h3>カードを1枚選んでデッキに加える</h3>' : '') + threeCards(w);
    if (!needR && w.cardTaken != null) h += `<div class="row">${btn('leave', w.kind === 'boss' ? `禁書庫へ進む（HPが${Math.min(r.maxHp - r.hp, Math.round(r.maxHp * CF.bossHeal))}回復）` : '地図へもどる', { k: 'Enter', cls: 'main' })}</div>`;
    return h + '</section>';
  }
  function shop() {
    const r = G().run, n = r.node, full = r.marks.length >= CF.player.markSlots; let k = 0;
    const tag = (it, i, body) => { const p = Run.price(r, it), off = it.sold || r.gold < p || (it.type === 'mark' && full); k++; return `<div class="ware${it.sold ? ' sold' : ''}">${body(`data-act="buy" data-arg="${i}"${k <= 9 && !off ? ` data-k="${k}"` : ''}${off ? ' disabled' : ''}`)}<span class="price${r.gold < p && !it.sold ? ' no' : ''}">${it.sold ? '売り切れ' : it.type === 'mark' && full ? '枠がいっぱい' : `🪙${p}`}${k <= 9 ? `<kbd>${k}</kbd>` : ''}</span></div>`; };
    const each = (t, f) => n.items.map((it, i) => it.type === t ? tag(it, i, a => f(it, a)) : '').join('');
    const mini = (icon, name, text, a) => `<button class="mini" ${a}><span>${icon}</span><b>${name}</b><small>${text}</small></button>`;
    const p = Run.removePrice(r);
    return `<section class="panel shop"><h2>移動書店</h2><p class="lead">「お代は金貨で。返品は受け付けないよ」</p><div class="cards">${each('card', (it, a) => card({ id: it.id }, a))}</div>
<div class="wares">${each('relic', (it, a) => mini(MT.RELIC[it.id].icon, MT.RELIC[it.id].name, MT.RELIC[it.id].text, a))}${each('mark', (it, a) => mini(MT.MARK[it.id].icon, MT.MARK[it.id].name, MT.MARK[it.id].text, a))}<div class="ware${n.removed ? ' sold' : ''}"><button class="mini" data-act="shopRemove" data-k="R"${n.removed || r.gold < p ? ' disabled' : ''}><span>✂️</span><b>カードを削除</b><small>デッキから1枚取り除く。1軒で1回だけ。</small></button><span class="price">${n.removed ? '済み' : `🪙${p}`}<kbd>R</kbd></span></div></div>
<div class="row">${btn('leave', '店を出る', { k: 'Enter', cls: 'main' })}</div></section>`;
  }
  function event() {
    const r = G().run, n = r.node, e = MT.EVENT[n.id];
    let h = `<section class="panel event"><h2>${e.name}</h2><p class="story">${e.text}</p>`;
    if (!n.done) h += `<div class="choices">${e.c.map((c, i) => { const no = Run.choiceBlock(r, c.fx); return `<button class="choice" data-act="choose" data-arg="${i}" data-k="${i + 1}"${no ? ' disabled' : ''}><b>${c.t}</b><small>${MT.fxText(c.fx)}${no ? `（${no}）` : ''}</small><kbd>${i + 1}</kbd></button>`; }).join('')}</div>`;
    else h += `<p class="story">${n.done.text}</p>${n.done.got.map(x => `<p class="got">${x}。</p>`).join('')}${n.relic ? `<p class="note">${MT.RELIC[n.relic].icon} ${MT.RELIC[n.relic].text}</p>` : ''}${n.cards ? threeCards(n) : ''}${!n.cards || n.cardTaken != null ? `<div class="row">${btn('leave', '先へ進む', { k: 'Enter', cls: 'main' })}</div>` : ''}`;
    return h + '</section>';
  }
  function rest() {
    const r = G().run, n = r.node;
    return `<section class="panel rest"><h2>休憩所</h2><p class="lead">暖炉のそばに、毛布と作業机がある。どちらか1つだけ。</p>${n.done ? `<p class="got">${n.done}</p><div class="row">${btn('leave', '先へ進む', { k: 'Enter', cls: 'main' })}</div>` : `<div class="choices"><button class="choice" data-act="restHeal" data-k="1"><b>🛏️ ひと眠りする</b><small>HPを${Run.restAmount(r)}回復（${r.hp} → ${r.hp + Run.restAmount(r)}）</small><kbd>1</kbd></button><button class="choice" data-act="restUp" data-k="2"${Run.upgradable(r).length ? '' : ' disabled'}><b>✒️ カードを清書する</b><small>カードを1枚選んで強化</small><kbd>2</kbd></button></div>`}</section>`;
  }
  function chest() {
    const r = G().run, n = r.node, x = MT.RELIC[n.relic];
    return `<section class="panel chest"><h2>宝箱</h2>${n.open ? (x ? `<div class="bigrelic show"><span class="relic r-${x.rar}">${x.icon}</span><b>${x.name}</b><small>${x.text}</small></div>` : '<p class="got">中は空だった。遺物はもう全部持っている。</p>') + `<div class="row">${btn('leave', '先へ進む', { k: 'Enter', cls: 'main' })}</div>` : `<p class="lead">「貸出禁止」の札がかかっている。</p><button class="bigchest" data-act="openChest" data-k="1" aria-label="宝箱を開ける">🎁<kbd>1</kbd></button>`}</section>`;
  }
  function over() {
    const g = G(), r = g.ended, f = g.endInfo, win = r.over === 'win', k = r.killer && MT.ENEMY[r.killer];
    const nc = f.unlocked ? MT.CARDS.filter(c => c.unlock === f.unlocked) : [], nr = f.unlocked ? MT.RELICS.filter(c => c.unlock === f.unlocked) : [];
    return `<section class="panel over ${r.over}"><h2>${win ? '禁書庫を抜けた！' : '本の世界に押し戻された'}</h2><p class="lead">${win ? '栞は最後の頁にはさまり、図書館に朝が来た。' : r.gaveUp ? 'この周はここで切り上げた。' : `${MT.AREA[r.area].name}で「${k ? k.name : ''}」に敗れた。`}</p>
<div class="gains"><span>到達 ${r.stat.floor}/${CF.floors * CF.areas}階</span><span>勝利 ${r.stat.won}回</span><span>${r.stat.turns}ターン</span><span>使ったカード ${r.stat.cards}枚</span><span>デッキ ${r.deck.length}枚</span></div>
${f.unlocked ? `<h3>解放 ${f.unlocked}/${CF.unlockMax}段階：次の周から報酬に出ます</h3><div class="cards small">${nc.map(c => card({ id: c.id })).join('')}</div><div class="gains">${nr.map(x => `<span>${relic(x.id)} ${x.name}：${x.text}</span>`).join('')}</div>` : g.meta.unlock < CF.unlockMax ? '<p class="note">戦闘に1回以上勝った周回を終えると、新しいカードと遺物が解放されます。</p>' : ''}${f.newDiff ? `<p class="got">難易度${f.newDiff}を選べるようになった。</p>` : ''}
<div class="row">${btn('title', 'タイトルへ')}${btn('new', 'もう一度出発する', { k: 'Enter', cls: 'main' })}</div></section>`;
  }

  /* ---- 図鑑 ---- */
  function codex() {
    const g = G(), s = g.meta.seen, tab = g.tab || 'cards', T = { cards: ['カード', MT.CARDS], relics: ['遺物', MT.RELICS], enemies: ['敵', MT.ENEMIES], marks: ['栞', MT.MARKS] };
    const cnt = k => T[k][1].filter(x => s[k][x.id]).length; let b;
    if (tab === 'cards') b = ['fire', 'ice', 'bolt', 'dark', 'none'].map(sc => `<h3>${MT.SCHOOL[sc].name}</h3><div class="cards small">${MT.CARDS.filter(c => c.school === sc).map(c => s.cards[c.id] ? card({ id: c.id }, `data-act="showCard" data-arg="${c.id}"`) : `<span class="card unknown ${sc}"><span class="nm">？？？</span><span class="sil">🔖</span>${c.unlock > g.meta.unlock ? `<p class="tx">解放${c.unlock}段階で登場</p>` : ''}</span>`).join('')}</div>`).join('');
    else if (tab === 'enemies') b = [0, 1].map(a => `<h3>${MT.AREA[a].name}</h3><div class="foes">${MT.ENEMIES.filter(e => e.area === a).map(e => s.enemies[e.id] ? `<div class="foe">${As.enemy(e.id)}<b>${e.name}</b><i>${{ normal: '', elite: 'エリート', boss: 'ボス' }[e.kind]}</i><small>${e.memo}</small></div>` : `<div class="foe unknown">${As.enemy(e.id)}<b>？？？</b></div>`).join('')}</div>`).join('');
    else b = `<div class="wares">${T[tab][1].map(x => s[tab][x.id] ? `<div class="mini"><span>${x.icon}</span><b>${x.name}</b><small>${x.text}</small></div>` : `<div class="mini unknown"><span>${x.icon}</span><b>？？？</b><small>${x.unlock > g.meta.unlock ? `解放${x.unlock}段階で登場` : ''}</small></div>`).join('')}</div>`;
    return `<section class="panel codex"><h2>図鑑</h2><div class="tabs">${Object.keys(T).map((k, i) => btn('tab', `${T[k][0]} ${cnt(k)}/${T[k][1].length}`, { arg: k, k: i + 1, cls: k === tab ? 'on' : '' })).join('')}</div><div class="scroll">${b}</div><div class="row">${btn('title', 'もどる', { k: 'Esc' })}</div></section>`;
  }

  /* ---- 重ねて出す窓 ---- */
  const sortDeck = d => d.slice().sort((a, b) => { const x = MT.CARDS.findIndex(c => c.id === a.id), y = MT.CARDS.findIndex(c => c.id === b.id); return x - y || b.up - a.up; });
  const pile = (t, cs, note) => `<div class="win wide"><h2>${t}（${cs.length}枚）</h2>${note ? `<p class="note">${note}</p>` : ''}<div class="scroll"><div class="cards small">${sortDeck(cs).map(c => card(c, `data-act="showCard" data-arg="${c.id}${c.up ? '+' : ''}"`)).join('') || '<p class="note">空です。</p>'}</div></div><div class="row">${btn('close', '閉じる', { k: 'Esc' })}</div></div>`;
  function pick(o) { // {title, items:[{c, key, after}], n, sel, cancel}
    return `<div class="win wide"><h2>${o.title}</h2><p class="note">${o.n > 1 ? `${o.sel.length}/${o.n}枚を選択中。` : ''}${o.note || ''}</p><div class="scroll"><div class="cards small">${o.items.map((it, i) => `<div class="pickc">${card(it.c, `data-act="pick" data-arg="${i}"${i < 9 ? ` data-k="${i + 1}"` : ''}`).replace('class="card', `class="${o.sel.includes(i) ? 'sel ' : ''}card`)}${it.after ? `<div class="after">強化後：${mark(MT.cardText(it.after))}${MT.cardCost(it.after) !== MT.cardCost(it.c) ? `<br>コスト${MT.cardCost(it.after)}` : ''}</div>` : ''}${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</div>`).join('')}</div></div><div class="row">${btn('close', 'やめる', { k: 'Esc' })}${btn('pickOk', o.ok || '決定', { k: 'Enter', cls: 'main', off: o.sel.length !== o.n })}</div></div>`;
  }
  function settings(inRun) {
    const s = G().meta.set, on = (a, b) => a === b ? 'on' : '';
    return `<div class="win"><h2>${inRun ? 'メニュー' : '設定'}</h2><dl><dt>音</dt><dd>${btn('sound', sndText(), { cls: 'snd' })}<input type="range" min="0" max="100" value="${Math.round(s.vol * 100)}" data-vol aria-label="音量"></dd><dt>敵のターン</dt><dd>${btn('setSpeed', '1倍', { arg: 1, cls: on(!s.skip && s.speed, 1) })}${btn('setSpeed', '2倍', { arg: 2, cls: on(!s.skip && s.speed, 2) })}${btn('setSpeed', '演出なし', { arg: 0, cls: s.skip ? 'on' : '' })}</dd><dt>画面の揺れと粒</dt><dd>${btn('calm', 'あり', { arg: 0, cls: s.calm ? '' : 'on' })}${btn('calm', 'なし', { arg: 1, cls: s.calm ? 'on' : '' })}</dd></dl>
<div class="row">${btn('help', '遊びかた')}${inRun ? btn('toTitle', 'セーブしてタイトルへ') + btn('giveup', 'この周をあきらめる', { cls: 'warn' }) : btn('reset', '記録をすべて消す', { cls: 'warn' })}${btn('close', '閉じる', { k: 'Esc', cls: 'main' })}</div>${inRun && G().C ? '<p class="note">戦闘の途中でやめると、次はこの戦闘の最初から始まります。</p>' : ''}</div>`;
  }
  const help = () => `<div class="win wide"><h2>遊びかた</h2><div class="scroll helptext"><h3>目的</h3><p>地図を下から上へ進み、2つの書庫のボスを倒すとクリア。負けても新しいカードと遺物が解放されます。</p><h3>戦闘</h3><p>毎ターン5枚引き、エネルギー3を使ってカードを出します。敵の頭上の表示は、次に必ずしてくる行動です。ブロックは次の自分のターンまで攻撃を防ぎます。</p><h3>操作</h3><table><tr><th>カードを使う</th><td>カードをクリックして敵をクリック。敵や場の上までドラッグでも可</td></tr><tr><th>1〜9・0</th><td>手札や選択肢を選ぶ。同じ数字をもう一度押すと使う</td></tr><tr><th>← →・Enter</th><td>狙う敵を変える・決定</td></tr><tr><th>E</th><td>ターン終了</td></tr><tr><th>Z X C</th><td>栞を使う</td></tr><tr><th>D・A・S</th><td>デッキ・山札・捨て札を見る</td></tr><tr><th>Esc</th><td>選択をやめる・窓を閉じる・メニュー</td></tr></table><h3>状態</h3>${Object.values(MT.STATUS).map(s => `<p>${s.icon} <b>${s.name}</b>：${s.text}</p>`).join('')}<h3>ことば</h3>${['ブロック', '連鎖', '消滅', 'パワー'].map(k => `<p><b>${k}</b>：${MT.KEYWORD[k]}</p>`).join('')}</div><div class="row">${btn('close', '閉じる', { k: 'Esc', cls: 'main' })}</div></div>`;
  const confirm = (text, act, label) => `<div class="win"><h2>確認</h2><p>${text}</p><div class="row">${btn('close', 'やめる', { k: 'Esc' })}${btn(act, label, { cls: 'warn' })}</div></div>`;
  function swapMark(id) { const r = G().run; return `<div class="win"><h2>栞の枠がいっぱい</h2><p>${MT.MARK[id].icon} ${MT.MARK[id].name}（${MT.MARK[id].text}）と入れ替える栞を選んでください。</p><div class="wares">${r.marks.map((m, i) => `<button class="mini" data-act="swap" data-arg="${i}" data-k="${i + 1}"><span>${MT.MARK[m].icon}</span><b>${MT.MARK[m].name}</b><small>${MT.MARK[m].text}</small></button>`).join('')}</div><div class="row">${btn('close', '入れ替えない', { k: 'Esc' })}</div></div>`; }
  function showCard(id) { const b = id.replace('+', ''); const has = b !== 'ink'; return `<div class="win"><div class="cards big">${card({ id: b, up: false })}${has ? card({ id: b, up: true }) : ''}</div><p class="note pre">${esc(kwTip({ id: b }))}</p><div class="row">${btn('close', '閉じる', { k: 'Esc', cls: 'main' })}</div></div>`; }

  MT.V = { esc, mark, btn, card, cardInner, cardCls, kwTip, relic, top, title, depart, map, reward, shop, event, rest, chest, over, codex, pile, pick, settings, help, confirm, swapMark, showCard, sndText };
})(window.MT = window.MT || {});
