(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- landing ---------- */
  let timer;
  function showInvite() {
    body.classList.remove('opening');
    body.classList.add('opened');
    window.scrollTo(0, 0);
  }
  function open(skip) {
    if (body.classList.contains('opening') || body.classList.contains('opened')) return;
    if (skip || reduce) return showInvite();
    body.classList.add('opening');
    timer = setTimeout(showInvite, 4300);
  }
  $('#openBtn').addEventListener('click', () => open(false));
  $('#skipBtn').addEventListener('click', () => open(true));
  /* config-driven texts */
  const cfg = window.CONFIG || {};
  if (cfg.VENUE_HALL) $('#hall').textContent = `・${cfg.VENUE_HALL}`;
  if (cfg.RSVP_DEADLINE) { $('#deadlineDate').textContent = cfg.RSVP_DEADLINE; $('#deadline').hidden = false; }

  /* countdown */
  const days = Math.max(0, Math.ceil((new Date('2027-03-13T12:00:00+08:00') - Date.now()) / 86400000));
  $('#days').textContent = days;

  /* ---------- form ---------- */
  const form = $('#rsvp');
  const radio = n => (form.querySelector(`input[name="${n}"]:checked`) || {}).value || '';
  const stepVal = n => +$(`.stepper[data-name="${n}"]`).dataset.value;

  function setOpen(sel, on) {
    const el = $(sel);
    el.classList.toggle('open', on);
    el.inert = !on;
  }

  function renderStepper(st) {
    const v = +st.dataset.value, min = +st.dataset.min, max = +st.dataset.max;
    $('output', st).textContent = v;
    $('[data-d="-1"]', st).disabled = v <= min;
    $('[data-d="1"]', st).disabled = v >= max;
  }

  function sync() {
    const attending = radio('attending') === '會出席';
    setOpen('#attendBlock', attending);
    setOpen('#vegCount', attending && radio('vegNeed') === '需要');
    setOpen('#seatCount', attending && radio('seatNeed') === '需要');
    const inv = radio('invitation');
    const needMail = inv === '電子喜帖' || inv === '都要';
    $('#emailOpt').textContent = needMail ? '（寄電子喜帖和確認信）' : '（選填）';
    $('#emailHint').textContent = needMail ? '電子喜帖和回覆確認信都會寄到這裡' : '填了會寄一封確認信給你，方便之後查看填了什麼 ♡';
    $('#email').required = needMail;
    setOpen('#addrBlock', inv === '紙本喜帖' || inv === '都要');
    const g = stepVal('guests');
    $$('.stepper[data-bind="guests"]').forEach(st => { st.dataset.max = g; renderStepper(st); });
  }

  form.addEventListener('change', e => {
    const f = e.target.closest('.field');
    if (f) f.classList.remove('invalid');
    sync();
  });
  form.addEventListener('input', e => {
    const f = e.target.closest('.field');
    if (f) f.classList.remove('invalid');
  });

  form.addEventListener('click', e => {
    const b = e.target.closest('.stepper button');
    if (!b) return;
    const st = b.closest('.stepper');
    const next = +st.dataset.value + +b.dataset.d;
    if (next < +st.dataset.min || next > +st.dataset.max) return;
    st.dataset.value = next;
    renderStepper(st);
    b.closest('.field').classList.remove('invalid');
    sync();
  });
  $$('.stepper').forEach(renderStepper);

  const msg = $('#message');
  msg.addEventListener('input', () => { $('#count').textContent = msg.value.length; });

  /* validation */
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function validate() {
    $$('.field.invalid', form).forEach(f => f.classList.remove('invalid'));
    const bad = [];
    const mark = k => bad.push(form.querySelector(`[data-f="${k}"]`));
    const name = $('#name').value.trim();
    if (!name) mark('name');
    if (!radio('side')) mark('side');
    const att = radio('attending');
    if (!att) mark('attending');
    if (att === '會出席') {
      const g = stepVal('guests');
      if (radio('vegNeed') === '需要' && (stepVal('vegetarian') < 1 || stepVal('vegetarian') > g)) mark('veg');
      if (radio('seatNeed') === '需要' && (stepVal('childSeats') < 1 || stepVal('childSeats') > g)) mark('seat');
    }
    const inv = radio('invitation');
    if (!inv) mark('invitation');
    const em = $('#email').value.trim();
    if ((inv === '電子喜帖' || inv === '都要' || em) && !EMAIL.test(em)) mark('email');
    if ((inv === '紙本喜帖' || inv === '都要') && (!/^\d{3,6}$/.test($('#zip').value.trim()) || !$('#addr').value.trim())) mark('address');
    bad.forEach(f => f.classList.add('invalid'));
    if (bad[0]) bad[0].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    return bad.length === 0;
  }

  function payload() {
    const att = radio('attending') === '會出席';
    const inv = radio('invitation');
    const wantPost = inv === '紙本喜帖' || inv === '都要';
    return {
      name: $('#name').value.trim(),
      side: radio('side'),
      attending: radio('attending'),
      guests: att ? stepVal('guests') : '',
      vegetarian: att ? (radio('vegNeed') === '需要' ? stepVal('vegetarian') : 0) : '',
      childSeats: att ? (radio('seatNeed') === '需要' ? stepVal('childSeats') : 0) : '',
      invitation: inv,
      email: $('#email').value.trim(),
      address: wantPost ? `${$('#zip').value.trim()} ${$('#addr').value.trim()}` : '',
      message: msg.value.trim(),
      website: form.website.value
    };
  }

  /* submit → Google Apps Script Web App（見 docs/SETUP.md） */
  let busy = false;
  const btn = $('#submitBtn');
  const alertBox = $('#alert');
  const spinner = '<svg class="spin" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M12 3 a9 9 0 1 1 -8.5 6"/></svg>';
  const TIMEOUT_MS = 15000;

  async function send(data) {
    const url = (window.CONFIG || {}).APPS_SCRIPT_URL;
    if (!url) throw new Error('APPS_SCRIPT_URL 尚未設定（js/config.js）');
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      // text/plain 屬於 simple request，不會觸發 CORS preflight（Apps Script 不支援 OPTIONS）
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(data),
        signal: ctrl.signal,
        redirect: 'follow'
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || '伺服器拒絕了這筆資料');
      return json;
    } finally {
      clearTimeout(t);
    }
  }

  async function submit() {
    if (busy) return;
    if (!validate()) return;
    busy = true;
    alertBox.classList.remove('show');
    btn.disabled = true;
    btn.innerHTML = spinner + '傳送中…';
    const data = payload();
    try {
      const res = await send(data);
      showThanks(data, res.mailed === true);
    } catch (err) {
      console.error('[rsvp] 送出失敗：', err);
      alertBox.classList.add('show');
    } finally {
      busy = false;
      btn.disabled = false;
      btn.textContent = '送出回覆';
    }
  }
  form.addEventListener('submit', e => { e.preventDefault(); submit(); });
  $('#retryBtn').addEventListener('click', submit);

  function showThanks(d, mailed) {
    const yes = d.attending === '會出席';
    $('#thanksTitle').textContent = yes ? `${d.name}，收到囉！` : `謝謝你，${d.name}`;
    $('#thanksMsg').textContent = yes
      ? `已為你保留 ${d.guests} 個位子，3/13 見！`
      : '雖然這次不能見面，你的祝福我們都收到了 ♡';
    const note = $('#thanksMail');
    note.hidden = !(mailed && d.email);
    note.replaceChildren();
    if (!note.hidden) {
      const b = document.createElement('b');
      b.textContent = d.email;
      note.append('確認信已寄到 ', b, '，沒看到的話可以找找垃圾信件匣');
    }
    form.style.display = 'none';
    $('#thanks').classList.add('show');
    $('#rsvpCard').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  $('#againBtn').addEventListener('click', () => {
    form.reset();
    $$('.stepper').forEach(st => { st.dataset.value = 1; renderStepper(st); });
    $('#count').textContent = 0;
    sync();
    $('#thanks').classList.remove('show');
    form.style.display = '';
    $('#rsvpCard').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  sync();
})();

/* ========== 婚紗照 + 交通指引（內容來自 js/content.js） ========== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = window.CONTENT;
  if (!C) return;

  /* ---------- 婚紗照 ---------- */
  const placeholder = n => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 300 400"><rect width="300" height="400" fill="#F4EFE4"/>` +
    `<g fill="none" stroke="#8E9CC6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M92 160 h30 l12 -18 h32 l12 18 h30 v92 h-116z" fill="#DCE6F2"/><circle cx="150" cy="205" r="26" fill="#FFFDF8"/></g>` +
    `<path d="M150 300 l-14 -15 c-8 -8 2 -20 10 -14 l4 4 l4 -4 c8 -6 18 6 10 14z" fill="#C9574A"/>` +
    `<text x="150" y="345" text-anchor="middle" font-size="24" fill="#5A6390" font-family="sans-serif">婚紗照 ${n}</text></svg>`);

  const grid = $('#galleryGrid');
  C.photos.forEach((p, i) => {
    const fig = document.createElement('figure');
    fig.className = 'polaroid';
    fig.tabIndex = 0;
    fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', `放大第 ${i + 1} 張婚紗照`);
    const img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = p.alt;
    img.onerror = () => { img.onerror = null; img.src = placeholder(i + 1); };
    img.src = p.src;
    const cap = document.createElement('figcaption');
    cap.textContent = p.caption || '';
    fig.append(img, cap);
    fig.addEventListener('click', () => openLb(i, fig));
    fig.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(i, fig); } });
    grid.append(fig);
  });

  const lb = $('#lightbox'), lbImg = $('#lbImg');
  let cur = 0, opener = null;
  lbImg.onerror = () => { lbImg.src = placeholder(cur + 1); };
  function show(i, dir) {
    cur = (i + C.photos.length) % C.photos.length;
    const p = C.photos[cur];
    lbImg.alt = p.alt;
    lbImg.src = p.src;
    $('#lbCount').textContent = `${cur + 1} / ${C.photos.length}`;
    if (dir && !reduce) {
      lbImg.style.setProperty('--dx', dir > 0 ? '40px' : '-40px');
      lbImg.classList.remove('swap'); void lbImg.offsetWidth; lbImg.classList.add('swap');
    }
  }
  function openLb(i, el) { opener = el; show(i); lb.showModal(); }
  lb.addEventListener('close', () => { if (opener) opener.focus(); });
  $('#lbClose').addEventListener('click', () => lb.close());
  $('#lbPrev').addEventListener('click', () => show(cur - 1, -1));
  $('#lbNext').addEventListener('click', () => show(cur + 1, 1));
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(cur + 1, 1);
    if (e.key === 'ArrowLeft') show(cur - 1, -1);
  });
  let sx = null;
  const stage = $('#lbStage');
  stage.addEventListener('pointerdown', e => { sx = e.clientX; });
  stage.addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });

  /* ---------- 交通指引 ---------- */
  const tabs = $$('.tab');
  // 手機：裁掉地圖左側空白，讓重點區域放大
  const map = $('#map'), narrow = matchMedia('(max-width: 520px)');
  const fitMap = () => map.setAttribute('viewBox', narrow.matches ? '110 34 490 326' : '0 0 600 360');
  fitMap(); narrow.addEventListener('change', fitMap);
  // 步行路線：沿路徑撒上小圓點，依序浮現（比 mask／dash 動畫在各瀏覽器都穩定）
  $$('.map .trail').forEach(path => {
    const L = path.getTotalLength(), n = Math.max(2, Math.round(L / 10));
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    for (let i = 0; i <= n; i++) {
      const pt = path.getPointAtLength(L * i / n);
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('class', 'dot');
      c.setAttribute('cx', pt.x.toFixed(1)); c.setAttribute('cy', pt.y.toFixed(1));
      c.setAttribute('r', path.dataset.r || 2);
      c.setAttribute('fill', path.getAttribute('stroke'));
      c.style.setProperty('--d', (i / n * 1.2).toFixed(2) + 's');
      g.append(c);
    }
    path.after(g);
  });
  const routes = $$('.map .route');
  let timers = [], seen = false;

  function renderSteps(mode) {
    const notice = (C.transitNotice || {})[mode];
    $('#transitNotice').hidden = !notice;
    $('#transitNotice').innerHTML = notice ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3 h10 l-1 7 a4 4 0 0 1 -8 0 z" fill="#F6DAD3"/><path d="M12 14 v6 M8.5 20.5 h7"/></svg><span>${notice}</span>` : '';
    $('#steps').innerHTML = C.transit[mode]
      .map((t, i) => `<li><span class="num">${i + 1}</span><span>${t}</span></li>`).join('');
  }

  function play(mode) {
    timers.forEach(clearTimeout); timers = [];
    routes.forEach(r => { r.classList.remove('active', 'drawn', 'moving', 'walking', 'done', 'instant'); });
    const r = routes.find(x => x.dataset.mode === mode);
    r.classList.add('active');
    if (reduce) { r.classList.add('instant', 'drawn'); return; }
    const ride = $('.mover.ride animateMotion', r);
    const walk = $('.mover.walker animateMotion', r);
    const rideMs = parseFloat(ride.getAttribute('dur')) * 1000;
    const walkMs = parseFloat(walk.getAttribute('dur')) * 1000;
    void r.getBoundingClientRect();
    r.classList.add('moving');
    ride.beginElement();
    timers.push(setTimeout(() => {
      r.classList.add('drawn', 'walking');
      walk.beginElement();
    }, rideMs));
    timers.push(setTimeout(() => r.classList.add('done'), rideMs + walkMs));
  }

  function select(tab, focus) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    $('#transitPanel').setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
    renderSteps(tab.dataset.mode);
    play(tab.dataset.mode);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { seen = true; select(t); });
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); seen = true; select(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  // 第一次：等地圖進入畫面才播放
  renderSteps('mrt');
  routes.find(x => x.dataset.mode === 'mrt').classList.add('active');
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting) && !seen) { seen = true; play('mrt'); io.disconnect(); }
  }, { threshold: 0.4 });
  io.observe($('#map'));
})();
