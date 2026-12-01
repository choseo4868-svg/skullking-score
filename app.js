import { ROUNDS, BONUS, BONUS_LABEL, roundScore, totals, ranks } from './score.js';

const GAME_KEY = 'sk-game';
const NAMES_KEY = 'sk-names';
const app = document.getElementById('app');
const sheet = document.getElementById('sheet');

let game = load(GAME_KEY);
let setup = null;   // 세팅 화면 입력값 { version, names }
let draft = null;   // 입력창에서 고치는 중인 값 { p, entry }
let saveFailed = false;

function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); saveFailed = false; }
  catch { saveFailed = true; }  // 사생활 보호 모드 등: 게임은 계속하되 화면에 알림
}
const save = () => store(GAME_KEY, game);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const signed = n => (n > 0 ? `+${n}` : `${n}`);
const range = n => Array.from({ length: n }, (_, i) => i);
const SKULL = `<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M32 6C18 6 9 15 9 28c0 8 4 14 10 17v7c0 2 2 4 4 4h18c2 0 4-2 4-4v-7c6-3 10-9 10-17C55 15 46 6 32 6zm-9 30a6 6 0 1 1 0-12 6 6 0 0 1 0 12zm18 0a6 6 0 1 1 0-12 6 6 0 0 1 0 12zm-9 7-3-6h6z"/></svg>`;
const TITLE = `<h1>${SKULL}스컬킹 점수판</h1>`;

// ---------- 화면 ----------

function render() {
  if (!game) return renderSetup();
  if (game.finished) return renderResult();
  if (game.view === 'play') return renderPlay();
  return renderResume();
}

function renderResume() {
  app.innerHTML = `
    ${TITLE}
    <div class="notice">
      진행 중인 게임이 있어요.<br>
      <b>라운드 ${game.current + 1} / ${ROUNDS}</b> · ${esc(game.players.join(', '))}
    </div>
    <button class="btn" data-act="resume">이어하기</button>
    <button class="btn ghost" data-act="newGame">새 게임</button>`;
}

function renderSetup() {
  setup ??= { version: game?.version ?? 'new', names: load(NAMES_KEY) ?? ['', '', ''] };
  const { version, names } = setup;
  app.innerHTML = `
    ${TITLE}
    <h2>룰 버전</h2>
    <div class="seg">
      <button data-act="version" data-v="old" aria-pressed="${version === 'old'}">구판 룰</button>
      <button data-act="version" data-v="new" aria-pressed="${version === 'new'}">신판 룰</button>
    </div>
    <div class="count">
      <h2>플레이어</h2>
      <div class="stepper">
        <button data-act="count" data-d="-1" aria-label="인원 줄이기" ${names.length <= 2 ? 'disabled' : ''}>−</button>
        <output>${names.length}명</output>
        <button data-act="count" data-d="1" aria-label="인원 늘리기" ${names.length >= 8 ? 'disabled' : ''}>+</button>
      </div>
    </div>
    <div class="names">
      ${names.map((n, i) => `<input data-i="${i}" value="${esc(n)}" placeholder="플레이어 ${i + 1}" aria-label="플레이어 ${i + 1} 이름" maxlength="12">`).join('')}
    </div>
    <button class="btn" data-act="start">게임 시작</button>`;
}

function renderPlay() {
  const r = game.current, round = r + 1, v = game.version;
  const tot = totals(game), rk = ranks(tot);
  const entries = game.rounds[r];
  const done = entries.every(e => e.bid != null && e.won != null);
  const wonSum = entries.reduce((s, e) => s + (e.won ?? 0), 0);
  // 신판은 크라켄으로 트릭이 사라질 수 있어 합계가 적을 수 있다
  const warn = v === 'old' ? done && wonSum !== round : wonSum > round;

  app.innerHTML = `
    ${saveFailed ? '<p class="warn">이 브라우저에 저장이 안 돼요. 창을 닫으면 기록이 사라집니다.</p>' : ''}
    <div class="top">
      <button class="icon" data-act="go" data-d="-1" aria-label="이전 라운드" ${r === 0 ? 'disabled' : ''}>◀</button>
      <span class="round">라운드 ${round} / ${ROUNDS}</span>
      <button class="icon" data-act="go" data-d="1" aria-label="다음 라운드 보기" ${r >= game.reached ? 'disabled' : ''}>▶</button>
    </div>
    <div class="coins" aria-hidden="true">${range(ROUNDS).map(i =>
      `<i class="${i === r ? 'now' : i <= game.reached ? 'done' : ''}"></i>`).join('')}</div>
    ${game.players.map((name, p) => {
      const e = entries[p], s = roundScore(e, round, v);
      return `<button class="row ${s == null ? 'todo' : ''}" data-act="edit" data-p="${p}">
        <span class="name">${esc(name)}</span>
        <span class="bw">예측 ${e.bid ?? '—'} · 획득 ${e.won ?? '—'}</span>
        <span class="rs ${s > 0 ? 'pos' : s < 0 ? 'neg' : ''}">${s == null ? '' : signed(s)}</span>
        <span class="tot ${tot[p] < 0 ? 'neg' : ''}">${tot[p]}</span>
        <span class="rk">${rk[p]}위</span>
      </button>`;
    }).join('')}
    ${warn ? `<p class="warn">획득 합계(${wonSum})가 이번 라운드 카드 수(${round})와 안 맞아요. 확인해 주세요.</p>` : ''}
    <button class="btn" data-act="next" ${done ? '' : 'disabled'}>${round < ROUNDS ? '다음 라운드' : '결과 보기'}</button>
    <button class="link" data-act="home">처음으로</button>`;
}

