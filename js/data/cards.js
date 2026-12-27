/* カード60種。n:[通常, 強化後]。効果文はこのデータから自動で作るので、文と効果がずれない。
   unlock: 0=最初から / 1〜5=その段階で報酬に追加 */
(function (MT) {
  MT.SCHOOL = {
    fire: { name: '炎', role: '燃焼と高火力', desc: '燃焼を重ねて、一気に焼き切る。' },
    ice: { name: '氷', role: 'ブロックと凍結', desc: '守りを固め、敵の攻撃を弱める。' },
    bolt: { name: '雷', role: 'ドロー・エネルギー・連鎖', desc: 'たくさん引いて、たくさん使う。' },
    dark: { name: '影', role: '毒・弱体・捨て札', desc: '毒で削り、捨て札まで力に変える。' },
    none: { name: '共通', role: '', desc: '' },
  };
  MT.TYPE = { atk: 'アタック', skl: 'スキル', pow: 'パワー', sts: '状態異常' };
  MT.RAR = { basic: '基本', c: 'コモン', u: 'アンコモン', r: 'レア', x: '−' };

  const C = [];
  // id, 名前, 学派, 種別, レア, コスト, 対象, イラスト番号, 解放段階, 効果, その他
  const add = (id, name, school, type, rar, cost, target, art, unlock, fx, etc) =>
    C.push(Object.assign({ id, name, school, type, rar, cost, target, art, unlock, fx }, etc));

  // ---- 共通 4 ----
  add('strike', '本の角', 'none', 'atk', 'basic', 1, 'one', 1, 0, [{ op: 'dmg', n: [6, 9] }]);
  add('guard', '表紙の盾', 'none', 'skl', 'basic', 1, 'self', 2, 0, [{ op: 'block', n: [5, 8] }]);
  add('hayayomi', '速読', 'none', 'skl', 'c', 1, 'self', 1, 0, [{ op: 'draw', n: [2, 3] }]);
  add('kyukan', '休館日', 'none', 'skl', 'u', 2, 'self', 2, 0, [{ op: 'block', n: [12, 16] }, { op: 'heal', n: [4, 6] }], { exhaust: true });

  // ---- 炎 14 ----
  add('hinoko', '火の粉', 'fire', 'atk', 'c', 1, 'one', 6, 0, [{ op: 'dmg', n: [8, 10] }, { op: 'burn', n: [5, 7] }], { intro: true });
  add('moeru', '燃えるページ', 'fire', 'atk', 'c', 1, 'one', 2, 0, [{ op: 'dmg', n: [12, 16] }]);
  add('tomoshibi', '灯火の守り', 'fire', 'skl', 'c', 1, 'one', 4, 0, [{ op: 'block', n: [6, 8] }, { op: 'burn', n: [3, 4] }]);
  add('hinowa', '火の輪', 'fire', 'atk', 'c', 1, 'all', 3, 0, [{ op: 'dmg', n: [4, 6] }, { op: 'burn', n: [2, 3] }]);
  add('homura', '炎の栞斬り', 'fire', 'atk', 'c', 2, 'one', 1, 0, [{ op: 'dmg', n: [14, 18] }, { op: 'burn', n: [4, 6] }]);
  add('aburi', '炙り出し', 'fire', 'skl', 'c', 0, 'one', 6, 1, [{ op: 'burn', n: [5, 8] }]);
  add('gouka', '業火の章', 'fire', 'atk', 'u', 2, 'all', 7, 0, [{ op: 'dmg', n: [8, 11] }, { op: 'burn', n: [4, 5] }]);
  add('hibashira', '火柱', 'fire', 'atk', 'u', 1, 'one', 7, 0, [{ op: 'dmg', n: [8, 11], perBurn: 1 }]);
  add('nessen', '熱線', 'fire', 'atk', 'u', 1, 'one', 1, 0, [{ op: 'dmg', n: [5, 7], times: 2 }, { op: 'burn', n: [1, 2] }]);
  add('fuigo', 'ふいご', 'fire', 'skl', 'u', 1, 'one', 2, 2, [{ op: 'burn', n: 2 }, { op: 'mulBurn', n: [3, 4] }]);
  add('toushin', '灯心の誓い', 'fire', 'pow', 'u', 1, 'self', 3, 4, [{ op: 'pow', id: 'wick', n: [4, 6] }]);
  add('funsho', '焚書', 'fire', 'atk', 'r', 3, 'one', 5, 0, [{ op: 'dmg', n: [26, 34] }, { op: 'burn', n: [8, 10] }]);
  add('phoenix', '不死鳥の物語', 'fire', 'pow', 'r', 2, 'self', 5, 3, [{ op: 'pow', id: 'phoenix', n: [3, 5] }]);
  add('bakuen', '爆炎の結末', 'fire', 'skl', 'r', 1, 'all', 4, 5, [{ op: 'detonate', n: [4, 6] }]);

  // ---- 氷 14 ----
  add('shimo', '霜の一筆', 'ice', 'atk', 'c', 1, 'one', 6, 0, [{ op: 'dmg', n: [5, 8] }, { op: 'chill', n: 1 }], { intro: true });
  add('hyoushi', '氷の表紙', 'ice', 'skl', 'c', 1, 'self', 5, 0, [{ op: 'block', n: [8, 11] }]);
  add('tsurara', 'つらら文字', 'ice', 'atk', 'c', 1, 'one', 7, 0, [{ op: 'dmg', n: [4, 5], times: 2 }, { op: 'block', n: [2, 4] }]);
  add('yukige', '雪景色', 'ice', 'skl', 'c', 1, 'all', 3, 0, [{ op: 'block', n: [5, 7] }, { op: 'chill', n: 1 }]);
  add('hyouheki', '氷壁', 'ice', 'skl', 'c', 2, 'self', 2, 0, [{ op: 'block', n: [16, 21] }]);
  add('reiki', '冷気', 'ice', 'skl', 'c', 0, 'one', 6, 1, [{ op: 'block', n: [2, 4] }, { op: 'chill', n: [1, 2] }]);
  add('hyouga', '氷河の一撃', 'ice', 'atk', 'u', 1, 'one', 1, 0, [{ op: 'block', n: [3, 6] }, { op: 'dmg', n: 0, perBlock: 1 }]);
  add('fubuki', '吹雪の章', 'ice', 'atk', 'u', 2, 'all', 7, 0, [{ op: 'dmg', n: [10, 13] }, { op: 'chill', n: [1, 2] }]);
  add('chinmoku', '凍てつく沈黙', 'ice', 'atk', 'u', 1, 'one', 4, 0, [{ op: 'dmg', n: [7, 9], vsChill: 2 }]);
  add('yukiakari', '雪明かり', 'ice', 'skl', 'u', 1, 'self', 3, 2, [{ op: 'block', n: [7, 9] }, { op: 'draw', n: [1, 2] }]);
  add('kesshou', '結晶の守り', 'ice', 'pow', 'u', 1, 'self', 5, 4, [{ op: 'pow', id: 'crystal', n: [4, 6] }]);
  add('zettai', '絶対零度', 'ice', 'skl', 'r', 2, 'all', 4, 0, [{ op: 'block', n: [12, 16] }, { op: 'chill', n: [3, 4] }], { exhaust: true });
  add('eikyuu', '永久凍土', 'ice', 'pow', 'r', [3, 2], 'self', 2, 3, [{ op: 'pow', id: 'frost', n: 1 }]);
  add('joou', '氷の女王の物語', 'ice', 'pow', 'r', 1, 'self', 1, 5, [{ op: 'pow', id: 'queen', n: [5, 7] }]);

  // ---- 雷 14 ----
  add('raimei', '小さな雷鳴', 'bolt', 'atk', 'c', 1, 'one', 1, 0, [{ op: 'dmg', n: [12, 15] }, { op: 'draw', n: 1 }], { intro: true });
  add('seiden', '静電気', 'bolt', 'atk', 'c', 0, 'one', 7, 0, [{ op: 'dmg', n: [5, 7], chain: [1, 2] }]);
  add('inazuma', '稲妻の走り書き', 'bolt', 'atk', 'c', 1, 'one', 1, 0, [{ op: 'dmg', n: [8, 10], chain: [2, 3] }]);
  add('chikuden', '蓄電', 'bolt', 'skl', 'c', 1, 'self', 4, 0, [{ op: 'block', n: [8, 11] }, { op: 'nextEnergy', n: 1 }]);
  add('mekuri', '雷光めくり', 'bolt', 'skl', 'c', 1, 'self', 5, 0, [{ op: 'block', n: [6, 9] }, { op: 'draw', n: 2 }]);
  add('rensa', '連鎖雷', 'bolt', 'atk', 'c', 1, 'rand', 2, 1, [{ op: 'dmg', n: [6, 7], times: [3, 4] }]);
  add('raiun', '雷雲の章', 'bolt', 'atk', 'u', 2, 'all', 3, 0, [{ op: 'dmg', n: [11, 14], chain: [2, 3] }]);
  add('dendou', '伝導', 'bolt', 'skl', 'u', 1, 'self', 2, 0, [{ op: 'draw', n: [3, 4] }, { op: 'block', n: [2, 4] }]);
  add('jinrai', '疾風迅雷', 'bolt', 'atk', 'u', 1, 'one', 7, 0, [{ op: 'dmg', n: [11, 14] }, { op: 'energyIf', played: 2, n: 1 }]);
  add('houden', '放電', 'bolt', 'skl', 'u', 0, 'self', 6, 2, [{ op: 'energy', n: 2 }, { op: 'draw', n: [0, 1] }], { exhaust: true });
  add('hirai', '避雷針', 'bolt', 'pow', 'u', 1, 'self', 6, 4, [{ op: 'pow', id: 'rod', n: [9, 13] }]);
  add('denkou', '電光石火', 'bolt', 'pow', 'r', [1, 0], 'self', 5, 0, [{ op: 'pow', id: 'flash', n: 1 }]);
  add('banrai', '万雷', 'bolt', 'atk', 'r', 2, 'all', 3, 3, [{ op: 'dmg', n: [14, 18], chain: [4, 5] }]);
  add('raijin', '雷神の物語', 'bolt', 'pow', 'r', [1, 0], 'self', 4, 5, [{ op: 'pow', id: 'raijin', n: 1 }]);

  // ---- 影 14 ----
  add('dokuink', '毒のインク', 'dark', 'atk', 'c', 1, 'one', 1, 0, [{ op: 'dmg', n: [7, 9] }, { op: 'poison', n: [3, 4] }], { intro: true });
  add('kagenui', '影縫い', 'dark', 'atk', 'c', 1, 'one', 5, 0, [{ op: 'dmg', n: [7, 9] }, { op: 'vuln', n: [1, 2] }]);
  add('shizuku', '闇の滴', 'dark', 'skl', 'c', 1, 'one', 2, 0, [{ op: 'poison', n: [5, 8] }]);
  add('kakure', '影に隠れる', 'dark', 'skl', 'c', 1, 'self', 3, 0, [{ op: 'pick', from: 'hand', n: 1 }, { op: 'block', n: [5, 8] }, { op: 'draw', n: 2 }]);
  add('shinobi', '忍び読み', 'dark', 'atk', 'c', 0, 'one', 1, 0, [{ op: 'dmg', n: [4, 7] }], { onDiscard: [{ op: 'draw', n: 1 }] });
  add('kurokiri', '黒い霧', 'dark', 'skl', 'c', 1, 'all', 6, 1, [{ op: 'poison', n: [3, 4] }, { op: 'block', n: [4, 5] }]);
  add('shahon', '影の写本', 'dark', 'atk', 'u', 1, 'one', 7, 0, [{ op: 'dmg', n: [6, 9], perDiscard: 1 }]);
  add('noroi', '呪いの頁', 'dark', 'skl', 'u', 1, 'all', 4, 0, [{ op: 'poison', n: [4, 5] }], { onDiscard: [{ op: 'poison', n: [3, 4], to: 'all' }] });
  add('yowami', '弱みを読む', 'dark', 'skl', 'u', 1, 'all', 4, 0, [{ op: 'vuln', n: [2, 3] }, { op: 'draw', n: 1 }]);
  add('kaiko', '回顧', 'dark', 'skl', 'u', 0, 'self', 7, 2, [{ op: 'pick', from: 'discard', n: [1, 2] }], { exhaust: true });
  add('dokushu', '毒手の作法', 'dark', 'pow', 'u', 1, 'self', 3, 4, [{ op: 'pow', id: 'venom', n: [2, 3] }]);
  add('mumei', '無明の一閃', 'dark', 'atk', 'r', 2, 'all', 5, 0, [{ op: 'dmg', n: [12, 16], vsVuln: 2 }]);
  add('kaika', '毒の開花', 'dark', 'skl', 'r', 1, 'one', 2, 3, [{ op: 'mulPoison', n: [3, 4] }], { exhaust: true });
  add('kageou', '影の王の物語', 'dark', 'pow', 'r', 1, 'self', 6, 5, [{ op: 'pow', id: 'eternal', n: 1 }, { op: 'poison', n: [5, 8], to: 'all' }]);

  MT.CARDS = C;
  MT.CARD = Object.fromEntries(C.map(c => [c.id, c]));
  // 敵が混ぜてくる状態異常カード（60種には数えない）
  MT.CARD.ink = { id: 'ink', name: 'インク染み', school: 'none', type: 'sts', rar: 'x', cost: null, target: 'self', art: 1, unlock: 0, fx: [], unplayable: true, ethereal: true };

  const v = MT.v = (x, up) => Array.isArray(x) ? x[up ? 1 : 0] : x;
  MT.cardCost = (c, C) => c.id === 'ink' ? null : v(MT.CARD[c.id].cost, c.up);
  MT.cardName = c => MT.CARD[c.id].name + (c.up ? '+' : '');

  MT.POWER = {
    wick: { name: '灯心の誓い', text: n => `ターン終了時、敵全体に燃焼${n}` },
    phoenix: { name: '不死鳥', text: n => `ターン開始時、HPを${n}回復し、敵全体に燃焼${n}` },
    crystal: { name: '結晶の守り', text: n => `ターン終了時、ブロック${n}を得る` },
    frost: { name: '永久凍土', text: () => 'ブロックがターン開始時に消えない' },
    queen: { name: '氷の女王', text: n => `ブロックを得るたび、ランダムな敵に${n}ダメージ` },
    rod: { name: '避雷針', text: n => `1ターンにカードを3枚使うたび、敵全体に${n}ダメージ` },
    raijin: { name: '雷神', text: n => `ターン開始時、エネルギー+${n}` },
    flash: { name: '電光石火', text: n => `ターン開始時に引く枚数+${n}` },
    venom: { name: '毒手の作法', text: n => `アタックが当たるたび、その敵に毒${n}` },
    eternal: { name: '影の王', text: () => '敵の毒が減らなくなる' },
  };
  MT.STATUS = {
    burn: { name: '燃焼', icon: '🔥', text: '自分のターン開始時にこの数値のダメージを受け、数値が半分になる（ブロック無視）。', bad: true },
    poison: { name: '毒', icon: '☠', text: '自分のターン開始時にこの数値のダメージを受け、数値が1減る（ブロック無視）。', bad: true },
    chill: { name: '凍結', icon: '❄', text: 'アタックで与えるダメージが25%減る。自分のターン終了時に1減る。', bad: true },
    vuln: { name: '弱体', icon: '💔', text: 'アタックで受けるダメージが50%増える。敵のターンが終わると1減る。', bad: true },
    str: { name: '力', icon: '💪', text: 'アタックの1回ごとのダメージがこの数値だけ増える。' },
    thorns: { name: 'トゲ', icon: '🌵', text: '攻撃されるたび、相手にこの数値のダメージを返す。' },
  };
  MT.KEYWORD = {
    燃焼: MT.STATUS.burn.text, 毒: MT.STATUS.poison.text, 凍結: MT.STATUS.chill.text, 弱体: MT.STATUS.vuln.text,
    連鎖: 'このターンに先に使ったカード1枚につき、ダメージが増える。',
    消滅: '使うと、この戦闘の間はデッキから消える。',
    ブロック: '次の自分のターンまで、受けるダメージを減らす。',
    パワー: '使うと、その戦闘の間ずっと効果が続く。',
  };

  /* 効果文。live(op) を渡すと、力や凍結を反映した実際のダメージを表示する */
  MT.cardText = function (c, live) {
    const d = MT.CARD[c.id], up = c.up;
    if (d.id === 'ink') return '使えない。\nターン終了時に手札にあれば消滅する。';
    const say = (op, target) => {
      const n = v(op.n, up), to = op.to || target, all = to === 'all' ? '敵全体に' : to === 'rand' ? 'ランダムな敵に' : '';
      switch (op.op) {
        case 'dmg': {
          const x = v(op.times, up) || 1, shown = live ? live(op) : null;
          const num = shown == null ? String(n) : shown > n ? `[+${shown}+]` : shown < n ? `[-${shown}-]` : String(n);
          let s = op.perBlock ? `${all}ブロックと同じ数のダメージ${shown == null ? '' : `（${num}）`}` : `${all}${num}ダメージ${x > 1 ? `×${x}回` : ''}`;
          if (op.chain) s += `\n連鎖：先に使った1枚につき+${v(op.chain, up)}`;
          if (op.perBurn) s += '\n敵の燃焼の数だけ増える';
          if (op.perDiscard) s += `\n捨て札1枚につき+${op.perDiscard}`;
          if (op.vsChill) s += `\n凍結中の敵には${op.vsChill}倍`;
          if (op.vsVuln) s += `\n弱体中の敵には${op.vsVuln}倍`;
          return s;
        }
        case 'block': return `ブロック${n}`;
        case 'burn': return `${all}燃焼${n}`;
        case 'poison': return `${all}毒${n}`;
        case 'chill': return `${all}凍結${n}`;
        case 'vuln': return `${all}弱体${n}`;
        case 'draw': return n ? `${n}枚引く` : '';
        case 'energy': return `エネルギー+${n}`;
        case 'nextEnergy': return `次のターン、エネルギー+${n}`;
        case 'energyIf': return `先に${op.played}枚以上使っていれば、エネルギー+${n}`;
        case 'heal': return `HPを${n}回復`;
        case 'mulBurn': return `敵の燃焼を${n}倍にする`;
        case 'mulPoison': return `敵の毒を${n}倍にする`;
        case 'detonate': return `敵全体の燃焼を消し、その${n}倍のダメージ`;
        case 'pick': return op.from === 'hand' ? `手札を${n}枚選んで捨てる` : `捨て札から${n}枚選んで手札に加える`;
        case 'pow': return MT.POWER[op.id].text(n);
      }
      return '';
    };
    const lines = d.fx.map(o => say(o, d.target)).filter(Boolean);
    if (d.onDiscard) lines.push('効果で捨てられたとき：' + d.onDiscard.map(o => say(o, 'all')).join('、'));
    if (d.exhaust) lines.push('消滅');
    return lines.join('\n');
  };
})(window.MT = window.MT || {});
