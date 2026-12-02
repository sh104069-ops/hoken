'use strict';
/* =========================================================
   健康な毎日を作ろう　食事・運動・休養（全6時間）
   ========================================================= */

/* ---------- 保存 ---------- */
const STORE = 'kenko-mainichi-v1';
let S = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (s && typeof s === 'object' && s.lessons) return s;
  } catch (e) {}
  return { name: '', lessons: {} };
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }
function L(id) { if (!S.lessons[id]) S.lessons[id] = {}; return S.lessons[id]; }

/* ---------- 画面の状態 ---------- */
const ui = { view: 'home', lesson: 1, tab: 0, sel: null, p2: 0, rp: 's0', rpPath: ['s0'], lv: 0, timers: [] };

/* ---------- ユーティリティ ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const same = (a, b) => String(a) === String(b);
function toast(msg, type) {
  const t = $('#toast');
  t.innerHTML = msg;
  t.className = 'toast show ' + (type || '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.className = 'toast'; }, 1700);
}
function clearTimers() { ui.timers.forEach(clearTimeout); ui.timers = []; }
function later(fn, ms) { ui.timers.push(setTimeout(fn, ms)); }
function today() { const d = new Date(); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; }
function fmtT(min) {
  min = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60), m = min % 60;
  const ap = h < 12 ? '午前' : '午後';
  const h12 = h % 12;
  return `${ap}${h12}時${m ? m + '分' : ''}`;
}
/* "L.3.ref.face" のようなパスで値を読み書き */
function pathObj(path, create) {
  const seg = path.split('.');
  let obj;
  if (seg[0] === 'L') { obj = L(seg[1]); seg.splice(0, 2); } else { obj = S; }
  for (let i = 0; i < seg.length - 1; i++) {
    if (obj[seg[i]] == null || typeof obj[seg[i]] !== 'object') { if (!create) return [null, null]; obj[seg[i]] = {}; }
    obj = obj[seg[i]];
  }
  return [obj, seg[seg.length - 1]];
}
function setPath(path, v) { const [o, k] = pathObj(path, true); o[k] = v; }

/* =========================================================
   データ
   ========================================================= */
const G = {
  r: { label: '赤', role: '主に体をつくる', desc: 'きん肉・ほね・血など、体のもとになる。', ex: '肉・魚・たまご・牛乳・まめ など' },
  y: { label: '黄', role: '主にエネルギーになる', desc: '体を動かす力や、体温のもとになる。', ex: 'ごはん・パン・めん・いも など' },
  g: { label: '緑', role: '主に体の調子を整える', desc: '病気にかかりにくくし、おなかの調子を整える。', ex: '野菜・くだもの・きのこ・海そう など' }
};
const FOODS = [
  ['ごはん', '🍚', 'y'], ['パン', '🍞', 'y'], ['めん', '🍜', 'y'], ['じゃがいも', '🥔', 'y'], ['さつまいも', '🍠', 'y'], ['シリアル', '🥣', 'y'],
  ['さかな', '🐟', 'r'], ['肉', '🍗', 'r'], ['たまご', '🥚', 'r'], ['牛乳', '🥛', 'r'], ['チーズ', '🧀', 'r'], ['まめ・なっとう', '🫘', 'r'], ['ウインナー', '🌭', 'r'],
  ['にんじん', '🥕', 'g'], ['トマト', '🍅', 'g'], ['ブロッコリー', '🥦', 'g'], ['キャベツ', '🥬', 'g'], ['きゅうり', '🥒', 'g'], ['りんご', '🍎', 'g'], ['みかん', '🍊', 'g'], ['バナナ', '🍌', 'g']
];
const BAD = [
  { t: '朝ごはんを食べない', e: '🚫', items: [], miss: ['r', 'y', 'g'], say: 'ねぼうして、何も食べずに学校へ…。2時間目には頭がいたくなってきた。' },
  { t: 'あまいパンとあまい飲み物だけ', e: '🥐', items: [['あまいパン', '🥐', 'y'], ['あまい飲み物', '🥤', 'y']], miss: ['r', 'g'], say: 'すぐにおなかがすいて、ぼーっとする…。' },
  { t: 'ごはんとウインナーだけ', e: '🍚', items: [['ごはん', '🍚', 'y'], ['ウインナー', '🌭', 'r']], miss: ['g'], say: 'おなかの調子がよくない日が多い…。' },
  { t: 'カップラーメンだけ', e: '🍜', items: [['カップラーメン', '🍜', 'y']], miss: ['r', 'g'], say: 'なんだか体がだるい…。' },
  { t: 'くだものだけ', e: '🍎', items: [['バナナ', '🍌', 'g'], ['りんご', '🍎', 'g']], miss: ['r', 'y'], say: 'お昼前に力が出なくなる…。' },
  { t: 'おかしだけ', e: '🍫', items: [['ポテトチップス', '🍟', 'y'], ['チョコレート', '🍫', 'y']], miss: ['r', 'g'], say: 'イライラして、集中できない…。' }
];
const TEMP = [
  ['うすい服・半そでを着る', '👕', 'hot'], ['ぼうしをかぶる', '🧢', 'hot'], ['日かげやすずしい所で休む', '🌳', 'hot'],
  ['水分・塩分をとる', '💧', 'hot'], ['うちわ・せんぷうきを使う', '🌀', 'hot'], ['クーラーを使う', '❄️', 'hot'],
  ['上着を着る', '🧥', 'cold'], ['手ぶくろ・マフラーをする', '🧣', 'cold'], ['あたたかい飲み物を飲む', '☕', 'cold'],
  ['体を動かして温める', '🤸', 'cold'], ['ひざかけ・毛布を使う', '🛏️', 'cold'], ['だんぼうを使う', '🔥', 'cold']
];
const HEAT = [
  ['すずしい場所へ移動する', '🌳', 1], ['服をゆるめる', '👕', 1], ['首・わき・足のつけねを冷やす', '🧊', 1], ['水分・塩分をとる', '💧', 1],
  ['先生や大人にすぐ伝える', '🙋', 1], ['がまんして運動を続ける', '😣', 0], ['暑い部屋で横になる', '🔥', 0], ['だれにも言わない', '🤐', 0]
];
const RP = {
  s0: { bg: '☀️🏃', text: '今日はとても暑い日。体育でたくさん体を動かしたよ。のどがかわいてきた…。', who: '生徒役', line: '「あ〜、のどがかわいたなぁ」', ch: [['がまんして、そのまま続ける', 's1'], ['先生に言って、水やお茶を飲む', 'g1']] },
  s1: { bg: '🥵', text: '汗がたくさん出て、頭がいたくなってきた。顔もあつい…。', who: '生徒役', line: '「なんだか頭がいたい…」', ch: [['まだがまんする', 's2'], ['先生に「頭がいたいです」と伝える', 'g2']] },
  s2: { bg: '😵', text: 'ふらふらして、気持ちが悪い。足もつってきた。これは熱中症のサイン！', who: '生徒役', line: '「せんせい…ふらふらします…」', ch: [['すぐに先生に伝えて、すずしい所で休む', 'g3']] },
  g1: { end: true, good: 3, bg: '😄', text: 'こまめに水分をとったので、元気に体育を続けられたよ！', who: '先生役', line: '「よく気がついたね。のどがかわく前に飲もうね」', point: 'のどがかわく前に、こまめに水分・塩分をとろう。' },
  g2: { end: true, good: 2, bg: '😌', text: 'すずしい所で休んで、水分と塩分をとったら、だんだん楽になったよ。', who: '先生役', line: '「教えてくれてありがとう。日かげで休もう」', point: '体の変化に気づいたら、すぐに伝えよう。' },
  g3: { end: true, good: 1, bg: '🧊', text: '先生が首やわきを冷やし、スポーツドリンクを飲ませてくれた。ひどくなる前でよかった…。', who: '先生役', line: '「すぐに冷やそう！ 少しずつ飲んでね」', point: 'ひどくなると命にかかわることも。がまんしないで！' }
};
const EX = [
  ['ストレッチ', '🧘', 1], ['うでまわし・かたまわし', '🙆', 1], ['すわって足ぶみ', '🪑', 1], ['ボッチャ', '🎯', 1], ['風船バレー', '🎈', 1],
  ['さんぽ（車いすさんぽ）', '🚶', 2], ['ラジオ体操', '🤸', 2], ['ダンス', '💃', 2], ['ボール投げ', '⚾', 2], ['かいだんの上り下り', '🪜', 2],
  ['なわとび', '➰', 3], ['ジョギング', '🏃', 3], ['自転車', '🚲', 3], ['スクワット', '🏋️', 3], ['水泳', '🏊', 3]
];
const TIMES = [3, 5, 10, 15, 20, 30];
const WHEN = ['朝おきてから', '学校の休み時間', '放課後', '夕ごはんの前', 'おふろの前', '休みの日'];
const WHERE = ['家の中', '学校', '公園', '体育館', '近所の道'];
const FREQ = ['毎日', '週に3回', '週に2回', '週に1回'];
const CAN = [['😟', 'むずかしそう'], ['🙂', 'できるかも'], ['😀', 'できそう'], ['🤩', 'ぜったいできる']];
const Q5 = [
  ['ねている間に、体のつかれが回復する。', true, 'ねむることで、体と脳のつかれがとれます。'],
  ['ねている間に「成長ホルモン」が出て、体が成長する。', true, 'ぐっすりねると、ほねやきん肉が育ちます。'],
  ['中学生は、5時間ねれば十分だ。', false, '中学生は8〜10時間ねるのが目安です。'],
  ['ねる前にタブレットを見ると、ねむりにくくなる。', true, '画面の明るい光で、脳が「まだ昼だ」とかんちがいします。'],
  ['ねぶそくでも、集中力はかわらない。', false, 'ねぶそくだと集中できず、頭がいたくなることもあります。'],
  ['休みの日は、昼までねて「ねだめ」をするとよい。', false, '毎日同じくらいの時間におきることが大切です。']
];
const RULES5 = ['ねる1時間前にはタブレットをOFF', 'タブレットはリビングに置いてねる', '使う時間を家の人と決める', '画面から目を30cmはなす',
  '30分使ったら遠くを見て目を休める', 'ふとんの中では使わない', 'アラームで終わりの時間を知らせる'];
