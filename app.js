// ── 음료 추가하는 곳 ──────────────────────────────
// 컵: 그림 크기(w, h), 음료 바닥 높이(bottom), 수면 가운데(cx), 잔 입구 타원의 세로/가로 비율(rim),
// width: [높이, 수면 반너비]
const CUPS = {
  tall: { empty: 'tall-empty', w: 407, h: 775, bottom: 712, cx: 196, rim: .30,
    width: [[140, 170], [390, 158], [690, 130]] },
  ribbed: { empty: 'ribbed-empty', w: 392, h: 572, bottom: 520, cx: 196, rim: .32,
    width: [[150, 170], [505, 156]] },
  teacup: { empty: 'cup-empty', w: 626, h: 446, bottom: 343, cx: 301, rim: .27,
    width: [[90, 196], [190, 186], [290, 146], [340, 108]] },
};
// top: 줄어들기 시작하는 수면 높이, colors: [이 높이부터, 수면색, 테두리색], ice: 얼음 표시
// mound: 잔 위로 올라온 크림은 좁으니까 [높이, 반너비]를 따로
const DRINKS = [
  { id: 'ashotchu', name: '아이스티', cup: 'tall', top: 128, ice: true, colors: [[0, '#e8b468', '#8a4a14']] },
  { id: 'americano', name: '아이스 아메리카노', cup: 'tall', top: 135, ice: true, colors: [[0, '#b9702c', '#4a1f0c']] },
  { id: 'cream', name: '생크림 아메리카노', cup: 'tall', top: 132, colors: [[0, '#f4f1ea', '#bdb29e'], [416, '#b9702c', '#4a1f0c']] },
  { id: 'unicorn', name: '유니콘 프라페', cup: 'tall', top: 48,
    mound: [[40, 24], [110, 72], [170, 118], [240, 172], [320, 166], [690, 130]],
    // 잔이 낮아서 빈 잔 그림을 바닥 기준으로 눌러요
    glass: .788, colors: [[0, '#f8eef4', '#d58ac4'], [316, '#d3aadd', '#8a63a8']] },
  { id: 'latte', name: '아이스 라떼', cup: 'ribbed', top: 104, ice: true, colors: [[0, '#cf9a5c', '#7a4a1c'], [330, '#f3ebd8', '#bda878']] },
  { id: 'matcha', name: '말차 라떼', cup: 'ribbed', top: 104, ice: true, colors: [[0, '#9fc25a', '#3f5f18'], [354, '#eee9d8', '#a9a58c']] },
  { id: 'sesame', name: '흑임자 라떼', cup: 'ribbed', top: 96, colors: [[0, '#bdbdba', '#6d6d6a'], [279, '#7a4620', '#3f200c'], [364, '#efeee6', '#a8a79c']] },
  { id: 'greentea', name: '녹차', cup: 'teacup', top: 100, colors: [[0, '#dbe58c', '#8a9a3a']] },
];
const art = name => `art/drinks/${name}.png`;

// ── 재료: 선반 한 줄에 6개씩 ─────────────────────
const INGREDIENTS = [
  ['sukju', '숙주'], ['albaechu', '알배추'], ['cheonggyeong', '청경채'],
  ['paengi', '팽이버섯'], ['baekmogi', '백목이버섯'], ['fuzhu', '푸주'],
  ['dubupi', '두부피'], ['geondubu', '건두부'], ['dongdubu', '동두부'],
  ['dangmyeon', '넓적당면'], ['corn', '옥수수면'], ['sausage', '비엔나소세지'],
  ['ham', '햄'], ['cheese', '치즈떡'], ['bunmoja', '분모자'],
  ['eomuk', '어묵'], ['beef', '소고기'], ['shrimp', '새우완자'],
].map(([id, name]) => ({ id, name }));

const SIZES = [['tall', 30], ['grande', 60], ['venti', 90], ['unlimited', 0]];
const MIN_PER_ITEM = 10;
// 확인용: 주소 끝에 ?speed=60 을 붙이면 1초가 1분처럼 흘러요.
const SPEED = Number(new URLSearchParams(location.search).get('speed')) || 1;