function renderResult() {
  const tot = totals(game), rk = ranks(tot);
  const order = range(game.players.length).sort((a, b) => tot[b] - tot[a]);
  app.innerHTML = `
    <h1>최종 결과</h1>
    <ol class="podium">
      ${order.map(p => `<li class="${rk[p] === 1 ? 'first' : ''}"><span>${rk[p] === 1 ? '👑 ' : ''}${rk[p]}위 ${esc(game.players[p])}</span><span>${tot[p]}</span></li>`).join('')}
    </ol>
    <h2>라운드별 점수</h2>
    <div class="scroll"><table>
      <thead><tr><th>라운드</th>${game.players.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead>
      <tbody>${game.rounds.map((entries, i) => `<tr><td>${i + 1}</td>${entries.map(e => {
        const s = roundScore(e, i + 1, game.version);
        return `<td class="${s < 0 ? 'neg' : ''}">${s ?? '—'}</td>`;
      }).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><td>합계</td>${tot.map(t => `<td>${t}</td>`).join('')}</tr></tfoot>
    </table></div>
    <button class="btn" data-act="rematch">같은 멤버로 새 게임</button>
    <button class="btn ghost" data-act="fix">점수 고치기</button>
    <button class="link" data-act="newGame">처음으로</button>`;
}

function renderSheet() {
  const { p, entry } = draft;
  const round = game.current + 1;
  const pick = (key, label) => `
    <h2>${label}</h2>
    <div class="chips">${range(round + 1).map(n =>
      `<button data-act="pick" data-k="${key}" data-v="${n}" aria-pressed="${entry[key] === n}">${n}</button>`).join('')}</div>`;
  const step = (act, key, label, value, unit) => `
    <div class="brow">
      <span>${label} <small>${unit}</small></span>
      <div class="stepper">
        <button data-act="${act}" data-k="${key}" data-d="-1" aria-label="${label} 줄이기">−</button>
        <output>${value}</output>
        <button data-act="${act}" data-k="${key}" data-d="1" aria-label="${label} 늘리기">+</button>
      </div>
    </div>`;
  const score = roundScore(entry, round, game.version);
  sheet.innerHTML = `
    <h3 id="sheet-title">${esc(game.players[p])} — 라운드 ${round}</h3>
    ${pick('bid', '예측')}
    ${pick('won', '획득')}
    <h2>보너스 <small>(예측을 맞혔을 때만)</small></h2>
    ${Object.entries(BONUS[game.version]).map(([k, pts]) =>
      step('bonus', k, BONUS_LABEL[k], entry.bonus[k] || 0, `+${pts}`)).join('')}
    ${step('adjust', '', '직접 조정', signed(entry.adjust || 0), '±10')}
    <h2>이번 라운드: ${score == null ? '—' : signed(score)}</h2>
    <div class="actions">
      <button class="btn ghost" data-act="cancel">취소</button>
      <button class="btn" data-act="confirm" ${score == null ? 'disabled' : ''}>확인</button>
    </div>`;
}

// ---------- 동작 ----------

function newGame(version, players) {
  game = {
    version, players, current: 0, reached: 0, finished: false, view: 'play',
    rounds: range(ROUNDS).map(() => players.map(() => ({}))),
  };
  save();
}

const actions = {
  resume() { game.view = 'play'; },
  home() { game.view = 'resume'; save(); },
  newGame() { game = null; setup = null; store(GAME_KEY, null); },
  version({ v }) { setup.version = v; },
  count({ d }) {
    if (+d > 0) setup.names.push('');
    else setup.names.pop();
  },
  start() {
    const names = setup.names.map((n, i) => n.trim() || `플레이어 ${i + 1}`);
    store(NAMES_KEY, setup.names.map(n => n.trim()));
    newGame(setup.version, names);
    setup = null;
  },
  go({ d }) { game.current += +d; save(); },
  next() {
    if (game.current < ROUNDS - 1) {
      game.current++;
      game.reached = Math.max(game.reached, game.current);
    } else game.finished = true;
    save();
  },
  rematch() { newGame(game.version, game.players); },
  fix() { game.finished = false; game.view = 'play'; save(); },
  edit({ p }) {
    const e = game.rounds[game.current][p];
    draft = { p: +p, entry: { bid: e.bid, won: e.won, bonus: { ...e.bonus }, adjust: e.adjust || 0 } };
    renderSheet();
    sheet.showModal();
    return 'keep';
  },
  pick({ k, v }) { draft.entry[k] = +v; return 'sheet'; },
  bonus({ k, d }) { draft.entry.bonus[k] = Math.max(0, (draft.entry.bonus[k] || 0) + +d); return 'sheet'; },
  adjust({ d }) { draft.entry.adjust += +d * 10; return 'sheet'; },
  cancel() { sheet.close(); return 'keep'; },
  confirm() {
    game.rounds[game.current][draft.p] = draft.entry;
    save();
    sheet.close();
  },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const result = actions[el.dataset.act](el.dataset);
  if (result === 'sheet') renderSheet();
  else if (result !== 'keep') render();
});

app.addEventListener('input', e => {
  if (e.target.dataset.i != null) setup.names[e.target.dataset.i] = e.target.value;
});

if (game && !game.finished) game.view = 'resume';
render();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
