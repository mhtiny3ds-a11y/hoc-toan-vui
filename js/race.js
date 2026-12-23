/* =====================================================================
   GAME ĐUA XE — phần thưởng sau mỗi bài học
   • Đường đua khép kín, uốn lượn mềm như viền một "green" sân golf
   • 3 xe: xe của con, xe Khủng long Su, xe Ong Bi
   • Giữ nút GA để xe chạy; mỗi sao vừa đạt được = 1 lượt TURBO
   • Về đích: cúp cho người thắng, pháo hoa, tiếng vỗ tay
   ===================================================================== */
const RACE_LAPS = 2;
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
}
let RACE = null;

function raceTrack(W, H) {
  // đường cong khép kín: bán kính thay đổi êm theo góc → hình "green" golf
  const N = 480, raw = [];
  for (let i = 0; i < N; i++) {
    const t = i / N * Math.PI * 2;
    const k = 1 + 0.13 * Math.sin(2 * t + 0.6) + 0.08 * Math.cos(3 * t - 0.4) + 0.05 * Math.sin(5 * t + 1.1);
    raw.push([Math.cos(t) * k, Math.sin(t) * k]);
  }
  // co giãn cho vừa khung, chừa lề cho mặt đường và xe
  const m = 36, xs = raw.map(q => q[0]), ys = raw.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pts = raw.map(([x, y]) => [m + (x - x0) / (x1 - x0) * (W - 2 * m), m + (y - y0) / (y1 - y0) * (H - 2 * m)]);
  const cx = W / 2, cy = H / 2;
  const cum = [0];
  for (let i = 1; i <= N; i++) { const a = pts[i - 1], b = pts[i % N]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { pts, cum, L: cum[N], N, cx, cy };
}
function raceTrees(T, W, H) {
  // rải cây ở bãi cỏ: ngoài đường đua và giữa sân, không đè lên mặt đường
  const out = [], near = (x, y, d) => T.pts.some(([px, py]) => Math.hypot(px - x, py - y) < d);
  let seed = 7; const rnd01 = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let k = 0; k < 400 && out.length < 16; k++) {
    const x = 10 + rnd01() * (W - 20), y = 10 + rnd01() * (H - 20), r = 6 + rnd01() * 6;
    if (!near(x, y, 34 + r) && Math.hypot(x - T.cx, y - T.cy) > 40 && !out.some(t => Math.hypot(t[0] - x, t[1] - y) < 26)) out.push([x, y, r]);
  }
  return out;
}
function trackAt(T, s) {
  s = ((s % T.L) + T.L) % T.L;
  let lo = 0, hi = T.N;
  while (lo < hi - 1) { const m = (lo + hi) >> 1; if (T.cum[m] <= s) lo = m; else hi = m; }
  const a = T.pts[lo], b = T.pts[(lo + 1) % T.N], f = (s - T.cum[lo]) / (T.cum[lo + 1] - T.cum[lo] || 1);
  const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return { x, y, ang, nx: -Math.sin(ang), ny: Math.cos(ang) };
}

function vRace() {
  const f = fam(), c = curChild(); const R = UI.result;
  const turbo = Math.max(1, (R && R.stars) || 1);
  const st = RACE && RACE.done ? RACE : null;
  if (st) {
    const names = st.order.map(i => st.cars[i]);
    const me = st.order.indexOf(0) + 1;
    const medal = ['🥇', '🥈', '🥉'];
    const win = names[0];
    return `<div class="race-done">
      <div class="cup" aria-hidden="true">🏆</div>
      <h1 class="h2 center">${win.me ? `${esc(c.name)} về nhất! Con nhận cúp vàng!` : `${esc(win.name)} về nhất và nhận cúp!`}</h1>
      <p class="center muted">${me === 1 ? 'Cả nhà vỗ tay chúc mừng con nào! 👏👏👏' : `Con về thứ ${me}. Học bài tiếp để đua lại và giành cúp nhé! 💪`}</p>
      <div class="podium">${[1, 0, 2].map(p => { const car = names[p]; return `<div class="pod p${p + 1}"><span class="pe">${car.emoji}</span><b>${esc(car.name)}</b><div class="pbar" style="--cc:${car.color}">${medal[p]}<span>${p + 1}</span></div></div>`; }).join('')}</div>
      ${remindBox()}
      <div class="stack"><button class="btn block" data-act="raceHome">Tiếp tục hành trình →</button></div>
      <p class="tiny muted center">Mỗi bài học xong, con được đua một lượt nữa 🏁</p>
    </div>`;
  }
  return `<div class="lhead"><button class="x" data-act="raceHome" aria-label="Thoát">✕</button><div class="grow"><b class="h3">🏁 Đua xe phần thưởng</b><div class="tiny muted">${RACE_LAPS} vòng · giữ nút GA để xe chạy</div></div><span class="statpill" id="race-hud">Vòng 1/${RACE_LAPS}</span></div>
    <div class="race-wrap"><canvas id="race-canvas" aria-label="Đường đua 3 xe: xe của con, xe Su và xe Bi"></canvas></div>
    <div class="race-ctl">
      <button class="btn round-lg" id="race-gas" aria-label="Giữ để chạy">⛽<span>GIỮ ĐỂ CHẠY</span></button>
      <button class="btn gold round-lg" id="race-turbo" aria-label="Turbo">🚀<span>TURBO ×<b id="race-tn">${turbo}</b></span></button>
    </div>
    <p class="tiny muted center">Mỗi sao con vừa đạt = 1 lượt Turbo. Máy tính: phím Space để chạy, phím T để Turbo.</p>`;
}

