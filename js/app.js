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
    timer = setTimeout(showInvite, 2500);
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
    setOpen('#emailBlock', inv === '電子喜帖' || inv === '都要');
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
    if ((inv === '電子喜帖' || inv === '都要') && !EMAIL.test($('#email').value.trim())) mark('email');
    if ((inv === '紙本喜帖' || inv === '都要') && (!/^\d{3,6}$/.test($('#zip').value.trim()) || !$('#addr').value.trim())) mark('address');
    bad.forEach(f => f.classList.add('invalid'));
    if (bad[0]) bad[0].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    return bad.length === 0;
  }

  function payload() {
    const att = radio('attending') === '會出席';
    const inv = radio('invitation');
    const wantMail = inv === '電子喜帖' || inv === '都要';
    const wantPost = inv === '紙本喜帖' || inv === '都要';
    return {
      name: $('#name').value.trim(),
      side: radio('side'),
      attending: radio('attending'),
      guests: att ? stepVal('guests') : '',
      vegetarian: att ? (radio('vegNeed') === '需要' ? stepVal('vegetarian') : 0) : '',
      childSeats: att ? (radio('seatNeed') === '需要' ? stepVal('childSeats') : 0) : '',
      invitation: inv,
      email: wantMail ? $('#email').value.trim() : '',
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
      await send(data);
      showThanks(data);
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

  function showThanks(d) {
    const yes = d.attending === '會出席';
    $('#thanksTitle').textContent = yes ? `${d.name}，收到囉！` : `謝謝你，${d.name}`;
    $('#thanksMsg').textContent = yes
      ? `已為你保留 ${d.guests} 個位子，3/13 見！`
      : '雖然這次不能見面，你的祝福我們都收到了 ♡';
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
