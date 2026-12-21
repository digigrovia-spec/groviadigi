/* Content pipeline prototype. Prepared sample text only: no AI model, search engine or website
   is connected. "Publish" changes a status on this page and nothing else. */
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
  const NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, ...kids) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); kids.forEach(c => e.append(c)); return e; }
  const toast = (m, o) => window.Demo && window.Demo.toast(m, o);
  const announce = m => window.Demo && window.Demo.announce(m);
  const reduced = () => window.Demo ? window.Demo.reducedMotion() : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- prepared sample templates ---------- */
  const SOURCES = ['Sample industry report, 2026', 'Sample operations handbook, chapter 3', 'Company survey (sample), November 2026', 'Trade association factsheet (sample)'];
  const TPL = {
    'invoice automation for clinics': {
      title: 'Invoice automation for clinics: where to start', audience: 'Clinic owners and practice managers', intent: 'How-to guide', length: 'About 1,200 words',
      headings: ['Why invoicing slows clinics down', 'What can be automated first', 'How to roll it out without disruption', 'Checks that keep a person in charge'],
      questions: ['Which invoicing steps take the most staff time?', 'What should stay manual?', 'How long does a first rollout usually take?'],
      sections: [
        ['Most clinics raise invoices at the front desk while patients wait. ', { i: 'c1' }, ' That time comes out of patient care and phone follow-ups.'],
        ['Start with the steps that repeat every day: creating the invoice from the appointment, sending it, and reminding patients who have not paid. ', { i: 'o1' }],
        [{ i: 'r1' }, ' ', { i: 'c2' }],
        ['Keep a person in charge of refunds, write-offs and anything unusual. The system can prepare these, but a staff member approves them before they go out.']
      ],
      issues: {
        c1: { kind: 'fact', text: 'Front-desk staff in small clinics spend about a quarter of their week on billing tasks.', rewrite: 'In many small clinics, billing takes up a noticeable part of the front desk\'s week.' },
        c2: { kind: 'fact', text: 'Clinics that run both processes side by side see far fewer billing complaints.', rewrite: 'Running both processes side by side for a while makes problems easier to spot early.' },
        o1: { kind: 'orig', text: 'Automating repetitive billing tasks frees up valuable staff time and reduces costly human errors.', match: '11 words in a row match a page in the sample comparison set.',
          alts: ['When the same invoice steps run on their own, staff spend less time typing and make fewer slips.', 'Letting the routine steps run by themselves gives the desk time back and cuts down on typing mistakes.'] },
        r1: { kind: 'read', text: 'Roll it out at one site first and keep the old process running alongside it for two weeks so that staff can compare the results each evening, raise anything that looks wrong with the practice manager, and only switch fully once the totals have matched for several days in a row.',
          split: 'Roll it out at one site first. Keep the old process running alongside it for two weeks, and compare the results each evening. Switch fully once the totals have matched for several days in a row.' }
      }
    },
    'warehouse inventory checklist': {
      title: 'A practical warehouse inventory checklist', audience: 'Small warehouse owners and stock controllers', intent: 'Checklist', length: 'About 1,000 words',
      headings: ['Before you count', 'Cycle counts or a full count', 'Fixing differences', 'Keeping records tidy'],
      questions: ['How often should each item be counted?', 'Who approves stock adjustments?', 'What should be written down after a count?'],
      sections: [
        ['Load the current stock list, pause movements in the aisle you are counting, and agree who counts and who checks.'],
        [{ i: 'c1' }, ' Cycle counting spreads the work across the year, so each aisle is checked more often. ', { i: 'o1' }],
        [{ i: 'r1' }],
        ['Keep each count sheet with the date, the counter\'s name and the checker\'s name. ', { i: 'c2' }]
      ],
      issues: {
        c1: { kind: 'fact', text: 'Counting stock once a quarter hides losses for months.', rewrite: 'Counting stock only once a quarter can let losses go unnoticed for a while.' },
        c2: { kind: 'fact', text: 'Warehouses that log every adjustment cut stock losses by half.', rewrite: 'Logging every adjustment makes it easier to see where stock goes missing.' },
        o1: { kind: 'orig', text: 'Start with the items that move fastest and cost the most to run out of.', match: '9 words in a row match a page in the sample comparison set.',
          alts: ['Count the stock that sells quickest, and the stock you can least afford to lose, first.', 'Begin with fast sellers and the items that would hurt most if they ran out.'] },
        r1: { kind: 'read', text: 'When a count does not match the system, recount the location yourself before changing anything, check whether a delivery or a dispatch was booked late, look at the last few movements for that item, and only then raise an adjustment with a short note that explains what you found.',
          split: 'When a count does not match, recount the location before changing anything. Check whether a delivery or dispatch was booked late, and look at the last few movements. Then raise an adjustment with a short note on what you found.' }
      }
    },
    'employee onboarding checklist': {
      title: 'An employee onboarding checklist for small teams', audience: 'Founders and office managers of teams under 50', intent: 'Checklist', length: 'About 900 words',
      headings: ['Before day one', 'The first day', 'The first month', 'Who owns each step'],
      questions: ['What should be ready before the person arrives?', 'How do you avoid a chaotic first day?', 'When should the first check-in happen?'],
      sections: [
        ['Send the offer paperwork, set up a work email and order any equipment a week ahead. ', { i: 'c1' }],
        [{ i: 'o1' }, ' Introduce them to the team, walk through the tools they will use, and give them one small task to finish.'],
        [{ i: 'r1' }, ' ', { i: 'c2' }],
        ['Give every step a named owner: the manager, the office lead or the new person.']
      ],
      issues: {
        c1: { kind: 'fact', text: 'New starters who receive their equipment on day one stay twice as long.', rewrite: 'Having equipment ready on day one makes a better first impression.' },
        c2: { kind: 'fact', text: 'Most people decide whether to stay within their first 30 days.', rewrite: 'The first few weeks shape how a new person feels about staying.' },
        o1: { kind: 'orig', text: 'A structured first day helps new hires feel welcome and productive from the very start.', match: '12 words in a row match a page in the sample comparison set.',
          alts: ['Plan the first day hour by hour so the new person knows where to be and who to ask.', 'A planned first day, with a named buddy and a short task, helps someone settle in.'] },
        r1: { kind: 'read', text: 'In the first month, book a short check-in at the end of each week where the manager asks what is unclear, what is going well and what would help, and writes down any actions so that nothing raised in the conversation is forgotten by the next meeting.',
          split: 'In the first month, book a short check-in at the end of each week. Ask what is unclear, what is going well and what would help. Write down any actions so nothing is forgotten.' }
      }
    }
  };
  const SUGGEST = Object.keys(TPL);
  function generic(kw) {
    return {
      generic: true, title: cap(kw) + ': a plain guide', audience: 'Owners and managers of small businesses', intent: 'Explainer', length: 'About 900 words',
      headings: ['What it means', 'Why it matters for small teams', 'How to get started', 'Common mistakes to avoid'],
      questions: ['What is ' + kw + ', in plain words?', 'Who should own it?', 'What is a sensible first step?'],
      sections: [
        [cap(kw) + ' means different things to different teams, so start by writing down what it should change for you. ', { i: 'c1' }],
        ['Small teams feel repeated manual work more than large ones, because the same few people do everything. ', { i: 'o1' }],
        [{ i: 'r1' }],
        ['The most common mistake is trying to change everything at once. ', { i: 'c2' }]
      ],
      issues: {
        c1: { kind: 'fact', text: 'Most small firms that try ' + kw + ' see results within a month.', rewrite: 'Some small firms find ' + kw + ' useful once it is set up with care.' },
        c2: { kind: 'fact', text: 'Nine out of ten teams say it was worth the effort.', rewrite: 'Teams often say a clear first step made the biggest difference.' },
        o1: { kind: 'orig', text: 'Implementing the right approach can save time, reduce costs and improve overall efficiency.', match: '10 words in a row match a page in the sample comparison set.',
          alts: ['Picking one clear process to improve first saves time you can measure.', 'Fixing one slow step at a time is easier to check and easier to undo.'] },
        r1: { kind: 'read', text: 'Pick one process that repeats every week, write down each step as it happens today, mark the steps where information is typed twice or waits for someone, and use that list to decide what to change first and what to leave alone for now.',
          split: 'Pick one process that repeats every week and write down each step as it happens today. Mark the steps where information is typed twice or waits for someone. Use that list to decide what to change first.' }
      }
    };
  }

  /* ---------- state ---------- */
  const STAGES = ['Keyword', 'Brief', 'Draft', 'Checks', 'Editor', 'Published'];
  const EDITOR_TICKS = ['Every claim has a source or was rewritten', 'The tone suits the audience in the brief', 'Headings match the brief'];
  const A = { stage: 0, max: 0, kw: '', kwKey: '', tpl: null, inc: [true, true, true, true], draftSig: '', iss: {}, checks: 'idle', busy: false,
    ticks: [false, false, false], approved: false, changes: '', fix: 'open', showTable: false, openIssue: null, kwError: '' };
  const RANK = [24, 15, 9, 6, 4, 4, 9, 9];

  function sig() { return A.kwKey + '|' + A.inc.join(','); }
  function activeIssues() {
    if (!A.tpl) return [];
    const ids = [];
    A.tpl.sections.forEach((s, i) => { if (A.inc[i]) s.forEach(seg => { if (typeof seg === 'object') ids.push(seg.i); }); });
    return ids;
  }
  const isOpen = id => !A.iss[id] || A.iss[id].status === 'open';
  const openCount = () => A.checks === 'done' ? activeIssues().filter(isOpen).length : null;

  /* ---------- text helpers ---------- */
  function issueText(id) {
    const d = A.tpl.issues[id], s = A.iss[id] || { status: 'open' };
    if (s.status === 'removed') return '';
    if (s.status === 'rewritten') return d.rewrite;
    if (s.status === 'replaced') return d.alts[s.alt];
    if (s.status === 'split') return d.split;
    return d.text;
  }
  function plainText() {
    const out = [];
    A.tpl.sections.forEach((s, i) => { if (A.inc[i]) out.push(s.map(seg => typeof seg === 'string' ? seg : issueText(seg.i)).join('')); });
    return out.join(' ');
  }
  function readingStats() {
    const sents = plainText().split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
    const lens = sents.map(s => s.split(/\s+/).length);
    const avg = lens.length ? Math.round(lens.reduce((a, b) => a + b, 0) / lens.length) : 0;
    return { avg, longest: Math.max(0, ...lens), over: lens.filter(n => n > 30).length };
  }

  /* ---------- stepper ---------- */
  function renderSteps() {
    const ol = $('#steps'); ol.textContent = '';
    const labels = STAGES.concat(A.max >= 5 ? ['Rank watch'] : []);
    labels.forEach((l, i) => {
      const cur = i === A.stage;
      const reached = i === 6 ? A.max >= 5 : i <= A.max;
      const locked = A.max >= 5 && i < 5;
      const can = !A.busy && reached && !locked && !cur;
      const state = cur ? 'Current stage' : reached ? 'Done' : 'Not started';
      ol.append(el('li', { class: 'cp-step' + (cur ? ' is-cur' : '') + (reached && !cur ? ' is-done' : '') + (i === 6 ? ' is-watch' : '') },
        el('button', { type: 'button', 'aria-current': cur ? 'step' : null, 'aria-disabled': can ? null : 'true', tabindex: reached || cur ? null : '-1',
          'aria-label': `${l}. ${state}${locked && !cur ? '. Locked after publishing' : ''}`,
          onclick: () => { if (can) goStage(i); else if (locked && !cur) toast('Published articles are locked in this demo. Start a new article to try again.', { type: 'info' }); } },
          el('span', { class: 'n', 'aria-hidden': 'true', text: i === 6 ? '↗' : reached && !cur ? '✓' : String(i + 1) }),
          el('span', { class: 'l', text: l }))));
    });
  }
  function goStage(i) {
    const back = i < A.stage;
    A.stage = i; A.openIssue = null;
    renderAll();
    announce(`${back ? 'Back to' : 'Now at'} ${i === 6 ? 'Rank watch' : STAGES[i]}`);
    const t = $('#stageTitle'); if (t) t.focus({ preventScroll: true });
  }

  /* ---------- stage card ---------- */
  function btn(label, cls, fn, opts = {}) {
    return el('button', { type: 'button', class: 'cp-btn ' + cls, id: opts.id, 'aria-disabled': opts.disabled ? 'true' : null, 'aria-describedby': opts.desc,
      onclick: () => { if (opts.disabled) { toast(opts.why || 'Not available yet.', { type: 'err' }); return; } fn(); } }, label);
  }
  function chip(text, cls) { return el('span', { class: 'chipx ' + (cls || ''), text }); }
  function renderCard() {
    const c = $('#stageCard'); c.textContent = '';
    const st = A.stage, n = st === 6 ? 'Rank watch' : STAGES[st];
    c.append(el('p', { class: 'cp-card-step', text: st === 6 ? 'After publishing' : `Stage ${st + 1} of 6` }),
      el('h2', { id: 'stageTitle', tabindex: '-1', text: n }));
    const why = el('p', { class: 'cp-why', id: 'stageWhy' });
    const acts = el('div', { class: 'cp-actions' });
    const backBtn = st > 0 && st < 5 ? btn('Back to ' + STAGES[st - 1], 'cp-btn-ghost', () => goStage(st - 1), { disabled: A.busy, why: 'Wait for the current step to finish.' }) : null;
    if (st === 0) {
      c.append(el('p', { class: 'cp-desc', text: 'Type a keyword or pick a suggestion. A brief is prepared from sample templates.' }));
      acts.append(btn(A.busy ? 'Preparing brief…' : 'Create brief', 'cp-btn-primary', createBrief, { id: 'nextBtn', disabled: A.busy, why: 'The brief is being prepared.' }));
    } else if (st === 1) {
      const k = A.inc.filter(Boolean).length;
      c.append(el('p', { class: 'cp-desc', text: 'Check the suggested brief. Untick any heading you do not want, then write the draft.' }));
      const blocked = k < 2;
      if (blocked) { why.textContent = 'Keep at least two headings to write a draft.'; why.className = 'cp-why is-block'; }
      acts.append(btn(A.busy ? 'Writing draft…' : 'Write draft', 'cp-btn-primary', writeDraft, { id: 'nextBtn', disabled: blocked || A.busy, why: blocked ? why.textContent : 'The draft is being written.', desc: blocked ? 'stageWhy' : null }));
    } else if (st === 2) {
      c.append(el('p', { class: 'cp-desc', text: 'Read the draft. When it looks right, run the checks before it goes to an editor.' }));
      acts.append(btn('Run checks', 'cp-btn-primary', runChecks, { id: 'nextBtn' }));
    } else if (st === 3) {
      c.append(el('p', { class: 'cp-desc', text: 'Fix every flagged passage. The article can only go to the editor when all checks pass.' }));
      if (A.changes) c.append(el('div', { class: 'cp-note' }, el('b', { text: 'Editor asked for changes: ' }), A.changes));
      c.append(checkList());
      const open = openCount();
      const blocked = A.checks !== 'done' || open > 0;
      if (A.checks === 'done' && open) { why.textContent = `Send to editor is off: ${open} ${open === 1 ? 'issue is' : 'issues are'} still open.`; why.className = 'cp-why is-block'; }
      else if (A.checks === 'done') { why.textContent = 'All checks pass. A person reviews it next.'; why.className = 'cp-why is-ok'; }
      acts.append(btn('Send to editor', 'cp-btn-primary', sendToEditor, { id: 'nextBtn', disabled: blocked, why: A.checks !== 'done' ? 'Checks are still running.' : why.textContent, desc: 'stageWhy' }));
    } else if (st === 4) {
      c.append(el('p', { class: 'cp-desc', text: 'A person approves every article before it is published. In this demo you act as the editor, Kiran Bhat (sample).' }));
      c.append(checkList());
      if (!A.approved) {
        const fs = el('fieldset', { class: 'cp-ticks' }, el('legend', { text: 'Editor checklist' }),
          EDITOR_TICKS.map((t, i) => el('label', { class: 'cp-tick' }, el('input', { type: 'checkbox', checked: A.ticks[i], onchange: e => { A.ticks[i] = e.target.checked; renderCard(); const b = c.querySelectorAll('.cp-tick input')[i]; if (b) b.focus(); } }), t)));
        c.append(fs);
        const left = A.ticks.filter(x => !x).length;
        if (left) { why.textContent = `Approve is off: ${left} checklist ${left === 1 ? 'item is' : 'items are'} not ticked.`; why.className = 'cp-why is-block'; }
        acts.append(btn('Approve as editor', 'cp-btn-primary', editorApprove, { id: 'nextBtn', disabled: left > 0, why: why.textContent, desc: 'stageWhy' }));
        acts.append(btn('Request changes…', 'cp-btn-ghost', () => { A.reqOpen = !A.reqOpen; renderCard(); const t = $('#reqNote'); if (t) t.focus(); }, { id: 'reqBtn' }));
        if (A.reqOpen) {
          const ta = el('textarea', { id: 'reqNote', rows: '3' });
          const err = el('p', { class: 'cp-err', hidden: true });
          c.append(el('div', { class: 'cp-req' }, el('div', { class: 'cp-field' }, el('label', { for: 'reqNote', text: 'What should change?' }), ta), err,
            el('div', { class: 'cp-actions' }, btn('Send back to checks', 'cp-btn-primary', () => {
              if (!ta.value.trim()) { err.hidden = false; err.textContent = 'Write a short note so the writer knows what to change.'; ta.focus(); return; }
              requestChanges(ta.value.trim());
            }), btn('Cancel', 'cp-btn-ghost', () => { A.reqOpen = false; renderCard(); $('#reqBtn').focus(); }))));
        }
      } else {
        why.textContent = 'Approved by the editor. Ready to publish.'; why.className = 'cp-why is-ok';
        acts.append(btn('Publish (demo)', 'cp-btn-primary', publish, { id: 'nextBtn' }));
        acts.append(btn('Withdraw approval', 'cp-btn-ghost', () => { A.approved = false; renderAll(); toast('Editor approval withdrawn.', { type: 'info' }); }));
      }
    } else if (st === 5) {
      c.append(el('div', { class: 'cp-note is-ok' }, el('b', { text: 'Published (demo). ' }), 'Nothing was published anywhere. In a live setup this step would hand the article to your website, after the same approval.'));
      acts.append(btn('Open rank watch', 'cp-btn-primary', () => goStage(6), { id: 'nextBtn' }));
      acts.append(btn('Start a new article', 'cp-btn-ghost', newArticle));
    } else if (st === 6) {
      c.append(el('p', { class: 'cp-desc', text: 'Positions are simulated for this demo. The alert shows how a drop is flagged after publishing.' }));
      c.append(el('div', { class: 'cp-alert', role: 'note' }, el('b', { text: 'Dropped from 4 to 9' }), el('span', { text: 'Week 7 (simulated). A newer page on the same topic may be ranking above it.' })));
      const fixBox = el('div', { class: 'cp-fix' }, el('p', { class: 'cp-fix-h' }, chip('Suggested', 'is-ai'), ' Refresh section 3 with newer figures'),
        el('p', { class: 'cp-fix-d', text: 'Add a short "Updated December 2026" note to section 3, citing the Sample industry report, 2026.' }));
      if (A.fix === 'open') {
        fixBox.append(el('div', { class: 'cp-actions' }, btn('Accept fix', 'cp-btn-primary', acceptFix, { id: 'fixBtn' }), btn('Dismiss', 'cp-btn-ghost', dismissFix)));
      } else {
        fixBox.append(el('p', { class: 'cp-why ' + (A.fix === 'accepted' ? 'is-ok' : ''), text: A.fix === 'accepted'
          ? 'Fix added to the article (demo). Rank watch continues. No change in position is predicted here.' : 'Suggestion dismissed. Rank watch continues.' }),
          el('div', { class: 'cp-actions' }, btn('Undo', 'cp-btn-ghost', undoFix, { id: 'fixBtn' })));
      }
      c.append(fixBox);
      acts.append(btn('Back to the article', 'cp-btn-ghost', () => goStage(5)));
    }
    c.append(why, acts);
    if (backBtn) acts.append(backBtn);
  }
  function checkList() {
    const ul = el('ul', { class: 'cp-checks', 'aria-label': 'Check status' });
    const rows = [['fact', 'Fact check'], ['orig', 'Originality'], ['read', 'Reading level']];
    rows.forEach(([k, l]) => {
      let txt, cls;
      const ids = activeIssues().filter(id => A.tpl.issues[id].kind === k);
      const open = ids.filter(isOpen).length;
      if (A.checks === 'idle') { txt = 'Not run'; cls = ''; }
      else if (A.checks === 'running' && !(A.ran || []).includes(k)) { txt = 'Running…'; cls = 'is-run'; }
      else if (open) { txt = k === 'fact' ? `${open} ${open === 1 ? 'claim needs' : 'claims need'} a source` : k === 'orig' ? `${open} passage too close` : `${open} long sentence`; cls = 'is-warn'; }
      else { txt = 'Passed'; cls = 'is-ok'; }
      ul.append(el('li', null, el('span', { text: l }), chip(txt, cls)));
    });
    if (A.checks === 'done') {
      const r = readingStats();
      ul.append(el('li', { class: 'cp-read' }, el('span', { text: `Average sentence ${r.avg} words. Longest ${r.longest} words (limit 30).` })));
    }
    return ul;
  }

  /* ---------- document ---------- */
  function renderDoc() {
    const d = $('#doc'); d.textContent = ''; d.className = 'cp-doc';
    const st = A.stage;
    if (st === 0) return keywordForm(d);
    if (st === 1) return briefDoc(d);
    if (st === 6) return rankDoc(d);
    d.classList.add('is-article');
    const head = el('header', { class: 'cp-doc-head' },
      el('div', { class: 'cp-doc-tags' }, chip('AI draft (sample text)', 'is-ai'), chip('Keyword: ' + A.kw, ''), A.tpl.generic ? chip('General template', '') : null),
      el('h2', { class: 'cp-doc-title', text: A.tpl.title }));
    if (st === 5) head.append(el('div', { class: 'cp-stamp', 'aria-hidden': 'true', text: 'Published (demo)' }));
    d.append(head);
    const marks = A.checks === 'done' && st === 3;
    A.tpl.sections.forEach((s, i) => {
      if (!A.inc[i]) return;
      const p = el('p');
      s.forEach(seg => {
        if (typeof seg === 'string') { p.append(seg); return; }
        const id = seg.i, def = A.tpl.issues[id], stt = A.iss[id] || { status: 'open' };
        const text = issueText(id);
        if (!text) return;
        if (marks && stt.status === 'open') {
          p.append(el('span', { role: 'button', tabindex: '0', class: 'mark mark-' + def.kind + (A.openIssue === id ? ' is-active' : ''), 'aria-label': `${KIND[def.kind].flag}: ${text}`,
            onclick: () => focusIssue(id), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focusIssue(id); } } }, text));
        } else if (stt.status === 'sourced' && st >= 3) {
          p.append(el('span', { class: 'fixed' }, text), el('sup', { class: 'cite', text: '[' + stt.src + ']' }));
        } else if (stt.status !== 'open' && st === 3) {
          p.append(el('span', { class: 'fixed', text }));
        } else p.append(text);
      });
      d.append(el('section', { class: 'cp-sec' }, el('h3', { text: A.tpl.headings[i] }), p,
        i === 2 && A.fix === 'accepted' ? el('p', { class: 'cp-upd', text: 'Updated December 2026: figures refreshed from the Sample industry report, 2026.' }) : null));
    });
    if (st === 2) d.append(el('p', { class: 'cp-doc-foot', text: 'Questions this draft answers: ' + A.tpl.questions.join(' ') }));
  }
  const KIND = { fact: { flag: 'Needs a source', label: 'Fact check' }, orig: { flag: 'Too close to an existing page', label: 'Originality' }, read: { flag: 'Long sentence', label: 'Reading level' } };

  function keywordForm(d) {
    const input = el('input', { id: 'kw', type: 'text', value: A.kw, autocomplete: 'off', 'aria-describedby': 'kwHelp kwErr', 'aria-invalid': A.kwError ? 'true' : null, maxlength: '80' });
    input.addEventListener('input', () => { A.kw = input.value; if (A.kwError) { A.kwError = ''; input.removeAttribute('aria-invalid'); $('#kwErr').textContent = ''; } });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); createBrief(); } });
    d.append(el('div', { class: 'cp-kw' },
      el('p', { class: 'cp-kicker', text: 'New article' }),
      el('h2', { class: 'cp-kw-title', text: 'What should the article rank for?' }),
      el('div', { class: 'cp-field cp-kw-field' }, el('label', { for: 'kw', text: 'Keyword' }), input,
        el('p', { class: 'cp-help', id: 'kwHelp', text: 'Plain words people search for, for example “warehouse inventory checklist”.' }),
        el('p', { class: 'cp-err', id: 'kwErr', role: 'alert', text: A.kwError })),
      el('div', { class: 'cp-sugg' }, el('p', { class: 'cp-sugg-h', id: 'suggH', text: 'Suggestions with prepared samples' }),
        el('div', { class: 'cp-sugg-list', role: 'group', 'aria-labelledby': 'suggH' },
          SUGGEST.map(s => el('button', { type: 'button', class: 'cp-sugg-btn', 'aria-pressed': String(A.kw.trim().toLowerCase() === s), onclick: () => { A.kw = s; A.kwError = ''; renderDoc(); $('#kw').focus(); announce('Keyword set to ' + s); } }, s)))),
      el('div', { class: 'cp-how' }, el('h3', { text: 'What happens next' }),
        el('ol', null, [['Brief', 'Audience, intent, headings and questions to answer, for you to adjust.'], ['Draft', 'Sample text written from the brief, marked as an AI draft.'],
          ['Checks', 'Claims without a source, passages too close to another page, and long sentences are flagged.'], ['Editor', 'A person ticks a checklist and approves, or sends it back.'],
          ['Published', 'Marked as published in this demo only. Then the rank watch shows a simulated drop and a suggested fix.']]
          .map(([h, t]) => el('li', null, el('b', { text: h }), el('span', { text: t })))))));
  }
  function briefDoc(d) {
    const t = A.tpl;
    d.append(el('header', { class: 'cp-doc-head' }, el('div', { class: 'cp-doc-tags' }, chip('Suggested brief', 'is-ai'), t.generic ? chip('General template: no prepared sample for this keyword', '') : null),
      el('h2', { class: 'cp-doc-title', text: t.title })));
    d.append(el('dl', { class: 'cp-brief' },
      el('div', null, el('dt', { text: 'Keyword' }), el('dd', { text: A.kw })),
      el('div', null, el('dt', { text: 'Audience' }), el('dd', { text: t.audience })),
      el('div', null, el('dt', { text: 'Search intent' }), el('dd', { text: t.intent })),
      el('div', null, el('dt', { text: 'Target length' }), el('dd', { text: t.length }))));
    d.append(el('fieldset', { class: 'cp-heads' }, el('legend', { text: 'Headings (untick to leave one out)' }),
      t.headings.map((h, i) => el('label', { class: 'cp-head' + (A.inc[i] ? '' : ' is-off') },
        el('input', { type: 'checkbox', checked: A.inc[i], onchange: e => { A.inc[i] = e.target.checked; renderDoc(); renderCard(); const b = document.querySelectorAll('.cp-head input')[i]; if (b) b.focus(); } }),
        el('span', { class: 'hn', text: 'H2' }), el('span', { text: h })))));
    d.append(el('h3', { class: 'cp-qh', text: 'Questions the article should answer' }), el('ul', { class: 'cp-qs' }, t.questions.map(q => el('li', { text: q }))));
  }
  function rankDoc(d) {
    d.classList.add('is-rank');
    d.append(el('header', { class: 'cp-doc-head' }, el('div', { class: 'cp-doc-tags' }, chip('Simulated', ''), chip('Keyword: ' + A.kw, '')),
      el('h2', { class: 'cp-doc-title', text: 'Search position, 8 weeks after publishing' }),
      el('p', { class: 'cp-help', text: 'Lower is better. Position 1 is the top result. These numbers are made up for the demo.' })));
    const W = Math.max(300, Math.min(720, (d.clientWidth || 700) - (innerWidth < 720 ? 42 : 114))), H = innerWidth < 720 ? 220 : 260, L = 44, R = 16, Tp = 16, B = 34, maxP = 30;
    const x = i => L + i * (W - L - R) / (RANK.length - 1), y = p => Tp + (p - 1) / (maxP - 1) * (H - Tp - B);
    const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cp-chart', role: 'img', 'aria-label': 'Simulated search position by week: ' + RANK.map((p, i) => `week ${i + 1} position ${p}`).join(', ') + '. Dropped from 4 to 9 in week 7.' });
    [1, 10, 20, 30].forEach(p => { g.append(svg('line', { x1: L, x2: W - R, y1: y(p), y2: y(p), class: 'grid' })); g.append(svg('text', { x: L - 10, y: y(p) + 4, class: 'ax', 'text-anchor': 'end' }, document.createTextNode(p))); });
    RANK.forEach((p, i) => g.append(svg('text', { x: x(i), y: H - 10, class: 'ax', 'text-anchor': 'middle' }, document.createTextNode('W' + (i + 1)))));
    g.append(svg('rect', { x: x(5) + 6, y: Tp, width: x(7) - x(5) - 2, height: H - Tp - B, class: 'drop-zone' }));
    const path = svg('path', { d: RANK.map((p, i) => (i ? 'L' : 'M') + x(i) + ',' + y(p)).join(' '), class: 'line' });
    g.append(path);
    RANK.forEach((p, i) => g.append(svg('circle', { cx: x(i), cy: y(p), r: i === 6 ? 7 : 4.5, class: i === 6 ? 'pt pt-drop' : 'pt' })));
    g.append(svg('text', { x: x(6), y: y(9) - 14, class: 'lbl', 'text-anchor': 'middle' }, document.createTextNode('4 → 9')));
    d.append(el('div', { class: 'cp-chart-wrap' }, g));
    if (!reduced()) { const len = path.getTotalLength ? 900 : 0; path.style.strokeDasharray = len; path.style.strokeDashoffset = len; requestAnimationFrame(() => requestAnimationFrame(() => { path.style.strokeDashoffset = '0'; })); }
    const tb = el('button', { type: 'button', class: 'cp-btn cp-btn-ghost cp-btn-sm', 'aria-expanded': String(A.showTable), 'aria-controls': 'rankTable', onclick: () => { A.showTable = !A.showTable; renderDoc(); $('.cp-doc .cp-btn-sm').focus(); } }, A.showTable ? 'Hide table' : 'Show as table');
    d.append(tb);
    if (A.showTable) d.append(el('table', { class: 'cp-mini', id: 'rankTable' }, el('caption', { class: 'sr-only', text: 'Simulated position by week' }),
      el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Week' }), el('th', { scope: 'col', class: 'num', text: 'Position' }), el('th', { scope: 'col', class: 'num', text: 'Change' }))),
      el('tbody', null, RANK.map((p, i) => el('tr', null, el('td', { text: 'Week ' + (i + 1) }), el('td', { class: 'num', text: p }),
        el('td', { class: 'num', text: i ? (RANK[i - 1] - p > 0 ? '+' + (RANK[i - 1] - p) : RANK[i - 1] - p === 0 ? '0' : String(RANK[i - 1] - p)) : '-' }))))));
  }

  /* ---------- issues panel ---------- */
  function renderIssues() {
    const box = $('#issues'); box.textContent = '';
    box.hidden = !(A.stage === 3 && A.checks === 'done');
    if (box.hidden) return;
    const ids = activeIssues();
    const open = ids.filter(isOpen).length;
    box.append(el('h2', { class: 'cp-iss-h', text: open ? `${open} to fix` : 'Nothing left to fix' }),
      el('p', { class: 'cp-sub', text: open ? 'Select a highlighted passage, or work through the list.' : 'All checks pass. Send the article to the editor.' }));
    const order = ['fact', 'orig', 'read'];
    ids.slice().sort((a, b) => order.indexOf(A.tpl.issues[a].kind) - order.indexOf(A.tpl.issues[b].kind)).forEach(id => box.append(issueCard(id)));
  }
  function issueCard(id) {
    const d = A.tpl.issues[id], s = A.iss[id] || { status: 'open' }, open = s.status === 'open';
    const card = el('section', { class: 'cp-iss cp-iss-' + d.kind + (open ? '' : ' is-done') + (A.openIssue === id ? ' is-active' : ''), id: 'iss-' + id, tabindex: '-1', 'aria-labelledby': 'issh-' + id });
    card.append(el('h3', { id: 'issh-' + id }, el('span', { class: 'k', text: KIND[d.kind].label }), el('span', { text: open ? KIND[d.kind].flag : 'Fixed' })));
    card.append(el('blockquote', { text: d.text }));
    if (!open) {
      const done = { sourced: 'Source added: ' + s.src, rewritten: 'Rewritten as a softer statement.', removed: 'Sentence removed.', replaced: 'Rewritten with option ' + (s.alt + 1) + '.', split: 'Split into shorter sentences.' }[s.status];
      card.append(el('p', { class: 'cp-why is-ok', text: done }), el('div', { class: 'cp-actions' }, btn('Undo', 'cp-btn-ghost cp-btn-sm', () => undoIssue(id, s))));
      return card;
    }
    const first = activeIssues().filter(isOpen).sort((a, b) => ['fact', 'orig', 'read'].indexOf(A.tpl.issues[a].kind) - ['fact', 'orig', 'read'].indexOf(A.tpl.issues[b].kind))[0];
    const expanded = A.openIssue ? A.openIssue === id : id === first;
    if (!expanded) {
      card.classList.add('is-collapsed');
      card.append(el('div', { class: 'cp-actions' }, btn('Fix this', 'cp-btn-ghost cp-btn-sm', () => focusIssue(id))));
      return card;
    }
    if (d.kind === 'fact') {
      const sid = 'src-' + id;
      const sel = el('select', { id: sid }, SOURCES.map(x => el('option', { value: x, text: x })));
      card.append(el('p', { class: 'cp-iss-d', text: 'This sentence states a fact without a source. Add one, soften it, or remove it.' }),
        el('div', { class: 'cp-field' }, el('label', { for: sid, text: 'Source' }), sel),
        el('div', { class: 'cp-actions' }, btn('Add source', 'cp-btn-primary cp-btn-sm', () => resolve(id, { status: 'sourced', src: sel.value }, 'Source added')),
          btn('Use softer wording', 'cp-btn-ghost cp-btn-sm', () => resolve(id, { status: 'rewritten' }, 'Rewritten')),
          btn('Remove sentence', 'cp-btn-ghost cp-btn-sm cp-btn-danger', () => resolve(id, { status: 'removed' }, 'Sentence removed'))),
        el('p', { class: 'cp-help', text: 'Softer wording: “' + d.rewrite + '”' }));
    } else if (d.kind === 'orig') {
      const name = 'alt-' + id;
      card.append(el('p', { class: 'cp-iss-d', text: d.match + ' Pick a rewrite.' }),
        el('fieldset', { class: 'cp-alts' }, el('legend', { class: 'sr-only', text: 'Suggested rewrites' }),
          d.alts.map((a, i) => el('label', { class: 'cp-alt' }, el('input', { type: 'radio', name, value: String(i), checked: i === 0 }),
            el('span', null, chip('Suggested', 'is-ai'), ' ', a)))),
        el('div', { class: 'cp-actions' }, btn('Use this rewrite', 'cp-btn-primary cp-btn-sm', () => {
          const v = +card.querySelector(`input[name="${name}"]:checked`).value; resolve(id, { status: 'replaced', alt: v }, 'Passage rewritten');
        })));
    } else {
      card.append(el('p', { class: 'cp-iss-d', text: `This sentence has ${d.text.split(/\s+/).length} words. Sentences over 30 words are hard to follow.` }),
        el('p', { class: 'cp-help' }, chip('Suggested', 'is-ai'), ' ', d.split),
        el('div', { class: 'cp-actions' }, btn('Split sentence', 'cp-btn-primary cp-btn-sm', () => resolve(id, { status: 'split' }, 'Sentence split'))));
    }
    return card;
  }
  function focusIssue(id) {
    A.openIssue = id; renderDoc(); renderIssues();
    const c = $('#iss-' + id); if (c) { c.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); c.focus({ preventScroll: true }); }
  }
  function resolve(id, val, msg) {
    const prev = A.iss[id] ? Object.assign({}, A.iss[id]) : { status: 'open' };
    A.iss[id] = val; A.openIssue = null;
    renderAll();
    const left = openCount();
    toast(`${msg}. ${left ? left + ' left to fix.' : 'All checks pass.'}`, { type: 'ok', undo: () => { A.iss[id] = prev; renderAll(); } });
    const next = activeIssues().find(isOpen);
    const target = next ? $('#iss-' + next) : $('#nextBtn');
    if (target) target.focus({ preventScroll: true });
  }
  function undoIssue(id, s) {
    A.iss[id] = { status: 'open' }; renderAll();
    toast('Fix undone. The passage is flagged again.', { type: 'info', undo: () => { A.iss[id] = s; renderAll(); } });
    const c = $('#iss-' + id); if (c) c.focus();
  }

  /* ---------- transitions ---------- */
  function createBrief() {
    const kw = A.kw.trim().replace(/\s+/g, ' ');
    if (!kw) { A.kwError = 'Type a keyword or pick a suggestion.'; renderDoc(); $('#kw').focus(); return; }
    if (kw.length < 3) { A.kwError = 'Use at least 3 characters.'; renderDoc(); $('#kw').focus(); return; }
    const key = kw.toLowerCase();
    A.busy = true; renderCard(); renderSteps(); announce('Preparing the brief from sample templates');
    setTimeout(() => {
      A.busy = false;
      if (key !== A.kwKey) { A.kwKey = key; A.kw = kw; A.tpl = TPL[key] || generic(key); A.inc = [true, true, true, true]; resetDownstream(); A.max = 1; }
      A.stage = 1; A.max = Math.max(A.max, 1);
      renderAll(); toast(A.tpl.generic ? 'Brief ready. No prepared sample for this keyword, so a general template was used.' : 'Brief ready (suggested).', { type: 'ok' });
      $('#stageTitle').focus({ preventScroll: true });
    }, 700);
  }
  function resetDownstream() { A.iss = {}; A.checks = 'idle'; A.ticks = [false, false, false]; A.approved = false; A.changes = ''; A.draftSig = ''; }
  function writeDraft() {
    A.busy = true; renderCard(); renderSteps(); announce('Writing the draft from sample text');
    setTimeout(() => {
      A.busy = false;
      if (A.draftSig !== sig()) { resetDownstream(); A.draftSig = sig(); A.max = 2; }
      A.stage = 2; A.max = Math.max(A.max, 2);
      renderAll(); toast('Draft ready. It is sample text marked as an AI draft.', { type: 'ok' });
      $('#stageTitle').focus({ preventScroll: true });
    }, 700);
  }
  function runChecks() {
    A.stage = 3; A.max = Math.max(A.max, 3);
    if (A.checks === 'done') { renderAll(); $('#stageTitle').focus({ preventScroll: true }); return; }
    A.checks = 'running'; A.ran = []; A.busy = true; renderAll(); $('#stageTitle').focus({ preventScroll: true });
    announce('Running fact check, originality check and reading level');
    const order = ['fact', 'orig', 'read']; let i = 0;
    const step = () => {
      A.ran.push(order[i++]);
      if (i < order.length) { renderCard(); setTimeout(step, 450); return; }
      A.checks = 'done'; A.busy = false; renderAll();
      const ids = activeIssues(), f = ids.filter(x => A.tpl.issues[x].kind === 'fact' && isOpen(x)).length;
      const o = ids.filter(x => A.tpl.issues[x].kind === 'orig' && isOpen(x)).length, r = ids.filter(x => A.tpl.issues[x].kind === 'read' && isOpen(x)).length;
      const parts = []; if (f) parts.push(`${f} ${f === 1 ? 'claim needs' : 'claims need'} a source`); if (o) parts.push(`${o} passage too close to an existing page`); if (r) parts.push(`${r} long sentence`);
      toast(parts.length ? 'Checks finished: ' + parts.join(', ') + '.' : 'Checks finished. Everything passes.', { type: parts.length ? 'info' : 'ok' });
    };
    setTimeout(step, 450);
  }
  function sendToEditor() { A.stage = 4; A.max = Math.max(A.max, 4); A.changes = ''; A.reqOpen = false; renderAll(); toast('Sent to the editor for review.', { type: 'ok' }); $('#stageTitle').focus({ preventScroll: true }); }
  function editorApprove() { A.approved = true; renderAll(); toast('Approved by the editor (you, acting as Kiran Bhat).', { type: 'ok', undo: () => { A.approved = false; renderAll(); } }); const b = $('#nextBtn'); if (b) b.focus(); }
  function requestChanges(note) {
    A.changes = note; A.reqOpen = false; A.ticks = [false, false, false]; A.stage = 3; renderAll();
    toast('Sent back to checks with the editor\'s note.', { type: 'info' }); $('#stageTitle').focus({ preventScroll: true });
  }
  function publish() {
    A.stage = 5; A.max = 5; renderAll();
    toast('Marked as Published (demo). Nothing was published anywhere.', { type: 'ok' });
    $('#stageTitle').focus({ preventScroll: true });
  }
  function newArticle() {
    Object.assign(A, { stage: 0, max: 0, kw: '', kwKey: '', tpl: null, inc: [true, true, true, true], fix: 'open', showTable: false, openIssue: null, kwError: '' });
    resetDownstream(); renderAll(); toast('Started a new article. The published sample stays in All articles.', { type: 'info' });
    $('#kw').focus();
  }
  function acceptFix() { A.fix = 'accepted'; renderAll(); toast('Fix added to section 3 (demo).', { type: 'ok', undo: undoFix }); $('#fixBtn').focus(); }
  function dismissFix() { A.fix = 'dismissed'; renderAll(); toast('Suggestion dismissed.', { type: 'info', undo: undoFix }); $('#fixBtn').focus(); }
  function undoFix() { A.fix = 'open'; renderAll(); const b = $('#fixBtn'); if (b) b.focus(); }

  /* ---------- all articles ---------- */
  const OTHERS = [
    { title: 'How to choose a field service app', stage: 'Draft', issues: 0, updated: 20, owner: 'Ritu Menon', kw: 'field service app', note: 'Draft written. Checks not run yet.' },
    { title: 'Month-end close checklist for small firms', stage: 'Checks', issues: 3, updated: 19, owner: 'Aman Verma', kw: 'month end close checklist', note: '2 claims need a source, 1 long sentence.' },
    { title: 'Reducing no-shows at dental clinics', stage: 'Editor', issues: 0, updated: 19, owner: 'Ritu Menon', kw: 'reduce dental no shows', note: 'Waiting for the editor.' },
    { title: 'Warehouse picking errors: common causes', stage: 'Published', issues: 0, updated: 12, owner: 'Kiran Bhat', kw: 'warehouse picking errors', note: 'Published (demo). Simulated position 6, steady.' },
    { title: 'Onboarding new staff in week one', stage: 'Brief', issues: 0, updated: 21, owner: 'Aman Verma', kw: 'staff onboarding week one', note: 'Brief suggested. Headings not confirmed yet.' },
    { title: 'Choosing a booking system for salons', stage: 'Published', issues: 1, updated: 8, owner: 'Kiran Bhat', kw: 'salon booking system', note: 'Published (demo). Simulated drop from 5 to 11. A refresh is suggested.' },
    { title: 'Purchase order approvals explained', stage: 'Checks', issues: 1, updated: 18, owner: 'Ritu Menon', kw: 'purchase order approval', note: '1 passage too close to an existing page.' },
    { title: 'Simple stock reorder points', stage: 'Draft', issues: 0, updated: 17, owner: 'Aman Verma', kw: 'stock reorder point', note: 'Draft written. Checks not run yet.' }
  ];
  const L = { stage: 'All', q: '', sort: 'updated', dir: -1, open: null };
  function rows() {
    const mine = { title: A.tpl ? A.tpl.title : 'Untitled article', stage: A.stage === 6 ? 'Published' : STAGES[A.stage], issues: openCount() || 0, updated: 21, owner: 'You', kw: A.kw || 'not set', mine: true,
      note: 'Your article. Open it to carry on in the pipeline.' };
    return [mine].concat(OTHERS);
  }
  function renderList() {
    const all = rows();
    $('#listCount').textContent = all.length;
    const q = L.q.trim().toLowerCase();
    const searched = all.filter(r => !q || r.title.toLowerCase().includes(q) || r.kw.toLowerCase().includes(q));
    const box = $('#stageChips'); box.textContent = '';
    ['All'].concat(STAGES).forEach(s => {
      const n = s === 'All' ? searched.length : searched.filter(r => r.stage === s).length;
      box.append(el('button', { type: 'button', class: 'cp-chip', 'aria-pressed': String(L.stage === s), onclick: () => { L.stage = s; renderList(); } }, s, ' ', el('b', { text: n })));
    });
    let r = searched.filter(x => L.stage === 'All' || x.stage === L.stage);
    r.sort((a, b) => (L.sort === 'title' ? a.title.localeCompare(b.title) : a[L.sort] - b[L.sort]) * L.dir);
    document.querySelectorAll('.cp-table th[data-sort]').forEach(th => {
      const on = th.dataset.sort === L.sort;
      th.setAttribute('aria-sort', on ? (L.dir > 0 ? 'ascending' : 'descending') : 'none');
      th.querySelector('.arr').textContent = on ? (L.dir > 0 ? '↑' : '↓') : '';
    });
    const sv = L.sort + ':' + L.dir, ss = $('#lsort'); if ([...ss.options].some(o => o.value === sv)) ss.value = sv;
    const tb = $('#listBody'); tb.textContent = '';
    r.forEach(x => tb.append(el('tr', { class: (x.mine ? 'is-mine' : '') + (L.open === x.title ? ' is-open' : '') },
      el('td', { class: 'ttl', 'data-label': 'Title' }, el('b', { text: x.title }), el('span', { class: 'kwl', text: x.mine ? 'Yours · ' + x.kw : x.kw })),
      el('td', { 'data-label': 'Stage' }, chip(x.stage, 'st-' + x.stage.toLowerCase())),
      el('td', { class: 'num', 'data-label': 'Open issues', text: x.issues }),
      el('td', { class: 'num', 'data-label': 'Updated', text: x.updated + ' Dec' }),
      el('td', { class: 'act' }, x.mine ? btn('Open', 'cp-btn-primary cp-btn-sm', () => setView('article'))
        : btn('Details', 'cp-btn-ghost cp-btn-sm', () => openDetail(x), { id: null })))));
    const empty = $('#listEmpty'); empty.textContent = ''; empty.hidden = r.length > 0;
    if (!r.length) empty.append(el('p', { text: `No articles match${q ? ' “' + L.q.trim() + '”' : ''}${L.stage !== 'All' ? ' at the ' + L.stage + ' stage' : ''}.` }),
      btn('Clear search and filter', 'cp-btn-ghost cp-btn-sm', () => { L.q = ''; $('#lq').value = ''; L.stage = 'All'; renderList(); $('#lq').focus(); }));
    $('#listSummary').textContent = r.length === all.length ? `${all.length} articles. One is yours; the rest are samples for browsing.` : `Showing ${r.length} of ${all.length} articles.`;
  }
  function openDetail(x) {
    L.open = x.title; renderList();
    const d = $('#detail'); d.hidden = false; d.textContent = '';
    d.append(el('div', { class: 'cp-detail-top' }, el('h3', { id: 'detailH', tabindex: '-1', text: x.title }),
      btn('Close', 'cp-btn-ghost cp-btn-sm', () => { d.hidden = true; L.open = null; renderList(); })),
      el('dl', { class: 'cp-brief' },
        el('div', null, el('dt', { text: 'Stage' }), el('dd', null, chip(x.stage, 'st-' + x.stage.toLowerCase()))),
        el('div', null, el('dt', { text: 'Keyword' }), el('dd', { text: x.kw })),
        el('div', null, el('dt', { text: 'Writer' }), el('dd', { text: x.owner + ' (sample)' })),
        el('div', null, el('dt', { text: 'Open issues' }), el('dd', { text: String(x.issues) }))),
      el('p', { class: 'cp-desc', text: x.note }),
      el('p', { class: 'cp-help', text: 'Sample articles are for browsing only. Use “Your article” to run the full pipeline.' }));
    $('#detailH').focus();
  }
  function setView(v) {
    document.querySelectorAll('.cp-views button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
    $('#articleView').hidden = v !== 'article'; $('#listView').hidden = v !== 'list';
    if (v === 'list') renderList(); else renderAll();
    announce(v === 'list' ? 'Showing all articles' : 'Showing your article');
  }

  function renderAll() { renderSteps(); renderCard(); renderDoc(); renderIssues(); $('#listCount').textContent = OTHERS.length + 1; document.body.dataset.stage = A.stage; }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.cp-views button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    $('#lq').addEventListener('input', e => { L.q = e.target.value; renderList(); });
    $('#lsort').addEventListener('change', e => { const [k, d] = e.target.value.split(':'); L.sort = k; L.dir = +d; renderList(); });
    document.querySelectorAll('.cp-table th[data-sort] button').forEach(b => b.addEventListener('click', () => {
      const k = b.parentElement.dataset.sort;
      if (L.sort === k) L.dir *= -1; else { L.sort = k; L.dir = k === 'title' ? 1 : -1; }
      renderList(); announce(`Sorted by ${b.textContent.trim()}, ${L.dir > 0 ? 'ascending' : 'descending'}`);
    }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { const d = $('#detail'); if (d && !d.hidden) { d.hidden = true; L.open = null; renderList(); } } });
    renderAll();
  });
})();