const RELAX = [['😣', 'かたを耳に近づけて ぎゅーっ', 5], ['😌', 'ストン！ 力をぬいて ふわ〜', 8], ['✊', '両手をグーにして ぎゅーっ', 5],
  ['🖐️', 'パッとひらいて ふわ〜', 8], ['😖', '顔のまんなかに ぎゅーっ', 5], ['😊', 'ふわ〜っと ゆるめる', 8]];
const MOOD = ['😣', '😟', '😐', '🙂', '😊'];
const COPE = ['深呼吸をする', '好きな音楽をきく', '体を動かす', '好きなことをする', 'ゆっくりおふろに入る', 'ぐっすりねる', '人に話す・相談する', '絵をかく・紙に書き出す'];
const PEOPLE = ['家族', '担任の先生', '友だち', '保健室の先生', 'スクールカウンセラー'];
const PLAN_FOOD = ['毎日朝ごはんを食べる', '赤・黄・緑をそろえて食べる', '野菜を1品たして食べる', 'おかしは決めた量だけにする', 'よくかんで食べる'];
const FACES = [['😀', 'よくできた'], ['🙂', 'できた'], ['🤔', 'もう少し']];
const HINTS = {
  1: ['食べ物は3つのグループに分けられる', '赤は主に体をつくる', '黄は主にエネルギーになる', '緑は主に体の調子を整える', 'バランスよく食べることが大切'],
  2: ['朝ごはんは体温を上げる', '朝ごはんで脳と体が目覚める', '朝ごはんはうんちを出しやすくする', '朝ごはんをぬくと頭がいたくなる', '足りないグループをたすとよい'],
  3: ['運動の前後にストレッチをする', 'こまめに水分・塩分をとる', '暑い時はすずしい所で休む', '寒い時は重ね着をする', '体の変化に気づいたらすぐ伝える'],
  4: ['自分に合った運動をえらぶ', '無理をしないで続ける', 'いつ・どこでやるか決める', '運動すると気分がすっきりする'],
  5: ['すいみんでつかれが回復する', '中学生は8〜10時間ねるとよい', 'ねる前のタブレットはねむりをじゃまする', 'タブレットのルールを決める'],
  6: ['ストレスは体にもえいきょうする', '深呼吸でおちつける', '人に相談するとよい', '自分に合った方法を見つける']
};
const AREAS = [
  { key: 'food', name: '食事', icon: '🍙' },
  { key: 'move', name: '運動', icon: '🏃' },
  { key: 'rest', name: '休養・睡眠', icon: '🌙' }
];

/* =========================================================
   共通パーツ
   ========================================================= */
function card(e, t, d) { return `<div class="icard"><div class="ie">${e}</div><b>${t}</b>${d ? `<p>${d}</p>` : ''}</div>`; }
function foodBtn(i, act, on, extra) {
  const f = FOODS[i];
  return `<button class="food ${on ? 'on' : ''} ${extra || ''}" data-act="${act}" data-arg="${i}"><span class="fe">${f[1]}</span><span class="fn">${f[0]}</span></button>`;
}
function opts(path, list, cur, fmt) {
  return `<div class="opt-row">${list.map(v => `<button class="opt ${same(cur, v) ? 'on' : ''}" data-act="set" data-arg="${esc(path + '|' + v)}">${fmt ? fmt(v) : esc(v)}</button>`).join('')}</div>`;
}
function toggles(path, list, arr) {
  arr = arr || [];
  return `<div class="opt-row">${list.map(v => `<button class="opt ${arr.includes(v) ? 'on' : ''}" data-act="toggle" data-arg="${esc(path + '|' + v)}">${arr.includes(v) ? '✔ ' : ''}${esc(v)}</button>`).join('')}</div>`;
}
function balanceMeter(has) {
  const all = ['r', 'y', 'g'].every(has);
  return `<div class="meter">${['r', 'y', 'g'].map(k => `<div class="mcell g-${k} ${has(k) ? 'ok' : ''}">${G[k].label} ${has(k) ? '✔' : '？'}</div>`).join('')}</div>
  <div class="msg ${all ? 'good' : ''}">${all ? '🎉 3つのグループがそろったね！ バランスOK！' : '足りないグループはどれかな？'}</div>`;
}
function groupCard(k) {
  const g = G[k];
  return `<div class="gcard g-${k}"><span class="gname">${g.label}のグループ</span><div class="grole">${g.role}</div><p>${g.desc}</p>
  <div class="gex">${FOODS.filter(f => f[2] === k).slice(0, 5).map(f => f[1]).join('')}</div><small>${g.ex}</small></div>`;
}
function clockSVG(min, color) {
  const h = (min / 60) % 12, m = min % 60;
  const ha = h * 30 * Math.PI / 180, ma = m * 6 * Math.PI / 180;
  let nums = '';
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * Math.PI / 180;
    nums += `<text x="${(50 + Math.sin(a) * 37).toFixed(1)}" y="${(54 - Math.cos(a) * 37).toFixed(1)}" font-size="11" text-anchor="middle">${i || 12}</text>`;
  }
  return `<svg viewBox="0 0 100 100" class="clock"><circle cx="50" cy="50" r="46" fill="#fff" stroke="${color}" stroke-width="6"/>${nums}
  <line x1="50" y1="50" x2="${(50 + Math.sin(ha) * 22).toFixed(1)}" y2="${(50 - Math.cos(ha) * 22).toFixed(1)}" stroke="#333" stroke-width="5" stroke-linecap="round"/>
  <line x1="50" y1="50" x2="${(50 + Math.sin(ma) * 32).toFixed(1)}" y2="${(50 - Math.cos(ma) * 32).toFixed(1)}" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
  <circle cx="50" cy="50" r="3.5" fill="#333"/></svg>`;
}
function reflect(id) {
  const d = L(id); d.ref = d.ref || {}; const r = d.ref;
  return `<h3>きょうの学習はどうだった？</h3>
  <div class="faces">${FACES.map((f, i) => `<button class="face ${same(r.face, i) ? 'on' : ''}" data-act="set" data-arg="L.${id}.ref.face|${i}">${f[0]}<small>${f[1]}</small></button>`).join('')}</div>
  <h3>わかったこと</h3>
  <p class="muted">ボタンをおすと文が入ります。自分で書いてもいいよ。</p>
  <div class="hint-row">${HINTS[id].map(h => `<button class="hint" data-act="addHint" data-arg="${id}|${esc(h)}">＋ ${esc(h)}</button>`).join('')}</div>
  <textarea data-bind="L.${id}.ref.learned" rows="3">${esc(r.learned)}</textarea>
  <h3>これから がんばりたいこと</h3>
  <textarea data-bind="L.${id}.ref.next" rows="2">${esc(r.next)}</textarea>
  <div class="center"><button class="btn big" data-act="print" data-arg="${id}">🖨️ プリントに出力する</button></div>`;
}