const app = document.getElementById('app');
const homeBtn = document.getElementById('home');
let timer = null;
let audio = null;

// ── 저장: 진행 중인 타이머는 새로고침까지만, 공부 기록은 이 브라우저에 계속 ──
const SESSION = 'garal-session', LOG = 'garal-log';
const storage = key => key === SESSION ? sessionStorage : localStorage; // 타이머는 창을 닫으면 사라져요
const load = (key, fallback) => {
  try { return JSON.parse(storage(key).getItem(key)) ?? fallback; } catch { return fallback; }
};
const store = (key, value) => {
  try { value == null ? storage(key).removeItem(key) : storage(key).setItem(key, JSON.stringify(value)); } catch {}
};
let quitSession = () => {};

const $ = s => app.querySelector(s);
const $$ = s => [...app.querySelectorAll(s)];

function show(html, isHome = false) {
  stopTimer();
  app.innerHTML = html;
  homeBtn.hidden = isHome;
  window.scrollTo(0, 0);
}

function home() {
  const shop = (id, key, sign) => `<button class="shop ${key}" id="${id}">
    <span class="front"><img src="art/shop-${key}.png" alt=""><span class="sign">${sign}</span></span></button>`;
  show(`<div class="home"><h1>welcome to GARAL LOUNGE</h1>
    <div class="street">${shop('ga', 'cafe', '가페')}${shop('ral', 'mala', '마랄탕')}</div>
    <button class="btn" id="records">기록</button></div>`, true);
  $('#records').onclick = records;
  $('#ga').onclick = drinks;
  $('#ral').onclick = () => market({});
}

