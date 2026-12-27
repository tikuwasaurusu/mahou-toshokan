/* 敵22種。seq の順に行動をくり返す。phase2 はHP半分以下になった「次の行動選び」から使う。
   行動: atk/x=攻撃と回数, block, str=力, allies=味方全員にも, burn/poison/chill/vuln=プレイヤーに付与, ink=インク染みを捨て札に混ぜる */
(function (MT) {
  const E = [];
  const add = (id, name, area, kind, hp, art, seq, etc) => E.push(Object.assign({ id, name, area, kind, hp, art, seq }, etc));
  // ---- エリア1 一般書庫 ----
  add('wbook', '歩く本', 0, 'normal', [26, 31], null, [
    { n: 'かみつく', atk: 7 }, { n: '表紙を閉じる', atk: 4, block: 5 }, { n: '体当たり', atk: 9 }],
    { flip: true, memo: '夜になると棚から降りて散歩する。栞をはさむとおとなしくなる。' });
  add('inkling', 'インクの精', 0, 'normal', [22, 26], null, [
    { n: 'インクはね', atk: 4, ink: 1 }, { n: 'しみ出す', atk: 7 }, { n: '黒いしずく', atk: 3, poison: 2 }],
    { memo: 'こぼれたインクから生まれた。服につくと落ちない。' });
  add('crane', '折り紙の鶴', 0, 'normal', [17, 21], null, [
    { n: 'ついばむ', atk: 3, x: 2 }, { n: '折り直す', block: 6, str: 1 }, { n: '急降下', atk: 8 }],
    { flip: true, memo: '千羽そろうと願いがかなうらしい。今は数羽しかいない。' });
  add('knight', 'しおりの騎士', 0, 'normal', [34, 39], null, [
    { n: '構える', block: 8, str: 1 }, { n: '突き', atk: 9 }, { n: '盾打ち', atk: 6, block: 6 }],
    { memo: '読みかけのページを守っている。読み終えるまで動かない。' });
  add('sticky', '付箋の群れ', 0, 'normal', [19, 23], null, [
    { n: '貼りつく', atk: 2, x: 3 }, { n: 'びっしり', atk: 2, vuln: 1 }, { n: 'めくれる', atk: 2, x: 3 }],
    { memo: '大事なところに貼られすぎて、どこが大事か分からなくなった。' });
  add('eraser', '消しゴムの巨人', 0, 'normal', [42, 47], null, [
    { n: 'ごしごし', atk: 6, chill: 1 }, { n: '力をためる', block: 6, str: 2 }, { n: 'まるごと消す', atk: 11 }],
    { memo: '間違いを消すほど、体が小さくなっていく。' });
  add('melody', '楽譜の妖精', 0, 'normal', [18, 22], null, [
    { n: 'はげましの歌', str: 1, allies: true, block: 4 }, { n: '高い音', atk: 6 }, { n: '不協和音', atk: 4, vuln: 1 }],
    { memo: '歌うと仲間が元気になる。先に静かにしてもらおう。' });
  add('spider', '書架の蜘蛛', 0, 'normal', [29, 34], null, [
    { n: '糸を吐く', atk: 3, chill: 1 }, { n: '毒の牙', atk: 5, poison: 3 }, { n: 'とびかかる', atk: 9 }],
    { memo: '棚と棚のあいだに住む。ほこりを集めてくれる働き者でもある。' });
  add('e_tome', '黒革の大冊', 0, 'elite', [72, 78], 'wbook', [
    { n: '重い表紙', atk: 6, block: 10 }, { n: '読み聞かせ', str: 2, vuln: 1 }, { n: '噛み砕く', atk: 14 }, { n: 'ページの連打', atk: 4, x: 3 }],
    { tint: 'hue-rotate(215deg) saturate(.75) brightness(.62)', memo: '歩く本が百年かけて太ったもの。中身は誰も知らない。' });
  add('e_silver', '銀のしおり騎士', 0, 'elite', [66, 72], 'knight', [
    { n: '銀の一閃', atk: 12 }, { n: '剣を研ぐ', block: 12, str: 2 }, { n: '二段突き', atk: 6, x: 2 }],
    { tint: 'grayscale(.85) brightness(1.25) contrast(1.05)', memo: '読まれなくなった名作を守る騎士。礼儀正しいが手加減はしない。' });
  add('b_golem', '司書ゴーレム', 0, 'boss', [150, 150], null, [
    { n: '蔵書整理', block: 12, str: 1 }, { n: '本棚落とし', atk: 15 }, { n: '延滞の催促', atk: 4, x: 3 }, { n: '静粛に', atk: 7, chill: 1, ink: 1 }],
    { phase2: [{ n: '閉館の鐘', str: 2, vuln: 1, block: 8 }, { n: '本棚落とし', atk: 15 }, { n: '延滞の催促', atk: 4, x: 4 }, { n: '強制返却', atk: 19 }],
      memo: '一般書庫の番人。HPが半分になると、閉館の準備を始める。' });
  // ---- エリア2 禁書庫 ----
  add('type', '活字のゴーレム', 1, 'normal', [58, 64], null, [
    { n: '組版', block: 12, str: 1 }, { n: '活字落とし', atk: 14 }, { n: '印刷', atk: 5, x: 3 }],
    { memo: '並び方で言葉が変わる。今日は機嫌の悪い言葉らしい。' });
  add('ghost', 'ページの亡霊', 1, 'normal', [38, 43], null, [
    { n: 'すすり泣き', atk: 7, vuln: 1 }, { n: '紙吹雪', atk: 4, x: 3 }, { n: '薄れる', block: 14 }],
    { memo: '破り取られたページ。元の本を探している。' });
  add('wax', '封蝋の魔物', 1, 'normal', [44, 49], null, [
    { n: '熱い蝋', atk: 7, burn: 4 }, { n: '固まる', block: 12, str: 1 }, { n: '封をする', atk: 11, chill: 1 }],
    { memo: '開けてはいけない手紙を閉じている。中身は恋文という噂。' });
  add('dict', '辞書の番人', 1, 'normal', [62, 68], null, [
    { n: '語釈', block: 10, str: 2 }, { n: '重い一撃', atk: 16 }, { n: '引用の嵐', atk: 6, x: 2, ink: 1 }],
    { memo: '知らない言葉はない。使い方はときどき間違える。' });
  add('mapsnake', '地図の蛇', 1, 'normal', [40, 45], null, [
    { n: '巻きつく', atk: 6, chill: 1 }, { n: '毒の川', atk: 5, poison: 4 }, { n: '近道', atk: 13 }],
    { memo: '川だと思って指でなぞると、かまれる。' });
  add('scroll', '巻物の竜', 1, 'normal', [48, 54], null, [
    { n: '火の息', atk: 8, burn: 4 }, { n: '巻き直す', block: 10, str: 2 }, { n: '尾の一撃', atk: 14 }],
    { flip: true, memo: '広げると長さは三十尺。巻かれるのが好き。' });
  add('pen', '万年筆の剣士', 1, 'normal', [42, 47], null, [
    { n: '走り書き', atk: 6, x: 2 }, { n: '赤字を入れる', atk: 9, vuln: 1 }, { n: '清書', atk: 5, x: 3 }],
    { memo: '一筆ごとに名文が生まれる。斬られた相手は読めない。' });
  add('index', '目次の門番', 1, 'normal', [50, 56], null, [
    { n: '順番を守れ', block: 10, allies: true }, { n: '第一章', atk: 9 }, { n: '第二章', atk: 13 }, { n: '最終章', atk: 17 }],
    { memo: '目次どおりに攻撃する。章が進むほど痛い。' });
  add('e_archaic', '古語辞典の番人', 1, 'elite', [118, 126], 'dict', [
    { n: '古の言葉', str: 2, ink: 2 }, { n: '断定', atk: 18 }, { n: '例文', atk: 6, x: 3 }, { n: '注釈の壁', atk: 9, block: 14 }],
    { tint: 'hue-rotate(150deg) saturate(1.3)', memo: 'もう誰も使わない言葉だけでできている。怒ると古文で叱る。' });
  add('e_golddragon', '黄金巻物の竜', 1, 'elite', [110, 118], 'scroll', [
    { n: '黄金の息', atk: 10, burn: 5 }, { n: '逆鱗', str: 3, block: 10 }, { n: '尾の連撃', atk: 7, x: 2 }, { n: '竜の咆哮', atk: 12, vuln: 1 }],
    { tint: 'sepia(.6) saturate(3) hue-rotate(-8deg)', memo: '竜の物語の、いちばん古い写本。読むと火傷する。' });
  add('b_master', '禁書の主', 1, 'boss', [270, 270], null, [
    { n: '禁じられた一節', atk: 9, vuln: 1, ink: 1 }, { n: '頁の刃', atk: 5, x: 4 }, { n: '沈黙の結界', block: 18, str: 2 }, { n: '終わりの一文', atk: 22 }],
    { phase2: [{ n: '物語の書き換え', str: 2, block: 12, chill: 1 }, { n: '頁の刃', atk: 5, x: 5 }, { n: '黒い炎', atk: 12, burn: 5 }, { n: '終わりの一文', atk: 24 }],
      memo: '読んではいけない本そのもの。HPが半分になると、結末を書き換え始める。' });
  MT.ENEMIES = E;
  MT.ENEMY = Object.fromEntries(E.map(e => [e.id, e]));

  // 出現の組。easy は各エリアの最初の3戦まで
  MT.ENCOUNTERS = [
    { easy: [['wbook'], ['inkling'], ['crane', 'crane'], ['sticky'], ['spider']],
      hard: [['knight'], ['eraser'], ['wbook', 'melody'], ['sticky', 'inkling'], ['spider', 'crane'], ['crane', 'crane', 'melody'], ['knight', 'melody'], ['wbook', 'inkling']],
      elite: [['e_tome'], ['e_silver']], boss: ['b_golem'] },
    { easy: [['wax'], ['mapsnake'], ['pen'], ['ghost'], ['scroll']],
      hard: [['type'], ['dict'], ['index', 'ghost'], ['wax', 'mapsnake'], ['pen', 'ghost'], ['index', 'pen'], ['scroll', 'ghost']],
      elite: [['e_archaic'], ['e_golddragon']], boss: ['b_master'] },
  ];
  MT.AREA = [{ name: '一般書庫', bg: 'bg_library' }, { name: '禁書庫', bg: 'bg_forbidden' }];
})(window.MT = window.MT || {});