function raceMount() {
  const cv = document.getElementById('race-canvas');
  if (!cv) { if (RACE && RACE.done && !RACE.celebrated) raceCelebrate(); return; }
  if (RACE && RACE.canvas === cv) return;
  const c = curChild(), R = UI.result || {};
  const wrap = cv.parentElement, W = Math.min(wrap.clientWidth || 360, 460), H = Math.round(W * 1.08), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const T = raceTrack(W, H), vmax = T.L / 9.5; // ~9,5 giây một vòng khi chạy hết tốc lực
  RACE = {
    canvas: cv, ctx: cv.getContext('2d'), W, H, dpr, T, vmax, t0: performance.now(), last: performance.now(), countdown: 3.4,
    gas: false, turbo: Math.max(1, R.stars || 1), turboT: 0, done: false, celebrated: false, order: [],
    trees: raceTrees(T, W, H),
    cars: [
      { me: true, name: c ? c.name : 'Con', emoji: c && !['🦖', '🐝'].includes(c.avatar) ? c.avatar : '🏎️', color: '#FF5A5F', lane: 0, s: 0, v: 0, lap: 0, fin: 0 },
      { name: 'Su', emoji: '🦖', color: '#2FBF71', lane: -15, s: 0, v: 0, lap: 0, fin: 0, k: 0.86 + Math.random() * 0.06, ph: Math.random() * 6 },
      { name: 'Bi', emoji: '🐝', color: '#F5B700', lane: 15, s: 0, v: 0, lap: 0, fin: 0, k: 0.82 + Math.random() * 0.07, ph: Math.random() * 6 }
    ]
  };
  const gas = document.getElementById('race-gas'), tb = document.getElementById('race-turbo');
  const on = e => { e.preventDefault(); RACE.gas = true; gas.classList.add('on'); }, off = () => { if (RACE) RACE.gas = false; gas.classList.remove('on'); };
  gas.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => gas.addEventListener(ev, off));
  gas.addEventListener('contextmenu', e => e.preventDefault());
  tb.addEventListener('click', raceTurbo);
  raceBeep(0);
  requestAnimationFrame(raceLoop);
}
function raceTurbo() {
  if (!RACE || RACE.done || RACE.countdown > 0 || RACE.turbo <= 0 || RACE.turboT > 0) return;
  RACE.turbo--; RACE.turboT = 2.2; const n = document.getElementById('race-tn'); if (n) n.textContent = RACE.turbo;
  if (RACE.turbo <= 0) document.getElementById('race-turbo')?.setAttribute('disabled', '');
  raceBeep(2);
}
document.addEventListener('keydown', e => {
  if (!RACE || RACE.done || UI.view !== 'race') return;
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); RACE.gas = true; document.getElementById('race-gas')?.classList.add('on'); }
  if (e.key === 't' || e.key === 'T' || e.key === 'Enter') raceTurbo();
});
document.addEventListener('keyup', e => { if (RACE && (e.code === 'Space' || e.code === 'ArrowUp')) { RACE.gas = false; document.getElementById('race-gas')?.classList.remove('on'); } });

function raceBeep(kind) {
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = kind === 2 ? 'sawtooth' : 'square'; o.frequency.value = kind === 1 ? 880 : kind === 2 ? 220 : 440;
    if (kind === 2) o.frequency.exponentialRampToValueAtTime(880, t + .4);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.08, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === 1 ? .5 : .25));
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .55);
  } catch (e) { }
}