// ── 기록 ─────────────────────────────────────────
function records() {
  const log = load(LOG, []);
  const day = new Date(); day.setHours(0, 0, 0, 0);
  const monday = new Date(day); monday.setDate(day.getDate() - (day.getDay() + 6) % 7);
  const time = list => {
    const m = Math.floor(list.reduce((sum, r) => sum + r.sec, 0) / 60);
    return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간 ${m % 60}분`;
  };
  const week = log.filter(r => r.at >= +monday);
  const line = (a, b) => `<li><span>${a}</span><span>${b}</span></li>`;
  // 끝까지 채운 것만 빈 잔·빈 그릇이 돼요. 같은 모양끼리 5개씩 쌓아요
  const empties = {};
  for (const r of log.filter(r => r.done)) {
    const drink = DRINKS.find(d => d.id === r.drink);
    const src = drink ? art(CUPS[drink.cup].empty) : 'art/bowl-empty.png';
    (empties[src] ||= []).push(r.name);
  }
  const count = bowl => Object.entries(empties).reduce((n, [src, names]) => n + (src.includes('bowl') === bowl ? names.length : 0), 0);
  const towers = Object.entries(empties).flatMap(([src, names]) =>
    Array.from({ length: Math.ceil(names.length / 5) }, (_, i) =>
      `<div class="tower${src.includes('bowl') ? ' bowls' : ''}">${names.slice(i * 5, i * 5 + 5).map(n => `<img src="${src}" alt="${n}" title="${n}">`).join('')}</div>`)).join('');
  const date = at => new Date(at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
  show(`<div class="receipt record"><h2>기록</h2>
    <ul>${line('오늘', time(log.filter(r => r.at >= +day)))}${line('이번 주', time(week))}${line('전체', time(log))}</ul>
    <div class="shelf">${towers || '<p>시간을 다 채우면 빈 잔이 쌓여요</p>'}</div>
    ${towers ? `<ul>${line('빈 잔', `${count(false)}개`)}${line('빈 그릇', `${count(true)}개`)}</ul>` : ''}
    ${log.length ? `<ul class="history">${log.slice(-30).reverse().map(r => line(`${date(r.at)} ${r.name}`, time([r]))).join('')}</ul>` : '<p>아직 없음</p>'}</div>`);
}

// ── 가페 ─────────────────────────────────────────
function drinks() {
  const card = d => `<button class="card" data-id="${d.id}">
    <span class="shot"><img src="${art(d.id)}" style="--h:${CUPS[d.cup].h}" alt=""></span>${d.name}</button>`;
  show(`<div class="panel menu"><h2>Menu</h2><div class="cards">${DRINKS.map(card).join('')}</div></div>`);
  $$('.card').forEach(b => b.onclick = () => sizes(DRINKS.find(d => d.id === b.dataset.id)));
}

function sizes(drink) {
  let picked = 0;
  show(`<div class="panel"><h2>${drink.name}</h2>
    <div class="sizes">${SIZES.map(([n, m], i) => `<button class="size" data-i="${i}" aria-pressed="${i === 0}"><span>${n}</span><span>${m ? m + '분' : '∞'}</span></button>`).join('')}</div>
    <button class="btn dark" id="go">공부 시작</button></div>`);
  $$('.size').forEach(b => b.onclick = () => {
    picked = +b.dataset.i;
    $$('.size').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  $('#go').onclick = () => cafeStudy(drink, SIZES[picked][1]);
}

// ── 캐릭터: art/buddy-study · pause · done ───────
const buddyArt = pose => `art/buddy-${pose}.png`;
['study', 'pause', 'done'].forEach(p => new Image().src = buddyArt(p));
const table = food => `<div class="scene"><img class="buddy" id="buddy" src="${buddyArt('study')}" alt="">${food}</div>`;
const pose = name => {
  $('#buddy').src = buddyArt(name);
  // 완료 그림은 책상이 없어서 갈색 테이블이 몸 앞에 와요
  $('.scene').classList.toggle('behind', name === 'done');
};

function glassSvg(d) {
  const c = CUPS[d.cup];
  const img = (name, extra = '') => `<image href="${art(name)}" width="${c.w}" height="${c.h}" ${extra}/>`;
  return `<svg class="glass" style="--w:${c.w}" viewBox="0 0 ${c.w} ${c.h}" role="img" aria-label="${d.name}">
    <clipPath id="level"><rect id="liquid" width="${c.w}" height="${c.h}"/></clipPath>
    ${img(c.empty, d.glass ? `preserveAspectRatio="none" transform="translate(0 ${c.h * (1 - d.glass)}) scale(1 ${d.glass})"` : '')}${img(d.id, 'clip-path="url(#level)"')}
    <g shape-rendering="crispEdges"><path id="s-fill"/><path id="s-light"/><path id="s-edge"/></g></svg>`;
}

// [높이, 반너비] 표에서 y 높이의 반너비를 구해요
function halfWidth(table, y) {
  const i = table.findIndex(([ty]) => y <= ty);
  if (i === 0) return table[0][1];
  if (i < 0) return table.at(-1)[1];
  const [y0, w0] = table[i - 1], [y1, w1] = table[i];
  return w0 + (w1 - w0) * (y - y0) / (y1 - y0);
}

// 그림의 도트 한 칸 크기. 수면도 같은 크기의 네모로 쌓아요
const DOT = 8;
// (cx, cy) 중심의 타원을 도트로: 안쪽, 반사광, 테두리를 path 로 돌려줘요
function dotEllipse(cx, cy, rx, ry, ice, DOT = 8) {
  const nx = Math.ceil(rx / DOT), ny = Math.ceil(ry / DOT);
  const inside = (i, j) => (((i + .5) * DOT) / rx) ** 2 + (((j + .5) * DOT) / ry) ** 2 <= 1;
  let fill = '', light = '', edge = '';
  for (let i = -nx; i < nx; i++) for (let j = -ny; j < ny; j++) {
    if (!inside(i, j)) continue;
    const cell = `M${cx + i * DOT} ${cy + j * DOT}h${DOT}v${DOT}h${-DOT}z`;
    if (!inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1)) { edge += cell; continue; }
    fill += cell;
    const u = (i + .5) / nx, v = (j + .5) / ny;
    const shine = u < -.25 && u > -.7 && v < 0 && v > -.45 && (i + j) % 3 !== 0; // 왼쪽 위 반사광
    const cube = ice && [[.3, -.15], [-.1, .35], [.55, .25]].some(([a, b]) => Math.abs(u - a) < .13 && Math.abs(v - b) < .18);
    if (shine || cube) light += cell;
  }
  return { fill, light, edge };
}

function cafeStudy(drink, minutes, saved) {
  show(`<p class="sub">가페 · ${drink.name}</p><div class="time" id="time"></div>
    <div class="bubble" id="bubble" aria-live="polite"></div>
    ${table(glassSvg(drink))}${controls()}`);
  const liquid = $('#liquid'), cup = CUPS[drink.cup];
  // 수면은 잔 입구와 같은 비율의 타원. 가장 낮을 때도 바닥 밖으로 안 나가게 올려요
  const flat = cup.rim * (drink.glass || 1);
  const low = cup.bottom - halfWidth(cup.width, cup.bottom) * flat;
  const setLevel = left => {
    const y = Math.round((drink.top + (low - drink.top) * (1 - left)) / DOT) * DOT;
    liquid.setAttribute('y', left >= 1 ? 0 : left > 0 ? y : cup.h);
    const rx = halfWidth(drink.mound || cup.width, y);
    // 다 마셨거나 아직 안 마셨으면 수면을 안 그려요
    const d = left > 0 && left < 1 ? dotEllipse(cup.cx, y, rx, rx * flat, drink.ice) : { fill: '', light: '', edge: '' };
    const [, fill, edge] = drink.colors.findLast(([from]) => y >= from) || drink.colors[0];
    for (const [id, path, color] of [['fill', d.fill, fill], ['light', d.light, 'rgba(255,255,255,.35)'], ['edge', d.edge, edge]]) {
      const el = $('#s-' + id);
      el.setAttribute('d', path);
      el.setAttribute('fill', color);
    }
  };
  startTimer(minutes, {
    // unlimited 는 60분마다 한 잔을 비우고 리필
    tick: elapsed => setLevel(minutes ? 1 - elapsed / (minutes * 60) : 1 - (elapsed % 3600) / 3600),
    done: () => { setLevel(0); $('#bubble').textContent = '다 마셨다!'; },
  }, saved || { kind: 'cafe', drink: drink.id, name: drink.name, minutes });
}

// ── 마랄탕 ───────────────────────────────────────
function market(cart) {
  const item = (g, i) => `<div class="ing" data-i="${i}">
    <button class="add"><img src="art/raw-${g.id}.png" alt=""><span>${g.name}</span></button>
    <div class="count"><button class="minus" aria-label="${g.name} 빼기">−</button><b></b><button class="plus" aria-label="${g.name} 담기">+</button></div></div>`;
  const shelves = [0, 6, 12].map(from =>
    `<div class="shelf">${INGREDIENTS.slice(from, from + 6).map((g, k) => item(g, from + k)).join('')}</div>`).join('');
  show(`<h2>마랄탕</h2><p class="sub">1개 ${MIN_PER_ITEM}분</p>
    <div class="fridge"><div class="rack">${shelves}</div></div>
    <div class="tray"><strong id="sum" aria-live="polite"></strong><button class="btn dark" id="pay">계산하기</button></div>`);
  const update = () => {
    let n = 0;
    $$('.ing').forEach(el => {
      const q = cart[el.dataset.i] || 0;
      n += q;
      el.classList.toggle('on', q > 0);
      el.querySelector('.count b').textContent = q;
      el.querySelector('.minus').disabled = !q;
    });
    $('#sum').textContent = `${n}개 · ${n * MIN_PER_ITEM}분`;
    $('#pay').disabled = !n;
  };
  $$('.ing').forEach(el => {
    const i = el.dataset.i;
    const change = d => { cart[i] = Math.max(0, (cart[i] || 0) + d); update(); };
    el.querySelector('.add').onclick = el.querySelector('.plus').onclick = () => change(1);
    el.querySelector('.minus').onclick = () => change(-1);
  });
  $('#pay').onclick = () => receipt(cart);
  update();
}

function receipt(cart) {
  const lines = INGREDIENTS.map((g, i) => [g, cart[i] || 0]).filter(([, q]) => q);
  const total = lines.reduce((s, [, q]) => s + q, 0) * MIN_PER_ITEM;
  show(`<div class="receipt"><h2>마랄탕</h2><p>${new Date().toLocaleString('ko-KR')}</p>
    <ul>${lines.map(([g, q]) => `<li><span>${g.name} × ${q}</span><span>${q * MIN_PER_ITEM}분</span></li>`).join('')}</ul>
    <p>총 공부 시간</p><div class="total">${total}분</div></div>
    <div class="row"><button class="btn" id="back">더 담기</button><button class="btn dark" id="go">공부 시작</button></div>`);
  $('#back').onclick = () => market(cart);
  $('#go').onclick = () => malaStudy(lines, total);
}

// 그릇 그림(1627×1315) 안의 국물 타원: 중심 (813, 586), 반지름 668×398
function bowlSvg(lines) {
  const items = lines.flatMap(([g, q]) => Array(q).fill(g));
  const size = Math.max(230, Math.min(440, 1500 / Math.sqrt(items.length)));
  const pieces = items.map((g, k) => {
    const angle = k * 2.4, r = items.length > 1 ? Math.sqrt((k + .5) / items.length) : 0;
    const x = 813 + Math.cos(angle) * r * 440, y = 570 + Math.sin(angle) * r * 220;
    return { y, html: `<image class="piece" data-k="${k}" data-dx="${x - 813}" data-dy="${y - 586}" data-size="${size}" href="art/hot-${g.id}.png" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"/>` };
  }).sort((a, b) => a.y - b.y).map(p => p.html).join('');
  const full = extra => `<image href="art/bowl-full.png" width="1627" height="1315" ${extra}/>`;
  return `<svg class="bowl" viewBox="0 0 1627 1315" role="img" aria-label="마라탕 그릇">
    <clipPath id="soup"><path id="broth" d="${brothShape(0).d}"/></clipPath>
    <image href="art/bowl-empty.png" width="1627" height="1315"/>
    <g id="liquid">${full('clip-path="url(#soup)"')}<path id="broth-edge" fill="rgba(240,128,40,.75)" d="${brothShape(0).edge}"/></g>
    ${pieces}</svg>`;
}

