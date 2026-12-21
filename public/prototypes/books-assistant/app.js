/* Books assistant prototype. The company, customers and figures are invented and kept in memory.
   The assistant matches keywords to prepared answers; it is not a general chatbot.
   Writes go to a sample ledger in this browser tab only. Nothing is saved, sent or connected. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('en-IN');
  const inr = n => '₹' + fmt(n);
  let lastToast = null;
  const toast = (msg, opts) => { if (lastToast) lastToast(); lastToast = Demo.toast(msg, opts); };
  const now = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  /* ---------- sample books ---------- */
  const ACCTS = {
    sales: { name: 'Sales', group: 'Income' },
    purchases: { name: 'Purchases', group: 'Expense' },
    rent: { name: 'Rent', group: 'Expense' },
    salaries: { name: 'Salaries', group: 'Expense' },
    office: { name: 'Office expenses', group: 'Expense' },
    bank: { name: 'Bank', group: 'Asset' },
    receivables: { name: 'Trade receivables', group: 'Asset' },
    payables: { name: 'Trade payables', group: 'Liability' },
    rentPayable: { name: 'Rent payable', group: 'Liability' }
  };
  const ORDER = ['sales', 'purchases', 'rent', 'salaries', 'office', 'bank', 'receivables', 'payables', 'rentPayable'];
  // Debit positive, credit negative. Debits 21,65,000 = credits 21,65,000.
  const OPEN = { sales: -1840000, purchases: 1120000, rent: 360000, salaries: 270000, office: 0, bank: 295000, receivables: 120000, payables: -325000, rentPayable: 0 };
  const BUCKETS = ['0 to 30 days', '31 to 60 days', '61 to 90 days', 'Over 90 days'];
  const CUSTOMERS = [
    { id: 'kestrel', name: 'Kestrel Foods', bucket: 0, open: 48000 },
    { id: 'bluepine', name: 'Bluepine Clinics', bucket: 1, open: 32000 },
    { id: 'marigold', name: 'Marigold Studio', bucket: 2, open: 25000 },
    { id: 'ferncliff', name: 'Ferncliff Interiors', bucket: 3, open: 15000 }
  ];
  const cust = id => CUSTOMERS.find(c => c.id === id);
  const MONTHLY_RENT = 45000;

  const journal = [];
  let seq = 0;
  const nextNo = () => 'JE-' + String(++seq).padStart(4, '0');

  function balances() {
    const b = Object.assign({}, OPEN);
    journal.forEach(e => e.lines.forEach(l => { b[l.acct] += (l.dr || 0) - (l.cr || 0); }));
    return b;
  }
  function custBal(id) {
    let v = cust(id).open;
    journal.forEach(e => e.lines.forEach(l => { if (l.cust === id) v += (l.dr || 0) - (l.cr || 0); }));
    return v;
  }
  function totals(b = balances()) {
    let dr = 0, cr = 0;
    ORDER.forEach(k => { if (b[k] > 0) dr += b[k]; else cr -= b[k]; });
    return { dr, cr, ok: dr === cr };
  }
  const side = v => v >= 0 ? 'Dr' : 'Cr';
  const accFig = (k, b = balances()) => ({ key: 'acct:' + k, label: `${ACCTS[k].name} ${inr(Math.abs(b[k]))} ${side(b[k])}` });

  /* ---------- conversation ---------- */
  const log = $('#log');
  function scrollToEnd(el) {
    const desktop = matchMedia('(min-width:981px)').matches;
    if (desktop) log.scrollTop = log.scrollHeight;
    else if (el) el.scrollIntoView({ block: 'nearest', behavior: Demo.reducedMotion() ? 'auto' : 'smooth' });
  }
  function scrollToTop(el) {
    if (matchMedia('(min-width:981px)').matches) log.scrollTop = el.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - 8;
    else el.scrollIntoView({ block: 'start', behavior: Demo.reducedMotion() ? 'auto' : 'smooth' });
  }
  function addUser(text) {
    const m = document.createElement('div'); m.className = 'msg user';
    m.innerHTML = `<span class="who">You</span><div class="bubble">${esc(text)}</div>`;
    log.appendChild(m); scrollToEnd(m);
  }
  function usedHTML(figs) {
    if (!figs || !figs.length) return '';
    return `<div class="used"><b>Figures used:</b>${figs.map(f => `<button type="button" class="fig" data-fig="${f.key}" title="Show in the books">${esc(f.label)}</button>`).join('')}</div>`;
  }
  function addBot(html, opts = {}) {
    const m = document.createElement('div'); m.className = 'msg bot';
    m.innerHTML = `<span class="who">Assistant</span>${opts.raw ? html : `<div class="card">${html}${usedHTML(opts.used)}</div>`}`;
    log.appendChild(m); scrollToEnd(m);
    if (opts.say) Demo.announce('Assistant: ' + opts.say);
    return m;
  }
  const suggBtns = list => `<div class="sugg">${list.map(s => `<button type="button" class="chipq${/^record/i.test(s) ? ' rec' : ''}" data-ask="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;

  const SUGGESTIONS = ['Show the trial balance', 'Do debits equal credits?', 'Who owes us money?', 'How much have we spent on rent?', 'Record rent of ₹45,000 for December', 'Record ₹32,000 received from Bluepine Clinics', 'Record office supplies of ₹6,500'];
  { const tg = $('#suggToggle'), comp = document.querySelector('.composer');
    const ch = () => document.documentElement.style.setProperty('--composer-h', (comp.offsetHeight + 16) + 'px'); ch(); if (window.ResizeObserver) new ResizeObserver(ch).observe(comp);
    tg.addEventListener('click', () => { const open = !comp.classList.contains('sugg-open'); comp.classList.toggle('sugg-open', open); tg.setAttribute('aria-expanded', String(open)); });
    $('#suggest').addEventListener('click', e => { if (e.target.closest('.chipq')) { comp.classList.remove('sugg-open'); tg.setAttribute('aria-expanded', 'false'); } }); }
  $('#suggest').innerHTML = SUGGESTIONS.map(s => `<button type="button" class="chipq${/^record/i.test(s) ? ' rec' : ''}" data-ask="${esc(s)}">${esc(s)}</button>`).join('');

  /* ---------- answers ---------- */
  function tbTable(b, hl) {
    const rows = ORDER.filter(k => b[k] !== 0).map(k => `<tr${hl && hl.includes(k) ? ' class="hl"' : ''}><td>${ACCTS[k].name}</td><td class="num">${b[k] > 0 ? fmt(b[k]) : ''}</td><td class="num">${b[k] < 0 ? fmt(-b[k]) : ''}</td></tr>`).join('');
    const t = totals(b);
    return `<table><thead><tr><th scope="col">Ledger</th><th scope="col" class="num">Debit ₹</th><th scope="col" class="num">Credit ₹</th></tr></thead><tbody>${rows}<tr class="tot"><td>Total</td><td class="num">${fmt(t.dr)}</td><td class="num">${fmt(t.cr)}</td></tr></tbody></table>`;
  }
  const tieLine = t => t.ok ? `<p class="okline">Tie-out: debits ${inr(t.dr)} equal credits ${inr(t.cr)}</p>` : `<p class="badline">Tie-out failed: debits ${inr(t.dr)}, credits ${inr(t.cr)}</p>`;

  const A = {
    help() {
      addBot(`<p class="lead">I answer from the sample books of Brightwater Traders (fictional company) and I only write after you approve.</p>
        <p>In this demo I can show the trial balance, check that debits equal credits, give ledger balances (bank, sales, rent, payables), show who owes money and what is overdue, and prepare three kinds of entry: December rent, a receipt from a customer and an office expense.</p>${suggBtns(['Show the trial balance', 'Who owes us money?', 'Record rent of ₹45,000 for December'])}`, { say: 'Here is what I can do in this demo.' });
    },
    tb() {
      const b = balances(), t = totals(b);
      addBot(`<p class="lead">Trial balance from the sample books${journal.length ? ', including entries you approved here' : ''}.</p>${tbTable(b)}${tieLine(t)}`,
        { used: [{ key: 'tab:tb', label: 'Trial balance, ' + ORDER.filter(k => b[k] !== 0).length + ' ledgers' }], say: `Trial balance. Debits ${inr(t.dr)}, credits ${inr(t.cr)}.` });
    },
    tie() {
      const b = balances(), t = totals(b);
      const drs = ORDER.filter(k => b[k] > 0), crs = ORDER.filter(k => b[k] < 0);
      addBot(`<p class="lead">${t.ok ? 'Yes. The books tie out.' : 'No. The books do not tie out.'}</p>
        <p>Debit balances (${drs.map(k => ACCTS[k].name).join(', ')}) add up to <b>${inr(t.dr)}</b>. Credit balances (${crs.map(k => ACCTS[k].name).join(', ')}) add up to <b>${inr(t.cr)}</b>.</p>${tieLine(t)}`,
        { used: drs.concat(crs).map(k => accFig(k, b)), say: t.ok ? `Yes, debits ${inr(t.dr)} equal credits ${inr(t.cr)}.` : 'The books do not tie out.' });
    },
    bank() {
      const b = balances();
      const moves = journal.filter(e => e.lines.some(l => l.acct === 'bank'));
      addBot(`<p class="lead">The bank balance is <b>${inr(Math.abs(b.bank))}</b> (${b.bank >= 0 ? 'debit, money in the account' : 'credit, overdrawn'}).</p>
        ${moves.length ? `<p>That includes ${moves.length} entr${moves.length === 1 ? 'y' : 'ies'} you approved here: ${moves.map(e => e.no).join(', ')}.</p>` : '<p>This is the balance at 30 Nov 2026 in the sample books.</p>'}`,
        { used: [accFig('bank', b)], say: 'Bank balance ' + inr(b.bank) });
    },
    ageing(focusOverdue) {
      const rows = CUSTOMERS.map(c => ({ c, v: custBal(c.id) }));
      const total = rows.reduce((a, r) => a + r.v, 0);
      const b = balances();
      const over60 = rows.filter(r => r.c.bucket >= 2 && r.v > 0);
      const over60Sum = over60.reduce((a, r) => a + r.v, 0);
      const table = `<table><thead><tr><th scope="col">Customer</th><th scope="col">Age</th><th scope="col" class="num">Owed ₹</th></tr></thead><tbody>${rows.map(r => `<tr${focusOverdue && r.c.bucket >= 2 && r.v > 0 ? ' class="hl"' : ''}><td>${r.c.name}</td><td>${BUCKETS[r.c.bucket]}</td><td class="num">${fmt(r.v)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td></td><td class="num">${fmt(total)}</td></tr></tbody></table>`;
      const lead = focusOverdue
        ? (over60.length ? `<b>${inr(over60Sum)}</b> is more than 60 days old: ${over60.map(r => `${r.c.name} ${inr(r.v)}`).join(' and ')}.` : 'Nothing is more than 60 days old.')
        : `Customers owe <b>${inr(total)}</b> in total.`;
      addBot(`<p class="lead">${lead}</p>${table}${total === b.receivables ? `<p class="okline">Ageing total matches the Trade receivables ledger (${inr(b.receivables)})</p>` : `<p class="badline">Ageing total does not match the ledger</p>`}`,
        { used: [accFig('receivables', b)].concat((focusOverdue ? over60 : rows.filter(r => r.v > 0)).map(r => ({ key: 'cust:' + r.c.id, label: `${r.c.name} ${inr(r.v)}` }))), say: lead.replace(/<[^>]+>/g, '') });
    },
    rent() {
      const b = balances();
      const extra = journal.filter(e => e.lines.some(l => l.acct === 'rent'));
      const months = b.rent / MONTHLY_RENT;
      const dec = decRentWritten();
      addBot(`<p class="lead">Rent so far is <b>${inr(b.rent)}</b>.</p>
        <p>The sample books hold 8 months (April to November) at ${inr(MONTHLY_RENT)} a month, which is ${inr(360000)}.${extra.length ? ` Entries approved here: ${extra.map(e => e.no + (e.reversalOf ? ' (reversal)' : '')).join(', ')}.` : ''}${Number.isInteger(months) ? ` That is ${months} months in total.` : ''}</p>
        <p>${dec ? `December rent is recorded in ${dec.no}.` : 'December rent is not recorded yet.'}</p>${dec ? '' : suggBtns(['Record rent of ₹45,000 for December'])}`,
        { used: [accFig('rent', b)], say: 'Rent so far ' + inr(b.rent) });
    },
    sales() {
      const b = balances();
      addBot(`<p class="lead">Sales for 1 April to 30 November 2026 are <b>${inr(-b.sales)}</b>.</p><p>That is the balance of the Sales ledger. The sample books do not split sales by month.</p>`, { used: [accFig('sales', b)], say: 'Sales ' + inr(-b.sales) });
    },
    payables() {
      const b = balances();
      const figs = [accFig('payables', b)]; if (b.rentPayable) figs.push(accFig('rentPayable', b));
      addBot(`<p class="lead">We owe suppliers <b>${inr(-b.payables)}</b> (Trade payables).</p>${b.rentPayable ? `<p>Rent payable is ${inr(-b.rentPayable)}, from rent you approved here.</p>` : '<p>There is no other amount owed in the sample books.</p>'}`, { used: figs, say: 'Trade payables ' + inr(-b.payables) });
    },
    expenses() {
      const b = balances();
      const ks = ['purchases', 'rent', 'salaries', 'office'].filter(k => b[k]);
      const sum = ks.reduce((a, k) => a + b[k], 0);
      const top = ks.slice().sort((x, y) => b[y] - b[x])[0];
      addBot(`<p class="lead">Expenses come to <b>${inr(sum)}</b>. The largest is ${ACCTS[top].name} at ${inr(b[top])}.</p>
        <table><thead><tr><th scope="col">Ledger</th><th scope="col" class="num">₹</th><th scope="col" class="num">Share</th></tr></thead><tbody>${ks.map(k => `<tr><td>${ACCTS[k].name}</td><td class="num">${fmt(b[k])}</td><td class="num">${Math.round(b[k] / sum * 100)}%</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="num">${fmt(sum)}</td><td class="num">100%</td></tr></tbody></table>`,
        { used: ks.map(k => accFig(k, b)), say: 'Expenses ' + inr(sum) });
    },
    profit() {
      const b = balances();
      const ks = ['purchases', 'rent', 'salaries', 'office'].filter(k => b[k]);
      const exp = ks.reduce((a, k) => a + b[k], 0), s = -b.sales, diff = s - exp;
      addBot(`<p class="lead">Sales of ${inr(s)} less expenses of ${inr(exp)} leaves <b>${inr(diff)}</b>.</p><p>This is a simple difference of the sample ledgers, not a profit and loss statement. It ignores stock, depreciation and tax.</p>`,
        { used: [accFig('sales', b)].concat(ks.map(k => accFig(k, b))), say: 'Simple difference ' + inr(diff) });
    },
    journalList() {
      if (!journal.length) { addBot(`<p class="lead">No entries have been written in this session yet.</p><p>Ask me to record one and I will show a preview first.</p>${suggBtns(['Record rent of ₹45,000 for December'])}`, { say: 'No entries written yet.' }); return; }
      addBot(`<p class="lead">${journal.length} entr${journal.length === 1 ? 'y has' : 'ies have'} been written in this session, each after your approval.</p><table><thead><tr><th scope="col">Entry</th><th scope="col">What</th><th scope="col" class="num">₹</th></tr></thead><tbody>${journal.map(e => `<tr><td>${e.no}</td><td>${esc(e.narration)}${e.status === 'reversed' ? ' (undone)' : ''}</td><td class="num">${fmt(e.lines.reduce((a, l) => a + (l.dr || 0), 0))}</td></tr>`).join('')}</tbody></table>`,
        { used: [{ key: 'tab:je', label: 'Journal, ' + journal.length + ' entries' }], say: journal.length + ' entries written.' });
    },
    unknown() {
      addBot(`<p class="lead">In this demo I can only answer the sample questions.</p><p>I match your words to a short list of prepared questions about these sample books. Try one of these:</p>${suggBtns(['Show the trial balance', 'Do debits equal credits?', 'Who owes us money?', 'What is overdue by more than 60 days?', 'Record rent of ₹45,000 for December'])}`, { say: 'In this demo I can only answer the sample questions.' });
    }
  };

  /* ---------- entry previews ---------- */
  const previews = [];
  let pvSeq = 0;
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const decRentWritten = () => journal.find(e => e.kind === 'rent' && e.month === 11 && e.status === 'written' && !e.reversalOf);

  function parseAmount(t) {
    const re = /(₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lakhs|lac)?/gi;
    let m;
    while ((m = re.exec(t))) {
      let n = parseFloat(m[2].replace(/,/g, ''));
      const suf = (m[3] || '').toLowerCase();
      if (suf === 'k' || suf === 'thousand') n *= 1000;
      if (suf.startsWith('la')) n *= 100000;
      if (m[1] || /,/.test(m[2]) || suf || n >= 100) return Math.round(n);
    }
    return null;
  }

  function newPreview(kind, lines, narration, date, extra = {}) {
    // Only one preview waits at a time; an older one is cancelled so nothing is approved by mistake.
    previews.filter(p => p.state === 'preview' || p.state === 'editing').forEach(p => { p.state = 'cancelled'; p.autoCancelled = true; drawPreview(p); });
    const p = Object.assign({ id: 'pv' + (++pvSeq), kind, lines, narration, date, state: 'preview' }, extra);
    previews.push(p);
    p.el = addBot('', { raw: true });
    drawPreview(p);
    scrollToTop(p.el);
    Demo.announce('Assistant: preview ready, not written yet. Review it, then choose Approve and write, Edit or Cancel.');
    return p;
  }

  function startRent(t) {
    const amt = parseAmount(t) || MONTHLY_RENT;
    let mi = MONTHS.findIndex(m => t.includes(m) || t.includes(m.slice(0, 3) + ' '));
    if (mi < 0) mi = 11;
    const year = mi <= 2 ? 2027 : 2026;
    const notes = [];
    if (mi >= 3 && mi <= 10) notes.push(`${cap(MONTHS[mi])} rent is already in the sample books (April to November at ${inr(MONTHLY_RENT)} a month). Check this is a separate charge before approving.`);
    const dup = mi === 11 && decRentWritten();
    if (dup) notes.push(`December rent is already recorded in ${dup.no}. Check this is a separate charge before approving.`);
    addBot(`<p class="lead">Here is the entry I would write for ${cap(MONTHS[mi])} rent of ${inr(amt)}. It is a preview: nothing has been written.</p>${notes.map(n => `<p class="badline">${esc(n)}</p>`).join('')}<p>Rent is an expense, so the Rent ledger is debited. It is not paid yet, so Rent payable is credited.</p>`, { used: [accFig('rent')] });
    newPreview('rent', [{ acct: 'rent', dr: amt, cr: 0 }, { acct: 'rentPayable', dr: 0, cr: amt }],
      `Rent for ${cap(MONTHS[mi])} ${year}, not yet paid`, `${MONTH_DAYS[mi]} ${cap(MONTHS[mi]).slice(0, 3)} ${year}`, { month: mi });
  }

  function startReceipt(t, c) {
    const owed = custBal(c.id);
    if (owed <= 0) { addBot(`<p class="lead">${c.name} owes nothing in the sample books now, so there is no receipt to record.</p>${suggBtns(['Who owes us money?'])}`, { say: c.name + ' owes nothing.' }); return; }
    const amt = parseAmount(t) || owed;
    addBot(`<p class="lead">Here is the entry I would write for ${inr(amt)} received from ${c.name}. It is a preview: nothing has been written.</p><p>Money comes into the bank, so Bank is debited. ${c.name} owes less, so Trade receivables is credited. ${c.name} owes ${inr(owed)} at the moment.</p>`,
      { used: [accFig('bank'), { key: 'cust:' + c.id, label: `${c.name} ${inr(owed)}` }] });
    newPreview('receipt', [{ acct: 'bank', dr: amt, cr: 0 }, { acct: 'receivables', dr: 0, cr: amt, cust: c.id }],
      `Received from ${c.name}`, '21 Dec 2026', { cust: c.id });
  }

  function startOffice(t) {
    const amt = parseAmount(t);
    if (!amt) { addBot(`<p class="lead">How much was it? I need an amount before I can prepare a preview.</p>${suggBtns(['Record office supplies of ₹6,500'])}`, { say: 'How much was it?' }); return; }
    const what = (t.match(/stationery|supplies|electricity|internet|printing|printer|cleaning/) || ['office costs'])[0];
    addBot(`<p class="lead">Here is the entry I would write for ${what} of ${inr(amt)}. It is a preview: nothing has been written.</p><p>It is an expense paid from the bank, so Office expenses is debited and Bank is credited.</p>`, { used: [accFig('bank')] });
    newPreview('office', [{ acct: 'office', dr: amt, cr: 0 }, { acct: 'bank', dr: 0, cr: amt }], `${cap(what)}, paid from bank`, '21 Dec 2026');
  }

  function validate(p) {
    const reasons = [];
    let dr = 0, cr = 0, nDr = 0, nCr = 0;
    p.lines.forEach((l, i) => {
      const n = i + 1;
      if (Number.isNaN(l.dr) || Number.isNaN(l.cr)) { reasons.push(`Line ${n} has an amount that is not a number. Use digits only, for example 45000.`); return; }
      if (l.dr < 0 || l.cr < 0) reasons.push(`Line ${n} has a negative amount. Put it on the other side instead.`);
      if (l.dr > 0 && l.cr > 0) reasons.push(`Line ${n} has both a debit and a credit. Each line takes one or the other.`);
      if (!l.dr && !l.cr) reasons.push(`Line ${n} has no amount. Add one or remove the line.`);
      dr += l.dr || 0; cr += l.cr || 0; if (l.dr > 0) nDr++; if (l.cr > 0) nCr++;
      if (l.cust && l.cr > 0 && l.cr > custBal(l.cust)) reasons.push(`Line ${n} credits ${inr(l.cr)} to ${cust(l.cust).name}, who owes only ${inr(custBal(l.cust))}.`);
    });
    if (!reasons.length) {
      if (!nDr || !nCr) reasons.push('An entry needs at least one debit line and one credit line.');
      if (dr !== cr) reasons.push(`Not balanced: debits ${inr(dr)} and credits ${inr(cr)} differ by ${inr(Math.abs(dr - cr))}. Make debits equal credits to approve.`);
    }
    if (!p.narration || !p.narration.trim()) reasons.push('Add a short narration so the entry can be understood later.');
    return { ok: reasons.length === 0, reasons, dr, cr };
  }

  function linesTable(lines) {
    const dr = lines.reduce((a, l) => a + (l.dr || 0), 0), cr = lines.reduce((a, l) => a + (l.cr || 0), 0);
    return `<table><thead><tr><th scope="col">Account</th><th scope="col" class="num">Debit ₹</th><th scope="col" class="num">Credit ₹</th></tr></thead><tbody>${lines.map(l => `<tr><td${l.cr > 0 ? ' class="cr-acct"' : ''}>${ACCTS[l.acct].name}${l.cust ? ` (${cust(l.cust).name})` : ''}</td><td class="num">${l.dr ? fmt(l.dr) : ''}</td><td class="num">${l.cr ? fmt(l.cr) : ''}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="num">${fmt(dr)}</td><td class="num">${fmt(cr)}</td></tr></tbody></table>`;
  }
  function effectLine(lines) {
    const b = balances(), after = Object.assign({}, b);
    lines.forEach(l => { after[l.acct] += (l.dr || 0) - (l.cr || 0); });
    const ks = [...new Set(lines.map(l => l.acct))];
    return `<p class="je-effect">If approved: ${ks.map(k => `${ACCTS[k].name} goes from ${inr(Math.abs(b[k]))} to ${inr(Math.abs(after[k]))}`).join('; ')}.</p>`;
  }

  function editHTML(p) {
    const opts = (l) => ORDER.filter(k => k !== 'receivables' || l.cust).map(k => `<option value="${k}"${k === l.acct ? ' selected' : ''}>${ACCTS[k].name}${k === 'receivables' && l.cust ? ' (' + cust(l.cust).name + ')' : ''}</option>`).join('');
    const val = v => (v && !Number.isNaN(v)) ? String(v) : '';
    return `<div class="ed-head" aria-hidden="true"><span>Account</span><span>Debit ₹</span><span>Credit ₹</span><span></span></div>
      ${p.lines.map((l, i) => `<div class="ed-line" data-line="${i}">
        <label class="acct"><span class="lbl">Line ${i + 1} account</span><select data-f="acct" aria-label="Line ${i + 1} account">${opts(l)}</select></label>
        <label><span class="lbl">Debit ₹</span><input class="amt" data-f="dr" inputmode="numeric" aria-label="Line ${i + 1} debit in rupees" value="${val(l.dr)}"></label>
        <label><span class="lbl">Credit ₹</span><input class="amt" data-f="cr" inputmode="numeric" aria-label="Line ${i + 1} credit in rupees" value="${val(l.cr)}"></label>
        ${p.lines.length > 2 ? `<button type="button" class="rm" data-act="rmline" data-i="${i}">Remove<span class="sr-only"> line ${i + 1}</span></button>` : '<span></span>'}</div>`).join('')}
      <div class="ed-tot"><span>Total</span><span data-tot="dr" data-l="Debits"></span><span data-tot="cr" data-l="Credits"></span><span></span></div>
      ${p.lines.length < 4 ? `<button type="button" class="btn quiet addline" data-act="addline">Add a line</button>` : ''}
      <label class="narr">Narration<input data-f="narration" value="${esc(p.narration)}" maxlength="90"></label>`;
  }

  function drawPreview(p) {
    const m = p.el;
    const v = validate(p);
    let body = '';
    const head = (title, tag) => `<div class="je-head"><h3 tabindex="-1">${title}</h3><span class="tag">${tag}</span></div>`;
    const meta = `<div class="je-meta"><span>Date <b>${p.date}</b></span>${p.entryNo ? `<span>Entry <b>${p.entryNo}</b></span>` : ''}<span>Narration <b>${esc(p.narration)}</b></span></div>`;
    if (p.state === 'preview') {
      body = head('Preview: not written yet', 'Waiting for your approval') + meta + linesTable(p.lines) +
        (v.ok ? `<p class="okline">Balanced: debits ${inr(v.dr)} equal credits ${inr(v.cr)}</p>` + effectLine(p.lines) : `<p class="reason" id="${p.id}-why">${esc(v.reasons[0])}</p>`) +
        `<div class="actions"><button type="button" class="btn approve" data-act="approve"${v.ok ? '' : ` aria-disabled="true" aria-describedby="${p.id}-why"`}>Approve and write</button><button type="button" class="btn" data-act="edit">Edit</button><button type="button" class="btn" data-act="cancel">Cancel</button></div>
        <p class="scope-note">Writes go to a sample ledger in your browser tab only.</p>`;
    } else if (p.state === 'editing') {
      body = head('Preview: not written yet (editing)', 'Waiting for your approval') + `<div class="je-meta"><span>Date <b>${p.date}</b></span></div>` + editHTML(p) +
        `<p class="reason" id="${p.id}-why" aria-live="polite"></p>
        <div class="actions"><button type="button" class="btn approve" data-act="approve" aria-describedby="${p.id}-why">Approve and write</button><button type="button" class="btn" data-act="done">Done editing</button><button type="button" class="btn" data-act="cancel">Cancel</button></div>
        <p class="scope-note">Writes go to a sample ledger in your browser tab only.</p>`;
    } else if (p.state === 'written' || p.state === 'reversed') {
      const t = totals();
      const steps = [`<li>Approved by you · written at ${p.at}</li>`,
        p.readBack ? `<li>Read back from the books: entry matches</li>` : `<li class="pending">Reading the entry back from the books</li>`];
      if (p.readBack && p.state === 'written') steps.push(`<li>Trial balance still ties out: debits ${inr(p.tieDr)} equal credits ${inr(p.tieCr)}</li>`);
      if (p.state === 'reversed') steps.push(`<li class="info">Undone at ${p.undoneAt}: reversal ${p.reversalNo} written. Both entries stay in the journal.</li>`, `<li>Trial balance ties out again: debits ${inr(t.dr)} equal credits ${inr(t.cr)}</li>`);
      body = head(p.state === 'written' ? 'Journal entry: written after approval' : 'Journal entry: undone', p.state === 'written' ? 'Written' : 'Reversed by ' + p.reversalNo) + meta + linesTable(p.lines) +
        `<ul class="steps">${steps.join('')}</ul>
        <div class="actions">${p.state === 'written' && p.readBack ? '<button type="button" class="btn" data-act="undo">Undo this entry</button>' : ''}<button type="button" class="btn" data-act="show">Show in the books</button></div>`;
    } else if (p.state === 'cancelled') {
      body = head('Preview cancelled', 'Nothing written') + meta + `<p>${p.autoCancelled ? 'Replaced by a newer request. ' : ''}Nothing was written to the books.</p>`;
    }
    m.innerHTML = `<span class="who">Assistant · ${p.state === 'written' || p.state === 'reversed' ? 'journal entry' : 'preview'}</span><div class="je ${p.state === 'editing' ? 'preview' : p.state}" data-pv="${p.id}">${body}</div>`;
    if (p.state === 'editing') refreshEdit(p);
  }

  function refreshEdit(p) {
    const box = p.el.querySelector('.je');
    const v = validate(p);
    box.querySelector('[data-tot="dr"]').textContent = Number.isNaN(v.dr) ? '' : fmt(v.dr);
    box.querySelector('[data-tot="cr"]').textContent = Number.isNaN(v.cr) ? '' : fmt(v.cr);
    const why = box.querySelector('.reason');
    why.textContent = v.ok ? `Balanced: debits ${inr(v.dr)} equal credits ${inr(v.cr)}. Ready to approve.` : v.reasons[0];
    why.classList.toggle('okr', v.ok);
    const ap = box.querySelector('[data-act="approve"]');
    if (v.ok) ap.removeAttribute('aria-disabled'); else ap.setAttribute('aria-disabled', 'true');
    box.querySelectorAll('.ed-line').forEach((row, i) => {
      const l = p.lines[i];
      row.querySelector('[data-f="dr"]').setAttribute('aria-invalid', String(Number.isNaN(l.dr) || l.dr < 0));
      row.querySelector('[data-f="cr"]').setAttribute('aria-invalid', String(Number.isNaN(l.cr) || l.cr < 0));
    });
  }

  const parseField = s => { const c = String(s).replace(/[₹,\s]/g, ''); if (c === '') return 0; return /^\d+(\.\d+)?$/.test(c) ? Math.round(parseFloat(c)) : NaN; };

  function approve(p) {
    const v = validate(p);
    if (!v.ok) {
      toast('Not written. ' + v.reasons[0], { type: 'err', ms: 6000 });
      const why = p.el.querySelector('.reason'); if (why && why.scrollIntoView) why.scrollIntoView({ block: 'nearest' });
      return;
    }
    const entry = { no: nextNo(), date: p.date, narration: p.narration.trim(), kind: p.kind, month: p.month, lines: p.lines.map(l => Object.assign({}, l)), at: now(), status: 'written', previewId: p.id };
    journal.push(entry);
    p.narration = entry.narration;
    p.state = 'written'; p.entryNo = entry.no; p.at = entry.at; p.readBack = false;
    changed = entry.lines.map(l => l.acct); changedCust = entry.lines.filter(l => l.cust).map(l => l.cust);
    renderBooks();
    drawPreview(p);
    focusHead(p);
    const finish = () => {
      // Read the entry back from the (sample) books and compare it with what was approved.
      const back = journal.find(e => e.no === entry.no);
      const same = back && back.lines.length === p.lines.length && back.lines.every((l, i) => l.acct === p.lines[i].acct && (l.dr || 0) === (p.lines[i].dr || 0) && (l.cr || 0) === (p.lines[i].cr || 0));
      const t = totals();
      p.readBack = same; p.tieDr = t.dr; p.tieCr = t.cr;
      drawPreview(p); focusHead(p);
      toast(`${entry.no} written after your approval. Read back: entry matches.`, { type: 'ok', undo: () => undo(p) });
    };
    if (Demo.reducedMotion()) finish(); else setTimeout(finish, 450);
  }

  function undo(p) {
    if (p.state !== 'written') return;
    const orig = journal.find(e => e.no === p.entryNo);
    const rev = { no: nextNo(), date: '21 Dec 2026', narration: `Reversal of ${orig.no} (undone by you)`, kind: 'reversal', reversalOf: orig.no, lines: orig.lines.map(l => ({ acct: l.acct, dr: l.cr || 0, cr: l.dr || 0, cust: l.cust })), at: now(), status: 'written' };
    journal.push(rev);
    orig.status = 'reversed'; orig.reversedBy = rev.no;
    p.state = 'reversed'; p.reversalNo = rev.no; p.undoneAt = rev.at;
    changed = rev.lines.map(l => l.acct); changedCust = rev.lines.filter(l => l.cust).map(l => l.cust);
    renderBooks(); drawPreview(p); focusHead(p);
    const t = totals();
    toast(`Undone. ${rev.no} reverses ${orig.no}. Debits ${inr(t.dr)} equal credits ${inr(t.cr)}.`, { type: 'info' });
  }
  function focusHead(p) { const h = p.el.querySelector('h3'); if (h && (p.el.contains(document.activeElement) || document.activeElement === document.body)) h.focus({ preventScroll: true }); }

  log.addEventListener('click', e => {
    const ask = e.target.closest('[data-ask]'); if (ask) { send(ask.dataset.ask); return; }
    const fig = e.target.closest('[data-fig]'); if (fig) { showFig(fig.dataset.fig); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const p = previews.find(x => x.id === b.closest('[data-pv]').dataset.pv); if (!p) return;
    const act = b.dataset.act;
    if (act === 'approve') approve(p);
    else if (act === 'edit') { p.state = 'editing'; drawPreview(p); const f = p.el.querySelector('input.amt'); if (f) f.focus(); Demo.announce('Editing the preview. Approval stays blocked until debits equal credits.'); }
    else if (act === 'done') { p.state = 'preview'; drawPreview(p); const ed = p.el.querySelector('[data-act="edit"]'); if (ed) ed.focus(); }
    else if (act === 'cancel') { p.state = 'cancelled'; drawPreview(p); focusHead(p); toast('Preview cancelled. Nothing was written.', { type: 'info' }); }
    else if (act === 'undo') undo(p);
    else if (act === 'show') { showBooks('je'); }
    else if (act === 'addline') { p.lines.push({ acct: 'office', dr: 0, cr: 0 }); drawPreview(p); const rows = p.el.querySelectorAll('.ed-line'); rows[rows.length - 1].querySelector('select').focus(); }
    else if (act === 'rmline') { p.lines.splice(+b.dataset.i, 1); drawPreview(p); const f = p.el.querySelector('input.amt'); if (f) f.focus(); }
  });
  log.addEventListener('input', onEdit);
  log.addEventListener('change', onEdit);
  function onEdit(e) {
    const f = e.target.dataset && e.target.dataset.f; if (!f) return;
    const p = previews.find(x => x.id === e.target.closest('[data-pv]').dataset.pv); if (!p || p.state !== 'editing') return;
    if (f === 'narration') p.narration = e.target.value;
    else {
      const i = +e.target.closest('.ed-line').dataset.line, l = p.lines[i];
      if (f === 'acct') { l.acct = e.target.value; if (l.acct !== 'receivables') delete l.cust; }
      else l[f] = parseField(e.target.value);
    }
    refreshEdit(p);
  }

  /* ---------- intent matching ---------- */
  function respond(raw) {
    const t = ' ' + raw.toLowerCase().replace(/\s+/g, ' ') + ' ';
    const has = re => re.test(t);
    const c = CUSTOMERS.find(x => t.includes(x.name.toLowerCase()) || t.includes(' ' + x.name.split(' ')[0].toLowerCase() + ' '));
    const recordVerb = has(/\b(record|post|enter|book|accrue|log|pass|create|add)\b/) || (has(/\breceived\b/) && parseAmount(t));
    if (recordVerb) {
      if (has(/\brent\b/)) return startRent(t);
      if (c || has(/receiv|receipt|collected|payment from|paid us/)) {
        if (!c) return addBot(`<p class="lead">Which customer was it from?</p>${suggBtns(CUSTOMERS.filter(x => custBal(x.id) > 0).map(x => `Record ${inr(custBal(x.id))} received from ${x.name}`))}`, { say: 'Which customer was it from?' });
        return startReceipt(t, c);
      }
      if (has(/office|stationery|supplies|electricity|internet|printing|printer|cleaning/)) return startOffice(t);
      return addBot(`<p class="lead">In this demo I can prepare only three kinds of entry.</p><p>December rent, a receipt from a customer, and an office expense. Anything else would need the full product and a person to set up the rules.</p>${suggBtns(['Record rent of ₹45,000 for December', 'Record ₹32,000 received from Bluepine Clinics', 'Record office supplies of ₹6,500'])}`, { say: 'I can prepare only three kinds of entry in this demo.' });
    }
    if (has(/\b(help|what can you|hello|hi|hey)\b/)) return A.help();
    if (has(/\btie|debits|credits|balanced|\bbalance\?|\bagree|\bequal/)) return A.tie();
    if (has(/trial|all ledgers|ledger balances|\btb\b/)) return A.tb();
    if (has(/overdue|60 days|90 days|oldest|\blate\b/)) return A.ageing(true);
    if (has(/we owe|do we owe|payable|creditor|supplier/)) return A.payables();
    if (c || has(/\bowe|owes|receivable|debtor|ageing|aging|outstanding|customer/)) return A.ageing(false);
    if (has(/\bbank|\bcash/)) return A.bank();
    if (has(/\brent\b/)) return A.rent();
    if (has(/profit|surplus|margin|\bloss\b/)) return A.profit();
    if (has(/expense|spend|spent|\bcost|biggest|largest/)) return A.expenses();
    if (has(/sales|revenue|income|turnover/)) return A.sales();
    if (has(/journal|written|entries|history|\blog\b|approved/)) return A.journalList();
    return A.unknown();
  }

  function send(text) {
    text = String(text || '').trim();
    if (!text) { toast('Type a question or pick one of the suggestions.', { type: 'err' }); $('#q').focus(); return; }
    showChat();
    addUser(text);
    respond(text);
  }
  $('#ask').addEventListener('submit', e => { e.preventDefault(); const q = $('#q'); const v = q.value; q.value = ''; send(v); q.focus(); });
  $('#suggest').addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) send(b.dataset.ask); });

  /* ---------- books panel ---------- */
  let changed = [], changedCust = [];
  function renderBooks() {
    const b = balances(), t = totals(b);
    const rows = ORDER.filter(k => b[k] !== 0 || changed.includes(k));
    $('#bp-tb').innerHTML = `<table class="ledger"><caption>Ledger balances, debit and credit</caption><thead><tr><th scope="col">Ledger</th><th scope="col" class="num">Debit ₹</th><th scope="col" class="num">Credit ₹</th></tr></thead><tbody>
      ${rows.map(k => `<tr data-row="acct:${k}"${changed.includes(k) ? ' class="flash"' : ''}><td class="acct">${ACCTS[k].name}</td><td class="num">${b[k] > 0 ? fmt(b[k]) : ''}</td><td class="num">${b[k] < 0 ? fmt(-b[k]) : ''}</td></tr>`).join('')}
      <tr class="tot"><td>Total</td><td class="num" id="tbDr">${fmt(t.dr)}</td><td class="num" id="tbCr">${fmt(t.cr)}</td></tr></tbody></table>
      <div class="tie${t.ok ? '' : ' bad'}" id="tieBox" role="status"><span>${t.ok ? 'Tie-out: debits equal credits' : 'Tie-out failed'}</span><span>${inr(t.dr)} = ${inr(t.cr)}</span></div>
      <p class="bnote">Opening figures are the sample books at 30 Nov 2026. ${journal.length ? journal.length + ' entr' + (journal.length === 1 ? 'y' : 'ies') + ' approved in this session ' + (journal.length === 1 ? 'is' : 'are') + ' included.' : 'Nothing has been written in this session yet.'}</p>`;

    const cs = CUSTOMERS.map(c => ({ c, v: custBal(c.id) }));
    const tot = cs.reduce((a, r) => a + r.v, 0);
    const byB = BUCKETS.map((_, i) => cs.filter(r => r.c.bucket === i).reduce((a, r) => a + r.v, 0));
    $('#bp-ar').innerHTML = `<div class="legend">${BUCKETS.map((n, i) => `<span><i class="b${i}" aria-hidden="true"></i>${n}: ${inr(byB[i])}</span>`).join('')}</div>
      <div class="age-bar" role="img" aria-label="Receivables by age: ${BUCKETS.map((n, i) => n + ' ' + inr(byB[i])).join(', ')}">${byB.map((v, i) => `<i class="b${i}" data-w="${tot ? v / tot * 100 : 0}"></i>`).join('')}</div>
      <table class="ledger"><caption>Who owes us, by age of invoice</caption><thead><tr><th scope="col">Customer</th><th scope="col">Age</th><th scope="col" class="num">Owed ₹</th></tr></thead><tbody>
      ${cs.map(r => `<tr data-row="cust:${r.c.id}"${changedCust.includes(r.c.id) ? ' class="flash"' : ''}><td class="acct">${r.c.name}<small>fictional customer</small></td><td>${BUCKETS[r.c.bucket]}</td><td class="num">${r.v ? fmt(r.v) : 'Settled'}</td></tr>`).join('')}
      <tr class="tot"><td>Total</td><td></td><td class="num">${fmt(tot)}</td></tr></tbody></table>
      <div class="tie${tot === b.receivables ? '' : ' bad'}"><span>${tot === b.receivables ? 'Matches the Trade receivables ledger' : 'Does not match the ledger'}</span><span>${inr(b.receivables)}</span></div>`;
    $('#bp-ar').querySelectorAll('.age-bar i').forEach(el => { el.style.width = el.dataset.w + '%'; });

    $('#bp-je').innerHTML = journal.length ? `<ul class="je-list">${journal.slice().reverse().map(e => `<li data-row="je:${e.no}"><div class="jh"><span>${e.no} · ${e.date}</span><span class="st${e.status === 'reversed' ? ' rev' : ''}">${e.status === 'reversed' ? 'Reversed by ' + e.reversedBy : e.reversalOf ? 'Reversal' : 'Written'}</span></div>
      <p class="jm">${esc(e.narration)} · Approved by you · written at ${e.at}</p>
      <table><tbody>${e.lines.map(l => `<tr><td${l.cr ? ' class="cr-acct"' : ''}>${l.cr ? 'Cr ' : 'Dr '}${ACCTS[l.acct].name}${l.cust ? ' (' + cust(l.cust).name + ')' : ''}</td><td class="num">${fmt(l.dr || l.cr)}</td></tr>`).join('')}</tbody></table>
      ${e.status === 'written' && !e.reversalOf ? `<button type="button" class="btn quiet" data-undo="${e.no}">Undo (writes a reversal)</button>` : ''}</li>`).join('')}</ul>`
      : `<div class="empty"><p><b>No entries written in this session yet.</b></p><p>Ask the assistant to record one. It shows a preview first and writes only after you approve.</p><button type="button" class="chipq rec" data-ask="Record rent of ₹45,000 for December">Record rent of ₹45,000 for December</button></div>`;
    $('#jeCount').textContent = journal.length;
    const vt = $('#vtTie'); vt.textContent = t.ok ? 'balanced' : 'not balanced'; vt.classList.toggle('bad', !t.ok);
  }
  $('#booksPane').addEventListener('click', e => {
    const u = e.target.closest('[data-undo]');
    if (u) { const entry = journal.find(x => x.no === u.dataset.undo); const p = previews.find(x => x.id === entry.previewId); if (p) undo(p); showBooks('je'); const first = $('#bp-je .je-list li'); if (first) { first.setAttribute('tabindex', '-1'); first.focus(); } return; }
    const a = e.target.closest('[data-ask]'); if (a) send(a.dataset.ask);
  });

  /* books tabs (roving focus with arrow keys) */
  const btabs = [...document.querySelectorAll('.btabs [role=tab]')];
  function selectTab(id, focus) {
    btabs.forEach(b => { const on = b.id === 'bt-' + id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = !on; if (on && focus) b.focus(); });
  }
  btabs.forEach((b, i) => {
    b.addEventListener('click', () => selectTab(b.id.slice(3)));
    b.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % btabs.length; else if (e.key === 'ArrowLeft') j = (i - 1 + btabs.length) % btabs.length; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = btabs.length - 1;
      if (j !== null) { e.preventDefault(); selectTab(btabs[j].id.slice(3), true); }
    });
  });

  /* phone and tablet: switch between conversation and books */
  const main = $('#main');
  function showChat() { main.classList.remove('show-books'); $('#vt-chat').setAttribute('aria-pressed', 'true'); $('#vt-books').setAttribute('aria-pressed', 'false'); }
  function showBooks(tab) {
    main.classList.add('show-books'); $('#vt-chat').setAttribute('aria-pressed', 'false'); $('#vt-books').setAttribute('aria-pressed', 'true');
    if (tab) selectTab(tab);
    if (!matchMedia('(min-width:981px)').matches) $('#booksPane').scrollIntoView({ block: 'start', behavior: Demo.reducedMotion() ? 'auto' : 'smooth' });
  }
  $('#vt-chat').addEventListener('click', showChat);
  $('#vt-books').addEventListener('click', () => showBooks());
  function showFig(key) {
    const [kind, id] = key.split(':');
    if (kind === 'tab') { showBooks(id); return; }
    showBooks(kind === 'cust' ? 'ar' : 'tb');
    const row = $(`#booksPane [data-row="${key}"]`);
    if (row) {
      row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash');
      row.scrollIntoView({ block: 'nearest', behavior: Demo.reducedMotion() ? 'auto' : 'smooth' });
      Demo.announce('Shown in the books: ' + row.textContent.replace(/\s+/g, ' ').trim());
    }
  }

  /* ---------- start ---------- */
  renderBooks();
  addBot(`<p class="lead">Hello. I can answer questions about the sample books of Brightwater Traders (fictional company), check that they tie out, and prepare journal entries for you to approve.</p>
    <p>I never write without your approval, and every write is read back from the books to confirm it.</p>${suggBtns(['Show the trial balance', 'Do debits equal credits?', 'Record rent of ₹45,000 for December'])}`);
})();