/* =========================================================
   第1時　食べ物の3つのグループ
   ========================================================= */
function l1learn() {
  return `<p class="lead">食べ物は、体の中でのはたらきによって <b>3つのグループ</b> に分けられます。</p>
  <div class="groups3">${['r', 'y', 'g'].map(groupCard).join('')}</div>
  <div class="point">💡 3つのグループを <b>バランスよく</b> 食べることが、健康な体づくりにかかせません。</div>`;
}
function l1sort() {
  const d = L(1); d.placed = d.placed || {};
  const left = FOODS.map((f, i) => i).filter(i => !d.placed[i]);
  return `<p class="lead">① 食べ物をタッチ → ② 入れるグループをタッチしよう。</p>
  <div class="food-grid">${left.length ? left.map(i => foodBtn(i, 'pick1', ui.sel === i)).join('') : '<div class="clear">🎉 ぜんぶ分けられたね！</div>'}</div>
  <div class="baskets">${['r', 'y', 'g'].map(k => `<button class="basket g-${k}" data-act="put1" data-arg="${k}">
    <div class="bh">${G[k].label}のグループ<small>${G[k].role}</small></div>
    <div class="bin">${FOODS.map((f, i) => (d.placed[i] && f[2] === k) ? f[1] : '').join('')}</div></button>`).join('')}</div>
  <div class="score">できた数 ${Object.keys(d.placed).length} / ${FOODS.length}
  <button class="btn small ghost" data-act="reset1">やり直す</button></div>`;
}
function l1meal() {
  const d = L(1); d.meal = d.meal || [];
  const has = k => d.meal.some(i => FOODS[i][2] === k);
  return `<p class="lead">自分で こんだて（食事）を作ろう。食べ物をタッチしてトレーにのせよう。</p>
  <div class="tray">${d.meal.length ? d.meal.map(i => `<span class="tray-item added g-${FOODS[i][2]}">${FOODS[i][1]}<small>${FOODS[i][0]}</small></span>`).join('') : '<span class="muted">まだ何ものっていません</span>'}</div>
  ${balanceMeter(has)}
  <div class="food-grid small">${FOODS.map((f, i) => foodBtn(i, 'meal1', d.meal.includes(i), 'g-' + f[2] + '-edge')).join('')}</div>`;
}

/* =========================================================
   第2時　朝食と食事バランス
   ========================================================= */
function l2learn() {
  return `<h3>🌅 朝ごはんのパワー</h3>
  <div class="cards3">${card('🌡️', '体温を上げる', 'ねている間に下がった体温を上げて、体を動かす準備をする。')}
  ${card('🧠', '脳と体を目覚めさせる', '脳のエネルギーになり、勉強に集中できる。')}
  ${card('🚽', 'うんちを出しやすくする', '胃や腸が動き出して、排便をうながす。')}</div>
  <h3>⚠️ 朝ごはんをぬく・かたよった食事をすると…</h3>
  <div class="cards3 warn">${card('🤕', '頭がいたい', '')}${card('😩', 'だるい・つかれやすい', '')}${card('😵', '集中できない・イライラする', '')}</div>
  <div class="point">💡 朝ごはんでも <b>赤・黄・緑</b> がそろうと、もっと元気に1日をスタートできるよ。</div>`;
}
function l2fix() {
  const d = L(2); d.fix = d.fix || {};
  const i = ui.p2, p = BAD[i];
  const r = d.fix[i] = d.fix[i] || { sel: [], ok: false, add: [] };
  const addFoods = FOODS.map((f, j) => j).filter(j => p.miss.includes(FOODS[j][2]));
  const covered = k => p.items.some(x => x[2] === k) || r.add.some(j => FOODS[j][2] === k);
  return `<div class="pnav"><button class="btn small ghost" data-act="p2" data-arg="${i - 1}" ${i === 0 ? 'disabled' : ''}>◀ まえ</button>
  <span>ケース ${i + 1} / ${BAD.length}</span>
  <button class="btn small ghost" data-act="p2" data-arg="${i + 1}" ${i === BAD.length - 1 ? 'disabled' : ''}>つぎ ▶</button></div>
  <div class="case"><div class="case-t">${p.e} ${p.t}</div><p class="say">${p.say}</p>
  <div class="tray">${p.items.length ? p.items.map(x => `<span class="tray-item">${x[1]}<small>${x[0]}</small></span>`).join('') : (r.add.length ? '' : '<span class="muted">なにも食べていない</span>')}
  ${r.add.map(j => `<span class="tray-item added g-${FOODS[j][2]}">${FOODS[j][1]}<small>${FOODS[j][0]}</small></span>`).join('')}</div></div>
  <h3>① 足りないグループはどれ？（いくつでもえらべる）</h3>
  <div class="choice-row">${['r', 'y', 'g'].map(k => `<button class="gchoice g-${k} ${r.sel.includes(k) ? 'on' : ''}" data-act="miss2" data-arg="${k}" ${r.ok ? 'disabled' : ''}>${G[k].label}<small>${G[k].role}</small></button>`).join('')}</div>
  ${r.ok ? `<div class="msg good">⭕ せいかい！ 足りないのは「${p.miss.map(k => G[k].label).join('・')}」のグループだね。</div>` : `<div class="center"><button class="btn" data-act="check2">こたえあわせ</button></div>`}
  ${r.ok ? `<h3>② 何をたすとよいかな？ 食べ物カードをえらぼう</h3>
  <div class="food-grid small">${addFoods.map(j => foodBtn(j, 'add2', r.add.includes(j), 'g-' + FOODS[j][2] + '-edge')).join('')}</div>
  ${['r', 'y', 'g'].every(covered) ? '<div class="msg good">🎉 バランスのよい朝ごはんになった！ つぎのケースもやってみよう。</div>' : ''}` : ''}`;
}
function l2mine() {
  const d = L(2); d.mine = d.mine || [];
  const has = k => d.mine.some(i => FOODS[i][2] === k);
  return `<p class="lead">きょう（いつも）の朝ごはんで、食べたものをえらぼう。</p>
  <div class="choice-row"><button class="opt ${d.skip ? 'on' : ''}" data-act="skip2">🚫 食べなかった</button></div>
  ${d.skip ? '<div class="msg warn">朝ごはんを食べないと、頭がいたくなったり、集中できなくなったりするよ。バナナや牛乳など、かんたんなものから食べてみよう！</div>'
    : `<div class="food-grid small">${FOODS.map((f, i) => foodBtn(i, 'mine2', d.mine.includes(i))).join('')}</div>${balanceMeter(has)}`}
  <h3>📝 これから どうしたい？</h3>
  <textarea data-bind="L.2.goal" rows="2" placeholder="れい：朝ごはんに野菜かくだものをたす">${esc(d.goal)}</textarea>`;
}

/* =========================================================
   第3時　体温調節
   ========================================================= */
