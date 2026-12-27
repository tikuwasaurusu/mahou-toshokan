/* 数値設定 */
(function (MT) {
  MT.CONFIG = {
    version: '0.1.0',

    /* ---- 画像素材 ----
       useAssets:false にすると、すべてプレースホルダー（コードで描いた絵）になる。
       true のときも、読めない画像だけは自動でプレースホルダーになる。 */
    useAssets: true,
    assetBase: 'assets/',
    assetExt: '.webp',
    // ゲーム内の名前 → ファイル名（拡張子なし）。カードは card_学派_01〜07 で、js/data/cards.js の番号と対応する
    assetFiles: {
      bg_title: 'bg_title', bg_library: 'bg_general', bg_forbidden: 'bg_forbidden', bg_boss: 'bg_boss', hero: 'player_apprentice',
      wbook: 'enemy_walking_book', inkling: 'enemy_ink_spirit', crane: 'enemy_origami_crane', knight: 'enemy_bookmark_knight',
      sticky: 'enemy_sticky_note_swarm', eraser: 'enemy_eraser_giant', melody: 'enemy_score_fairy', spider: 'enemy_bookshelf_spider',
      type: 'enemy_type_golem', ghost: 'enemy_page_ghost', wax: 'enemy_wax_monster', dict: 'enemy_dictionary_guardian',
      mapsnake: 'enemy_map_snake', scroll: 'enemy_scroll_dragon', pen: 'enemy_fountain_pen_fencer', index: 'enemy_contents_gatekeeper',
      b_golem: 'boss_librarian_golem', b_master: 'boss_forbidden_book_lord',
      // エリート4種は元の敵の色違いで表示する（js/data/enemies.js の art と tint）
    },
    assetSchool: { fire: 'fire', ice: 'ice', bolt: 'lightning', dark: 'shadow', none: 'common' },

    player: { hp: 75, energy: 3, draw: 5, handMax: 10, markSlots: 3 },
    startGold: 60,
    chillMul: 0.75,            // 凍結：攻撃ダメージの倍率
    chillMulRelic: 0.6,        // 氷の封蝋を持つとき
    vulnMul: 1.5,              // 弱体：受ける攻撃ダメージの倍率

    floors: 12, areas: 2, cols: 5, paths: 5,
    nodeWeight: { fight: 34, elite: 10, event: 30, rest: 10, shop: 16 },
    restHeal: 0.3,             // 休憩所の回復（最大HP比）
    bossHeal: 0.5,             // エリア1のボス撃破後の回復（最大HP比）

    // カード報酬のレアリティ確率（%）。画面の表示もこの値から作る
    rarity: {
      fight: { c: 62, u: 33, r: 5 },
      elite: { c: 40, u: 42, r: 18 },
      boss:  { c: 0,  u: 50, r: 50 },
      shop:  { c: 50, u: 38, r: 12 },
    },
    schoolWeight: 3,           // 選んだ学派のカードは、ほかの学派の何倍出やすいか
    gold: { fight: [14, 22], elite: [30, 42], boss: [60, 60] },
    markChance: 0.35,          // 通常戦闘で栞が出る確率
    relicWeight: { c: 55, u: 33, r: 12 },
    price: { c: 45, u: 70, r: 120, relic: { c: 120, u: 160, r: 220 }, mark: 40, remove: 60, removeStep: 25 },

    // 敵の強さの係数 [エリア1, エリア2]（自動プレイで調整した値）
    enemyHp: [1, 1.05], enemyAtk: [1, 1.07],
    // 難易度段階（1〜5・累積）
    difficulty: [
      { text: '敵のHP +10%', hp: 0.10 },
      { text: '敵の攻撃 +10%', atk: 0.10 },
      { text: 'エリートとボスのHP さらに+15%', bigHp: 0.15 },
      { text: '敵の攻撃 さらに+10%', atk: 0.10 },
      { text: '敵全員が戦闘開始時に力1を得る', str: 1 },
    ],
    unlockMax: 5,              // 5段階
  };
})(window.MT = window.MT || {});