function raceLoop(now) {
  const S = RACE; if (!S || S.done || UI.view !== 'race' || !document.body.contains(S.canvas)) return;
  const dt = Math.min(0.05, (now - S.last) / 1000); S.last = now;
  if (S.countdown > 0) {
    const before = Math.ceil(S.countdown - 0.4); S.countdown -= dt; const after = Math.ceil(S.countdown - 0.4);
    if (after !== before && after >= 0) raceBeep(after === 0 ? 1 : 0);
  } else {
    const me = S.cars[0], lead = Math.max(...S.cars.map(c => c.lap * S.T.L + c.s));
    S.cars.forEach((c, i) => {
      if (c.fin) { c.v *= 0.96; c.s += c.v * dt; return; }
      let target;
      if (c.me) { S.turboT = Math.max(0, S.turboT - dt); target = S.gas ? S.vmax * (S.turboT > 0 ? 1.5 : 1) : 0; c.v += (target - c.v) * Math.min(1, dt * (S.gas ? 1.6 : 1.1)); }
      else {
        const gap = (me.lap * S.T.L + me.s) - (c.lap * S.T.L + c.s);
        const band = gap > S.T.L * 0.25 ? 1.08 : gap < -S.T.L * 0.25 ? 0.9 : 1; // giữ cuộc đua sát nút
        target = S.vmax * c.k * band * (1 + 0.05 * Math.sin(now / 900 + c.ph));
        c.v += (target - c.v) * Math.min(1, dt * 1.2);
      }
      const prev = c.s; c.s += c.v * dt;
      if (c.s >= S.T.L) { c.s -= S.T.L; c.lap++; if (c.lap >= RACE_LAPS) { c.fin = now; S.order.push(i); if (c.me || (S.order.length === 2 && !S.cars[0].fin)) setTimeout(raceFinish, c.me ? 900 : 1500); } }
    });
    const hud = document.getElementById('race-hud'); if (hud) hud.textContent = me.fin ? 'Về đích!' : `Vòng ${Math.min(RACE_LAPS, me.lap + 1)}/${RACE_LAPS}`;
  }
  raceDraw(S, now);
  requestAnimationFrame(raceLoop);
}
function raceFinish() {
  const S = RACE; if (!S || S.done) return;
  // xếp hạng những xe chưa về theo quãng đường đã chạy
  const rest = [0, 1, 2].filter(i => !S.order.includes(i)).sort((a, b) => (S.cars[b].lap * S.T.L + S.cars[b].s) - (S.cars[a].lap * S.T.L + S.cars[a].s));
  S.order = S.order.concat(rest); S.done = true;
  render(); window.scrollTo(0, 0);
}