// 국물 모양: 80%까지는 가득 → 그릇 바닥 타원으로 내려앉고, 남은 20% 동안 바닥에서 말라요
function brothShape(ratio) {
  const sink = Math.min(1, ratio / .8), dry = Math.max(0, (ratio - .8) / .2);
  const mix = (from, to) => from + (to - from) * sink;
  const cy = mix(586, 768), rx = mix(668, 400), ry = mix(398, 208);
  const keep = 1 - dry;
  const d = dotEllipse(813, Math.round(cy / 16) * 16, rx * keep, ry * keep, false, 16);
  return { cy, rx, ry, d: d.fill + d.edge, edge: d.edge };
}

function malaStudy(lines, minutes, saved) {
  show(`<p class="sub">마랄탕 · ${minutes}분</p><div class="time" id="time"></div>
    <div class="bubble" id="bubble" aria-live="polite"></div>
    ${table(bowlSvg(lines))}${controls()}`);
  const pieces = $$('.piece').sort((a, b) => b.dataset.k - a.dataset.k); // 먹는 순서
  let eaten = 0;
  startTimer(minutes, {
    tick: elapsed => {
      const ratio = Math.min(1, elapsed / (minutes * 60));
      const n = Math.floor(ratio * pieces.length + 1e-9);
      for (; eaten < n; eaten++) pieces[eaten].classList.add('eaten');
      const broth = brothShape(ratio);
      $('#broth').setAttribute('d', broth.d);
      $('#broth-edge').setAttribute('d', broth.edge);
      // 남은 재료는 국물을 따라 내려가요
      for (const p of pieces) {
        const { dx, dy, size } = p.dataset;
        p.setAttribute('x', 813 + dx * broth.rx / 668 - size / 2);
        p.setAttribute('y', broth.cy + dy * broth.ry / 398 - size / 2);
      }
    },
    done: () => { $('#liquid').style.display = 'none'; $('#bubble').textContent = '완탕!'; },
  }, saved || { kind: 'mala', name: '마랄탕', minutes, lines: lines.map(([g, q]) => [g.id, q]) });
}

