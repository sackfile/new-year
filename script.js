/* ============================================================
 * 跨年狂欢夜 —— 交互脚本
 * 全部数据保存在 localStorage，无需后端
 * ============================================================ */

/* ---------- 工具 ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/* ---------- 烟花背景 ---------- */
const canvas = $('#fireworks');
const ctx = canvas.getContext('2d');
let particles = [];
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function launchFirework(x, y) {
  const colors = ['#ffd166', '#ff6b9d', '#8b5cf6', '#34d399', '#60a5fa', '#ff9f43'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const count = 60;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = 2 + Math.random() * 3;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      color
    });
  }
}
function tickFireworks() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles = particles.filter((p) => p.alpha > 0.02);
  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.045;
    p.vx *= 0.99;
    p.vy *= 0.99;
    p.alpha -= 0.012;
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  requestAnimationFrame(tickFireworks);
}
tickFireworks();

function autoFirework() {
  launchFirework(
    Math.random() * canvas.width * 0.8 + canvas.width * 0.1,
    Math.random() * canvas.height * 0.4 + canvas.height * 0.1
  );
}
$('#btn-fire').addEventListener('click', () => {
  for (let i = 0; i < 3; i++) setTimeout(autoFirework, i * 250);
});

/* ---------- 跨年倒计时 ---------- */
// 目标：下一个 1 月 1 日 00:00（自动按当前年份推算）
function getTarget() {
  const now = new Date();
  return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
}
const cdEls = {
  days: $('#cd-days'), hours: $('#cd-hours'),
  mins: $('#cd-mins'), secs: $('#cd-secs')
};
let celebrated = false;
function pad(n) { return String(n).padStart(2, '0'); }

function updateCountdown() {
  const diff = getTarget() - new Date();
  if (diff <= 0) {
    cdEls.days.textContent = '00';
    cdEls.hours.textContent = '00';
    cdEls.mins.textContent = '00';
    cdEls.secs.textContent = '00';
    if (!celebrated) {
      celebrated = true;
      for (let i = 0; i < 8; i++) setTimeout(autoFirework, i * 300);
    }
    return;
  }
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  cdEls.days.textContent = pad(d);
  cdEls.hours.textContent = pad(h);
  cdEls.mins.textContent = pad(m);
  cdEls.secs.textContent = pad(s);
}
updateCountdown();
setInterval(updateCountdown, 1000);

/* ---------- 抽奖 ---------- */
const DEFAULT_PRIZES = [
  { name: '奶茶一杯', count: 3 },
  { name: '零食大礼包', count: 2 },
  { name: '新年红包 8.8 元', count: 5 },
  { name: '谢谢参与', count: 10 }
];
let prizes = load('ny_prizes', DEFAULT_PRIZES);
let history = load('ny_history', []);

const prizeListEl = $('#prize-list');
const screenEl = $('#lottery-screen');
const historyEl = $('#draw-history');

function renderPrizes() {
  prizeListEl.innerHTML = '';
  if (prizes.length === 0) {
    prizeListEl.innerHTML = '<li class="empty-tip">还没有奖品，先在上面添加吧～</li>';
    return;
  }
  prizes.forEach((p, i) => {
    const li = document.createElement('li');
    li.innerHTML =
      `<span>${escapeHtml(p.name)} <span class="count">× ${p.count}</span></span>` +
      `<button class="del" data-i="${i}">删除</button>`;
    prizeListEl.appendChild(li);
  });
}
prizeListEl.addEventListener('click', (e) => {
  if (e.target.classList.contains('del')) {
    const i = Number(e.target.dataset.i);
    prizes.splice(i, 1);
    save('ny_prizes', prizes);
    renderPrizes();
  }
});

$('#btn-add-prize').addEventListener('click', () => {
  const nameInput = $('#prize-name');
  const countInput = $('#prize-count');
  const name = nameInput.value.trim();
  const count = Math.max(1, Math.min(999, parseInt(countInput.value, 10) || 1));
  if (!name) { alert('请输入奖品名称'); return; }
  const exist = prizes.find((p) => p.name === name);
  if (exist) {
    exist.count += count;
  } else {
    prizes.push({ name, count });
  }
  save('ny_prizes', prizes);
  renderPrizes();
  nameInput.value = '';
  countInput.value = '1';
});

$('#btn-reset-prizes').addEventListener('click', () => {
  if (!confirm('确定恢复默认奖品吗？当前自定义奖品会被替换。')) return;
  prizes = JSON.parse(JSON.stringify(DEFAULT_PRIZES));
  save('ny_prizes', prizes);
  renderPrizes();
});

