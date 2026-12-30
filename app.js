// ── 음료 추가하는 곳 ──────────────────────────────
// full / empty: 같은 위치에 겹쳐지는 가득 찬 잔과 빈 잔 그림
// w, h: 그림 크기, top / bottom: 음료의 맨 위와 바닥 높이
const DRINKS = [
  { id: 'ashotchu', name: '아샷추', full: 'art/glass-full.png', empty: 'art/glass-empty.png',
    w: 784, h: 1455, top: 0, bottom: 1330 },
];

// ── 재료: 선반 한 줄에 6개씩 ─────────────────────
const INGREDIENTS = [
  ['sukju', '숙주'], ['albaechu', '알배추'], ['cheonggyeong', '청경채'],
  ['paengi', '팽이버섯'], ['baekmogi', '백목이버섯'], ['fuzhu', '푸주'],
  ['dubupi', '두부피'], ['geondubu', '건두부'], ['dongdubu', '동두부'],
  ['dangmyeon', '넓적당면'], ['corn', '옥수수면'], ['sausage', '비엔나소세지'],
  ['ham', '햄'], ['cheese', '치즈떡'], ['bunmoja', '분모자'],
  ['eomuk', '어묵'], ['beef', '소고기'], ['shrimp', '새우완자'],
].map(([id, name]) => ({ id, name }));

const SIZES = [['tall', 25], ['grande', 45], ['venti', 60], ['unlimited', 0]];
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
  show(`<div class="panel"><h2>Menu</h2>
    <div class="row">${DRINKS.map(d => `<button class="card" data-id="${d.id}"><img src="${d.full}" alt="">${d.name}</button>`).join('')}</div></div>`);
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

function glassSvg(d) {
  const img = (src, extra = '') => `<image href="${src}" width="${d.w}" height="${d.h}" ${extra}/>`;
  return `<svg class="glass" viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="${d.name}">
    <clipPath id="level"><rect id="liquid" width="${d.w}" height="${d.h}"/></clipPath>
    ${img(d.empty)}${img(d.full, 'clip-path="url(#level)"')}
    <ellipse id="surface" cx="${d.w / 2}" ry="34" fill="#e8b468" stroke="#8a4a14" stroke-width="10"/></svg>`;
}

function cafeStudy(drink, minutes) {
  show(`<p class="sub">가페 · ${drink.name}</p><div class="time" id="time"></div>
    <div class="bubble" id="bubble" aria-live="polite"></div>
    <div class="scene">${glassSvg(drink)}</div>${controls()}`);
  const liquid = $('#liquid'), surface = $('#surface');
  const setLevel = left => {
    const y = drink.top + (drink.bottom - drink.top) * (1 - left);
    liquid.setAttribute('y', left > 0 ? y : drink.h);
    // 잔이 아래로 갈수록 좁아지는 만큼 수면도 좁게
    surface.setAttribute('cy', y);
    surface.setAttribute('rx', drink.w * (.45 - .13 * y / drink.h));
    surface.style.display = left > 0 && y > 320 ? '' : 'none';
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
    <div class="scene">${bowlSvg(lines)}</div>${controls()}`);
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
      done(); chime();
    }
  };
  $('#pause').onclick = () => {
    if (paused) since = Date.now(); else banked = elapsed();
    paused = !paused;
    $('#pause').textContent = paused ? '이어서 하기' : '잠깐 멈춤';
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