// ── 타이머 ───────────────────────────────────────
const controls = () => '<div class="row"><button class="btn" id="pause">잠깐 멈춤</button><button class="btn dark" id="quit">그만하기</button></div>';

// session: banked 는 지금까지 공부한 초, since 는 다시 시작한 시각(멈춤이면 null)
function startTimer(minutes, { tick, done }, session) {
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  const total = minutes * 60;
  session.id ??= Date.now();
  session.banked ??= 0;
  if (session.since === undefined) session.since = Date.now();
  const elapsed = () => {
    const e = session.banked + (session.since ? (Date.now() - session.since) / 1000 * SPEED : 0);
    return total ? Math.min(e, total) : e;
  };
  const save = () => { session.seen = Date.now(); store(SESSION, session); };
  // 끝났거나 그만둘 때 기록에 남겨요 (1분 미만과 ?speed 확인용은 빼고, 내 컴퓨터 미리보기에서는 배속도 남겨요)
  const finish = () => {
    const sec = Math.round(elapsed()), { id, drink, name } = session;
    store(SESSION, null);
    if ((SPEED !== 1 && location.hostname !== 'localhost') || sec < 60) return;
    store(LOG, [...load(LOG, []).filter(r => r.id !== id), { id, at: Date.now(), drink, name, sec, done: total > 0 && elapsed() >= total }]);
  };
  quitSession = finish;
  const update = () => {
    const e = elapsed();
    const s = total ? Math.ceil(total - e) : Math.floor(e);
    const text = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    $('#time').textContent = text;
    document.title = `${text} · 가랄 라운지`;
    tick(e);
    if (total && e >= total) {
      clearInterval(timer); timer = null;
      finish();
      ask.close();
      $('#pause').hidden = true;
      $('#quit').textContent = '라운지로';
      pose('done'); done(); chime();
    } else save();
  };
  const showPaused = () => {
    $('#pause').textContent = session.since ? '잠깐 멈춤' : '이어서 하기';
    pose(session.since ? 'study' : 'pause');
  };
  $('#pause').onclick = () => {
    if (session.since) { session.banked = elapsed(); session.since = null; }
    else session.since = Date.now();
    showPaused(); save();
  };
  $('#quit').onclick = leave;
  showPaused();
  timer = setInterval(update, 250);
  update();
}

