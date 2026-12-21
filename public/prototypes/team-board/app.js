/* Team board prototype. Everything below is invented sample data kept in memory.
   Nothing is saved, sent or connected; "Reset demo" reloads the page. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lastToast = null;
  const toast = (msg, opts) => { if (lastToast) lastToast(); lastToast = Demo.toast(msg, opts); };
  const now = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  const STATUS = [['week', 'This week'], ['doing', 'In progress'], ['done', 'Done']];
  const statusName = k => STATUS.find(s => s[0] === k)[1];
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Next Mon'];
  const TODAY = 2;
  const dueLabel = i => i === TODAY ? 'Today' : DAYS[i];

  const PROJECTS = [
    { id: 'atlas', name: 'Atlas portal', note: 'for Kestrel Foods (fictional)', color: '#0E7490' },
    { id: 'clinic', name: 'Clinic app', note: 'for Bluepine Clinics (fictional)', color: '#7C3AED' },
    { id: 'fin', name: 'Finance', note: 'internal', color: '#0F7A47' },
    { id: 'int', name: 'Internal', note: 'team work', color: '#9A5B05' }
  ];
  const proj = id => PROJECTS.find(p => p.id === id);

  const PEOPLE = [
    { id: 'asha', name: 'Asha Menon', role: 'Project lead', avail: 32, color: '#0E7490' },
    { id: 'ben', name: 'Ben Thomas', role: 'Developer', avail: 36, color: '#1D4ED8' },
    { id: 'chitra', name: 'Chitra Rao', role: 'Designer', avail: 30, color: '#7C3AED' },
    { id: 'dev', name: 'Dev Malhotra', role: 'QA analyst', avail: 36, color: '#B4233F' },
    { id: 'farah', name: 'Farah Khan', role: 'Account manager', avail: 24, color: '#9A5B05' },
    { id: 'gautam', name: 'Gautam Iyer', role: 'Finance associate', avail: 32, color: '#0F7A47' }
  ];
  const person = id => PEOPLE.find(p => p.id === id);
  const initials = n => n.split(' ').map(w => w[0]).join('');

  // [title, project, owner, status, due index, estimate hours]
  const SEED = [
    ['Atlas: sprint plan', 'atlas', 'asha', 'doing', 2, 3],
    ['Kick-off notes for clinic app', 'clinic', 'asha', 'week', 3, 2],
    ['Weekly client update', 'atlas', 'asha', 'week', 4, 2],
    ['Review hiring brief', 'int', 'asha', 'done', 1, 1],
    ['Atlas: intake form', 'atlas', 'ben', 'week', 3, 8],
    ['Atlas: login fixes', 'atlas', 'ben', 'doing', 2, 6],
    ['Clinic app: booking API', 'clinic', 'ben', 'week', 4, 12],
    ['Clinic app: data model', 'clinic', 'ben', 'week', 5, 10],
    ['Code review backlog', 'int', 'ben', 'week', 4, 4],
    ['Clinic app: booking screens', 'clinic', 'chitra', 'doing', 3, 10],
    ['Atlas: form styles', 'atlas', 'chitra', 'week', 4, 6],
    ['Icon set refresh', 'int', 'chitra', 'done', 1, 4],
    ['Atlas: test plan', 'atlas', 'dev', 'week', 2, 5],
    ['Regression pass', 'atlas', 'dev', 'week', 4, 8],
    ['Clinic app: test cases', 'clinic', 'dev', 'week', 5, 6],
    ['Clinic app: scope call notes', 'clinic', 'farah', 'week', 1, 2],
    ['Renewal proposal for Kestrel Foods', 'atlas', 'farah', 'doing', 3, 6],
    ['Client survey', 'int', 'farah', 'week', 4, 3],
    ['Quarterly invoices', 'fin', 'gautam', 'doing', 3, 6],
    ['Payroll check', 'fin', 'gautam', 'week', 4, 4],
    ['Vendor onboarding', 'fin', 'gautam', 'week', 5, 3],
    ['Expense claims', 'fin', 'gautam', 'done', 0, 2]
  ];
  const tasks = SEED.map((r, i) => ({
    id: 't' + (i + 1), title: r[0], project: r[1], owner: r[2], status: r[3], due: r[4], est: r[5],
    history: [{ text: 'Created and assigned to ' + person(r[2]).name.split(' ')[0], meta: 'Asha Menon · Monday (sample)' }]
      .concat(r[3] !== 'week' ? [{ text: 'Moved to ' + statusName(r[3]), meta: person(r[2]).name + ' · Tuesday (sample)' }] : [])
  }));
  const task = id => tasks.find(t => t.id === id);

  const missing = [
    { id: 'ben', last: 'Monday', queued: false },
    { id: 'farah', last: 'Friday last week', queued: false }
  ];

  let filter = 'all';
  let selPerson = 'asha';
  const undoStack = [];
  let lastMoved = null;
  let openTaskId = null;

  /* ---------- capacity ---------- */
  const planned = pid => tasks.filter(t => t.owner === pid && t.status !== 'done').reduce((a, t) => a + t.est, 0);

  /* ---------- rendering ---------- */
  const lanesEl = $('#lanes');

  function cardHTML(t) {
    const p = proj(t.project);
    const late = t.status !== 'done' && t.due < TODAY;
    return `<article class="card${t.status === 'done' ? ' done' : ''}" draggable="true" data-id="${t.id}" aria-label="${esc(t.title)}">
      <div class="c-proj"><span class="pdot" data-pc="${p.color}" aria-hidden="true"></span>${esc(p.name)}</div>
      <button type="button" class="t-title" data-open="${t.id}">${esc(t.title)}</button>
      <div class="c-meta"><span class="est" title="Estimate">${t.est}h</span><span class="due${late ? ' late' : ''}">${late ? 'Overdue: ' : 'Due '}${dueLabel(t.due)}</span>
      <button type="button" class="mv" data-move="${t.id}" aria-haspopup="true" aria-expanded="false">Move<span class="sr-only"> ${esc(t.title)}</span></button></div></article>`;
  }

  function render() {
    lanesEl.innerHTML = PEOPLE.map(pp => {
      const pl = planned(pp.id), over = pl > pp.avail;
      const miss = missing.find(m => m.id === pp.id);
      const cells = STATUS.map(([k, label]) => {
        const list = tasks.filter(t => t.owner === pp.id && t.status === k);
        const shown = list.filter(t => filter === 'all' || t.project === filter);
        const empty = list.length === 0 ? 'Nothing here' : (filter !== 'all' ? 'No ' + proj(filter).name + ' tasks' : '');
        return `<div class="cell" data-owner="${pp.id}" data-status="${k}" role="group" aria-label="${esc(pp.name)}, ${label}">
          <div class="cell-h"><span>${label}</span><span>${shown.length}</span></div>
          ${shown.length ? shown.map(cardHTML).join('') : `<p class="cell-empty">${empty}</p>`}</div>`;
      }).join('');
      return `<section class="lane${pp.id === selPerson ? ' sel' : ''}" id="lane-${pp.id}" tabindex="-1" aria-label="${esc(pp.name)}">
        <div class="who-cell">
          <div class="who-top"><span class="av" data-avc="${pp.color}" aria-hidden="true">${initials(pp.name)}</span><div><b>${esc(pp.name)}</b><span class="role">${esc(pp.role)} (illustrative)</span></div></div>
          <div class="cap${over ? ' over' : ''}">
            <div class="cap-bar" role="img" aria-label="${pl} of ${pp.avail} hours planned${over ? ', over capacity by ' + (pl - pp.avail) + ' hours' : ''}"><i data-w="${Math.min(100, pl / pp.avail * 100)}"></i></div>
            <div class="cap-txt"><span>${pl}h of ${pp.avail}h planned</span>${over ? `<span class="warn">Over by ${pl - pp.avail}h</span>` : `<span class="ok">${pp.avail - pl}h free</span>`}</div>
          </div>
          ${miss ? `<span class="ts-badge${miss.queued ? ' queued' : ''}">${miss.queued ? 'Reminder queued (demo)' : 'No timesheet for Tuesday'}</span>` : ''}
        </div>${cells}</section>`;
    }).join('');
    // CSP-safe dynamic styles
    lanesEl.querySelectorAll('[data-pc]').forEach(el => el.style.setProperty('--pc', el.dataset.pc));
    lanesEl.querySelectorAll('.card').forEach(el => el.style.setProperty('--pc', proj(task(el.dataset.id).project).color));
    lanesEl.querySelectorAll('[data-avc]').forEach(el => el.style.setProperty('--avc', el.dataset.avc));
    lanesEl.querySelectorAll('.cap-bar i').forEach(el => { el.style.transform = 'scaleX(' + (el.dataset.w / 100) + ')'; });
    if (lastMoved) { const c = lanesEl.querySelector(`.card[data-id="${lastMoved}"]`); if (c) c.classList.add('moved'); lastMoved = null; }
    renderChips(); renderSwitcher(); renderTs(); renderSummary();
    $('#undoBtn').disabled = undoStack.length === 0;
    if (openTaskId) fillDetail(task(openTaskId));
    markOpen();
  }

  function renderSummary() {
    const open = tasks.filter(t => t.status !== 'done').length;
    const overs = PEOPLE.filter(p => planned(p.id) > p.avail).length;
    $('#sumLine').textContent = `${open} open tasks · ${overs ? overs + (overs === 1 ? ' person' : ' people') + ' over capacity' : 'nobody over capacity'}`;
  }

  function renderChips() {
    const chips = [{ id: 'all', name: 'All projects', color: null }].concat(PROJECTS);
    $('#chips').innerHTML = chips.map(c => {
      const n = c.id === 'all' ? tasks.length : tasks.filter(t => t.project === c.id).length;
      return `<button type="button" class="chip" data-filter="${c.id}" aria-pressed="${filter === c.id}">${c.color ? `<span class="pdot" data-pc="${c.color}" aria-hidden="true"></span>` : ''}${esc(c.name)} <span class="n" aria-label="${n} tasks">${n}</span></button>`;
    }).join('');
    $('#chips').querySelectorAll('[data-pc]').forEach(el => el.style.setProperty('--pc', el.dataset.pc));
    const fs = $('#filterStatus');
    if (filter === 'all') fs.innerHTML = '';
    else {
      const n = tasks.filter(t => t.project === filter).length;
      fs.innerHTML = `Showing <b>${esc(proj(filter).name)}</b> only · ${n} task${n === 1 ? '' : 's'} · <button type="button" data-filter="all">Clear filter</button>`;
    }
  }

  function renderSwitcher() {
    $('#switcher').innerHTML = PEOPLE.map(p => {
      const pl = planned(p.id), over = pl > p.avail;
      return `<button type="button" data-person="${p.id}" class="${over ? 'over' : ''}" aria-pressed="${p.id === selPerson}"><span class="av" data-avc="${p.color}" aria-hidden="true">${initials(p.name)}</span><span>${esc(p.name.split(' ')[0])}<small>${pl}h of ${p.avail}h${over ? ' · over' : ''}</small></span></button>`;
    }).join('');
    $('#switcher').querySelectorAll('[data-avc]').forEach(el => el.style.setProperty('--avc', el.dataset.avc));
  }

  function renderTs() {
    const pending = missing.filter(m => !m.queued);
    const flag = $('#tsFlag');
    flag.classList.toggle('clear', pending.length === 0);
    $('#tsFlagText').textContent = pending.length ? `${pending.length} missing timesheet${pending.length === 1 ? '' : 's'}` : 'Reminders queued (demo)';
    $('#tsList').innerHTML = missing.map(m => {
      const p = person(m.id);
      return `<li><div class="who"><b>${esc(p.name)}</b><span>${esc(p.role)} · last logged ${m.last}</span></div>
        ${m.queued ? `<span class="state">Reminder queued (demo, nothing sent)</span><button type="button" class="btn ghost" data-unqueue="${m.id}">Undo</button>` : `<button type="button" class="btn" data-remind="${m.id}">Send reminder<span class="sr-only"> to ${esc(p.name)}</span></button>`}</li>`;
    }).join('');
    $('#tsAll').disabled = pending.length === 0;
  }

  /* ---------- changes ---------- */
  function change(id, patch, source) {
    const t = task(id); if (!t) return;
    const before = { owner: t.owner, status: t.status, due: t.due };
    const parts = [];
    if (patch.status && patch.status !== t.status) parts.push(`moved from ${statusName(t.status)} to ${statusName(patch.status)}`);
    if (patch.owner && patch.owner !== t.owner) parts.push(`reassigned from ${person(t.owner).name.split(' ')[0]} to ${person(patch.owner).name.split(' ')[0]}`);
    if (patch.due !== undefined && patch.due !== t.due) parts.push(`due date changed from ${dueLabel(t.due)} to ${dueLabel(patch.due)}`);
    if (!parts.length) return;
    Object.assign(t, patch);
    const text = parts.join(', ');
    t.history.unshift({ text: text.charAt(0).toUpperCase() + text.slice(1), meta: `You · ${now()} · ${source}` });
    undoStack.push({ id, before, text });
    lastMoved = id;
    render();
    const overNote = PEOPLE.filter(p => planned(p.id) > p.avail).length;
    const msg = `"${t.title}" ${text}.` + (patch.due !== undefined && parts.some(p => p.startsWith('due')) ? ' Owner not notified (demo).' : '') ;
    toast(msg, { type: 'ok', undo: undoLast });
    return overNote;
  }

  function undoLast() {
    const u = undoStack.pop(); if (!u) return;
    const t = task(u.id);
    Object.assign(t, u.before);
    t.history.unshift({ text: 'Undone: ' + u.text, meta: `You · ${now()} · undo` });
    lastMoved = u.id;
    render();
    Demo.announce(`Undone. "${t.title}" is back with ${person(t.owner).name}, ${statusName(t.status)}.`);
  }

  /* ---------- drag and drop (mouse) ---------- */
  let dragId = null;
  lanesEl.addEventListener('dragstart', e => {
    const c = e.target.closest && e.target.closest('.card'); if (!c) return;
    dragId = c.dataset.id; c.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId);
  });
  lanesEl.addEventListener('dragend', e => { const c = e.target.closest && e.target.closest('.card'); if (c) c.classList.remove('dragging'); lanesEl.querySelectorAll('.cell.over').forEach(x => x.classList.remove('over')); });
  lanesEl.addEventListener('dragover', e => {
    const cell = e.target.closest('.cell'); if (!cell || !dragId) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    lanesEl.querySelectorAll('.cell.over').forEach(x => x !== cell && x.classList.remove('over'));
    cell.classList.add('over');
  });
  lanesEl.addEventListener('dragleave', e => { const cell = e.target.closest('.cell'); if (cell && !cell.contains(e.relatedTarget)) cell.classList.remove('over'); });
  lanesEl.addEventListener('drop', e => {
    const cell = e.target.closest('.cell'); if (!cell) return;
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || dragId; dragId = null;
    cell.classList.remove('over');
    change(id, { owner: cell.dataset.owner, status: cell.dataset.status }, 'drag');
  });

  /* ---------- move menu (keyboard and touch alternative to drag) ---------- */
  const menu = $('#moveMenu');
  let menuFor = null, menuTrigger = null;
  function openMenu(id, trigger) {
    const t = task(id); menuFor = id; menuTrigger = trigger;
    $('#mmTitle').textContent = 'Move "' + t.title + '"';
    $('#mmStatus').innerHTML = STATUS.map(([k, l]) => `<button type="button" data-ms="${k}"${k === t.status ? ' aria-current="true"' : ''}>${l}${k === t.status ? '<small>current</small>' : ''}</button>`).join('');
    $('#mmPeople').innerHTML = PEOPLE.map(p => { const pl = planned(p.id); return `<button type="button" data-mp="${p.id}"${p.id === t.owner ? ' aria-current="true"' : ''}>${esc(p.name)}<small>${p.id === t.owner ? 'current' : pl + 'h of ' + p.avail + 'h'}</small></button>`; }).join('');
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    const r = trigger.getBoundingClientRect(), mw = menu.offsetWidth, mh = menu.offsetHeight;
    let left = Math.min(r.left, innerWidth - mw - 12); left = Math.max(12, left);
    let top = r.bottom + 6; if (top + mh > innerHeight - 12) top = Math.max(12, r.top - mh - 6);
    menu.style.left = left + 'px'; menu.style.top = top + 'px';
    const first = menu.querySelector('button:not([aria-current])'); if (first) first.focus();
  }
  function closeMenu(refocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    if (menuTrigger) { menuTrigger.setAttribute('aria-expanded', 'false'); if (refocus && document.contains(menuTrigger)) menuTrigger.focus(); }
    menuFor = null;
  }
  menu.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-current') === 'true') return;
    const id = menuFor; closeMenu(false);
    if (b.dataset.ms) change(id, { status: b.dataset.ms }, 'Move menu');
    if (b.dataset.mp) change(id, { owner: b.dataset.mp }, 'Move menu');
    focusCard(id);
  });
  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
    else if (e.key === 'Tab') closeMenu(false);
  });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest('[data-move]')) closeMenu(false); });
  window.addEventListener('resize', () => closeMenu(false));

  function focusCard(id) {
    const t = task(id);
    if (matchMedia('(max-width:760px)').matches && t.owner !== selPerson) { const l = $('#lane-' + selPerson); if (l) l.focus(); return; }
    const b = lanesEl.querySelector(`[data-open="${id}"]`);
    if (b) b.focus(); else { const l = $('#lane-' + t.owner); if (l) l.focus(); }
  }

  /* ---------- board clicks ---------- */
  lanesEl.addEventListener('click', e => {
    const mv = e.target.closest('[data-move]');
    if (mv) { if (menuFor === mv.dataset.move && !menu.hidden) closeMenu(true); else openMenu(mv.dataset.move, mv); return; }
    const op = e.target.closest('[data-open]');
    if (op) openDetail(op.dataset.open);
  });
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-filter]');
    if (f) { setFilter(f.dataset.filter); return; }
    const sp = e.target.closest('[data-person]');
    if (sp) { selPerson = sp.dataset.person; render(); const b = $(`#switcher [data-person="${selPerson}"]`); if (b) b.focus(); Demo.announce('Showing ' + person(selPerson).name + "'s lane"); }
  });
  function setFilter(id) {
    filter = id; render();
    const n = id === 'all' ? tasks.length : tasks.filter(t => t.project === id).length;
    Demo.announce(id === 'all' ? 'Filter cleared. Showing all ' + n + ' tasks.' : 'Showing ' + proj(id).name + ': ' + n + ' tasks.');
    const b = $(`#chips [data-filter="${id}"]`); if (b) b.focus();
  }
  $('#undoBtn').addEventListener('click', undoLast);

  /* ---------- missing timesheets ---------- */
  $('#tsFlag').addEventListener('click', () => {
    const p = $('#tsPanel'), open = p.hidden; p.hidden = !open; $('#tsFlag').setAttribute('aria-expanded', String(open));
  });
  function queue(ids) {
    const changed = missing.filter(m => ids.includes(m.id) && !m.queued);
    if (!changed.length) return;
    changed.forEach(m => { m.queued = true; });
    render();
    const names = changed.map(m => person(m.id).name.split(' ')[0]).join(' and ');
    toast(`Reminder queued for ${names} (demo, nothing sent)`, { type: 'info', undo: () => { changed.forEach(m => { m.queued = false; }); render(); } });
  }
  $('#tsPanel').addEventListener('click', e => {
    const r = e.target.closest('[data-remind]'); if (r) { queue([r.dataset.remind]); const u = $(`[data-unqueue="${r.dataset.remind}"]`); if (u) u.focus(); return; }
    const u = e.target.closest('[data-unqueue]'); if (u) { const m = missing.find(x => x.id === u.dataset.unqueue); m.queued = false; render(); Demo.announce('Reminder removed from the queue'); const b = $(`[data-remind="${m.id}"]`); if (b) b.focus(); }
  });
  $('#tsAll').addEventListener('click', () => queue(missing.map(m => m.id)));

  /* ---------- detail panel ---------- */
  const drawer = $('#detail');
  let detailReturn = null;
  function openDetail(id) {
    openTaskId = id; detailReturn = document.activeElement;
    const bn = document.querySelector(".demo-banner"); drawer.style.top = Math.max(0, bn ? bn.getBoundingClientRect().bottom : 0) + "px";
    drawer.hidden = false; fillDetail(task(id)); markOpen();
    $('#dClose').focus();
  }
  function fillDetail(t) {
    const p = proj(t.project);
    $('#dProj').innerHTML = `<span class="pdot" aria-hidden="true"></span>${esc(p.name)}`;
    $('#dProj .pdot').style.setProperty('--pc', p.color);
    $('#dTitle').textContent = t.title;
    $('#dEst').textContent = t.est + ' hours';
    $('#dProj2').textContent = p.name + ' (' + p.note + ')';
    $('#dStatus').innerHTML = STATUS.map(([k, l]) => `<option value="${k}"${k === t.status ? ' selected' : ''}>${l}</option>`).join('');
    $('#dOwner').innerHTML = PEOPLE.map(pp => `<option value="${pp.id}"${pp.id === t.owner ? ' selected' : ''}>${esc(pp.name)} (${planned(pp.id)}h of ${pp.avail}h)</option>`).join('');
    $('#dDue').innerHTML = DAYS.map((d, i) => `<option value="${i}"${i === t.due ? ' selected' : ''}>${i === TODAY ? 'Wed (today)' : d}</option>`).join('');
    $('#dHist').innerHTML = t.history.map(h => `<li>${esc(h.text)}<small>${esc(h.meta)}</small></li>`).join('');
  }
  function markOpen() { lanesEl.querySelectorAll(".card").forEach(c => c.classList.toggle("is-open", c.dataset.id === openTaskId)); }
  function closeDetail() {
    if (drawer.hidden) return;
    drawer.hidden = true; const id = openTaskId; openTaskId = null; markOpen();
    const b = id && lanesEl.querySelector(`[data-open="${id}"]`);
    (b || (detailReturn && document.contains(detailReturn) ? detailReturn : $('#main'))).focus();
  }
  $('#dClose').addEventListener('click', closeDetail);
  $('#dStatus').addEventListener('change', e => change(openTaskId, { status: e.target.value }, 'detail panel'));
  $('#dOwner').addEventListener('change', e => change(openTaskId, { owner: e.target.value }, 'detail panel'));
  $('#dDue').addEventListener('change', e => change(openTaskId, { due: +e.target.value }, 'detail panel'));
  drawer.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closeDetail(); } });

  /* ---------- quick search ---------- */
  const dlg = $('#search'), sInput = $('#sInput'), sList = $('#sList');
  let results = [], active = 0, searchReturn = null;
  function hl(text, q) {
    if (!q) return esc(text);
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }
  function runSearch() {
    const q = sInput.value.trim();
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const match = s => words.every(w => s.toLowerCase().includes(w));
    const tRes = tasks.filter(t => !q || match(t.title + ' ' + proj(t.project).name + ' ' + person(t.owner).name)).slice(0, q ? 6 : 4)
      .map(t => ({ kind: 'Task', id: t.id, label: t.title, sub: `${proj(t.project).name} · ${person(t.owner).name} · ${statusName(t.status)} · due ${dueLabel(t.due)}` }));
    const pRes = PEOPLE.filter(p => q && match(p.name + ' ' + p.role)).map(p => ({ kind: 'Person', id: p.id, label: p.name, sub: `${p.role} · ${planned(p.id)}h of ${p.avail}h planned` }));
    const jRes = PROJECTS.filter(p => q && match(p.name + ' ' + p.note)).map(p => ({ kind: 'Project', id: p.id, label: p.name, sub: `Filter the board · ${tasks.filter(t => t.project === p.id).length} tasks` }));
    results = pRes.concat(jRes, tRes);
    active = 0;
    if (!results.length) {
      sList.innerHTML = `<li class="s-empty" role="presentation">No tasks, people or projects match "${esc(q)}". Try a first name, "atlas" or "invoices".</li>`;
      sInput.removeAttribute('aria-activedescendant');
      return;
    }
    let lastKind = '';
    sList.innerHTML = results.map((r, i) => {
      const head = r.kind !== lastKind ? `<li class="grp" role="presentation">${q ? r.kind === 'Person' ? 'People' : r.kind + 's' : 'Suggested tasks'}</li>` : '';
      lastKind = r.kind;
      return head + `<li role="option" id="sr-${i}" data-i="${i}" aria-selected="${i === active}"><span class="k">${r.kind}</span><span class="main"><b>${hl(r.label, words[0] || '')}</b><span>${esc(r.sub)}</span></span></li>`;
    }).join('');
    sInput.setAttribute('aria-activedescendant', 'sr-0');
  }
  function setActive(i) {
    if (!results.length) return;
    active = (i + results.length) % results.length;
    sList.querySelectorAll('[role=option]').forEach(o => o.setAttribute('aria-selected', String(+o.dataset.i === active)));
    sInput.setAttribute('aria-activedescendant', 'sr-' + active);
    const el = $('#sr-' + active); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function openSearch() {
    if (dlg.open) { sInput.focus(); return; }
    closeMenu(false);
    searchReturn = document.activeElement;
    sInput.value = ''; runSearch();
    dlg.showModal(); sInput.focus();
  }
  function closeSearch(refocus = true) { if (!dlg.open) return; dlg.close(); if (refocus && searchReturn && document.contains(searchReturn)) searchReturn.focus(); }
  function choose(r) {
    closeSearch(false);
    if (r.kind === 'Task') {
      const t = task(r.id);
      if (filter !== 'all' && t.project !== filter) filter = 'all';
      selPerson = t.owner; render(); openDetail(r.id);
    } else if (r.kind === 'Person') {
      selPerson = r.id; render();
      const l = $('#lane-' + r.id); l.scrollIntoView({ block: 'center', behavior: Demo.reducedMotion() ? 'auto' : 'smooth' }); l.focus();
      l.classList.remove('flash'); void l.offsetWidth; l.classList.add('flash');
      Demo.announce('Showing ' + person(r.id).name);
    } else setFilter(r.id);
  }
  sInput.addEventListener('input', runSearch);
  sInput.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (results[active]) choose(results[active]); }
  });
  sList.addEventListener('click', e => { const o = e.target.closest('[role=option]'); if (o) choose(results[+o.dataset.i]); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); closeSearch(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) closeSearch(); });
  $('#sClose').addEventListener('click', () => closeSearch());
  $('#openSearch').addEventListener('click', openSearch);
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    else if (e.key === '/' && !typing && !dlg.open) { e.preventDefault(); openSearch(); }
    else if (e.key === 'Escape' && !menu.hidden) closeMenu(true);
    else if (e.key === 'Escape' && !drawer.hidden && !dlg.open) closeDetail();
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) $('#openSearch kbd').textContent = '⌘ K';

  render();
})();
