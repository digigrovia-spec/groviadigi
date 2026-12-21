/* Review console prototype. All data is fictional and lives in memory only.
   Nothing is sent, saved or connected. Approving only changes a status on this page. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  }
  const T = d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const ago = m => new Date(Date.now() - m * 60000);
  const toast = (m, o) => window.Demo ? window.Demo.toast(m, o) : null;
  const announce = m => window.Demo && window.Demo.announce(m);
  const reduced = () => window.Demo ? window.Demo.reducedMotion() : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 860px)');

  const ME = 'Asha (you)';
  const CAP = 25;
  const CONF_SOURCES = ['Call notes (sample)', 'Email from the prospect (sample)', 'Company website (sample)', 'Sample industry directory'];

  /* ---------- fictional data ---------- */
  let seq = 0;
  function mk(o) {
    const first = o.name.split(' ')[0];
    const facts = [
      { k: 'Company', v: o.company + ' (fictional)', src: 'Company website (sample)', date: o.d1 || '18 Dec', conf: 3 },
      { k: 'Role', v: o.role, src: 'Public profile (sample)', date: o.d1 || '18 Dec', conf: 3 },
      { k: 'Team size', v: o.size, src: 'Sample industry directory', date: '17 Dec', conf: 2 },
      { k: 'Recent activity', v: o.signal, src: 'Website form (sample)', date: o.d2 || '19 Dec', conf: 3 },
      { k: 'Work email', v: o.email, src: 'Website form (sample)', date: o.d2 || '19 Dec', conf: 3 },
      { k: 'Phone', v: o.phone, src: 'Company website (sample)', date: o.d1 || '18 Dec', conf: 2 }
    ];
    const lines = [o.hook];
    (o.flags || []).forEach(f => {
      facts.splice(3, 0, { k: f.k, v: f.v, src: null, conf: 1, flag: true, sentence: f.sentence });
      lines.push(f.sentence);
    });
    lines.push(o.pain);
    const body = `Hi ${first},\n\n${lines.join(' ')}\n\n${o.ask}\n\nBest regards,\nAsha\nSample Studio (demo)`;
    return { id: 'p' + (++seq), name: o.name, role: o.role, company: o.company, city: o.city, email: o.email, status: o.status || 'review',
      reason: o.reason || '', facts, subject: o.subject, body, aiBody: body, aiSubject: o.subject, at: ago(o.mins || 30) };
  }
  const SEED = [
    { name: 'Leena Rao', role: 'Operations head', company: 'Fernway Studios', city: 'Pune', size: '11 to 50 staff', signal: 'Downloaded the order-handling checklist', email: 'leena.rao@example.com', phone: '+91 55500 10421', mins: 12,
      subject: 'Re-typing orders into two systems', hook: 'Thanks for downloading the order-handling checklist last week.', pain: 'You mentioned your team re-types orders into two systems, which is often the slowest step.', ask: 'Would a short call this week help to see whether that step can be automated?' },
    { name: 'Omar Khan', role: 'Founder', company: 'Kestrel Foods', city: 'Jaipur', size: '51 to 200 staff', signal: 'Asked about delivery tracking on the contact form', email: 'omar.khan@example.com', phone: '+91 55500 18830', mins: 26,
      subject: 'Delivery tracking question', hook: 'Thank you for your question about delivery tracking.', pain: 'Many food distributors we speak to still confirm drops by phone at the end of each day.', ask: 'If it helps, I can share a one-page outline of how tracking could fit your current process.' },
    { name: 'Tessa Roy', role: 'Practice manager', company: 'Bluepine Clinics', city: 'Kochi', size: '11 to 50 staff', signal: 'Attended the sample webinar on patient reminders', email: 'tessa.roy@example.com', phone: '+91 55500 22184', mins: 41,
      subject: 'Patient reminders after the webinar', hook: 'Thanks for joining the session on patient reminders.',
      flags: [{ k: 'Locations', v: 'Six clinics', sentence: 'Running six clinics on one booking sheet sounds like a lot of copying between sites.' }],
      pain: 'Missed appointments were the main question from clinics that day.', ask: 'Would a 20-minute call next week be useful to look at your reminder flow?' },
    { name: 'Vik Shah', role: 'Supply chain lead', company: 'Larkfield Logistics', city: 'Surat', size: '201 to 500 staff', signal: 'Read three posts on stock counts', email: 'vik.shah@example.com', phone: '+91 55500 30577', mins: 58,
      subject: 'Stock counts across sites', hook: 'I noticed you have been reading about stock counts.',
      flags: [{ k: 'Recent news', v: 'Opened a second warehouse', sentence: 'Congratulations on opening the second warehouse.' }],
      pain: 'Counting across two sites usually means two versions of the truth for a while.', ask: 'Would it help to compare notes on cycle counting in a short call?' },
    { name: 'Sara Iyer', role: 'Owner', company: 'Driftwood Dental', city: 'Mysuru', size: '1 to 10 staff', signal: 'Booked a call, then cancelled', email: 'sara.iyer@example.com', phone: '+91 55500 41290', mins: 77,
      subject: 'Picking up where we left off', hook: 'Sorry we missed each other earlier this month.',
      flags: [{ k: 'Current process', v: 'Paper intake forms', sentence: 'I understand new patients still fill in paper forms at the desk.' },
              { k: 'Budget', v: 'Approved for this quarter', sentence: 'It is good to hear a budget is set aside this quarter.' }],
      pain: 'Small practices often lose ten minutes per new patient on admin.', ask: 'Shall I suggest two times for a fresh call?' },
    { name: 'Arjun Mehta', role: 'Director', company: 'Northgate Tutors', city: 'Indore', size: '11 to 50 staff', signal: 'Downloaded the fee reminders guide', email: 'arjun.mehta@example.com', phone: '+91 55500 52018', mins: 96,
      subject: 'Fee reminders guide', hook: 'Thanks for downloading the guide on fee reminders.', pain: 'Chasing late fees by hand takes up a surprising share of a coordinator\'s week.', ask: 'Would a quick call help to see what could run on its own?' },
    { name: 'Mina Das', role: 'Finance manager', company: 'Copperleaf Interiors', city: 'Kolkata', size: '11 to 50 staff', signal: 'Replied to the invoice survey', email: 'mina.das@example.com', phone: '+91 55500 60346', mins: 140, status: 'approved',
      subject: 'Your invoice survey answers', hook: 'Thank you for answering the invoice survey.', pain: 'You said invoices wait for two sign-offs before they go out.', ask: 'Would a call on Thursday suit you to talk it through?' },
    { name: 'Kabir Sen', role: 'Head of admin', company: 'Ambergate Print', city: 'Nagpur', size: '51 to 200 staff', signal: 'Asked for a callback', email: 'kabir.sen@example.com', phone: '+91 55500 71153', mins: 170, status: 'approved',
      subject: 'Your callback request', hook: 'Thanks for asking us to call back.', pain: 'Job tickets moving between print and dispatch was the topic you raised.', ask: 'Does tomorrow afternoon work for a short call?' },
    { name: 'Nisha Pillai', role: 'Studio manager', company: 'Halcyon Fitness Studios', city: 'Chennai', size: '11 to 50 staff', signal: 'Signed up for the newsletter', email: 'nisha.pillai@example.com', phone: '+91 55500 80962', mins: 205, status: 'skipped', reason: 'Already a customer',
      subject: 'Class bookings', hook: 'Thanks for signing up for updates.', pain: 'Class bookings and memberships often live in two places.', ask: 'Would a short call help?' }
  ];
  const POOL = [
    { name: 'Ishaan Gill', role: 'Operations manager', company: 'Brightmoor Labs', city: 'Chandigarh', size: '51 to 200 staff', signal: 'Downloaded the sample report checklist', email: 'ishaan.gill@example.com', phone: '+91 55500 11872',
      subject: 'Sample report checklist', hook: 'Thanks for downloading the report checklist.', pain: 'Lab teams often copy results from one screen to another before a report goes out.', ask: 'Would a short call help to see which steps could be joined up?' },
    { name: 'Ananya Joshi', role: 'Office manager', company: 'Quillstone Legal', city: 'Ahmedabad', size: '11 to 50 staff', signal: 'Asked about document templates', email: 'ananya.joshi@example.com', phone: '+91 55500 23409',
      subject: 'Document templates', hook: 'Thank you for asking about document templates.', flags: [{ k: 'Tools in use', v: 'Uses three separate filing tools', sentence: 'Keeping files in three separate tools must make searching slow.' }],
      pain: 'Small firms usually rebuild the same letters many times a month.', ask: 'Would you like a short outline of how templates could work for you?' },
    { name: 'Farah Ali', role: 'Co-owner', company: 'Mossbank Nurseries', city: 'Bhopal', size: '1 to 10 staff', signal: 'Requested a price list', email: 'farah.ali@example.com', phone: '+91 55500 34621',
      subject: 'Your request', hook: 'Thanks for getting in touch.', pain: 'Seasonal orders can be hard to track on paper.', ask: 'Would a 15-minute call be useful?' },
    { name: 'Rohan Das', role: 'Fleet lead', company: 'Windrush Couriers', city: 'Lucknow', size: '51 to 200 staff', signal: 'Read the post on route sheets', email: 'rohan.das@example.com', phone: '+91 55500 45730',
      subject: 'Route sheets', hook: 'I saw you were reading about route sheets.', flags: [{ k: 'Fleet size', v: 'About 40 vans', sentence: 'Planning routes for about 40 vans by hand is a big daily job.' }],
      pain: 'Courier teams often rebuild the next day\'s plan late in the evening.', ask: 'Would a short call help to compare approaches?' },
    { name: 'Meera Kulkarni', role: 'Principal', company: 'Ivyridge Schools', city: 'Nashik', size: '51 to 200 staff', signal: 'Asked about parent updates', email: 'meera.kulkarni@example.com', phone: '+91 55500 56184',
      subject: 'Parent updates', hook: 'Thank you for asking about parent updates.', pain: 'Sending the same notice through several channels takes time each week.', ask: 'Would a short call next week suit you?' },
    { name: 'Tanvi Rao', role: 'Accounts lead', company: 'Saltmarsh Bakery', city: 'Goa', size: '11 to 50 staff', signal: 'Opened the invoice guide twice', email: 'tanvi.rao@example.com', phone: '+91 55500 67293',
      subject: 'Invoice guide', hook: 'Thanks for reading the invoice guide.', pain: 'Matching supplier bills to deliveries is a common pain for bakeries.', ask: 'Would a short call help?' },
    { name: 'Neil Fernandes', role: 'General manager', company: 'Tidewell Packaging', city: 'Vadodara', size: '201 to 500 staff', signal: 'Asked for a demo of order tracking', email: 'neil.fernandes@example.com', phone: '+91 55500 78405',
      subject: 'Order tracking', hook: 'Thanks for asking about order tracking.', flags: [{ k: 'Recent change', v: 'Moving to a new ERP in March', sentence: 'With the move to a new ERP in March, timing matters.' }],
      pain: 'Order status questions from customers usually land on the sales team.', ask: 'Would a call later this month be useful?' }
  ];

  const S = { list: SEED.map(mk), cap: 18, filter: 'all', q: '', sort: 'newest', open: null, sel: new Set(), log: [], logDesc: true, skipOpen: false, enriching: false, poolIx: 0, view: 'queue' };
  S.log = [
    { t: ago(240), who: 'Dev (sample reviewer)', act: 'Skipped', kind: 'skip', who2: 'Nisha Pillai', detail: 'Reason: Already a customer' },
    { t: ago(165), who: 'Dev (sample reviewer)', act: 'Approved', kind: 'approve', who2: 'Kabir Sen', detail: 'Ready to send. Not sent.' },
    { t: ago(130), who: 'Dev (sample reviewer)', act: 'Approved', kind: 'approve', who2: 'Mina Das', detail: 'Edited before approval. Not sent.' }
  ];
  function log(act, kind, p, detail) { S.log.push({ t: new Date(), who: ME, act, kind, who2: p ? p.name : '', detail: detail || '' }); renderLog(); }

  const flags = p => p.facts.filter(f => f.flag && !f.removed).length;
  const byId = id => S.list.find(p => p.id === id);
  const STATUS = { review: 'Needs review', approved: 'Approved, ready to send', skipped: 'Skipped' };
  const SHORT = { review: 'Needs review', approved: 'Approved', skipped: 'Skipped' };
  const eligible = p => p.status === 'review' && flags(p) === 0;
  function gateReason(p) {
    if (p.status !== 'review') return '';
    const n = flags(p);
    if (n) return `Approve is off: ${n === 1 ? '1 fact has' : n + ' facts have'} no source. Confirm or remove ${n === 1 ? 'it' : 'them'} first.`;
    if (!p.body.trim()) return 'Approve is off: the email is empty.';
    if (!p.subject.trim()) return 'Approve is off: add a subject line.';
    return '';
  }

  /* ---------- cap meter ---------- */
  function renderCap() {
    const c = $('#cap'), btn = $('#enrichBtn'), full = S.cap >= CAP;
    $('#capNum').textContent = `${S.cap} of ${CAP}`;
    const m = $('#capMeter'); m.setAttribute('aria-valuenow', S.cap); m.setAttribute('aria-valuetext', `${S.cap} of ${CAP} used`);
    $('#capBar').style.width = (S.cap / CAP * 100) + '%';
    c.classList.toggle('is-near', S.cap >= CAP - 3 && !full); c.classList.toggle('is-full', full);
    $('#capNote').textContent = full ? 'Daily cap reached. No more lookups until tomorrow, so spend stays within the limit set for today.'
      : `Each new prospect uses one lookup. ${CAP - S.cap} left today.`;
    btn.setAttribute('aria-disabled', String(full || S.enriching));
    btn.textContent = S.enriching ? 'Enriching…' : full ? 'Cap reached' : 'Enrich next prospect';
  }
  function enrich() {
    if (S.enriching) return;
    if (S.cap >= CAP) { toast(`Cannot enrich: the daily cap of ${CAP} lookups is used up. It resets tomorrow.`, { type: 'err' }); return; }
    const src = POOL[S.poolIx % POOL.length]; S.poolIx++;
    S.enriching = true; renderCap(); announce('Enriching the next prospect from sample data');
    setTimeout(() => {
      const p = mk(Object.assign({}, src, { mins: 0 })); S.list.unshift(p); S.cap++; S.enriching = false;
      log('Enriched', 'enrich', p, `Lookup ${S.cap} of ${CAP}${flags(p) ? '. ' + flags(p) + ' fact without a source' : ''}`);
      renderCap(); renderList();
      toast(`Added ${p.name} to the queue. ${S.cap} of ${CAP} lookups used.`, { type: 'ok' });
    }, 650);
  }

  /* ---------- list ---------- */
  function visible() {
    const q = S.q.trim().toLowerCase();
    let r = S.list.filter(p => !q || (p.name + ' ' + p.company + ' ' + p.role).toLowerCase().includes(q));
    const counts = { all: r.length, review: 0, approved: 0, skipped: 0 };
    r.forEach(p => counts[p.status]++);
    if (S.filter !== 'all') r = r.filter(p => p.status === S.filter);
    r = r.slice().sort(S.sort === 'name' ? (a, b) => a.name.localeCompare(b.name)
      : S.sort === 'flags' ? (a, b) => flags(b) - flags(a) || b.at - a.at : (a, b) => b.at - a.at);
    return { r, counts };
  }
  function renderChips(counts) {
    const box = $('#chips'); box.textContent = '';
    [['all', 'All'], ['review', 'Needs review'], ['approved', 'Approved'], ['skipped', 'Skipped']].forEach(([k, l]) => {
      box.append(el('button', { type: 'button', class: 'rc-chip', 'aria-pressed': String(S.filter === k), 'data-f': k,
        onclick: () => { S.filter = k; renderList(); } }, l, ' ', el('b', { text: counts[k] })));
    });
  }
  function renderList() {
    const { r, counts } = visible();
    renderChips(counts);
    // drop selections that are no longer eligible
    [...S.sel].forEach(id => { const p = byId(id); if (!p || !eligible(p)) S.sel.delete(id); });
    const ul = $('#plist'); ul.textContent = '';
    r.forEach(p => {
      const n = flags(p), canTick = eligible(p);
      const tags = el('span', { class: 'rc-tags' }, el('span', { class: 'tag tag-' + p.status, text: SHORT[p.status] }),
        n && p.status === 'review' ? el('span', { class: 'tag tag-flag', text: n === 1 ? '1 fact to check' : n + ' facts to check' }) : null,
        p.status === 'review' ? el('span', { class: 'tag tag-ai', text: 'AI draft' }) : null);
      const cb = canTick ? el('div', { class: 'rc-check' }, el('label', null,
        el('input', { type: 'checkbox', checked: S.sel.has(p.id), onchange: e => { e.target.checked ? S.sel.add(p.id) : S.sel.delete(p.id); renderBatch(); } }),
        el('span', { class: 'sr-only', text: `Select ${p.name} for batch approval` }))) : el('span', { class: 'rc-check-spacer', 'aria-hidden': 'true' });
      ul.append(el('li', { class: 'rc-item' + (S.open === p.id ? ' is-open' : ''), 'data-id': p.id }, cb,
        el('button', { type: 'button', class: 'rc-open', 'aria-current': S.open === p.id ? 'true' : null, onclick: () => openP(p.id, true) },
          el('span', { class: 'rc-open-top' }, el('span', { class: 'rc-name', text: p.name }), el('span', { class: 'rc-time', text: T(p.at) })),
          el('span', { class: 'rc-meta', text: `${p.role} · ${p.company} (fictional)` }), tags)));
    });
    const empty = $('#empty'); empty.textContent = '';
    empty.hidden = r.length > 0;
    if (!r.length) {
      const what = S.q.trim() ? `No prospects match “${S.q.trim()}”` : 'No prospects here';
      const where = S.filter !== 'all' ? ` in ${SHORT[S.filter]}.` : '.';
      empty.append(el('p', { text: what + where }), el('button', { type: 'button', class: 'rc-btn rc-btn-ghost rc-btn-sm', text: 'Clear search and filter',
        onclick: () => { S.q = ''; $('#q').value = ''; S.filter = 'all'; renderList(); $('#q').focus(); } }));
    }
    const total = S.list.length;
    $('#resultCount').textContent = r.length === total ? `${total} prospects` : `Showing ${r.length} of ${total}`;
    renderBatch();
  }
  function renderBatch() {
    const n = S.sel.size, bar = $('#batchBar');
    bar.hidden = n === 0; $('#batchHint').hidden = n > 0;
    $('#batchText').textContent = `${n} selected`;
  }
  function batchApprove() {
    const ps = [...S.sel].map(byId).filter(p => p && eligible(p) && !gateReason(p));
    if (!ps.length) return;
    ps.forEach(p => { p.status = 'approved'; p.approvedAt = new Date(); log('Approved', 'approve', p, 'Batch approval. Ready to send. Not sent.'); });
    S.sel.clear(); renderList(); renderPane();
    toast(`Approved ${ps.length} drafts. They are ready to send. Sending is switched off in this demo.`, { type: 'ok', undo: () => {
      ps.forEach(p => { p.status = 'review'; log('Undo approval', 'undo', p, 'Moved back to Needs review'); });
      renderList(); renderPane();
    } });
  }

  /* ---------- pane ---------- */
  function openP(id, focus) {
    S.open = id; S.skipOpen = false;
    renderList(); renderPane(true);
    $('#queueView').classList.add('show-pane');
    if (focus) { const h = $('#paneTitle'); if (h) h.focus({ preventScroll: !narrow.matches }); if (narrow.matches) window.scrollTo(0, 0); }
  }
  function closePane() {
    $('#queueView').classList.remove('show-pane');
    const id = S.open; const btn = document.querySelector(`.rc-item[data-id="${id}"] .rc-open`); if (btn) btn.focus();
  }
  function pips(n) { return el('span', { class: 'pips', 'aria-hidden': 'true' }, [1, 2, 3].map(i => el('i', { class: i <= n ? 'on' : '' }))); }
  const CONF = { 1: 'Not checked', 2: 'Medium', 3: 'High' };

  function factCard(p, f, idx) {
    const locked = p.status !== 'review';
    const li = el('li', { class: 'fact' + (f.flag && !f.removed ? ' is-flag' : '') + (f.confirmed ? ' is-confirmed' : '') + (f.removed ? ' is-removed' : '') });
    li.append(el('div', { class: 'fact-top' }, el('span', { class: 'fact-k', text: f.k }),
      f.confirmed ? el('span', { class: 'tag tag-approved', text: 'Confirmed by you' }) : f.removed ? el('span', { class: 'tag tag-skipped', text: 'Removed' }) : null));
    li.append(el('div', { class: 'fact-v', text: f.v }));
    if (f.flag && !f.removed) {
      li.append(el('div', { class: 'fact-src' }, el('span', { text: 'No source found. Not usable in the email until you confirm or remove it.' })));
      if (!locked) {
        const sid = 'src-' + p.id + '-' + idx;
        const sel = el('select', { id: sid }, CONF_SOURCES.map(s => el('option', { value: s, text: s })));
        li.append(el('div', { class: 'fact-actions' },
          el('div', { class: 'rc-field' }, el('label', { for: sid, text: 'Confirmed from' }), sel),
          el('button', { type: 'button', class: 'rc-btn rc-btn-primary rc-btn-sm', onclick: () => confirmFact(p, f, sel.value) }, 'Confirm fact'),
          el('button', { type: 'button', class: 'rc-btn rc-btn-danger rc-btn-sm', onclick: () => removeFact(p, f) }, 'Remove fact')));
      }
    } else if (f.removed) {
      li.append(el('div', { class: 'fact-src' }, el('span', { text: 'Removed by you. The sentence that used it was taken out of the draft.' })));
    } else {
      li.append(el('div', { class: 'fact-src' }, el('span', { text: `Source: ${f.src}${f.date ? ', ' + f.date : ''}` }),
        el('span', { class: 'conf' }, pips(f.conf), 'How sure: ' + CONF[f.conf])));
    }
    return li;
  }
  function confirmFact(p, f, src) {
    f.flag = false; f.confirmed = true; f.src = src; f.date = 'today'; f.conf = 3;
    log('Confirmed fact', 'fact', p, `${f.k}: ${f.v}. Source: ${src}`);
    afterChange(p);
    toast(`Confirmed “${f.v}” from ${src}.`, { type: 'ok', undo: () => {
      f.flag = true; f.confirmed = false; f.src = null; f.date = null; f.conf = 1;
      log('Undo confirm', 'undo', p, f.k); afterChange(p);
    } });
  }
  function removeFact(p, f) {
    const before = p.body;
    f.removed = true;
    let found = false;
    if (f.sentence && p.body.includes(f.sentence)) { p.body = p.body.replace(' ' + f.sentence, '').replace(f.sentence + ' ', '').replace(f.sentence, ''); found = true; }
    log('Removed fact', 'fact', p, `${f.k}: ${f.v}`);
    afterChange(p);
    toast(found ? `Removed “${f.v}” and the sentence that used it.` : `Removed “${f.v}”. Check the draft no longer mentions it.`, { type: 'ok', undo: () => {
      f.removed = false; p.body = before; log('Undo remove', 'undo', p, f.k); afterChange(p);
    } });
  }
  function afterChange(p) { renderList(); renderPane(); }

  function renderPane(entering) {
    const pane = $('#pane'); pane.textContent = '';
    const p = byId(S.open);
    if (!p) {
      pane.append(el('div', { class: 'rc-pane-empty' }, el('div', null, el('h2', { id: 'paneTitle', tabindex: '-1', text: 'Pick a prospect to review' }),
        el('p', { text: 'Each prospect shows the facts found about them, where each came from, and an AI draft for you to edit and approve.' }))));
      return;
    }
    if (entering && !reduced()) { pane.classList.remove('is-entering'); void pane.offsetWidth; pane.classList.add('is-entering'); }
    const locked = p.status !== 'review';
    const head = el('div', { class: 'rc-pane-head' },
      el('button', { type: 'button', class: 'rc-btn rc-btn-ghost rc-btn-sm rc-back', onclick: closePane }, '← Back to queue'),
      el('div', { class: 'rc-pane-title' }, el('div', null, el('h2', { id: 'paneTitle', tabindex: '-1', text: p.name }),
        el('p', { class: 'rc-pane-meta', text: `${p.role} · ${p.company} (fictional) · ${p.city}` })),
        el('span', { class: 'tag tag-' + p.status, text: STATUS[p.status] })));
    pane.append(head);

    if (p.status === 'approved') pane.append(el('div', { class: 'rc-status rc-status-ok', role: 'status' },
      el('p', null, el('b', { text: 'Approved, ready to send. ' }), 'Sending is switched off in this demo, so nothing has left this page.'),
      el('button', { type: 'button', class: 'rc-btn rc-btn-ghost rc-btn-sm', onclick: () => reopen(p) }, 'Move back to review')));
    if (p.status === 'skipped') pane.append(el('div', { class: 'rc-status rc-status-skip', role: 'status' },
      el('p', null, el('b', { text: 'Skipped. ' }), 'Reason: ' + (p.reason || 'not given') + '.'),
      el('button', { type: 'button', class: 'rc-btn rc-btn-ghost rc-btn-sm', onclick: () => reopen(p) }, 'Move back to review')));

    const n = flags(p);
    const factsSec = el('section', { class: 'rc-sec', 'aria-labelledby': 'factsH' },
      el('h3', { id: 'factsH' }, 'Enriched facts', n && !locked ? el('span', { class: 'tag tag-flag', text: n === 1 ? '1 to check' : n + ' to check' }) : null),
      el('p', { class: 'rc-sub', text: 'Each fact shows its source, the date it was found and how sure the tool is.' }),
      el('ul', { class: 'facts' }, p.facts.map((f, i) => factCard(p, f, i))));

    const sid = 'subj-' + p.id, bid = 'body-' + p.id;
    const subj = el('input', { id: sid, type: 'text', value: p.subject, readonly: locked });
    const body = el('textarea', { id: bid, readonly: locked, 'aria-describedby': 'gate' }); body.value = p.body;
    const words = el('span', { id: 'wc' });
    const editTag = el('span', { class: 'tag tag-edit', id: 'editTag', text: 'Edited by you' });
    const restore = el('button', { type: 'button', class: 'rc-link', id: 'restoreBtn', onclick: () => restoreDraft(p) }, 'Restore AI draft');
    const mail = el('div', { class: 'mail' + (locked ? ' is-locked' : '') },
      el('div', { class: 'mail-row' }, el('span', { text: 'To' }), el('b', { text: p.email })),
      el('div', { class: 'mail-row' }, el('label', { for: sid, text: 'Subject' }), subj),
      el('label', { for: bid, class: 'sr-only', text: 'Email body (AI draft, editable)' }), body,
      el('div', { class: 'mail-foot' }, words, el('span', { text: locked ? 'Read only' : 'Edit freely. Changes stay in this page.' })));
    const gate = el('p', { class: 'gate', id: 'gate', 'aria-live': 'polite' });
    const approveBtn = el('button', { type: 'button', class: 'rc-btn rc-btn-primary', id: 'approveBtn', onclick: () => approve(p) }, 'Approve');
    const skipBtn = el('button', { type: 'button', class: 'rc-btn rc-btn-ghost', id: 'skipBtn', 'aria-expanded': String(S.skipOpen), onclick: () => { S.skipOpen = !S.skipOpen; renderPane(); if (S.skipOpen) $('#skipbox input').focus(); } }, 'Skip…');
    const draftSec = el('section', { class: 'rc-sec', 'aria-labelledby': 'draftH' },
      el('h3', { id: 'draftH' }, 'Outreach email', el('span', { class: 'tag tag-ai', text: 'AI draft' }), editTag),
      el('p', { class: 'rc-sub', text: locked ? 'This draft is no longer in review.' : 'Written from the facts above. Read it, change anything, then approve.' }),
      mail, gate,
      locked ? null : el('div', { class: 'actions' }, approveBtn, skipBtn, el('span', { class: 'spacer' }), restore));
    if (S.skipOpen && !locked) draftSec.append(skipBox(p));
    pane.append(el('div', { class: 'rc-body' }, factsSec, draftSec));

    function sync() {
      const w = p.body.trim() ? p.body.trim().split(/\s+/).length : 0;
      words.textContent = `${w} words`;
      const edited = p.body !== p.aiBody || p.subject !== p.aiSubject;
      editTag.hidden = !edited; restore.hidden = !edited || locked;
      const why = gateReason(p);
      if (locked) { gate.className = 'gate gate-done'; gate.textContent = p.status === 'approved' ? 'Approved by a person. Not sent.' : 'Skipped. No email will be prepared.'; }
      else if (why) { gate.className = 'gate gate-block'; gate.textContent = why; approveBtn.setAttribute('aria-disabled', 'true'); }
      else { gate.className = 'gate gate-ready'; gate.textContent = 'Ready for your approval. Approving does not send the email.'; approveBtn.removeAttribute('aria-disabled'); }
    }
    subj.addEventListener('input', () => { p.subject = subj.value; sync(); });
    body.addEventListener('input', () => { p.body = body.value; sync(); });
    sync();
  }
  function skipBox(p) {
    const reasons = ['Not a fit right now', 'Already a customer', 'Wrong contact person', 'Asked not to be contacted', 'Other'];
    const note = el('textarea', { id: 'skipNote', rows: '2' });
    const err = el('p', { class: 'rc-err', id: 'skipErr', hidden: true });
    const box = el('div', { class: 'skipbox', id: 'skipbox' },
      el('fieldset', null, el('legend', { text: 'Why skip this prospect?' }),
        reasons.map((r, i) => el('label', { class: 'radio' }, el('input', { type: 'radio', name: 'skipReason', value: r, checked: i === 0 }), r))),
      el('div', { class: 'rc-field' }, el('label', { for: 'skipNote', text: 'Note (needed for “Other”)' }), note), err,
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'rc-btn rc-btn-danger', onclick: () => {
          const r = box.querySelector('input[name="skipReason"]:checked').value;
          if (r === 'Other' && !note.value.trim()) { err.hidden = false; err.textContent = 'Add a short note to explain “Other”.'; note.focus(); return; }
          skip(p, r === 'Other' ? 'Other: ' + note.value.trim() : r + (note.value.trim() ? '. ' + note.value.trim() : ''));
        } }, 'Skip prospect'),
        el('button', { type: 'button', class: 'rc-btn rc-btn-ghost', onclick: () => { S.skipOpen = false; renderPane(); $('#skipBtn').focus(); } }, 'Cancel')));
    return box;
  }
  function restoreDraft(p) {
    const prev = { b: p.body, s: p.subject };
    p.body = p.aiBody; p.subject = p.aiSubject;
    p.facts.forEach(f => { if (f.removed && f.sentence) { /* keep removed facts out of the restored draft */ p.body = p.body.replace(' ' + f.sentence, '').replace(f.sentence, ''); } });
    renderPane();
    toast('Restored the AI draft.', { type: 'info', undo: () => { p.body = prev.b; p.subject = prev.s; renderPane(); } });
  }
  function approve(p) {
    const why = gateReason(p);
    if (why) { toast(why, { type: 'err' }); return; }
    const edited = p.body !== p.aiBody || p.subject !== p.aiSubject;
    p.status = 'approved'; p.approvedAt = new Date(); S.sel.delete(p.id);
    log('Approved', 'approve', p, (edited ? 'Edited before approval. ' : '') + 'Ready to send. Not sent.');
    renderList(); renderPane(); const h = $('#paneTitle'); if (h) h.focus();
    toast(`Approved: ${p.name}. Ready to send. Sending is switched off in this demo.`, { type: 'ok', undo: () => {
      p.status = 'review'; log('Undo approval', 'undo', p, 'Moved back to Needs review'); renderList(); renderPane();
    } });
  }
  function skip(p, reason) {
    p.status = 'skipped'; p.reason = reason; S.skipOpen = false; S.sel.delete(p.id);
    log('Skipped', 'skip', p, 'Reason: ' + reason);
    renderList(); renderPane(); const h = $('#paneTitle'); if (h) h.focus();
    toast(`Skipped ${p.name}.`, { type: 'info', undo: () => { p.status = 'review'; p.reason = ''; log('Undo skip', 'undo', p, 'Moved back to Needs review'); renderList(); renderPane(); } });
  }
  function reopen(p) {
    const was = p.status; p.status = 'review'; p.reason = '';
    log('Moved back to review', 'undo', p, 'Was: ' + SHORT[was]);
    renderList(); renderPane(); const h = $('#paneTitle'); if (h) h.focus();
    toast(`${p.name} is back in Needs review.`, { type: 'info' });
  }

  /* ---------- activity log ---------- */
  function renderLog() {
    $('#logCount').textContent = S.log.length;
    const tb = $('#logBody'); if (!tb) return; tb.textContent = '';
    const rows = S.log.slice().sort((a, b) => S.logDesc ? b.t - a.t : a.t - b.t);
    rows.forEach(r => tb.append(el('tr', null,
      el('td', { class: 't', 'data-label': 'Time', text: T(r.t) }),
      el('td', { 'data-label': 'Reviewer', text: r.who }),
      el('td', { class: 'act', 'data-label': 'Action' }, el('b', { class: 'act-' + r.kind, text: r.act })),
      el('td', { 'data-label': 'Prospect', text: r.who2 || '-' }),
      el('td', { 'data-label': 'Detail', text: r.detail }))));
    $('#thTime').setAttribute('aria-sort', S.logDesc ? 'descending' : 'ascending');
    $('#sortArrow').textContent = S.logDesc ? '↓' : '↑';
    $('#sortTimeMob').textContent = S.logDesc ? 'Show oldest first' : 'Show newest first';
    $('#sortTime').setAttribute('aria-label', `Time, sorted ${S.logDesc ? 'newest first' : 'oldest first'}. Activate to reverse.`);
  }
  function setView(v) {
    S.view = v;
    document.querySelectorAll('.rc-views button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
    $('#queueView').hidden = v !== 'queue'; $('#logView').hidden = v !== 'log';
    if (v === 'log') renderLog();
    announce(v === 'log' ? 'Showing the activity log' : 'Showing the queue');
  }

  /* ---------- wire up ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    $('#enrichBtn').addEventListener('click', enrich);
    $('#q').addEventListener('input', e => { S.q = e.target.value; renderList(); });
    $('#sort').addEventListener('change', e => { S.sort = e.target.value; renderList(); });
    $('#batchApprove').addEventListener('click', batchApprove);
    $('#batchCancel').addEventListener('click', () => { S.sel.clear(); renderList(); announce('Selection cleared'); });
    $('#sortTime').addEventListener('click', () => { S.logDesc = !S.logDesc; renderLog(); });
    $('#sortTimeMob').addEventListener('click', () => { S.logDesc = !S.logDesc; renderLog(); announce(S.logDesc ? 'Newest first' : 'Oldest first'); });
    document.querySelectorAll('.rc-views button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.skipOpen) { S.skipOpen = false; renderPane(); const b = $('#skipBtn'); if (b) b.focus(); } });
    if (!narrow.matches) S.open = S.list.find(p => p.status === 'review').id;
    renderCap(); renderList(); renderPane(); renderLog();
  });
})();
