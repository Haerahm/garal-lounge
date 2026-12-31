// ── 음료 추가하는 곳 ──────────────────────────────
// 컵: 그림 크기(w, h), 음료 바닥 높이(bottom), 수면 가운데(cx), 잔 입구 타원의 세로/가로 비율(rim),
// surfaceFrom: 이 높이 아래부터 수면을 그림, width: [높이, 수면 반너비]
const CUPS = {
  tall: { empty: 'tall-empty', w: 407, h: 775, bottom: 712, cx: 196, rim: .30, surfaceFrom: 135,
    width: [[140, 170], [390, 158], [690, 130]] },
  ribbed: { empty: 'ribbed-empty', w: 392, h: 572, bottom: 520, cx: 196, rim: .32, surfaceFrom: 100,
    width: [[150, 170], [505, 156]] },
  teacup: { empty: 'cup-empty', w: 626, h: 446, bottom: 343, cx: 301, rim: .27, surfaceFrom: 95,
    width: [[90, 196], [190, 186], [290, 146], [340, 108]] },
};
// top: 음료(토핑)의 맨 위 높이, colors: [이 높이부터, 수면색, 테두리색]
const DRINKS = [
  { id: 'ashotchu', name: '아이스티', cup: 'tall', top: 49, colors: [[0, '#e8b468', '#8a4a14']] },
  { id: 'americano', name: '아이스 아메리카노', cup: 'tall', top: 79, colors: [[0, '#b9702c', '#4a1f0c']] },
  { id: 'cream', name: '생크림 아메리카노', cup: 'tall', top: 80, colors: [[0, '#f4f1ea', '#bdb29e'], [416, '#b9702c', '#4a1f0c']] },
  { id: 'unicorn', name: '유니콘 프라페', cup: 'tall', top: 0,
    // 잔이 낮아서 빈 잔 그림을 바닥 기준으로 눌러요
    glass: .788, surfaceFrom: 290, colors: [[0, '#f8eef4', '#d58ac4'], [316, '#d3aadd', '#8a63a8']] },
  { id: 'latte', name: '아이스 라떼', cup: 'ribbed', top: 30, colors: [[0, '#cf9a5c', '#7a4a1c'], [330, '#f3ebd8', '#bda878']] },
  { id: 'matcha', name: '말차 라떼', cup: 'ribbed', top: 28, colors: [[0, '#9fc25a', '#3f5f18'], [354, '#eee9d8', '#a9a58c']] },
  { id: 'sesame', name: '흑임자 라떼', cup: 'ribbed', top: 39, colors: [[0, '#bdbdba', '#6d6d6a'], [279, '#7a4620', '#3f200c'], [364, '#efeee6', '#a8a79c']] },
  { id: 'greentea', name: '녹차', cup: 'teacup', top: 70, colors: [[0, '#dbe58c', '#8a9a3a']] },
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
    <div class="street">${shop('ga', 'cafe', '가페')}${shop('ral', 'mala', '마랄탕')}</div></div>`, true);
  $('#ga').onclick = drinks;
  $('#ral').onclick = () => market({});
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
    <ellipse id="surface" cx="${c.cx}" stroke-width="5" fill-opacity=".85" style="display:none"/></svg>`;
}

// [높이, 반너비] 표에서 y 높이의 반너비를 구해요
function halfWidth(table, y) {
  const i = table.findIndex(([ty]) => y <= ty);
  if (i === 0) return table[0][1];
  if (i < 0) return table.at(-1)[1];
  const [y0, w0] = table[i - 1], [y1, w1] = table[i];
  return w0 + (w1 - w0) * (y - y0) / (y1 - y0);
}

