// index.html 전용 스크립트: 시계 · 휴대폰 메뉴 · 작품 필터 · 네온 폭죽 · 방명록 · 메뉴 강조
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 1. 상단 네온 시계 ──────────────────────────────
const clockEl = document.getElementById('clock');
const pad = n => String(n).padStart(2, '0');
function tickClock() {
  const d = new Date();
  clockEl.textContent = `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
tickClock();
setInterval(tickClock, 1000);

// ── 2. 휴대폰 메뉴 열고 닫기 ───────────────────────
const menuBtn = document.getElementById('menuBtn');
const drawer = document.getElementById('drawer');
function setDrawer(open) {
  drawer.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
}
menuBtn.addEventListener('click', () => setDrawer(drawer.hidden));
drawer.addEventListener('click', e => { if (e.target.closest('a')) setDrawer(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !drawer.hidden) { setDrawer(false); menuBtn.focus(); }
});

// ── 3. 작품 종류별 필터 ────────────────────────────
const cards = [...document.querySelectorAll('.card[data-category]')];
const chips = [...document.querySelectorAll('.chip[data-filter]')];
// 개수는 카드에서 직접 세어 표시 (카드를 더하거나 빼도 숫자가 맞게)
document.querySelectorAll('[data-count]').forEach(el => {
  const kind = el.dataset.count;
  el.textContent = kind === 'all' ? cards.length : cards.filter(c => c.dataset.category === kind).length;
});
document.getElementById('workCount').textContent = cards.length;
chips.forEach(chip => chip.addEventListener('click', () => {
  const kind = chip.dataset.filter;
  chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
  cards.forEach(card => { card.hidden = !(kind === 'all' || card.dataset.category === kind); });
}));

// ── 4. 네온 폭죽 (터지는 동안에만 그림) ─────────────
const canvas = document.getElementById('fireworks');
const ctx = canvas.getContext('2d');
const NEON = ['#00E5FF', '#FF2BD6', '#B8FF3C', '#9CF0FF', '#FFADE2'];
let particles = [];
let running = false;

function fitCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
addEventListener('resize', fitCanvas);

function burst(x, y) {
  const color = NEON[Math.floor(Math.random() * NEON.length)];
  for (let i = 0; i < 36; i++) {
    const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.15;
    const speed = 2 + Math.random() * 4.5;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                     alpha: 1, color, size: 2 + Math.random() * 2 });
  }
  if (!running) { running = true; requestAnimationFrame(draw); }
}

function draw() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.alpha -= 0.018;
    if (p.alpha <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (particles.length) requestAnimationFrame(draw);
  else running = false;                 // 다 사라지면 멈춰서 배터리를 아낌
}

document.getElementById('fireBtn').addEventListener('click', () => {
  const shots = reduceMotion ? 1 : 5;   // 움직임 줄이기 설정이면 한 발만
  for (let i = 0; i < shots; i++) {
    setTimeout(() => burst(innerWidth * (0.2 + Math.random() * 0.6),
                           innerHeight * (0.18 + Math.random() * 0.42)), i * 180);
  }
});

// ── 5. 방명록: 브라우저 저장소(localStorage)에 저장 ──
// 저장 이름과 형식은 예전 페이지와 같아서, 전에 남긴 글도 그대로 보임
const STORE_KEY = 'portfolio-guestbook';
const form = document.getElementById('gbForm');
const nameIn = document.getElementById('gbName');
const textIn = document.getElementById('gbText');
const errorEl = document.getElementById('gbError');
const list = document.getElementById('gbList');
const NAME_COLORS = ['#00E5FF', '#FF2BD6', '#B8FF3C'];

function load() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; }
  catch { return []; }
}
function save(entries) { localStorage.setItem(STORE_KEY, JSON.stringify(entries)); }

function colorFor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return NAME_COLORS[h % NAME_COLORS.length];
}
function formatDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function render() {
  const entries = load();
  document.getElementById('gbCount').textContent = `${entries.length}개`;
  list.replaceChildren();
  if (!entries.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = '아직 남겨진 글이 없어요. 첫 번째 방문 소감을 남겨 주세요!';
    list.append(li);
    return;
  }
  for (const e of entries) {                      // 최신 글이 위로
    const li = document.createElement('li');
    li.className = 'entry';
    const head = document.createElement('div');
    head.className = 'entry-head';
    const name = document.createElement('strong');
    name.className = 'entry-name';
    name.style.color = colorFor(e.name);
    name.textContent = e.name;
    const date = document.createElement('time');
    date.className = 'entry-date';
    date.dateTime = new Date(e.at).toISOString();
    date.textContent = formatDate(e.at);
    const del = document.createElement('button');
    del.className = 'entry-del';
    del.type = 'button';
    del.textContent = '삭제';
    del.setAttribute('aria-label', `${e.name}님의 글 삭제`);
    del.addEventListener('click', () => {
      if (!confirm('이 글을 삭제할까요?')) return;
      save(load().filter(x => x.id !== e.id));
      render();
    });
    head.append(name, date, del);
    const text = document.createElement('p');
    text.className = 'entry-text';
    text.textContent = e.text;                    // textContent라서 HTML이 들어와도 안전
    li.append(head, text);
    list.append(li);
  }
}

form.addEventListener('submit', ev => {
  ev.preventDefault();
  const name = nameIn.value.trim(), text = textIn.value.trim();
  if (!name) { errorEl.textContent = '닉네임을 입력해 주세요.'; nameIn.focus(); return; }
  if (!text) { errorEl.textContent = '소감을 한 줄이라도 남겨 주세요.'; textIn.focus(); return; }
  errorEl.textContent = '';
  const entries = load();
  entries.unshift({ id: Date.now() + Math.random().toString(36).slice(2), name, text, at: Date.now() });
  save(entries);
  textIn.value = '';
  updateCounts();
  render();
});

function updateCounts() {
  document.getElementById('nameCount').textContent = [...nameIn.value].length;
  document.getElementById('textCount').textContent = [...textIn.value].length;
  if (errorEl.textContent && (nameIn.value.trim() || textIn.value.trim())) errorEl.textContent = '';
}
nameIn.addEventListener('input', updateCounts);
textIn.addEventListener('input', updateCounts);

// ── 6. 메뉴: 지금 보고 있는 구역을 강조 ─────────────
const navLinks = [...document.querySelectorAll('.menu a, .drawer a')];
const spy = new IntersectionObserver(items => {
  for (const it of items) {
    if (!it.isIntersecting) continue;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + it.target.id));
  }
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach(s => spy.observe(s));

render();