function l3learn() {
  return `<h3>🌡️ 体温調節のしくみ</h3>
  <div class="cards3">${card('💦', '汗で熱を外へ', '暑い時、体は汗をかいて熱を外に出し、体温を同じくらいにたもっている。')}
  ${card('🧘', '運動の前後にストレッチ', '体をあたため、けがを防ぐ。運動のあとは、つかれをとる。')}
  ${card('💧', 'こまめに水分・塩分', 'のどがかわく前に、少しずつ飲む。たくさん汗をかいたら塩分も。')}</div>
  <h3>⚠️ 熱中症のサイン</h3>
  <div class="cards3 warn">${card('😵', 'めまい・ふらふら', '')}${card('🤕', '頭がいたい・気持ち悪い', '')}${card('🦵', '足がつる・力が入らない', '')}</div>
  <div class="point">💡 「おかしいな」と思ったら、<b>がまんしないで すぐに伝える</b> ことが大切！</div>`;
}
function l3sort() {
  const d = L(3); d.temp = d.temp || {};
  const left = TEMP.map((t, i) => i).filter(i => d.temp[i] == null);
  return `<p class="lead">① カードをタッチ → ② 「暑い時」「寒い時」のどちらかをタッチしよう。</p>
  <div class="opt-row">${left.length ? left.map(i => `<button class="opt pick-card ${ui.sel === i ? 'on' : ''}" data-act="pick3" data-arg="${i}"><span class="pe">${TEMP[i][1]}</span>${TEMP[i][0]}</button>`).join('') : '<div class="clear">🎉 ぜんぶ分けられたね！</div>'}</div>
  <div class="zones">
    <button class="zone hot" data-act="put3" data-arg="hot"><div class="zh">☀️ 暑い時</div><ul>${TEMP.map((t, i) => d.temp[i] === 'hot' ? `<li>${t[1]} ${t[0]}</li>` : '').join('')}</ul></button>
    <button class="zone cold" data-act="put3" data-arg="cold"><div class="zh">⛄ 寒い時</div><ul>${TEMP.map((t, i) => d.temp[i] === 'cold' ? `<li>${t[1]} ${t[0]}</li>` : '').join('')}</ul></button>
  </div>
  <div class="score">できた数 ${Object.keys(d.temp).length} / ${TEMP.length} <button class="btn small ghost" data-act="reset3">やり直す</button></div>`;
}
function l3rp() {
  const sc = RP[ui.rp] || RP.s0;
  const roles = `<div class="roles"><span class="role">🧑 生徒役</span><span class="role">👩‍🏫 先生役</span><span class="role">📖 ナレーター（場面を読む）</span></div>
  <p class="muted">役を決めて、せりふを声に出して読んでみよう。どうするかは、みんなで考えてえらぼう。</p>`;
  if (sc.end) {
    return roles + `<div class="scene"><div class="bg">${sc.bg}</div><div class="stext">${sc.text}</div>
    <div class="bubble"><span class="who">${sc.who}</span>${sc.line}</div>
    <div class="stars">${'⭐'.repeat(sc.good)}${'☆'.repeat(3 - sc.good)}</div></div>
    <div class="point">💡 ${sc.point}</div>
    <div class="center"><button class="btn" data-act="rpRestart">🔁 ほかのえらび方もためす</button></div>
    ${rpLogHTML()}`;
  }
  return roles + `<div class="scene"><div class="bg">${sc.bg}</div><div class="stext">${sc.text}</div>
  <div class="bubble"><span class="who">${sc.who}</span>${sc.line}</div></div>
  <div class="rp-choices">${sc.ch.map(c => `<button class="opt" data-act="rp" data-arg="${c[1]}">👉 ${c[0]}</button>`).join('')}</div>
  ${rpLogHTML()}`;
}
function rpLogHTML() {
  const log = L(3).rpLog || [];
  if (!log.length) return '';
  return `<h3>ためした結果</h3><ul>${log.map((x, i) => `<li>${i + 1}回目：${'⭐'.repeat(RP[x].good)} ${RP[x].point}</li>`).join('')}</ul>`;
}
function l3heat() {
  const d = L(3); d.heat = d.heat || [];
  return `<p class="lead">体に熱がこもってしまった！ どうすればよいかな？ よいと思うものを ぜんぶ えらぼう。</p>
  <div class="opt-row">${HEAT.map((h, i) => {
    const on = d.heat.includes(i);
    let cls = on ? 'on' : '', mark = '';
    if (d.heatChecked) {
      if (h[2] && on) { cls = 'good'; mark = '⭕'; } else if (!h[2] && on) { cls = 'bad'; mark = '❌'; } else if (h[2] && !on) { cls = ''; mark = '（えらぼう）'; }
    }
    return `<button class="opt pick-card ${cls}" data-act="heat3" data-arg="${i}"><span class="pe">${h[1]}</span>${h[0]}<span class="mark">${mark}</span></button>`;
  }).join('')}</div>
  <div class="center"><button class="btn" data-act="heatCheck">こたえあわせ</button></div>
  ${d.heatChecked ? heatResult() : ''}`;
}
function heatResult() {
  const d = L(3);
  const ok = HEAT.every((h, i) => !!h[2] === d.heat.includes(i));
  return ok ? '<div class="msg good">🎉 ぜんぶせいかい！ すずしい所で、冷やして、水分・塩分。そしてすぐに伝えよう。</div>'
    : '<div class="msg">❌ がついたものは、体によくない行動だよ。⭕ になるようにえらび直そう。</div>';
}

/* =========================================================
   第4時　自分ができる運動
   ========================================================= */
function l4learn() {
  return `<h3>🏃 運動するとどうなる？</h3>
  <div class="cards3">${card('💪', '体力がつく', 'きん肉や心ぞうが強くなり、つかれにくい体になる。')}
  ${card('😊', '気分がすっきり', 'イライラやストレスがへる。')}
  ${card('😴', 'よくねむれる', 'ほどよくつかれて、ぐっすりねむれる。')}</div>
  <h3>✅ 運動のポイント</h3>
  <div class="cards3">${card('🐢', '無理をしない', '自分にできる強さ・時間からはじめよう。')}
  ${card('📅', '続ける', '少しの時間でも、続けることが大切。')}
  ${card('🤒', '体調が悪い日は休む', 'いたい所がある時は、先生や家の人に相談。')}</div>`;
}
function l4choose() {
  const d = L(4);
  const lvBtns = [[0, 'ぜんぶ'], [1, '★ かんたん'], [2, '★★ ふつう'], [3, '★★★ がんばる']];
  const list = EX.map((e, i) => i).filter(i => !ui.lv || EX[i][2] === ui.lv);
  return `<p class="lead">やってみたい運動を 1つ えらぼう。むずかしさ（★）も見てね。</p>
  <div class="opt-row">${lvBtns.map(b => `<button class="opt ${ui.lv === b[0] ? 'on' : ''}" data-act="lv" data-arg="${b[0]}">${b[1]}</button>`).join('')}</div>
  <div class="food-grid">${list.map(i => `<button class="ex-card ${same(d.ex, i) ? 'on' : ''}" data-act="set" data-arg="L.4.ex|${i}">
    <span class="xe">${EX[i][1]}</span><span class="xn">${EX[i][0]}</span><span class="xl">${'★'.repeat(EX[i][2])}</span></button>`).join('')}</div>
  ${d.ex != null ? `<div class="msg good">えらんだ運動：${EX[d.ex][1]} ${EX[d.ex][0]}　→「計画を立てる」へすすもう</div>` : ''}`;
}
function l4plan() {
  const d = L(4);
  if (d.ex == null) return `<div class="msg">まず「運動をえらぶ」で、やってみたい運動をえらんでね。</div>`;
  const e = EX[d.ex];
  const hl = v => v != null && v !== '' ? `<span class="hl">${esc(v)}</span>` : '<span class="hl">？</span>';
  return `<p class="lead">${e[1]} ${e[0]} を、いつ・どこで・どのくらい やるか決めよう。</p>
  <h3>⏱️ 1回の時間</h3>${opts('L.4.time', TIMES, d.time, v => v + '分')}
  ${d.time ? `<div class="time-bar">${'<span></span>'.repeat(Math.round(d.time / 3))}</div>` : ''}
  <h3>🕐 いつ</h3>${opts('L.4.when', WHEN, d.when)}
  <h3>📍 どこで</h3>${opts('L.4.where', WHERE, d.where)}
  <h3>📅 どのくらい</h3>${opts('L.4.freq', FREQ, d.freq)}
  <h3>💭 できそう度</h3>
  <div class="faces">${CAN.map((c, i) => `<button class="face ${same(d.can, i) ? 'on' : ''}" data-act="set" data-arg="L.4.can|${i}">${c[0]}<small>${c[1]}</small></button>`).join('')}</div>
  ${same(d.can, 0) ? '<div class="msg">むずかしそうなら、時間を短くしたり、★の少ない運動にかえてもいいよ。</div>' : ''}
  <div class="plan-card">🏅 わたしの運動計画<br>
  ${hl(d.when)} に ${hl(d.where)} で<br>${hl(e[0])} を ${hl(d.time ? d.time + '分' : '')}、${hl(d.freq)} やります！</div>`;
}

/* =========================================================
   第5時　すいみんとタブレット
   ========================================================= */
