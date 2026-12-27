/* 遺物30種と栞8種。start=戦闘開始 / turn=ターン開始 / play=カード使用後 / get=入手時。
   数値だけで済む効果は flag に置き、エンジン側が読む */
(function (MT) {
  const R = [];
  const add = (id, name, icon, rar, unlock, text, etc) => R.push(Object.assign({ id, name, icon, rar, unlock, text }, etc));
  // ---- 最初から出る18種 ----
  add('leather', '革の表紙', '📕', 'c', 0, '戦闘開始時、ブロック5を得る。', { start: (C, A) => A.block(C, 5) });
  add('thimble', '早めくりの指ぬき', '👆', 'c', 0, '1ターン目に引く枚数+2。', { flag: { firstDraw: 2 } });
  add('libcard', '古い図書カード', '💳', 'c', 0, 'ショップの価格-20%。', { flag: { shop: 0.8 } });
  add('cocoa', '温かいココア', '☕', 'c', 0, '戦闘に勝つたび、HPを4回復。', { flag: { winHeal: 4 } });
  add('weight', '真鍮の文鎮', '⚖️', 'c', 0, '戦闘開始時、力1を得る。', { start: (C, A) => A.self(C, 'str', 1) });
  add('ember', '火種の小瓶', '🔥', 'c', 0, '戦闘開始時、敵全体に燃焼4。', { start: (C, A) => A.allEnemies(C, 'burn', 4) });
  add('letter', '霜の便箋', '❄️', 'c', 0, '戦闘開始時、敵全体に凍結1。', { start: (C, A) => A.allEnemies(C, 'chill', 1) });
  add('plastic', '静電気の下敷き', '⚡', 'c', 0, '1ターン目のエネルギー+1。', { flag: { firstEnergy: 1 } });
  add('inkpot', '黒インク壺', '🖋️', 'c', 0, '戦闘開始時、敵全体に毒3。', { start: (C, A) => A.allEnemies(C, 'poison', 3) });
  add('loupe', '虫眼鏡', '🔍', 'c', 0, '戦闘開始時、敵全体に弱体1。', { start: (C, A) => A.allEnemies(C, 'vuln', 1) });
  add('cardigan', '厚手のカーディガン', '🧥', 'c', 0, '手に入れたとき、最大HP+10（HPも10回復）。', { get: r => { r.maxHp += 10; r.hp += 10; } });
  add('purse', '小銭入れ', '👛', 'c', 0, '戦闘でもらえる金貨+30%。', { flag: { gold: 1.3 } });
  add('pillow', '居眠りまくら', '🛏️', 'u', 0, '休憩所の回復量+15。', { flag: { restHeal: 15 } });
  add('sandglass', '返却期限の砂時計', '⏳', 'u', 0, '3ターンごとに、エネルギー+1。', { turn: (C, A) => { if (C.turn % 3 === 0) A.energy(C, 1); } });
  add('pins', '製本の針山', '📌', 'u', 0, '戦闘開始時、トゲ3を得る。', { start: (C, A) => A.self(C, 'thorns', 3) });
  add('moonlamp', '満月のランプ', '🌕', 'r', 0, 'ターン開始時、ブロック4を得る。', { turn: (C, A) => A.block(C, 4) });
  add('goldpen', '金の羽根ペン', '🪶', 'r', 0, '戦闘開始時、力2を得る。', { start: (C, A) => A.self(C, 'str', 2) });
  add('starmap', '星の地図', '🌟', 'r', 0, '戦闘に勝つたび、最大HP+2（HPも2回復）。', { flag: { winMax: 2 } });
  // ---- 解放で増える12種 ----
  add('sealfire', '炎の封蝋', '🟥', 'u', 1, '敵に与える燃焼+2。', { flag: { burn: 2 } });
  add('sealdark', '影の封蝋', '🟪', 'u', 1, '敵に与える毒+1。', { flag: { poison: 1 } });
  add('armband', '司書の腕章', '🎗️', 'u', 1, '1ターンにアタックを3枚使うたび、ブロック7を得る。', { play: (C, A, d) => { if (d.type === 'atk' && C.atkPlayed % 3 === 0) A.block(C, 7); } });
  add('sealice', '氷の封蝋', '🟦', 'u', 2, '凍結した敵の攻撃ダメージが、25%ではなく40%減る。', { flag: { chill: 1 } });
  add('sealbolt', '雷の封蝋', '🟨', 'u', 2, '連鎖で増えるダメージが、1枚につきさらに+2。', { flag: { chain: 2 } });
  add('bookmarkcase', '栞の標本箱', '🗂️', 'u', 2, '通常戦闘で栞が必ず手に入る。', { flag: { mark: 1 } });
  add('glasses', '銀の眼鏡', '👓', 'r', 3, 'ターン開始時に引く枚数+1。', { flag: { draw: 1 } });
  add('lamp', '読書灯', '💡', 'u', 3, 'アタックの1回ごとのダメージ+2。', { flag: { atk: 2 } });
  add('scale', '竜の鱗の栞紐', '🐉', 'r', 4, '敵の攻撃の1回ごとのダメージ-2。', { flag: { guard: 2 } });
  add('doll', '身代わり人形', '🪆', 'r', 4, '1周に1度だけ、HPが0になったとき、最大HPの40%で復活する。', { flag: { revive: 0.4 } });
  add('key', '館長の鍵', '🗝️', 'r', 5, 'ターン開始時、エネルギー+1。', { turn: (C, A) => A.energy(C, 1) });
  add('scrap', '禁書の切れ端', '📜', 'r', 5, '戦闘開始時、敵全員のHPが20%減る。', { start: (C, A) => A.shrink(C, 0.2) });
  MT.RELICS = R;
  MT.RELIC = Object.fromEntries(R.map(r => [r.id, r]));

  MT.MARKS = [
    { id: 'heal', name: '林檎の栞', icon: '🍎', text: 'HPを18回復する。', use: (C, A) => A.heal(C, 18) },
    { id: 'blast', name: '花火の栞', icon: '🎆', text: '敵全体に16ダメージ。', use: (C, A) => A.hitAll(C, 16) },
    { id: 'wind', name: '風の栞', icon: '🍃', text: 'カードを3枚引く。', use: (C, A) => A.draw(C, 3) },
    { id: 'star', name: '星の栞', icon: '⭐', text: 'エネルギー+2。', use: (C, A) => A.energy(C, 2) },
    { id: 'shield', name: '盾の栞', icon: '🛡️', text: 'ブロック16を得る。', use: (C, A) => A.block(C, 16) },
    { id: 'snow', name: '雪の栞', icon: '⛄', text: '敵全体に凍結3。', use: (C, A) => A.allEnemies(C, 'chill', 3) },
    { id: 'moth', name: '毒蛾の栞', icon: '🦋', text: '敵全体に毒7。', use: (C, A) => A.allEnemies(C, 'poison', 7) },
    { id: 'bear', name: '熊の栞', icon: '🐻', text: '力2を得る。', use: (C, A) => A.self(C, 'str', 2) },
  ];
  MT.MARK = Object.fromEntries(MT.MARKS.map(m => [m.id, m]));
})(window.MT = window.MT || {});