function raceDraw(S, now) {
  const { ctx, W, H, T, dpr } = S;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // cỏ có sọc như sân golf
  ctx.fillStyle = '#7CC36A'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#86CC73'; for (let y = 0; y < H; y += 28) ctx.fillRect(0, y, W, 14);
  const path = () => { ctx.beginPath(); T.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
  // phần "green" bên trong
  path(); ctx.fillStyle = '#A8E08F'; ctx.fill();
  // lá cờ golf ở giữa
  ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(T.cx, T.cy + 12); ctx.lineTo(T.cx, T.cy - 22); ctx.stroke();
  ctx.fillStyle = '#FF5A5F'; ctx.beginPath(); ctx.moveTo(T.cx, T.cy - 22); ctx.lineTo(T.cx + 16, T.cy - 16); ctx.lineTo(T.cx, T.cy - 10); ctx.fill();
  ctx.fillStyle = '#3E7D33'; ctx.beginPath(); ctx.ellipse(T.cx, T.cy + 13, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  // cây
  S.trees.forEach(([x, y, r]) => { ctx.fillStyle = '#3F9B4B'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#58B865'; ctx.beginPath(); ctx.arc(x - r * .3, y - r * .3, r * .55, 0, 7); ctx.fill(); });
  // mặt đường
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  path(); ctx.strokeStyle = '#F4F4F4'; ctx.lineWidth = 56; ctx.stroke();
  path(); ctx.strokeStyle = '#E0503C'; ctx.setLineDash([12, 12]); ctx.lineWidth = 56; ctx.stroke(); ctx.setLineDash([]);
  path(); ctx.strokeStyle = '#5E6472'; ctx.lineWidth = 48; ctx.stroke();
  path(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([10, 12]); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  // vạch xuất phát / về đích ô caro
  const s0 = trackAt(T, 0);
  for (let k = -6; k < 6; k++) for (let r = 0; r < 2; r++) {
    ctx.fillStyle = (k + r) % 2 ? '#fff' : '#222';
    const px = s0.x + s0.nx * (k * 4.2 + 2.1) + Math.cos(s0.ang) * (r * 4.2 - 4.2), py = s0.y + s0.ny * (k * 4.2 + 2.1) + Math.sin(s0.ang) * (r * 4.2 - 4.2);
    ctx.save(); ctx.translate(px, py); ctx.rotate(s0.ang); ctx.fillRect(-2.1, -2.1, 4.2, 4.2); ctx.restore();
  }
  // xe: xe sau vẽ trước
  [...S.cars].sort((a, b) => (a.lap * T.L + a.s) - (b.lap * T.L + b.s)).forEach(c => {
    const p = trackAt(T, c.s), x = p.x + p.nx * c.lane, y = p.y + p.ny * c.lane;
    if (c.me && S.turboT > 0) { ctx.fillStyle = 'rgba(255,170,0,.55)'; for (let k = 1; k <= 3; k++) { const q = trackAt(T, c.s - k * 9); ctx.beginPath(); ctx.arc(q.x + q.nx * c.lane, q.y + q.ny * c.lane, 7 - k * 1.5, 0, 7); ctx.fill(); } }
    raceCar(ctx, x, y, p.ang, c.color, c.me);
    ctx.font = '18px system-ui, "Noto Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.emoji, x, y - 20);
  });
  // đếm ngược
  if (S.countdown > 0) {
    const n = Math.ceil(S.countdown - 0.4); const txt = n > 0 ? String(n) : 'ĐI!';
    ctx.fillStyle = 'rgba(31,42,68,.35)'; ctx.fillRect(0, 0, W, H);
    ctx.font = `800 ${n > 0 ? 96 : 72}px "Baloo 2", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = '#1F2A44'; ctx.strokeText(txt, W / 2, H / 2); ctx.fillStyle = n > 0 ? '#FFD23F' : '#3CD08C'; ctx.fillText(txt, W / 2, H / 2);
  } else if (!S.cars[0].v && !S.gas && !S.cars[0].fin) {
    ctx.font = '800 20px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#1F2A44'; ctx.fillText('Giữ nút ⛽ để xe chạy!', W / 2, H - 18);
  }
}
function raceCar(ctx, x, y, ang, color, me) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(1, 3, 17, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#1F1F1F'; [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(([a, b]) => { ctx.beginPath(); ctx.roundRect(a - 4, b - 2.5, 8, 5, 2); ctx.fill(); });
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-14, -7, 28, 14, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.roundRect(2, -4.5, 6, 9, 3); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-12, -1.5, 12, 3);
  if (me) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-14, -7, 28, 14, 6); ctx.stroke(); }
  ctx.restore();
}

/* ---- ăn mừng: pháo hoa + tiếng vỗ tay ---- */
function raceCelebrate() {
  const S = RACE; if (!S || S.celebrated) return; S.celebrated = true;
  const meWin = S.order[0] === 0, c = curChild();
  try { const f = fam(); if (f && c && prog(f, c.id).speak !== false) say(meWin ? `Chúc mừng ${c.name} về nhất! Con nhận cúp vàng!` : `${S.cars[S.order[0]].name} về nhất. Con về thứ ${S.order.indexOf(0) + 1}, giỏi lắm!`); } catch (e) { }
  raceApplause(meWin ? 3.2 : 1.8);
  raceFireworks(meWin ? 5200 : 3000);
}
function raceApplause(sec) {
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = AC.currentTime, n = Math.floor(sec * 22);
    for (let i = 0; i < n; i++) {
      const len = 0.03, buf = AC.createBuffer(1, Math.floor(AC.sampleRate * len), AC.sampleRate), d = buf.getChannelData(0);
      for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 3);
      const src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain();
      src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 1100 + Math.random() * 1400; bp.Q.value = 0.8;
      const fade = 1 - i / n; g.gain.value = 0.22 * (0.4 + 0.6 * fade);
      src.connect(bp).connect(g).connect(AC.destination); src.start(t0 + i / 22 + Math.random() * 0.03);
    }
    [523, 659, 784, 1046].forEach((fq, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = fq; g.gain.setValueAtTime(.0001, t0 + i * .14); g.gain.exponentialRampToValueAtTime(.1, t0 + i * .14 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + i * .14 + .4); o.connect(g).connect(AC.destination); o.start(t0 + i * .14); o.stop(t0 + i * .14 + .45); });
  } catch (e) { }
}
function raceFireworks(ms) {
  const cv = document.createElement('canvas'); cv.className = 'fireworks'; document.body.appendChild(cv);
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const parts = [], cols = ['#FF5A5F', '#FFD23F', '#3CD08C', '#5AB0FF', '#B98CFF', '#FF9F43'], t0 = performance.now();
  const burst = () => { const x = W * (0.15 + Math.random() * 0.7), y = H * (0.12 + Math.random() * 0.35), col = cols[Math.floor(Math.random() * cols.length)]; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, sp = 1.5 + Math.random() * 3.5; parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col }); } };
  let next = 0;
  const step = now => {
    const el = now - t0;
    if (el < ms && now > next) { burst(); next = now + 280 + Math.random() * 260; }
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.985; p.life -= 0.012; if (p.life > 0) { ctx.globalAlpha = p.life; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 7); ctx.fill(); } }
    ctx.globalAlpha = 1;
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
    if (el < ms + 1800) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}