function l5learn() {
  return `<h3>😴 すいみんのはたらき</h3>
  <div class="cards3">${card('🔋', 'つかれを回復する', '体と脳を休ませて、元気をとりもどす。')}
  ${card('📏', '体を成長させる', 'ねている間に成長ホルモンが出る。')}
  ${card('🧠', '覚えたことを整理する', '勉強したことが記憶に残りやすくなる。')}</div>
  <h3>⚠️ ねぶそくになると…</h3>
  <div class="cards3 warn">${card('🤕', '頭がいたい', '')}${card('😪', '集中できない・ぼーっとする', '')}${card('😠', 'イライラする', '')}</div>
  <h3>📱 ねる前のタブレット・スマホ</h3>
  <div class="cards3 warn">${card('💡', '画面の明るい光', '脳が「まだ昼だ」とかんちがいして、ねむりにくくなる。')}
  ${card('👀', '目のつかれ', '近くで長く見ると、目がつかれる・わるくなる。')}
  ${card('🌙', 'ねる時間がおそくなる', '動画やゲームで、つい夜ふかしに…')}</div>
  <div class="point">💡 中学生のすいみん時間の目安は <b>8〜10時間</b>。ねる前のタブレットOFFで、ぐっすりねよう。</div>`;
}
function l5quiz() {
  const d = L(5); d.quiz = d.quiz || {};
  const done = Object.keys(d.quiz).length;
  const score = Q5.filter((q, i) => d.quiz[i] != null && d.quiz[i] === q[1]).length;
  return `<p class="lead">正しいと思ったら ⭕、まちがいだと思ったら ❌ をおそう。</p>
  ${Q5.map((q, i) => {
    const a = d.quiz[i];
    return `<div class="quiz"><div class="q">Q${i + 1}. ${q[0]}</div>
    <div class="ox"><button class="${a === true ? 'on' : ''}" data-act="q5" data-arg="${i}|1">⭕</button><button class="${a === false ? 'on' : ''}" data-act="q5" data-arg="${i}|0">❌</button></div>
    ${a != null ? `<div class="exp ${a === q[1] ? 'ok' : 'ng'}">${a === q[1] ? 'せいかい！' : 'ざんねん…'} こたえは ${q[1] ? '⭕' : '❌'}。${q[2]}</div>` : ''}</div>`;
  }).join('')}
  <div class="score">せいかい ${score} / ${Q5.length}（こたえた数 ${done}）</div>`;
}
function l5clock() {
  const d = L(5);
  if (d.bed == null) d.bed = 22 * 60;
  if (d.wake == null) d.wake = 6 * 60 + 30;
  if (d.off == null) d.off = 60;
  const sleep = ((d.wake - d.bed) % 1440 + 1440) % 1440;
  const offT = d.bed - d.off;
  const hrs = sleep / 60;
  const pct = v => Math.min(100, v / 12 * 100);
  const adj = key => `<div class="adj"><button data-act="t5" data-arg="${key}|-15">−15分</button><button data-act="t5" data-arg="${key}|15">＋15分</button></div>`;
  let msg;
  if (hrs >= 8 && hrs <= 10) msg = '<div class="msg good">🎉 ちょうどよいすいみん時間だね！</div>';
  else if (hrs < 8) msg = '<div class="msg warn">すいみんが足りないよ。ねる時間を早くしてみよう。</div>';
  else msg = '<div class="msg">少しねすぎかも。毎日同じ時間におきよう。</div>';
  return `<p class="lead">時計カードで「ねる時間」「おきる時間」「タブレットOFFの時間」を決めよう。</p>
  <div class="clocks">
    <div class="clock-box off"><div class="cl">📱 タブレットOFF</div>${clockSVG(offT, '#e64980')}<div class="ct">${fmtT(offT)}</div>
      <div class="opt-row" style="justify-content:center">${[30, 60, 90].map(v => `<button class="opt ${d.off === v ? 'on' : ''}" data-act="set" data-arg="L.5.off|${v}">${v === 90 ? '1時間30分' : v === 60 ? '1時間' : '30分'}前</button>`).join('')}</div></div>
    <div class="clock-box bed"><div class="cl">🛏️ ねる時間</div>${clockSVG(d.bed, '#7048e8')}<div class="ct">${fmtT(d.bed)}</div>${adj('bed')}</div>
    <div class="clock-box wake"><div class="cl">⏰ おきる時間</div>${clockSVG(d.wake, '#f08c00')}<div class="ct">${fmtT(d.wake)}</div>${adj('wake')}</div>
  </div>
  <h3>📊 すいみん時間スケール</h3>
  <div class="sleep-scale">
    <div class="zone-ok" style="left:${pct(8)}%;width:${pct(10) - pct(8)}%"></div>
    <span class="lbl" style="left:${pct(9)}%">目安 8〜10時間</span>
    <div class="fill" style="width:${pct(hrs)}%"></div>
    ${[0, 2, 4, 6, 8, 10, 12].map(v => `<span class="tick" style="left:${pct(v)}%">${v}時間</span>`).join('')}
  </div>
  <div class="score">すいみん時間：${Math.floor(hrs)}時間${sleep % 60 ? (sleep % 60) + '分' : ''}</div>
  ${msg}`;
}
function l5rule() {
  const d = L(5);
  return `<p class="lead">タブレット・スマホの「わたしのルール」を決めよう。（いくつでも）</p>
  ${toggles('L.5.rules', RULES5, d.rules)}
  <h3>✏️ 自分で考えたルール</h3>
  <textarea data-bind="L.5.myRule" rows="2" placeholder="れい：ゲームは1日30分まで">${esc(d.myRule)}</textarea>
  <div class="plan-card">📱 わたしのルール<br>
  ${d.off != null && d.bed != null ? `・<span class="hl">${fmtT(d.bed - d.off)}</span> にはタブレットをOFF<br>` : ''}
  ${(d.rules || []).map(r => `・${esc(r)}<br>`).join('')}${d.myRule ? `・${esc(d.myRule)}` : ''}</div>`;
}

/* =========================================================
   第6時　ストレス ＆ 健康チャレンジ計画
   ========================================================= */
