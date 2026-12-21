/* Call desk prototype. Sample data only: every person, company and number is made up.
   Calls are simulated (a timer, no audio, no dialling). State lives in memory only. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAY0 = new Date(2026, 11, 21, 10, 30); // sample "now": Monday 21 Dec 2026, 10:30
  const t0 = Date.now();
  const now = () => new Date(DAY0.getTime() + (Date.now() - t0));
  const pad = n => String(n).padStart(2, '0');
  const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function whenLabel(d) {
    const a = new Date(DAY0); a.setHours(0, 0, 0, 0);
    const b = new Date(d); b.setHours(0, 0, 0, 0);
    const diff = Math.round((b - a) / 864e5);
    if (diff === 0) return 'Today ' + hm(d);
    if (diff === 1) return 'Tomorrow ' + hm(d);
    return DAYS[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + hm(d);
  }
  const at = (dayOffset, h, m) => { const d = new Date(DAY0); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d.getTime(); };
  const fmtDur = s => pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  const initials = n => n.split(' ').map(w => w[0]).slice(0, 2).join('');
  const PRI = { High: 0, Medium: 1, Low: 2 };

  /* ---------- sample data ---------- */
  function seed() {
    const C = (id, name, company, role, city, phone, reason, priority, since, extra) => Object.assign({ id, name, company, role, city, phone, reason, priority, since, status: 'queue', due: null, openObjections: [], history: [] }, extra || {});
    return {
      contacts: [
        C(1, 'Rhea Kapoor', 'Sunline Interiors', 'Founder', 'Pune, India', '+91 55500 01201', 'Downloaded the follow-up checklist on Friday', 'High', 3, { history: [{ when: 'Fri 18 Dec', text: 'Filled the website form. Tracks enquiries in a spreadsheet.' }] }),
        C(2, 'Aman Verma', 'Kestrel Foods', 'Operations head', 'Indore, India', '+91 55500 01202', 'Asked for a call back about order tracking', 'High', 6),
        C(3, 'Priya Nair', 'Bluepine Clinics', 'Practice manager', 'Kochi, India', '+91 55500 01203', 'Booked a call slot but missed it', 'Medium', 9, { history: [{ when: 'Sat 12 Dec', text: 'Missed the booked slot. Prefers mornings.' }] }),
        C(4, 'Dev Malhotra', 'Kite Lane Exports', 'Director', 'Ludhiana, India', '+91 55500 01204', 'Referred by an existing customer', 'High', 1),
        C(5, 'Sara Ali', 'Orbitwell Realty', 'Sales lead', 'Hyderabad, India', '+91 55500 01205', 'Opened the pricing email twice', 'Medium', 14),
        C(6, 'Neha Joshi', 'Copperleaf Studios', 'Partner', 'Jaipur, India', '+91 55500 01206', 'Webinar attendee, asked a question on reporting', 'Low', 21),
        C(7, 'Fatima Shaikh', 'Dunesail Trading', 'Finance manager', 'Dubai, UAE', '+971 55 500 0107', 'Enquired about invoice reminders', 'Medium', 4),
        C(8, 'Megan Ellis', 'Fernbrook Dental', 'Office manager', 'Austin, US', '+1 555 010 0108', 'Asked for a sample report (calls after 18:30 IST)', 'Low', 11),
        C(9, 'Ishaan Rao', 'Mintgrove Tutors', 'Owner', 'Bengaluru, India', '+91 55500 01209', 'Free trial ends this week', 'High', 2),
        C(10, 'Tanvi Kulkarni', 'Pebblecrest Schools', 'Admin head', 'Nagpur, India', '+91 55500 01210', 'Filled the contact form: admissions follow-ups', 'Medium', 7),
        C(11, 'Kabir Sethi', 'Greyheron Logistics', 'Owner', 'Gurugram, India', '+91 55500 01211', 'Asked to be called back today', 'High', 1, { status: 'followup', due: at(0, 15, 0), history: [{ when: 'Fri 18 Dec', text: 'Busy. Asked for a call on Monday afternoon.' }] }),
        C(12, 'Rohan Das', 'Lumawick Candles', 'Co-founder', 'Kolkata, India', '+91 55500 01212', 'Wants to compare two options', 'Low', 5, { status: 'followup', due: at(2, 11, 0) }),
        C(13, 'Asha Menon', 'Tealbrook Travels', 'Manager', 'Chennai, India', '+91 55500 01213', 'Called back about a quote', 'Medium', 0, { status: 'done' })
      ],
      log: [{ time: '09:52', name: 'Asha Menon', company: 'Tealbrook Travels', outcome: 'Connected', secs: 248, next: 'No follow-up', sample: true }],
      view: 'queue', q: '', pri: 'all', sort: 'priority',
      ws: { stage: 'empty', id: null }
    };
  }
  let S = seed();
  let timer = null;

  const SCRIPT = [
    { key: 'open', label: 'Opened with name and reason for the call', pts: 15 },
    { key: 'process', label: 'Asked about their current process', pts: 25 },
    { key: 'dm', label: 'Confirmed who makes the decision', pts: 20 },
    { key: 'next', label: 'Agreed a clear next step', pts: 20 }
  ];
  const OBJ_PTS = 20;
  const PRESET_OBJ = ['Price compared with current tool', 'Timing: busy quarter', 'Needs partner sign-off', 'Happy with current spreadsheet', 'Wants to see references'];
  const OUTCOMES = [
    { key: 'Connected', hint: 'You spoke with them' },
    { key: 'No answer', hint: 'Rang out' },
    { key: 'Busy', hint: 'Line busy or declined' },
    { key: 'Left message', hint: 'Voicemail or message' },
    { key: 'Wrong number', hint: 'Number is not theirs' }
  ];

  const byId = id => S.contacts.find(c => c.id === id);
  const snapshot = () => JSON.stringify(S);

  /* ---------- queue ---------- */
  function counts() {
    const c = { queue: 0, followup: 0, done: 0 };
    S.contacts.forEach(x => c[x.status]++);
    return c;
  }
  function visible() {
    const q = S.q.trim().toLowerCase();
    let list = S.contacts.filter(c => c.status === S.view);
    if (S.pri !== 'all') list = list.filter(c => c.priority === S.pri);
    if (q) list = list.filter(c => (c.name + ' ' + c.company + ' ' + c.city).toLowerCase().includes(q));
    const sorters = {
      priority: (a, b) => PRI[a.priority] - PRI[b.priority] || a.name.localeCompare(b.name),
      name: (a, b) => a.name.localeCompare(b.name),
      since: (a, b) => b.since - a.since,
      due: (a, b) => (a.due || 9e15) - (b.due || 9e15) || PRI[a.priority] - PRI[b.priority]
    };
    return list.sort(sorters[S.sort]);
  }
  function renderQueue() {
    const c = counts();
    $('#cQueue').textContent = c.queue; $('#cFollow').textContent = c.followup; $('#cDone').textContent = c.done;
    document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === S.view)));
    const list = visible(), total = S.contacts.filter(x => x.status === S.view).length;
    const filtered = S.q.trim() || S.pri !== 'all';
    const meta = $('#qMeta');
    meta.textContent = '';
    if (filtered) {
      meta.append('Showing ' + list.length + ' of ' + total + '. ');
      if (S.pri !== 'all') meta.append(chip('Priority: ' + S.pri, () => { S.pri = 'all'; $('#qPriority').value = 'all'; renderQueue(); }));
      if (S.q.trim()) meta.append(chip('Search: ' + S.q.trim(), () => { S.q = ''; $('#qSearch').value = ''; renderQueue(); }));
    } else meta.textContent = total + (total === 1 ? ' contact' : ' contacts');
    const ul = $('#qList');
    if (!list.length) {
      const why = filtered ? 'No contacts match these filters.' : ({ queue: 'Everyone in today\'s queue has been called.', followup: 'No follow-ups are set.', done: 'No calls finished yet today.' })[S.view];
      ul.innerHTML = '<li class="empty"><p>' + esc(why) + '</p>' + (filtered ? '<button type="button" class="btn ghost" id="clearF">Clear filters</button>' : '') + '</li>';
      const b = $('#clearF'); if (b) b.addEventListener('click', clearFilters);
      return;
    }
    const nowMs = now().getTime();
    ul.innerHTML = list.map(c => {
      const sel = S.ws.id === c.id;
      let side = '';
      if (c.status === 'followup') side = '<span class="due' + (c.due <= nowMs ? ' now' : '') + '">' + (c.due <= nowMs ? 'Due now' : esc(whenLabel(new Date(c.due)))) + '</span>';
      else if (c.status === 'done') side = '<span class="pri done">Done</span>';
      else side = '<span class="pri p-' + c.priority.toLowerCase() + '">' + c.priority + '</span>';
      const obj = c.openObjections.length ? '<span class="tag-obj">' + c.openObjections.length + ' open objection' + (c.openObjections.length > 1 ? 's' : '') + '</span>' : '';
      return '<li><button type="button" class="q-item' + (sel ? ' sel' : '') + '" data-id="' + c.id + '" aria-current="' + (sel ? 'true' : 'false') + '">' +
        '<span class="av" aria-hidden="true">' + initials(c.name) + '</span>' +
        '<span class="q-main"><b>' + esc(c.name) + '</b><span class="q-co">' + esc(c.company) + ' · ' + esc(c.city) + '</span>' +
        '<span class="q-why">' + esc(c.reason) + '</span>' + obj + '</span>' +
        '<span class="q-side">' + side + '<span class="since">' + (c.since === 0 ? 'Today' : c.since + 'd since contact') + '</span></span></button></li>';
    }).join('');
  }
  function chip(label, onRemove) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fchip';
    b.innerHTML = esc(label) + ' <span aria-hidden="true">×</span><span class="sr-only">, remove filter</span>';
    b.addEventListener('click', onRemove); return b;
  }
  function clearFilters() { S.q = ''; S.pri = 'all'; $('#qSearch').value = ''; $('#qPriority').value = 'all'; renderQueue(); Demo.announce('Filters cleared'); }

  function renderStats() {
    const real = S.log;
    $('#stCalls').textContent = real.length;
    $('#stConn').textContent = real.filter(l => l.outcome === 'Connected').length;
    $('#stTalk').textContent = Math.round(real.reduce((a, l) => a + l.secs, 0) / 60) + ' min';
    $('#stFu').textContent = real.filter(l => l.next !== 'No follow-up').length;
    document.querySelectorAll('.stats .ld').forEach(d => d.classList.remove('ld')); $('.stats').setAttribute('aria-busy', 'false');
    const ol = $('#logList');
    ol.innerHTML = real.slice().reverse().map(l => '<li><span class="lt">' + l.time + '</span><span class="ln"><b>' + esc(l.name) + '</b> <span class="lc">' + esc(l.company) + '</span></span><span class="lo o-' + l.outcome.replace(/\s/g, '').toLowerCase() + '">' + esc(l.outcome) + '</span><span class="ld">' + fmtDur(l.secs) + '</span><span class="lnx">' + esc(l.next) + (l.summary ? ' · summary confirmed' : '') + '</span></li>').join('');
  }

  /* ---------- workspace ---------- */
  function select(id, focus) {
    if (S.ws.stage === 'live' || S.ws.stage === 'outcome' || (S.ws.stage === 'review' && !S.ws.finished)) {
      if (S.ws.id !== id) { Demo.toast(S.ws.stage === 'review' ? 'Finish the post-call review first, then pick the next contact.' : 'Finish this call and log the outcome first.', { type: 'err' }); return; }
    }
    S.ws = { stage: 'ready', id };
    renderAll();
    if (focus) focusWork();
  }
  function focusWork() {
    const h = $('#wTitle');
    if (matchMedia('(max-width: 860px)').matches) $('#work').scrollIntoView({ block: 'start', behavior: Demo.reducedMotion() ? 'auto' : 'smooth' });
    if (h) h.focus({ preventScroll: true });
  }

  function renderWork() {
    const w = S.ws, el = $('#workBody');
    stopTimer();
    if (w.stage === 'empty' || !byId(w.id)) {
      const next = visibleNext();
      el.innerHTML = '<div class="idle"><h2 id="wTitle" tabindex="-1">Pick a contact to start</h2><p>Choose someone from the queue to see why they are on today\'s list, then start a simulated call.</p>' +
        (next ? '<button type="button" class="btn primary" id="startNext">Open next in queue: ' + esc(next.name) + '</button>' : '<p class="muted">The queue is empty. Use Reset demo to start again.</p>') + '</div>';
      const b = $('#startNext'); if (b) b.addEventListener('click', () => select(next.id, true));
      return;
    }
    const c = byId(w.id);
    if (w.stage === 'ready') return renderReady(el, c);
    if (w.stage === 'live') return renderLive(el, c);
    if (w.stage === 'outcome') return renderOutcome(el, c);
    if (w.stage === 'review') return renderReview(el, c);
  }
  function visibleNext() { return S.contacts.filter(c => c.status === 'queue').sort((a, b) => PRI[a.priority] - PRI[b.priority] || a.name.localeCompare(b.name))[0]; }

  function contactHead(c, extra) {
    return '<div class="c-head"><span class="av lg" aria-hidden="true">' + initials(c.name) + '</span><div class="c-id"><h2 id="wTitle" tabindex="-1">' + esc(c.name) + '</h2>' +
      '<p>' + esc(c.role) + ', ' + esc(c.company) + '</p><p class="muted">' + esc(c.city) + ' · <span class="num">' + esc(c.phone) + '</span></p></div>' + (extra || '') + '</div>';
  }
  function renderReady(el, c) {
    const last = S.ws.lastLogged;
    const hist = c.history.length ? '<ul class="hist">' + c.history.map(h => '<li><span class="muted">' + esc(h.when) + '</span> ' + esc(h.text) + '</li>').join('') + '</ul>' : '<p class="muted">No earlier notes.</p>';
    const objs = c.openObjections.length ? '<div class="carry"><h3>Open objections from the last call</h3><ul>' + c.openObjections.map(o => '<li>' + esc(o) + '</li>').join('') + '</ul></div>' : '';
    const fu = c.status === 'followup' ? '<p class="note-fu">Follow-up set for ' + esc(whenLabel(new Date(c.due))) + '</p>' : '';
    const doneNote = c.status === 'done' ? '<p class="note-fu done">Finished today. You can still call again.</p>' : '';
    el.innerHTML = (last ? '<p class="last-logged" role="status">' + esc(last) + '</p>' : '') +
      '<div class="card ready">' + contactHead(c, '<span class="pri p-' + c.priority.toLowerCase() + '">' + c.priority + ' priority</span>') +
      fu + doneNote +
      '<div class="why"><h3>Why they are on the list</h3><p>' + esc(c.reason) + '</p></div>' + objs +
      '<div class="hist-wrap"><h3>Earlier notes</h3>' + hist + '</div>' +
      '<div class="actions"><button type="button" class="btn call" id="btnCall"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>Call ' + esc(c.name.split(' ')[0]) + '</button>' +
      '<span class="muted small">Simulated: no number is dialled.</span></div></div>';
    $('#btnCall').addEventListener('click', () => startCall(c));
  }

  function startCall(c) {
    S.ws = { stage: 'live', id: c.id, secs: 0, startedAt: hm(now()), checks: {}, objections: [], notes: '' };
    renderAll();
    focusWork();
    Demo.announce('Simulated call started with ' + c.name);
  }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function renderLive(el, c) {
    const w = S.ws;
    el.innerHTML = '<div class="live">' +
      '<div class="live-top"><span class="sim-pill"><span class="dot" aria-hidden="true"></span>Simulated call in progress</span><span class="muted-l">No audio, no dialling</span></div>' +
      '<div class="live-id"><span class="av xl" aria-hidden="true">' + initials(c.name) + '</span><div><h2 id="wTitle" tabindex="-1">' + esc(c.name) + '</h2><p>' + esc(c.company) + ' · <span class="num">' + esc(c.phone) + '</span></p></div>' +
      '<div class="clock"><span class="sr-only">Call time </span><span id="clock" class="num">' + fmtDur(w.secs) + '</span></div></div>' +
      '<button type="button" class="btn end" id="btnEnd">End call</button></div>' +
      '<div class="dock"><span class="dock-l"><span class="dot" aria-hidden="true"></span>Simulated · <span id="clock2" class="num">' + fmtDur(w.secs) + '</span></span><button type="button" class="btn end sm" id="btnEnd2">End call</button></div>' +
      '<div class="live-grid">' +
      '<fieldset class="card"><legend>Script checklist</legend><p class="muted small">Tick each step as you cover it. The score after the call is built from these ticks.</p>' +
      SCRIPT.map(s => '<label class="check"><input type="checkbox" data-check="' + s.key + '"' + (w.checks[s.key] ? ' checked' : '') + '><span>' + esc(s.label) + '</span><span class="pts">' + s.pts + ' pts</span></label>').join('') + '</fieldset>' +
      '<div class="card"><h3 id="objH">Objections raised</h3><div class="qobj" role="group" aria-labelledby="objH">' +
      PRESET_OBJ.map(o => '<button type="button" class="qo" data-obj="' + esc(o) + '" aria-pressed="' + (w.objections.some(x => x.text === o) ? 'true' : 'false') + '">' + esc(o) + '</button>').join('') + '</div>' +
      '<form class="addobj" id="addObj" novalidate><label for="objIn">Other objection</label><div class="row"><input id="objIn" type="text" maxlength="80" placeholder="Type what they said"><button type="submit" class="btn ghost">Add</button></div></form>' +
      '<ul class="objs-live" id="objsLive"></ul></div>' +
      '<div class="card notes"><label for="notes"><h3>Your notes</h3></label><textarea id="notes" rows="5" placeholder="Key facts, numbers, names. Used in the summary draft.">' + esc(w.notes) + '</textarea></div>' +
      '</div>';
    renderLiveObjs();
    el.querySelectorAll('[data-check]').forEach(i => i.addEventListener('change', () => { w.checks[i.dataset.check] = i.checked; }));
    el.querySelectorAll('.qo').forEach(b => b.addEventListener('click', () => {
      const t = b.dataset.obj, i = w.objections.findIndex(x => x.text === t);
      if (i >= 0) w.objections.splice(i, 1); else w.objections.push({ text: t, handled: false });
      b.setAttribute('aria-pressed', String(i < 0)); renderLiveObjs();
      Demo.announce(i >= 0 ? 'Removed: ' + t : 'Objection noted: ' + t);
    }));
    $('#addObj').addEventListener('submit', e => {
      e.preventDefault(); const v = $('#objIn').value.trim();
      if (!v) { Demo.toast('Type the objection first, then press Add.', { type: 'err' }); $('#objIn').focus(); return; }
      w.objections.push({ text: v, handled: false }); $('#objIn').value = ''; renderLiveObjs(); Demo.announce('Objection noted: ' + v);
    });
    $('#notes').addEventListener('input', e => { w.notes = e.target.value; });
    $('#btnEnd').addEventListener('click', endCall); $('#btnEnd2').addEventListener('click', endCall);
    timer = setInterval(() => { w.secs++; const k = $('#clock'); if (k) k.textContent = fmtDur(w.secs); const k2 = $('#clock2'); if (k2) k2.textContent = fmtDur(w.secs); }, 1000);
  }
  function renderLiveObjs() {
    const w = S.ws, ul = $('#objsLive'); if (!ul) return;
    ul.innerHTML = w.objections.length ? w.objections.map((o, i) => '<li><span>' + esc(o.text) + '</span><button type="button" class="x" data-rm="' + i + '">Remove<span class="sr-only"> ' + esc(o.text) + '</span></button></li>').join('') : '<li class="none">None noted yet.</li>';
    ul.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => {
      const o = w.objections.splice(+b.dataset.rm, 1)[0];
      const q = document.querySelector('.qo[data-obj="' + CSS.escape(o.text) + '"]'); if (q) q.setAttribute('aria-pressed', 'false');
      renderLiveObjs();
    }));
  }
  function endCall() {
    stopTimer();
    // a sample call needs a believable length for the summary; very short demo calls are shown as they are
    S.ws.stage = 'outcome'; S.ws.outcome = null;
    renderAll(); focusWork();
    Demo.announce('Call ended after ' + fmtDur(S.ws.secs) + '. Choose how it went.');
  }

  function followOptions(outcome) {
    if (outcome === 'Wrong number') return [{ key: 'close', label: 'Close: number is wrong', next: 'No follow-up' }];
    const base = outcome === 'Connected' ? [
      { key: 'd1', label: 'Tomorrow 11:00', at: at(1, 11, 0) },
      { key: 'd3', label: 'Thursday 11:00', at: at(3, 11, 0) },
      { key: 'w1', label: 'Next Monday 11:00', at: at(7, 11, 0) }
    ] : [
      { key: 'h3', label: 'Today 16:00', at: at(0, 16, 0) },
      { key: 'd1', label: 'Tomorrow 11:00', at: at(1, 11, 0) },
      { key: 'd3', label: 'Thursday 11:00', at: at(3, 11, 0) }
    ];
    return base.concat([{ key: 'none', label: 'No follow-up', next: 'No follow-up' }]);
  }
  function renderOutcome(el, c) {
    const w = S.ws;
    const opts = w.outcome ? followOptions(w.outcome) : [];
    el.innerHTML = '<div class="card outcome">' + contactHead(c, '<span class="chip-dur">Call length <b class="num">' + fmtDur(w.secs) + '</b></span>') +
      '<h3 class="step"><span class="sn">1</span> How did it go?</h3>' +
      '<div class="out-grid" role="group" aria-label="Call outcome">' + OUTCOMES.map(o => '<button type="button" class="out' + (w.outcome === o.key ? ' on' : '') + '" data-out="' + o.key + '" aria-pressed="' + (w.outcome === o.key) + '"><b>' + o.key + '</b><span>' + o.hint + '</span></button>').join('') + '</div>' +
      (w.outcome ? '<h3 class="step" id="step2"><span class="sn">2</span> ' + (w.outcome === 'Wrong number' ? 'Close the contact' : 'Set a follow-up reminder') + '</h3>' +
        '<div class="fu-grid" role="group" aria-labelledby="step2">' + opts.map(o => '<button type="button" class="fu" data-fu="' + o.key + '">' + esc(o.label) + '</button>').join('') + '</div>' +
        (w.outcome !== 'Wrong number' ? '<form class="fu-custom" id="fuCustom" novalidate><label for="fuDate">Or pick a time</label><div class="row"><input id="fuDate" type="datetime-local" min="2026-12-21T00:00" max="2027-03-31T23:59" value="2026-12-22T15:00"><button type="submit" class="btn ghost">Set reminder</button></div></form>' : '') +
        '<p class="muted small">Choosing a reminder logs the call. You can undo it straight after.</p>'
        : '<p class="muted small">Pick one. The next step appears straight away.</p>') +
      '</div>';
    el.querySelectorAll('[data-out]').forEach(b => b.addEventListener('click', () => {
      w.outcome = b.dataset.out; renderWork();
      const first = document.querySelector('.fu'); if (first) first.focus();
      Demo.announce('Outcome: ' + w.outcome + '. Now choose the next step.');
    }));
    el.querySelectorAll('[data-fu]').forEach(b => b.addEventListener('click', () => {
      const o = opts.find(x => x.key === b.dataset.fu); logOutcome(c, o.at || null, o.at ? whenLabel(new Date(o.at)) : o.next);
    }));
    const f = $('#fuCustom');
    if (f) f.addEventListener('submit', e => {
      e.preventDefault(); const v = $('#fuDate').value;
      const d = v ? new Date(v) : null;
      if (!d || isNaN(d) || d.getTime() < now().getTime()) { Demo.toast('Pick a date and time later than now (sample day 21 Dec).', { type: 'err' }); $('#fuDate').focus(); return; }
      logOutcome(c, d.getTime(), whenLabel(d));
    });
  }
  function logOutcome(c, dueMs, nextLabel) {
    const before = snapshot();
    const w = S.ws;
    const entry = { time: w.startedAt, name: c.name, company: c.company, outcome: w.outcome, secs: w.secs, next: dueMs ? 'Follow-up: ' + nextLabel : nextLabel };
    S.log.push(entry);
    c.since = 0;
    if (dueMs) { c.status = 'followup'; c.due = dueMs; } else { c.status = 'done'; c.due = null; }
    if (w.outcome === 'Wrong number') c.history.unshift({ when: 'Today', text: 'Number marked as wrong. Needs a new number.' });
    else if (w.outcome !== 'Connected') c.history.unshift({ when: 'Today', text: w.outcome + '. ' + entry.next + '.' });
    const msg = 'Logged on this page: ' + c.name + ', ' + w.outcome + '. ' + (dueMs ? 'Reminder ' + nextLabel + '.' : 'No follow-up.');
    if (w.outcome === 'Connected') {
      S.ws = Object.assign({}, w, { stage: 'review', summary: draftSummary(c, w, entry.next), confirmed: false, edited: false, finished: false, logIndex: S.log.length - 1 });
    } else {
      const nx = visibleNext();
      S.ws = nx ? { stage: 'ready', id: nx.id, lastLogged: msg + ' Next up: ' + nx.name + '.' } : { stage: 'empty', id: null };
    }
    renderAll(); focusWork();
    Demo.toast(msg, { type: 'ok', undo: () => { S = JSON.parse(before); S.ws.stage = 'outcome'; renderAll(); focusWork(); Demo.announce('Outcome removed. Choose again.'); } });
  }

  /* ---------- post-call review ---------- */
  function draftSummary(c, w, nextLabel) {
    const first = c.name.split(' ')[0];
    const parts = [];
    parts.push(first + ' (' + c.role.toLowerCase() + ', ' + c.company + ') took the call about: ' + c.reason.charAt(0).toLowerCase() + c.reason.slice(1) + '.');
    if (w.checks.process) parts.push('We went through how they handle this today.');
    if (w.checks.dm) parts.push('Decision maker confirmed on the call.'); else parts.push('Decision maker not yet confirmed.');
    if (w.objections.length) parts.push('Raised: ' + w.objections.map(o => o.text.charAt(0).toLowerCase() + o.text.slice(1)).join('; ') + '.');
    if (w.notes.trim()) parts.push('Notes: ' + w.notes.trim().replace(/\s+/g, ' ') + (/[.!?]$/.test(w.notes.trim()) ? '' : '.'));
    parts.push(w.checks.next ? 'Next step agreed. ' + nextLabel + '.' : 'No next step agreed on the call. ' + nextLabel + '.');
    return parts.join(' ');
  }
  function score(w) {
    const rows = SCRIPT.map(s => ({ label: s.label, max: s.pts, got: w.checks[s.key] ? s.pts : 0, key: s.key }));
    const n = w.objections.length, h = w.objections.filter(o => o.handled).length;
    rows.push({ label: n ? 'Objections handled (' + h + ' of ' + n + ')' : 'Objections handled (none raised)', max: OBJ_PTS, got: n ? Math.round(OBJ_PTS * h / n) : OBJ_PTS, key: 'obj' });
    return { rows, total: rows.reduce((a, r) => a + r.got, 0) };
  }
  function renderReview(el, c) {
    const w = S.ws, sc = score(w);
    const open = w.objections.filter(o => !o.handled).length;
    el.innerHTML = '<div class="review">' + contactHead(c, '<span class="chip-ok">Connected · <span class="num">' + fmtDur(w.secs) + '</span></span>') +
      '<div class="rev-grid">' +
      '<div class="card sum"><div class="card-h"><h3><label for="sumText">Call summary</label></h3><span class="ai-tag">' + (w.edited ? 'Edited by you' : 'AI draft (sample)') + '</span></div>' +
      '<p class="muted small">Drafted from your checklist, objections and notes. Check it and edit anything that is wrong. The call and reminder are already logged on this page; only this summary waits for your confirmation.</p>' +
      '<textarea id="sumText" rows="7"' + (w.confirmed ? ' readonly' : '') + '>' + esc(w.summary) + '</textarea>' +
      '<div class="row gap">' + (w.confirmed ? '<span class="ok-line" role="status">Summary confirmed at ' + esc(w.confirmedAt) + '</span><button type="button" class="btn ghost" id="sumEdit">Edit again</button>' : '<button type="button" class="btn primary" id="sumOk">Confirm summary</button><span class="muted small">Required before you finish</span>') + '</div></div>' +
      '<div class="card score"><div class="card-h"><h3>Script score</h3></div>' +
      '<div class="ring-wrap"><svg viewBox="0 0 100 100" class="ring" aria-hidden="true"><circle cx="50" cy="50" r="42" class="ring-bg"/><circle cx="50" cy="50" r="42" class="ring-fg" id="ringFg" pathLength="100"/></svg><div class="ring-n"><b id="scoreN">' + sc.total + '</b><span>of 100</span></div></div>' +
      '<ul class="score-rows">' + sc.rows.map(r => '<li class="' + (r.got === r.max ? 'full' : r.got === 0 ? 'zero' : 'part') + '">' +
        (r.key !== 'obj' ? '<label class="check sm"><input type="checkbox" data-rcheck="' + r.key + '"' + (r.got ? ' checked' : '') + (w.finished ? ' disabled' : '') + '><span>' + esc(r.label) + '</span></label>' : '<span class="obj-row">' + esc(r.label) + '</span>') +
        '<span class="pts num">' + r.got + ' / ' + r.max + '</span></li>').join('') + '</ul>' +
      '<p class="muted small">Built from the checklist above, so every point can be traced. Correct a tick if it is wrong; a person reviews every score.</p></div>' +
      '<div class="card objs"><div class="card-h"><h3>Objections</h3><span class="cnt' + (open ? ' open' : '') + '">' + (w.objections.length ? open + ' open' : 'None raised') + '</span></div>' +
      (w.objections.length ? '<ul class="obj-list">' + w.objections.map((o, i) => '<li class="' + (o.handled ? 'h' : '') + '"><span class="ot">' + esc(o.text) + '</span><span class="st">' + (o.handled ? 'Handled' : 'Open') + '</span><button type="button" class="btn ghost sm" data-ob="' + i + '"' + (w.finished ? ' disabled' : '') + '>' + (o.handled ? 'Reopen' : 'Mark handled') + '<span class="sr-only">: ' + esc(o.text) + '</span></button></li>').join('') + '</ul>'
        : '<p class="muted small">No objections were noted during the call.</p>') +
      (open ? '<p class="muted small">Open objections stay on ' + esc(c.name.split(' ')[0]) + '\'s record until someone marks them handled.</p>' : '') + '</div>' +
      '</div>' +
      '<div class="finish">' + (w.finished ? '<p class="ok-line">Saved to this demo page only. </p><button type="button" class="btn primary" id="goNext">Next contact</button>'
        : '<button type="button" class="btn primary" id="finish"' + (w.confirmed ? '' : ' aria-disabled="true"') + '>Finish and save to contact</button><span class="muted small" id="finishWhy">' + (w.confirmed ? 'Saves the summary, score and objections to this contact.' : 'Confirm the summary first.') + '</span>') + '</div>' +
      '</div>';
    const fg = $('#ringFg'); fg.style.strokeDashoffset = String(100 - sc.total);
    const ta = $('#sumText');
    ta.addEventListener('input', () => { w.summary = ta.value; if (!w.edited) { w.edited = true; el.querySelector('.ai-tag').textContent = 'Edited by you'; } });
    const ok = $('#sumOk');
    if (ok) ok.addEventListener('click', () => {
      if (!w.summary.trim()) { Demo.toast('The summary is empty. Write at least one line, then confirm.', { type: 'err' }); ta.focus(); return; }
      w.confirmed = true; w.confirmedAt = hm(now()); renderWork(); $('#finish').focus();
      Demo.toast('Summary confirmed. It stays in this page only.', { type: 'ok' });
    });
    const ed = $('#sumEdit'); if (ed) ed.addEventListener('click', () => { if (w.finished) return; w.confirmed = false; renderWork(); $('#sumText').focus(); });
    if (ed && w.finished) ed.remove();
    el.querySelectorAll('[data-rcheck]').forEach(i => i.addEventListener('change', () => { w.checks[i.dataset.rcheck] = i.checked; rerenderKeep('[data-rcheck="' + i.dataset.rcheck + '"]'); Demo.announce('Script score now ' + score(w).total + ' of 100'); }));
    el.querySelectorAll('[data-ob]').forEach(b => b.addEventListener('click', () => {
      const o = w.objections[+b.dataset.ob]; o.handled = !o.handled;
      rerenderKeep('[data-ob="' + b.dataset.ob + '"]');
      Demo.announce((o.handled ? 'Marked handled: ' : 'Reopened: ') + o.text + '. Script score ' + score(w).total + ' of 100');
    }));
    const fin = $('#finish');
    if (fin) fin.addEventListener('click', () => {
      if (!w.confirmed) { Demo.toast('Confirm the summary first, then finish.', { type: 'err' }); ta.focus(); return; }
      finishReview(c);
    });
    const gn = $('#goNext'); if (gn) gn.addEventListener('click', () => { const nx = visibleNext(); S.ws = nx ? { stage: 'ready', id: nx.id } : { stage: 'empty', id: null }; renderAll(); focusWork(); });
  }
  function rerenderKeep(sel) { renderWork(); const e = document.querySelector(sel); if (e) e.focus(); }
  function finishReview(c) {
    const before = snapshot(), w = S.ws, sc = score(w);
    c.history.unshift({ when: 'Today', text: 'Connected (' + fmtDur(w.secs) + '), script score ' + sc.total + '. ' + w.summary });
    c.openObjections = w.objections.filter(o => !o.handled).map(o => o.text);
    if (S.log[w.logIndex]) S.log[w.logIndex].summary = true;
    w.finished = true;
    renderAll();
    const nb = $('#goNext'); if (nb) nb.focus();
    Demo.toast('Saved to ' + c.name + '\'s record in this demo. ' + (c.openObjections.length ? c.openObjections.length + ' objection(s) left open.' : 'No open objections.'), { type: 'ok', undo: () => { S = JSON.parse(before); renderAll(); focusWork(); } });
  }

  function renderAll() { renderQueue(); renderWork(); renderStats(); }

  /* ---------- wiring ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    $('#qList').addEventListener('click', e => { const b = e.target.closest('.q-item'); if (b) select(+b.dataset.id, true); });
    $('#qSearch').addEventListener('input', e => { S.q = e.target.value; renderQueue(); });
    $('#qPriority').addEventListener('change', e => { S.pri = e.target.value; renderQueue(); });
    $('#qSort').addEventListener('change', e => { S.sort = e.target.value; renderQueue(); Demo.announce('Sorted by ' + e.target.selectedOptions[0].text); });
    document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { S.view = b.dataset.view; if (S.view === 'followup' && S.sort === 'priority') { S.sort = 'due'; $('#qSort').value = 'due'; } renderQueue(); Demo.announce(b.textContent.trim().replace(/\s+/g, ' ')); }));
    renderAll();
    setInterval(() => { if (S.view === 'followup') renderQueue(); }, 30000);
  });
})();