function renderHistory() {
  historyEl.innerHTML = '';
  if (history.length === 0) {
    historyEl.innerHTML = '<li class="empty-tip">还没有中奖记录</li>';
    return;
  }
  history.slice(0, 30).forEach((h) => {
    const li = document.createElement('li');
    li.textContent = `${h.time} 抽中：${h.name}`;
    historyEl.appendChild(li);
  });
}

let rolling = false;
$('#btn-draw').addEventListener('click', () => {
  if (rolling) return;
  const available = prizes.filter((p) => p.count > 0);
  if (available.length === 0) {
    screenEl.textContent = '奖品已抽完啦 🎉';
    return;
  }
  rolling = true;
  screenEl.classList.add('rolling');
  const btn = $('#btn-draw');
  btn.disabled = true;

  let ticks = 0;
  const timer = setInterval(() => {
    const r = available[Math.floor(Math.random() * available.length)];
    screenEl.textContent = r.name;
    ticks++;
    if (ticks > 18) {
      clearInterval(timer);
      // 按剩余数量加权抽取
      const total = available.reduce((sum, p) => sum + p.count, 0);
      let rand = Math.random() * total;
      let chosen = available[0];
      for (const p of available) {
        rand -= p.count;
        if (rand <= 0) { chosen = p; break; }
      }
      const target = prizes.find((p) => p.name === chosen.name);
      target.count -= 1;
      save('ny_prizes', prizes);
      renderPrizes();

      const now = new Date();
      const time = `${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      history.unshift({ name: chosen.name, time });
      save('ny_history', history);
      renderHistory();

      screenEl.textContent = `🎉 ${chosen.name}`;
      screenEl.classList.remove('rolling');
      rolling = false;
      btn.disabled = false;
      for (let i = 0; i < 3; i++) setTimeout(autoFirework, i * 200);
    }
  }, 80);
});

renderPrizes();
renderHistory();

/* ---------- 游戏 Tab 切换 ---------- */
$$('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    $$('.tab').forEach((t) => t.classList.remove('active'));
    $$('.game-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    $('#game-' + tab.dataset.game).classList.add('active');
  });
});

/* ---------- 游戏 1：抢红包 ---------- */
const tapArea = $('#tap-area');
const tapScoreEl = $('#tap-score');
const tapTimeEl = $('#tap-time');
let tapScore = 0, tapLeft = 15, tapTimer = null, spawnTimer = null, tapRunning = false;

function clearPackets() {
  tapArea.querySelectorAll('.red-packet').forEach((el) => el.remove());
}
function spawnPacket() {
  if (!tapRunning) return;
  const packet = document.createElement('div');
  packet.className = 'red-packet';
  packet.textContent = '🧧';
  const areaW = tapArea.clientWidth - 64;
  const areaH = tapArea.clientHeight - 80;
  packet.style.left = Math.max(0, Math.random() * areaW) + 'px';
  packet.style.top = Math.max(0, Math.random() * areaH) + 'px';
  packet.addEventListener('click', (e) => {
    e.stopPropagation();
    tapScore++;
    tapScoreEl.textContent = tapScore;
    packet.remove();
  });
  tapArea.appendChild(packet);
  setTimeout(() => packet.remove(), 1200);
}
$('#tap-start').addEventListener('click', () => {
  tapRunning = true;
  tapScore = 0;
  tapLeft = 15;
  tapScoreEl.textContent = '0';
  tapTimeEl.textContent = '15';
  $('#tap-start').style.display = 'none';
  const tip = tapArea.querySelector('.game-tip');
  if (tip) tip.style.display = 'none';
  clearPackets();

  tapTimer = setInterval(() => {
    tapLeft--;
    tapTimeEl.textContent = tapLeft;
    if (tapLeft <= 0) endTap();
  }, 1000);
  spawnTimer = setInterval(spawnPacket, 550);
});
function endTap() {
  tapRunning = false;
  clearInterval(tapTimer);
  clearInterval(spawnTimer);
  clearPackets();
  const btn = $('#tap-start');
  btn.style.display = '';
  btn.textContent = '再来一局';
  const tip = tapArea.querySelector('.game-tip');
  if (tip) {
    tip.style.display = '';
    tip.textContent = `时间到！你抢到了 ${tapScore} 个红包 🧧`;
  }
}

/* ---------- 游戏 2：猜数字 ---------- */
let guessTarget = 0, guessTimes = 0;
const guessMsg = $('#guess-msg');
function newGuess() {
  guessTarget = Math.floor(Math.random() * 100) + 1;
  guessTimes = 0;
  $('#guess-times').textContent = '0';
  guessMsg.textContent = '我已经想好了一个数字，来猜猜吧。';
  $('#guess-input').value = '';
}
$('#guess-submit').addEventListener('click', () => {
  const v = parseInt($('#guess-input').value, 10);
  if (isNaN(v) || v < 1 || v > 100) {
    guessMsg.textContent = '请输入 1~100 之间的整数哦。';
    return;
  }
  guessTimes++;
  $('#guess-times').textContent = guessTimes;
  if (v === guessTarget) {
    guessMsg.textContent = `🎉 猜对啦！答案就是 ${guessTarget}，用了 ${guessTimes} 次。`;
  } else if (v < guessTarget) {
    guessMsg.textContent = `太小啦，再大一点！（第 ${guessTimes} 次）`;
  } else {
    guessMsg.textContent = `太大啦，再小一点！（第 ${guessTimes} 次）`;
  }
});
$('#guess-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('#guess-submit').click();
});
$('#guess-restart').addEventListener('click', newGuess);
newGuess();

/* ---------- 游戏 3：反应力 ---------- */
const reactionBox = $('#reaction-box');
const reactionText = $('#reaction-text');
const reactionSub = $('#reaction-sub');
let reactionState = 'idle'; // idle | waiting | go
let reactionStart = 0, reactionTimeout = null;

reactionBox.addEventListener('click', () => {
  if (reactionState === 'idle' || reactionState === 'done') {
    // 开始等待
    reactionState = 'waiting';
    reactionBox.className = 'game-area reaction-area ready';
    reactionText.textContent = '等待变绿……';
    reactionSub.textContent = '别提前点！';
    reactionTimeout = setTimeout(() => {
      reactionState = 'go';
      reactionBox.className = 'game-area reaction-area go';
      reactionText.textContent = '点！';
      reactionSub.textContent = '快点击！';
      reactionStart = performance.now();
    }, 1500 + Math.random() * 2500);
  } else if (reactionState === 'waiting') {
    clearTimeout(reactionTimeout);
    reactionState = 'done';
    reactionBox.className = 'game-area reaction-area';
    reactionText.textContent = '太早啦！';
    reactionSub.textContent = '等变绿再点，点击重新开始';
  } else if (reactionState === 'go') {
    const ms = Math.round(performance.now() - reactionStart);
    reactionState = 'done';
    reactionBox.className = 'game-area reaction-area';
    reactionText.textContent = `${ms} ms`;
    let comment = '不错！';
    if (ms < 200) comment = '神速！🏆';
    else if (ms < 300) comment = '很快！';
    else if (ms < 450) comment = '还可以～';
    reactionSub.textContent = comment + '（点击再来）';
  }
});

/* ---------- 留言墙 ---------- */
let messages = load('ny_messages', [
  { name: '匿名', content: '愿新的一年，平安喜乐，万事胜意！', time: '' }
]);
const wallEl = $('#msg-wall');

function renderMessages() {
  wallEl.innerHTML = '';
  if (messages.length === 0) {
    wallEl.innerHTML = '<div class="empty-tip">还没有留言，来写下第一条吧～</div>';
    return;
  }
  messages.forEach((m, i) => {
    const card = document.createElement('div');
    card.className = 'msg-card';
    card.innerHTML =
      `<button class="m-del" data-i="${i}" title="删除">×</button>` +
      `<div class="m-name">${escapeHtml(m.name || '匿名')}</div>` +
      `<div class="m-content">${escapeHtml(m.content)}</div>` +
      (m.time ? `<div class="m-time">${escapeHtml(m.time)}</div>` : '');
    wallEl.appendChild(card);
  });
}
wallEl.addEventListener('click', (e) => {
  if (e.target.classList.contains('m-del')) {
    const i = Number(e.target.dataset.i);
    if (confirm('确定删除这条留言吗？')) {
      messages.splice(i, 1);
      save('ny_messages', messages);
      renderMessages();
    }
  }
});
$('#btn-send-msg').addEventListener('click', () => {
  const name = $('#msg-name').value.trim() || '匿名';
  const content = $('#msg-content').value.trim();
  if (!content) { alert('留言内容不能为空哦'); return; }
  const now = new Date();
  const time = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  messages.unshift({ name, content, time });
  save('ny_messages', messages);
  renderMessages();
  $('#msg-name').value = '';
  $('#msg-content').value = '';
});
renderMessages();