function l6learn() {
  return `<h3>😣 ストレスってなに？</h3>
  <p>いやなこと・心配なこと・つかれなどで、<b>心や体に負担がかかっている状態</b> のことです。だれにでもあります。</p>
  <h3>ストレスが体にあたえるえいきょう</h3>
  <div class="cards3 warn">${card('😠', 'イライラ・不安', '心がおちつかない。')}${card('🤕', '頭やおなかがいたい', '体にもサインが出る。')}${card('🌙', 'ねむれない・食欲がない', '生活リズムがくずれる。')}</div>
  <h3>ストレスとのつきあい方</h3>
  <div class="cards3">${card('🌬️', '深呼吸', 'ゆっくり息をはくと、心がおちつく。')}${card('💆', 'リラックス', '体の力をぬく。好きなことをする。')}${card('🗣️', '人に相談する', '話すだけで、気持ちが楽になる。')}</div>`;
}
function l6breath() {
  return `<p class="lead">ゆっくり呼吸すると、心と体がおちつくよ。円に合わせて呼吸しよう。</p>
  <div class="breath-wrap"><div id="bc" class="breath-circle"><span id="bt">スタートを<br>おしてね</span></div></div>
  <div class="center"><button class="btn" data-act="breathStart">▶ スタート（5回）</button> <button class="btn ghost" data-act="breathStop">■ とめる</button></div>
  <p class="center muted">鼻から 4びょう すって → 口から 6びょう ゆっくり はく</p>
  <div class="score" id="breathScore">やった回数：${L(6).breath || 0} セット</div>`;
}
function l6relax() {
  const d = L(6);
  return `<p class="lead">体に「ぎゅーっ」と力を入れてから、「ふわ〜」とぬくと、リラックスできるよ。</p>
  <h3>はじめる前の気分</h3>
  <div class="faces">${MOOD.map((m, i) => `<button class="face ${same(d.moodB, i) ? 'on' : ''}" data-act="set" data-arg="L.6.moodB|${i}">${m}</button>`).join('')}</div>
  <div class="relax-box" style="margin-top:14px"><div class="re" id="re">💆</div><div class="rt" id="rt">スタートをおしてね</div><div class="rc" id="rc"></div></div>
  <div class="center"><button class="btn" data-act="relaxStart">▶ スタート</button> <button class="btn ghost" data-act="relaxStop">■ とめる</button></div>
  <h3>終わったあとの気分</h3>
  <div class="faces">${MOOD.map((m, i) => `<button class="face ${same(d.moodA, i) ? 'on' : ''}" data-act="set" data-arg="L.6.moodA|${i}">${m}</button>`).join('')}</div>
  ${d.moodB != null && d.moodA != null && +d.moodA > +d.moodB ? '<div class="msg good">気分がよくなったね！</div>' : ''}`;
}
function l6cope() {
  const d = L(6);
  return `<p class="lead">イライラ・不安な時、自分に合いそうな方法をえらぼう。（いくつでも）</p>
  ${toggles('L.6.cope', COPE, d.cope)}
  <h3>🗣️ 相談できる人（いくつでも）</h3>
  ${toggles('L.6.people', PEOPLE, d.people)}
  <h3>✏️ わたしのおすすめの方法</h3>
  <textarea data-bind="L.6.myCope" rows="2" placeholder="れい：ペットとあそぶ">${esc(d.myCope)}</textarea>
  <div class="point">💡 つらい時は、ひとりでがまんしないで、だれかに話してみよう。</div>`;
}
function planDefaults() {
  const d4 = L(4), d5 = L(5), d6 = L(6);
  const move = [];
  if (d4.ex != null) move.push(`${EX[d4.ex][0]}を${d4.time ? d4.time + '分' : ''}${d4.freq ? '、' + d4.freq : ''}`.replace(/を、/, 'を'));
  move.push('毎日体を動かす', 'ストレッチをする');
  const sleep = [];
  if (d5.bed != null) sleep.push(`${fmtT(d5.bed)}までにねる`);
  if (d5.bed != null && d5.off != null) sleep.push(`${fmtT(d5.bed - d5.off)}にタブレットOFF`);
  sleep.push('毎朝同じ時間におきる');
  const mind = (d6.cope && d6.cope.length ? d6.cope.slice() : []);
  ['深呼吸をする', '人に話す・相談する'].forEach(x => { if (!mind.includes(x)) mind.push(x); });
  return { food: PLAN_FOOD, move, sleep, mind };
}
function l6plan() {
  const d = L(6); d.plan = d.plan || {};
  const p = d.plan, def = planDefaults();
  const sec = (key, icon, title) => `<h3>${icon} ${title}</h3>${opts('L.6.plan.' + key, def[key], p[key])}
    <input data-bind="L.6.plan.${key}Free" value="${esc(p[key + 'Free'])}" placeholder="自分で書いてもいいよ">`;
  const val = k => p[k + 'Free'] || p[k] || '？';
  return `<p class="lead">6時間の学習をふりかえって、「健康チャレンジ計画」を決めよう！</p>
  ${sec('food', '🍙', '食事')}${sec('move', '🏃', '運動')}${sec('sleep', '🌙', 'すいみん')}${sec('mind', '💗', 'こころ（ストレス）')}
  <h3>🗓️ チャレンジ期間</h3>${opts('L.6.plan.days', ['1週間', '2週間', '1か月'], p.days)}
  <div class="plan-card">🏅 わたしの健康チャレンジ計画<br>
  🍙 <span class="hl">${esc(val('food'))}</span><br>🏃 <span class="hl">${esc(val('move'))}</span><br>
  🌙 <span class="hl">${esc(val('sleep'))}</span><br>💗 <span class="hl">${esc(val('mind'))}</span></div>
  <div class="center"><button class="btn big" data-act="printChallenge">🖨️ チャレンジカードを印刷</button></div>`;
}

/* =========================================================
   授業の定義
   ========================================================= */
const LESSONS = [
  { id: 1, area: 'food', icon: '🍱', title: '食べ物の3つのグループと役割を知ろう',
    tabs: [{ name: 'まなぶ', html: l1learn }, { name: 'グループ分け', html: l1sort }, { name: 'こんだてを作ろう', html: l1meal }, { name: 'ふりかえり', html: () => reflect(1) }] },
  { id: 2, area: 'food', icon: '🌅', title: '朝食と自分に合った食事バランスを考えよう',
    tabs: [{ name: 'まなぶ', html: l2learn }, { name: '食生活を直そう', html: l2fix }, { name: '自分の朝ごはん', html: l2mine }, { name: 'ふりかえり', html: () => reflect(2) }] },
  { id: 3, area: 'move', icon: '🌡️', title: '体温調節について考えよう',
    tabs: [{ name: 'まなぶ', html: l3learn }, { name: '暑い時・寒い時', html: l3sort }, { name: 'ロールプレイ', html: l3rp }, { name: '熱がこもったら', html: l3heat }, { name: 'ふりかえり', html: () => reflect(3) }] },
  { id: 4, area: 'move', icon: '🤸', title: '自分ができる運動を考えよう！',
    tabs: [{ name: 'まなぶ', html: l4learn }, { name: '運動をえらぶ', html: l4choose }, { name: '計画を立てる', html: l4plan }, { name: 'ふりかえり', html: () => reflect(4) }] },
  { id: 5, area: 'rest', icon: '😴', title: 'すっきり睡眠とタブレットの上手な使い方',
    tabs: [{ name: 'まなぶ', html: l5learn }, { name: '⭕❌クイズ', html: l5quiz }, { name: '時計カード', html: l5clock }, { name: 'タブレットのルール', html: l5rule }, { name: 'ふりかえり', html: () => reflect(5) }] },
  { id: 6, area: 'rest', icon: '🌈', title: 'ストレスと付き合おう ＆「健康チャレンジ計画」の決定',
    tabs: [{ name: 'まなぶ', html: l6learn }, { name: '呼吸法', html: l6breath }, { name: 'リラックス体操', html: l6relax }, { name: '対処法・相談', html: l6cope }, { name: 'チャレンジ計画', html: l6plan }, { name: 'ふりかえり', html: () => reflect(6) }] }
];
const LES = id => LESSONS.find(l => l.id === +id);

/* =========================================================
   画面描画
   ========================================================= */
function homeHTML() {
  return `<section class="hero"><h1>健康な毎日を作ろう</h1><p class="sub">食事・運動・休養</p>
  <label class="name-box">なまえ <input data-bind="name" value="${esc(S.name)}" placeholder="なまえを入れてね"></label></section>
  ${AREAS.map(a => `<section class="area area-${a.key}"><h2>${a.icon} ${a.name}</h2><div class="lesson-cards">
    ${LESSONS.filter(l => l.area === a.key).map(l => `<button class="lesson-card" data-act="open" data-arg="${l.id}">
      <span class="no">第${l.id}時</span><span class="ic">${l.icon}</span><span class="tt">${l.title}</span>
      ${L(l.id).ref && L(l.id).ref.face != null ? '<span class="done">✔ ふりかえり済み</span>' : ''}</button>`).join('')}
  </div></section>`).join('')}
  <section class="home-tools">
    <button class="btn" data-act="printAll">🖨️ まとめプリント（全6時間）</button>
    <button class="btn" data-act="printChallenge">🏅 健康チャレンジカード</button>
    <button class="btn ghost" data-act="reset">🗑️ 記録をすべて消す</button>
  </section>`;
}
function lessonHTML() {
  const l = LES(ui.lesson), a = AREAS.find(x => x.key === l.area), tabs = l.tabs;
  return `<div class="lesson area-${l.area}">
  <div class="lesson-head"><button class="btn small ghost" data-act="home">← もどる</button>
    <div><div class="lno">${a.icon} ${a.name}　第${l.id}時</div><h1>${l.title}</h1></div>
    <button class="btn small" data-act="print" data-arg="${l.id}">🖨️ プリント</button></div>
  <nav class="tabs">${tabs.map((t, i) => `<button class="tab ${i === ui.tab ? 'on' : ''}" data-act="tab" data-arg="${i}"><span class="step">${i + 1}</span>${t.name}</button>`).join('')}</nav>
  <div class="panel">${tabs[ui.tab].html()}</div>
  <div class="pager">${ui.tab > 0 ? `<button class="btn ghost" data-act="tab" data-arg="${ui.tab - 1}">← まえへ</button>` : '<span></span>'}
  ${ui.tab < tabs.length - 1 ? `<button class="btn" data-act="tab" data-arg="${ui.tab + 1}">つぎへ →</button>` : `<button class="btn" data-act="print" data-arg="${l.id}">🖨️ プリントに出力</button>`}</div></div>`;
}
function render(top) {
  clearTimers();
  $('#app').innerHTML = ui.view === 'home' ? homeHTML() : lessonHTML();
  $('#hdr-name').textContent = S.name ? S.name + ' さん' : '';
  if (top) window.scrollTo(0, 0);
}

/* =========================================================
   操作
   ========================================================= */