function stopTimer() {
  clearInterval(timer); timer = null;
  document.title = '가랄 라운지';
}

function chime() {
  [660, 880, 990].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .25;
    o.frequency.value = f; g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .6);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .6);
  });
}

const ask = document.getElementById('ask');
ask.onclose = () => { if (ask.returnValue === 'quit') { quitSession(); home(); } };

function leave() {
  if (!timer) return home();
  ask.returnValue = '';
  ask.showModal();
}

homeBtn.onclick = leave;
// 새로고침한 화면에서는 한 번 눌러야 끝나는 소리가 나요
addEventListener('pointerdown', () => audio?.resume());

// 새로고침 전에 하던 타이머가 있으면 이어서. 3시간 넘게 지나 되살아났으면 마지막으로 본 시점에서 멈춘 채로
function resume() {
  const s = load(SESSION, null);
  if (!s) return false;
  if (s.since && Date.now() - s.seen > 3 * 3600 * 1000) {
    s.banked += (s.seen - s.since) / 1000 * SPEED;
    s.since = null;
  }
  const drink = DRINKS.find(d => d.id === s.drink);
  const lines = (s.lines || []).map(([id, q]) => [INGREDIENTS.find(g => g.id === id), q]).filter(([g]) => g);
  if (s.kind === 'cafe' && drink) cafeStudy(drink, s.minutes, s);
  else if (s.kind === 'mala' && lines.length) malaStudy(lines, s.minutes, s);
  else return false;
  return true;
}
// 실수로 창을 닫지 않게 한 번 물어봐요
addEventListener('beforeunload', e => { if (timer) e.preventDefault(); });
if (!resume()) home();