function cafeStudy(drink, minutes) {
  show(`<p class="sub">가페 · ${drink.name}</p><div class="time" id="time"></div>
    <div class="bubble" id="bubble" aria-live="polite"></div>
    ${table(glassSvg(drink))}${controls()}`);
  const liquid = $('#liquid'), surface = $('#surface'), cup = CUPS[drink.cup];
  // 수면은 잔 입구와 같은 비율의 타원. 가장 낮을 때도 바닥 밖으로 안 나가게 올려요
  const flat = cup.rim * (drink.glass || 1);
  const low = cup.bottom - halfWidth(cup.width, cup.bottom) * flat;
  const setLevel = left => {
    const y = drink.top + (low - drink.top) * (1 - left);
    liquid.setAttribute('y', left >= 1 ? 0 : left > 0 ? y : cup.h);
    const [, fill, edge] = drink.colors.findLast(([from]) => y >= from);
    surface.setAttribute('cy', y);
    const rx = halfWidth(cup.width, y);
    surface.setAttribute('rx', rx);
    surface.setAttribute('ry', rx * flat);
    surface.setAttribute('fill', fill);
    surface.setAttribute('stroke', edge);
    surface.style.display = left > 0 && y > (drink.surfaceFrom || cup.surfaceFrom) ? '' : 'none';
  };
  startTimer(minutes, {
    // unlimited 는 60분마다 한 잔을 비우고 리필
    tick: elapsed => setLevel(minutes ? 1 - elapsed / (minutes * 60) : 1 - (elapsed % 3600) / 3600),
    done: () => { setLevel(0); $('#bubble').textContent = '다 마셨다!'; },
  });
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
    return { y, html: `<image class="piece" data-k="${k}" href="art/hot-${g.id}.png" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"/>` };
  }).sort((a, b) => a.y - b.y).map(p => p.html).join('');
  const full = extra => `<image href="art/bowl-full.png" width="1627" height="1315" ${extra}/>`;
  return `<svg class="bowl" viewBox="0 0 1627 1315" role="img" aria-label="마라탕 그릇">
    <clipPath id="soup"><ellipse id="broth" cx="813" cy="586" rx="668" ry="398"/></clipPath>
    <image href="art/bowl-empty.png" width="1627" height="1315"/>
    <g id="liquid">${full('clip-path="url(#soup)"')}</g>
    ${pieces}</svg>`;
}

function malaStudy(lines, minutes) {
  show(`<p class="sub">마랄탕 · ${minutes}분</p><div class="time" id="time"></div>
    <div class="bubble" id="bubble" aria-live="polite"></div>
    ${table(bowlSvg(lines))}${controls()}`);
  const pieces = $$('.piece').sort((a, b) => b.dataset.k - a.dataset.k); // 먹는 순서
  const broth = $('#broth');
  let eaten = 0;
  startTimer(minutes, {
    tick: elapsed => {
      const ratio = Math.min(1, elapsed / (minutes * 60));
      const n = Math.floor(ratio * pieces.length + 1e-9);
      for (; eaten < n; eaten++) pieces[eaten].classList.add('eaten');
      broth.setAttribute('cy', 586 + 190 * ratio);
      broth.setAttribute('rx', 668 - 400 * ratio);
      broth.setAttribute('ry', 398 - 280 * ratio);
    },
    done: () => { $('#liquid').style.display = 'none'; $('#bubble').textContent = '완탕!'; },
  });
}

// ── 타이머 ───────────────────────────────────────
const controls = () => '<div class="row"><button class="btn" id="pause">잠깐 멈춤</button><button class="btn dark" id="quit">그만하기</button></div>';

function startTimer(minutes, { tick, done }) {
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  const total = minutes * 60;
  let banked = 0, since = Date.now(), paused = false;
  const elapsed = () => banked + (paused ? 0 : (Date.now() - since) / 1000 * SPEED);
  const update = () => {
    const e = total ? Math.min(elapsed(), total) : elapsed();
    const s = total ? Math.ceil(total - e) : Math.floor(e);
    const text = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    $('#time').textContent = text;
    document.title = `${text} · 가랄 라운지`;
    tick(e);
    if (total && e >= total) {
      clearInterval(timer); timer = null;
      ask.close();
      $('#pause').hidden = true;
      $('#quit').textContent = '라운지로';
      pose('done'); done(); chime();
    }
  };
  $('#pause').onclick = () => {
    if (paused) since = Date.now(); else banked = elapsed();
    paused = !paused;
    $('#pause').textContent = paused ? '이어서 하기' : '잠깐 멈춤';
    pose(paused ? 'pause' : 'study');
  };
  $('#quit').onclick = leave;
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
ask.onclose = () => { if (ask.returnValue === 'quit') home(); };

function leave() {
  if (!timer) return home();
  ask.returnValue = '';
  ask.showModal();
}

homeBtn.onclick = leave;
addEventListener('beforeunload', e => { if (timer) e.preventDefault(); });
home();