const ACT = {
  home() { ui.view = 'home'; render(true); },
  open(id) { ui.view = 'lesson'; ui.lesson = +id; ui.tab = 0; ui.sel = null; ui.rp = 's0'; ui.rpPath = ['s0']; render(true); },
  tab(n) { ui.tab = +n; ui.sel = null; render(true); },
  set(arg) {
    const k = arg.indexOf('|'); const path = arg.slice(0, k); let v = arg.slice(k + 1);
    if (/^-?\d+$/.test(v)) v = +v;
    setPath(path, v); save(); render();
  },
  toggle(arg) {
    const k = arg.indexOf('|'); const path = arg.slice(0, k), v = arg.slice(k + 1);
    const [o, key] = pathObj(path, true); const arr = o[key] = o[key] || [];
    const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v);
    save(); render();
  },
  addHint(arg) {
    const k = arg.indexOf('|'); const id = arg.slice(0, k), h = arg.slice(k + 1);
    const d = L(id); d.ref = d.ref || {};
    if ((d.ref.learned || '').includes(h)) return;
    d.ref.learned = (d.ref.learned ? d.ref.learned + '\n' : '') + h;
    save(); render();
  },
  /* 第1時 */
  pick1(i) { ui.sel = +i; render(); },
  put1(k) {
    if (ui.sel == null) { toast('先に食べ物をえらんでね'); return; }
    const f = FOODS[ui.sel], d = L(1);
    if (f[2] === k) { d.placed[ui.sel] = true; ui.sel = null; toast('⭕ せいかい！', 'ok'); }
    else { d.miss = (d.miss || 0) + 1; toast(`もういちど！<br>${f[0]}は「${G[k].label}」じゃないよ`, 'ng'); }
    save(); render();
  },
  reset1() { const d = L(1); d.placed = {}; d.miss = 0; ui.sel = null; save(); render(); },
  meal1(i) { const d = L(1); i = +i; const p = d.meal.indexOf(i); if (p >= 0) d.meal.splice(p, 1); else d.meal.push(i); save(); render(); },
  /* 第2時 */
  p2(n) { n = +n; if (n < 0 || n >= BAD.length) return; ui.p2 = n; render(); },
  miss2(k) { const r = L(2).fix[ui.p2]; const i = r.sel.indexOf(k); if (i >= 0) r.sel.splice(i, 1); else r.sel.push(k); save(); render(); },
  check2() {
    const r = L(2).fix[ui.p2], p = BAD[ui.p2];
    if (!r.sel.length) { toast('グループをえらんでね'); return; }
    const ok = r.sel.length === p.miss.length && p.miss.every(k => r.sel.includes(k));
    if (ok) { r.ok = true; toast('⭕ せいかい！', 'ok'); }
    else { r.tries = (r.tries || 0) + 1; toast('もういちど考えよう！<br>食べているもののグループを見てね', 'ng'); }
    save(); render();
  },
  add2(j) { const r = L(2).fix[ui.p2]; j = +j; const i = r.add.indexOf(j); if (i >= 0) r.add.splice(i, 1); else r.add.push(j); save(); render(); },
  skip2() { const d = L(2); d.skip = !d.skip; if (d.skip) d.mine = []; save(); render(); },
  mine2(i) { const d = L(2); i = +i; const p = d.mine.indexOf(i); if (p >= 0) d.mine.splice(p, 1); else d.mine.push(i); save(); render(); },
  /* 第3時 */
  pick3(i) { ui.sel = +i; render(); },
  put3(z) {
    if (ui.sel == null) { toast('先にカードをえらんでね'); return; }
    const t = TEMP[ui.sel], d = L(3);
    if (t[2] === z) { d.temp[ui.sel] = z; ui.sel = null; toast('⭕ せいかい！', 'ok'); }
    else { d.tempMiss = (d.tempMiss || 0) + 1; toast('もういちど考えよう！', 'ng'); }
    save(); render();
  },
  reset3() { const d = L(3); d.temp = {}; d.tempMiss = 0; ui.sel = null; save(); render(); },
  rp(next) {
    ui.rp = next; ui.rpPath.push(next);
    if (RP[next].end) { const d = L(3); d.rpLog = d.rpLog || []; d.rpLog.push(next); save(); }
    render();
  },
  rpRestart() { ui.rp = 's0'; ui.rpPath = ['s0']; render(); },
  heat3(i) { const d = L(3); i = +i; const p = d.heat.indexOf(i); if (p >= 0) d.heat.splice(p, 1); else d.heat.push(i); save(); render(); },
  heatCheck() { L(3).heatChecked = true; save(); render(); },
  /* 第4時 */
  lv(n) { ui.lv = +n; render(); },
  /* 第5時 */
  q5(arg) { const [i, v] = arg.split('|'); const d = L(5); d.quiz[i] = v === '1'; save(); render(); },
  t5(arg) { const [key, v] = arg.split('|'); const d = L(5); d[key] = ((d[key] + (+v)) % 1440 + 1440) % 1440; save(); render(); },
  /* 第6時 */
  breathStart() {
    clearTimers();
    const c = $('#bc'), t = $('#bt'); if (!c) return;
    let n = 0;
    const count = (label, sec) => { for (let s = 0; s < sec; s++) later(() => { t.innerHTML = `${label}<br>${sec - s}`; }, s * 1000); };
    const cycle = () => {
      if (n >= 5) {
        c.className = 'breath-circle'; t.innerHTML = 'おつかれさま！';
        const d = L(6); d.breath = (d.breath || 0) + 1; save();
        const s = $('#breathScore'); if (s) s.textContent = `やった回数：${d.breath} セット`;
        return;
      }
      n++;
      c.className = 'breath-circle in'; count(`すって… (${n}/5)`, 4);
      later(() => { c.className = 'breath-circle out'; count('ゆっくり はいて…', 6); later(cycle, 6000); }, 4000);
    };
    cycle();
  },
  breathStop() { clearTimers(); const c = $('#bc'), t = $('#bt'); if (c) { c.className = 'breath-circle'; t.innerHTML = 'スタートを<br>おしてね'; } },
  relaxStart() {
    clearTimers();
    const e = $('#re'), t = $('#rt'), c = $('#rc'); if (!e) return;
    let at = 0;
    RELAX.forEach(step => {
      later(() => { e.textContent = step[0]; t.textContent = step[1]; }, at * 1000);
      for (let s = 0; s < step[2]; s++) later(() => { c.textContent = step[2] - s; }, (at + s) * 1000);
      at += step[2];
    });
    later(() => {
      e.textContent = '🌈'; t.textContent = 'おつかれさま！ 体がぽかぽかしてきたかな？'; c.textContent = '';
      const d = L(6); d.relax = (d.relax || 0) + 1; save();
    }, at * 1000);
  },
  relaxStop() { clearTimers(); const e = $('#re'); if (e) { e.textContent = '💆'; $('#rt').textContent = 'スタートをおしてね'; $('#rc').textContent = ''; } },
  /* 印刷・リセット */
  print(id) { printNow(printLesson(+id)); },
  printAll() { printNow(LESSONS.map(l => printLesson(l.id)).join('')); },
  printChallenge() { printNow(printChallengeHTML()); },
  reset() {
    if (!confirm('すべての記録を消します。よろしいですか？')) return;
    S = { name: '', lessons: {} }; save(); ui.view = 'home'; render(true);
  }
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const fn = ACT[b.dataset.act];
  if (fn) fn(b.dataset.arg != null ? b.dataset.arg : '', b, e);
});
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset || !t.dataset.bind) return;
  setPath(t.dataset.bind, t.value); save();
  if (t.dataset.bind === 'name') $('#hdr-name').textContent = S.name ? S.name + ' さん' : '';
});

/* =========================================================
   印刷
   ========================================================= */
