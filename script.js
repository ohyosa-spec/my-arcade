// index.html 전용 스크립트: 방명록 + 메뉴 강조
// ── 방명록: 브라우저 저장소(localStorage)에 저장 ──────
const STORE_KEY = 'portfolio-guestbook';
const form = document.getElementById('gbForm');
const nameIn = document.getElementById('gbName');
const textIn = document.getElementById('gbText');
const list = document.getElementById('gbList');
const FACE_COLORS = ['#B9774B', '#7A9A5B', '#5B7FA6', '#A65B7F', '#C49A3A', '#6B6BA6'];

function load() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; }
  catch { return []; }
}
function save(entries) { localStorage.setItem(STORE_KEY, JSON.stringify(entries)); }

function colorFor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return FACE_COLORS[h % FACE_COLORS.length];
}
function formatDate(ts) {
  return new Date(ts).toLocaleString('ko-KR', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function render() {
  const entries = load();
  document.getElementById('gbCount').textContent = `${entries.length}개의 이야기`;
  list.replaceChildren();
  if (!entries.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = '아직 남겨진 글이 없어요. 첫 번째 방문 소감을 남겨 주세요! 🌱';
    list.append(li);
    return;
  }
  for (const e of entries) {                      // 최신 글이 위로 (저장 순서가 최신순)
    const li = document.createElement('li');
    li.className = 'entry';
    const head = document.createElement('div');
    head.className = 'entry-head';
    const face = document.createElement('span');
    face.className = 'entry-face';
    face.style.background = colorFor(e.name);
    face.textContent = [...e.name][0];
    face.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.className = 'entry-name';
    name.textContent = e.name;
    const date = document.createElement('span');
    date.className = 'entry-date';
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
    head.append(face, name, date, del);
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
  if (!name) { nameIn.focus(); nameIn.placeholder = '닉네임을 입력해 주세요'; return; }
  if (!text) { textIn.focus(); textIn.placeholder = '소감을 한 줄이라도 남겨 주세요'; return; }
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
}
nameIn.addEventListener('input', updateCounts);
textIn.addEventListener('input', updateCounts);

// ── 공통 메뉴: 지금 보고 있는 구역을 강조 ─────────────
const links = [...document.querySelectorAll('.menu a')];
const spy = new IntersectionObserver(items => {
  for (const it of items) {
    if (!it.isIntersecting) continue;
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + it.target.id));
  }
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach(s => spy.observe(s));

render();
