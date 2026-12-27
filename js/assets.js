/* 画像の読み込み口。仮の絵を下に置き、画像が読めたら上に重ねて仮の絵を隠す。
   敵と主人公は単色背景の画像なので、輪郭マスク（js/data/masks.js）で切り抜く */
(function (MT) {
  const CF = MT.CONFIG, status = {}; // ファイル名 -> 'ok' | 'ng'
  const cardFile = d => `card_${CF.assetSchool[d.school]}_0${d.art}`;
  const url = f => CF.assetBase + f + CF.assetExt;
  function img(f, style) {
    if (!CF.useAssets || !f || status[f] === 'ng') return '';
    return `<img class="as${status[f] === 'ok' ? ' ok' : ''}" src="${url(f)}" alt="" draggable="false" data-file="${f}"${style ? ` style="${style}"` : ''} onload="MT.Assets.done(this)" onerror="MT.Assets.fail(this)">`;
  }
  function done(el) { status[el.dataset.file] = 'ok'; el.classList.add('ok'); if (el.parentNode) el.parentNode.classList.add('has'); }
  function fail(el) { status[el.dataset.file] = 'ng'; el.remove(); }
  const box = (cls, art, im) => `<span class="${cls}${/class="as ok"/.test(im) ? ' has' : ''}">${art}${im}</span>`;
  function figure(key, cls, artKey, tint) {
    const f = CF.assetFiles[key], m = f && MT.MASKS[f], css = (tint ? `filter:${tint};` : '') + (m ? `-webkit-mask-image:url(${m});mask-image:url(${m})` : '');
    return box('fig ' + cls + (m ? ' cut' : ' photo'), MT.Art.figure(artKey, tint), img(f, css));
  }
  const loaded = {}, keep = [];
  // 先読み。仮の絵が一瞬見えるのを減らす
  function preload(files) { if (CF.useAssets) for (const f of files) if (f && !loaded[f]) { loaded[f] = 1; const i = new Image(); i.onload = () => { status[f] = 'ok'; }; i.onerror = () => { status[f] = 'ng'; }; i.src = url(f); keep.push(i); } }
  const cards = MT.CARDS.map(cardFile);
  const areaFiles = a => [CF.assetFiles[MT.AREA[a].bg], CF.assetFiles.bg_boss, CF.assetFiles.hero, ...MT.ENEMIES.filter(e => e.area === a).map(e => CF.assetFiles[e.art || e.id])];
  MT.Assets = {
    status, url, done, fail, preload, cards,
    preloadArea: a => preload([...areaFiles(a), ...cards]),
    enemy(id) { const d = MT.ENEMY[id], k = d.art || id; return figure(k, d.flip || MT.ENEMY[k].flip ? 'flip' : '', k, d.tint); },
    hero: () => figure('hero', 'hero', 'hero'),
    card(id) { const d = MT.CARD[id]; return box('art', MT.Art.card(d.school, d.art), img(cardFile(d))); },
    bg: k => box('scene', MT.Art.scene(k), img(CF.assetFiles[k])),
    list: () => [...new Set([...Object.values(CF.assetFiles), ...cards])], // ゲームが使う全ファイル
  };
})(window.MT = window.MT || {});