function printNow(html) {
  $('#print-area').innerHTML = html;
  setTimeout(() => window.print(), 100);
}
function pHead(sub) {
  return `<div class="p-head"><div class="p-title">保健　健康な毎日を作ろう　食事・運動・休養</div>
  <div class="p-sub">${sub}</div><div class="p-name">${today()}　なまえ <span class="p-line">${esc(S.name)}</span></div></div>`;
}
const pBox = v => v ? `<div class="p-box">${esc(v)}</div>` : '<div class="p-lines"></div>';
const pList = arr => arr && arr.length ? arr.map(esc).join('、') : '';
const pG = k => `<span class="p-g ${k}">${G[k].label}</span>`;
function pSec(title, body) { return `<div class="p-sec"><h4>${title}</h4>${body}</div>`; }
function pRef(id) {
  const r = L(id).ref || {};
  return pSec('ふりかえり', `<div class="p-faces">${FACES.map((f, i) => `<span class="${same(r.face, i) ? 'on' : ''}">${f[0]} ${f[1]}</span>`).join('')}</div>`)
    + pSec('わかったこと', pBox(r.learned)) + pSec('これから がんばりたいこと', pBox(r.next));
}
function printLesson(id) {
  const l = LES(id), body = [printBody[id]()].join('');
  return `<section class="p-page">${pHead(`第${id}時　${l.title}`)}${body}${pRef(id)}</section>`;
}
const printBody = {
  1() {
    const d = L(1), placed = d.placed || {}, meal = d.meal || [];
    const rows = ['r', 'y', 'g'].map(k => `<tr><td>${pG(k)} ${G[k].role}</td><td>${FOODS.filter((f, i) => placed[i] && f[2] === k).map(f => f[0]).join('、') || '<br><br>'}</td></tr>`).join('');
    const has = k => meal.some(i => FOODS[i][2] === k);
    return pSec('食べ物の3つのグループ', `<table class="p-table"><tr><th style="width:38%">グループ（はたらき）</th><th>分けた食べ物</th></tr>${rows}</table>
      <p class="p-small">できた数 ${Object.keys(placed).length} / ${FOODS.length}　まちがえた回数 ${d.miss || 0}</p>`)
      + pSec('わたしの こんだて', `<div class="p-box">${meal.length ? meal.map(i => `${pG(FOODS[i][2])}${FOODS[i][0]}`).join('　') : ''}</div>
      <p>そろったグループ：${['r', 'y', 'g'].filter(has).map(pG).join(' ') || 'なし'}　${['r', 'y', 'g'].every(has) ? '→ バランスOK！' : ''}</p>`);
  },
  2() {
    const d = L(2), fix = d.fix || {};
    const rows = BAD.map((p, i) => {
      const r = fix[i] || {};
      return `<tr><td>${p.t}</td><td>${r.ok ? p.miss.map(pG).join(' ') : ''}</td><td>${(r.add || []).map(j => FOODS[j][0]).join('、')}</td></tr>`;
    }).join('');
    const mine = d.mine || [];
    const has = k => mine.some(i => FOODS[i][2] === k);
    return pSec('朝ごはんのパワー', '<p>体温を上げる ／ 脳と体を目覚めさせる ／ うんちを出しやすくする</p>')
      + pSec('食生活を直そう', `<table class="p-table"><tr><th>ケース</th><th style="width:22%">足りないグループ</th><th>たした食べ物</th></tr>${rows}</table>`)
      + pSec('わたしの朝ごはん', `<div class="p-box">${d.skip ? '食べなかった' : mine.map(i => `${pG(FOODS[i][2])}${FOODS[i][0]}`).join('　')}</div>
        ${d.skip ? '' : `<p>そろったグループ：${['r', 'y', 'g'].filter(has).map(pG).join(' ') || 'なし'}</p>`}`)
      + pSec('これから どうしたい？', pBox(d.goal));
  },
  3() {
    const d = L(3), t = d.temp || {}, heat = d.heat || [], log = d.rpLog || [];
    const z = w => TEMP.filter((x, i) => t[i] === w).map(x => x[0]).join('、');
    return pSec('暑い時・寒い時の体温調節', `<table class="p-table"><tr><th style="width:20%">☀️ 暑い時</th><td>${z('hot') || '<br><br>'}</td></tr><tr><th>⛄ 寒い時</th><td>${z('cold') || '<br><br>'}</td></tr></table>`)
      + pSec('ロールプレイ（水分補給）', log.length ? `<ul>${log.map((x, i) => `<li>${i + 1}回目：${'★'.repeat(RP[x].good)}${'☆'.repeat(3 - RP[x].good)}　${RP[x].point}</li>`).join('')}</ul>` : '<div class="p-lines"></div>')
      + pSec('熱がこもった時の対応（えらんだもの）', `<div class="p-box">${heat.map(i => `${d.heatChecked ? (HEAT[i][2] ? '○' : '×') : ''}${HEAT[i][0]}`).join('　')}</div>`);
  },
  4() {
    const d = L(4);
    const ex = d.ex != null ? EX[d.ex] : null;
    return pSec('わたしの運動計画', `<table class="p-table">
      <tr><th style="width:24%">運動</th><td>${ex ? `${ex[0]}（${'★'.repeat(ex[2])}）` : ''}</td></tr>
      <tr><th>1回の時間</th><td>${d.time ? d.time + '分' : ''}</td></tr>
      <tr><th>いつ</th><td>${esc(d.when || '')}</td></tr>
      <tr><th>どこで</th><td>${esc(d.where || '')}</td></tr>
      <tr><th>どのくらい</th><td>${esc(d.freq || '')}</td></tr>
      <tr><th>できそう度</th><td>${d.can != null ? CAN[d.can].join(' ') : ''}</td></tr></table>`);
  },
  5() {
    const d = L(5), q = d.quiz || {};
    const score = Q5.filter((x, i) => q[i] != null && q[i] === x[1]).length;
    const sleep = d.bed != null ? ((d.wake - d.bed) % 1440 + 1440) % 1440 : null;
    const rules = (d.rules || []).slice(); if (d.myRule) rules.push(d.myRule);
    return pSec('⭕❌クイズ', `<p>せいかい ${score} / ${Q5.length}</p>`)
      + pSec('わたしのすいみん時間', d.bed != null ? `<table class="p-table"><tr><th>タブレットOFF</th><th>ねる時間</th><th>おきる時間</th><th>すいみん時間</th></tr>
        <tr><td>${fmtT(d.bed - d.off)}</td><td>${fmtT(d.bed)}</td><td>${fmtT(d.wake)}</td><td>${Math.floor(sleep / 60)}時間${sleep % 60 ? sleep % 60 + '分' : ''}</td></tr></table>
        <p class="p-small">中学生のすいみん時間の目安：8〜10時間</p>` : '<div class="p-lines"></div>')
      + pSec('タブレット・スマホの わたしのルール', rules.length ? `<ul>${rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : '<div class="p-lines"></div>');
  },
  6() {
    const d = L(6), p = d.plan || {};
    const v = k => esc(p[k + 'Free'] || p[k] || '');
    return pSec('リラックスの体験', `<p>呼吸法：${d.breath || 0}セット　／　リラックス体操：${d.relax || 0}回
      ${d.moodB != null ? `　気分 ${MOOD[d.moodB]} → ${d.moodA != null ? MOOD[d.moodA] : '？'}` : ''}</p>`)
      + pSec('自分に合う方法', `<div class="p-box">${pList(d.cope)}${d.myCope ? '　' + esc(d.myCope) : ''}</div>`)
      + pSec('相談できる人', `<div class="p-box">${pList(d.people)}</div>`)
      + pSec('健康チャレンジ計画', `<table class="p-table"><tr><th style="width:22%">🍙 食事</th><td>${v('food')}</td></tr>
        <tr><th>🏃 運動</th><td>${v('move')}</td></tr><tr><th>🌙 すいみん</th><td>${v('sleep')}</td></tr><tr><th>💗 こころ</th><td>${v('mind')}</td></tr></table>`);
  }
};
function printChallengeHTML() {
  const p = L(6).plan || {};
  const v = k => esc(p[k + 'Free'] || p[k] || '');
  const days = p.days === '2週間' ? 14 : 7;
  const head = Array.from({ length: days }, (_, i) => `<th>${i + 1}日目<br><span class="p-small">／</span></th>`).join('');
  const row = (ic, t, k) => `<tr><th style="text-align:left;width:30%">${ic} ${t}<br><span style="font-weight:normal">${v(k)}</span></th>${'<td></td>'.repeat(days)}</tr>`;
  return `<section class="p-page">${pHead('🏅 健康チャレンジカード')}
  <p>できたら ○、少しできたら △ を書こう。（日付も書こう）${p.days === '1か月' ? '　※1か月チャレンジは、このカードを4まい使おう。' : ''}</p>
  <table class="p-table p-week"><tr><th>めあて</th>${head}</tr>
  ${row('🍙', '食事', 'food')}${row('🏃', '運動', 'move')}${row('🌙', 'すいみん', 'sleep')}${row('💗', 'こころ', 'mind')}</table>
  ${pSec('チャレンジしてみて', '<div class="p-lines"></div>')}
  ${pSec('おうちの方から', '<div class="p-lines"></div>')}
  ${pSec('先生から', '<div class="p-lines" style="height:3.6em"></div>')}</section>`;
}

/* ---------- 起動 ---------- */
render(true);
