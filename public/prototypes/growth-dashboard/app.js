/* Growth dashboard prototype. Sample data only: every lead, company, cost and deal is made up.
   Scores come from five fixed sample rules; state lives in memory only. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const TODAY = new Date(2026, 11, 21);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayDate = ago => { const d = new Date(TODAY); d.setDate(d.getDate() - ago); return d; };
  const dLabel = ago => { const d = dayDate(ago); return d.getDate() + ' ' + MONTHS[d.getMonth()]; };

  /* ---------- sample data (seeded, so every visit shows the same figures) ---------- */
  let seed = 20261221;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];

  const CHANNELS = [
    { key: 'Search', color: '#B45309', spend: 2400, w: 0.32, quality: 10 },
    { key: 'Social', color: '#F59E0B', spend: 1700, w: 0.27, quality: 6 },
    { key: 'Referral', color: '#0369A1', spend: 250, w: 0.14, quality: 15 },
    { key: 'Email', color: '#0F766E', spend: 300, w: 0.15, quality: 8 },
    { key: 'Events', color: '#9F1239', spend: 900, w: 0.12, quality: 11 }
  ];
  const CH = Object.fromEntries(CHANNELS.map(c => [c.key, c]));
  const STAGES = ['New', 'Contacted', 'Consultation booked', 'Proposal sent', 'Won', 'Lost'];
  const BOOKED = new Set(['Consultation booked', 'Proposal sent', 'Won']);
  const TARGET = ['Clinics', 'Finance firm', 'Logistics', 'Education'];
  const ADJ = ['Retail', 'Real estate'];
  const INDUSTRY = { Clinics: ['Clinics', 'Dental Care', 'Diagnostics'], 'Finance firm': ['Capital Advisors', 'Accounts LLP', 'Wealth Partners'], Logistics: ['Freight', 'Cargo Lines', 'Movers'], Education: ['Tutors', 'Learning', 'Academy'], Retail: ['Home Store', 'Organics', 'Outfitters'], 'Real estate': ['Realty', 'Homes', 'Estates'], Hospitality: ['Stays', 'Kitchens', 'Cafes'], Manufacturing: ['Polymers', 'Fabricators', 'Castings'] };
  const PREFIX = ['Kestrelby', 'Bluepine', 'Tealbrook', 'Mintgrove', 'Copperleaf', 'Larkfield', 'Quillmere', 'Ashvale', 'Corvane', 'Velantra', 'Orvella', 'Brindlewood', 'Sablecrest', 'Fernhollow', 'Wrenfield', 'Calderra', 'Pinemarsh', 'Lumora', 'Zephyrine', 'Amberlyn', 'Halcyra', 'Morrowby', 'Nilgrove', 'Saffrolite', 'Dunesail', 'Greyheron', 'Pebblecrest', 'Tidelark', 'Marlowen', 'Rosethorn'];
  const FIRST = ['Kavya', 'Aarav', 'Ishita', 'Rohan', 'Meera', 'Vikram', 'Ananya', 'Kabir', 'Diya', 'Arjun', 'Sana', 'Nikhil', 'Tara', 'Yusuf', 'Pooja', 'Siddharth', 'Leela', 'Omar', 'Riya', 'Harsh', 'Zoya', 'Dev', 'Nandini', 'Farhan', 'Aditi', 'Karan', 'Maya', 'Imran', 'Shreya', 'Varun', 'Hannah', 'Noah', 'Layla', 'Ethan'];
  const LAST = 'ABCDGHJKMNPRSTVW';
  const SIZES = ['1–10', '11–50', '51–200', '200+'];

  function makeLeads() {
    const leads = [];
    let id = 1;
    for (let ago = 359; ago >= 0; ago--) {
      const growth = 1 + (359 - ago) / 359 * 0.55; // gentle upward trend
      const wk = dayDate(ago).getDay(); const wkFactor = (wk === 0 || wk === 6) ? 0.55 : 1.1;
      let n = Math.round((2.0 * growth * wkFactor) + (rnd() - 0.5) * 2);
      for (let k = 0; k < n; k++) {
        let r = rnd(), ch = CHANNELS[0];
        for (const c of CHANNELS) { if (r < c.w) { ch = c; break; } r -= c.w; }
        const indKeys = Object.keys(INDUSTRY);
        const industry = rnd() < 0.55 ? pick(TARGET) : pick(indKeys);
        const company = pick(PREFIX) + ' ' + pick(INDUSTRY[industry]);
        const pricing = Math.floor(rnd() * rnd() * 5);
        const demoPage = rnd() < (0.15 + pricing * 0.08);
        const opens = Math.floor(rnd() * 7);
        const clicks = Math.min(opens, Math.floor(rnd() * rnd() * 4));
        const lastAct = Math.min(ago, Math.floor(rnd() * rnd() * 45));
        const lead = { id: id++, name: pick(FIRST) + ' ' + LAST[Math.floor(rnd() * LAST.length)] + '.', company, industry, size: pick(SIZES), channel: ch.key, ago, pricing, demoPage, opens, clicks, lastAct };
        // stage depends loosely on default score, so the table looks believable
        const base = scoreLead(lead, DEFAULT_RULES).score;
        const p = rnd() * 100;
        let stage;
        if (base > 62 && p < 55) stage = p < 12 && ago > 20 ? 'Won' : p < 30 && ago > 10 ? 'Proposal sent' : 'Consultation booked';
        else if (base > 45 && p < 16) stage = 'Consultation booked';
        else if (ago > 30 && p > 70) stage = 'Lost';
        else stage = ago < 4 ? 'New' : (p < 50 ? 'Contacted' : 'New');
        lead.stage = stage;
        leads.push(lead);
      }
    }
    return leads;
  }

  /* ---------- the five rules ---------- */
  const RULES = [
    { key: 'fit', name: 'Fit with target profile', max: 30, help: 'Industry and team size compared with the profile you sell to.' },
    { key: 'intent', name: 'Intent shown on site', max: 25, help: 'Pricing page visits and whether they opened the booking page.' },
    { key: 'email', name: 'Engagement with emails', max: 20, help: 'Opens and clicks on the last six emails.' },
    { key: 'source', name: 'Source quality', max: 15, help: 'Some channels bring better-fitting leads. Fixed points per channel.' },
    { key: 'recency', name: 'Recency', max: 10, help: 'Days since their last activity.' }
  ];
  const DEFAULT_RULES = Object.fromEntries(RULES.map(r => [r.key, { on: true, w: 100 }]));
  function rulePoints(l) {
    const indPts = TARGET.includes(l.industry) ? 18 : ADJ.includes(l.industry) ? 9 : 3;
    const sizePts = { '1–10': 5, '11–50': 12, '51–200': 12, '200+': 8 }[l.size];
    const prPts = Math.min(15, l.pricing * 5), demoPts = l.demoPage ? 10 : 0;
    const oPts = Math.min(10, l.opens * 2), cPts = Math.min(10, l.clicks * 5);
    const src = CH[l.channel].quality;
    const rec = l.lastAct <= 3 ? 10 : l.lastAct <= 7 ? 7 : l.lastAct <= 14 ? 4 : l.lastAct <= 30 ? 2 : 0;
    return {
      fit: { pts: indPts + sizePts, why: [['Industry: ' + l.industry + (TARGET.includes(l.industry) ? ' (target)' : ADJ.includes(l.industry) ? ' (close to target)' : ' (outside target)'), indPts, 18], ['Team size ' + l.size, sizePts, 12]] },
      intent: { pts: prPts + demoPts, why: [['Pricing page visits: ' + l.pricing + ' (5 each, up to 3)', prPts, 15], [l.demoPage ? 'Opened the booking page' : 'Has not opened the booking page', demoPts, 10]] },
      email: { pts: oPts + cPts, why: [['Email opens: ' + l.opens + ' (2 each, up to 5)', oPts, 10], ['Link clicks: ' + l.clicks + ' (5 each, up to 2)', cPts, 10]] },
      source: { pts: src, why: [['Came from ' + l.channel, src, 15]] },
      recency: { pts: rec, why: [['Last activity ' + (l.lastAct === 0 ? 'today' : l.lastAct + (l.lastAct === 1 ? ' day ago' : ' days ago')), rec, 10]] }
    };
  }
  function scoreLead(l, rules) {
    const pts = rulePoints(l);
    let got = 0, poss = 0;
    RULES.forEach(r => { const s = rules[r.key]; if (!s.on || !s.w) return; got += pts[r.key].pts * s.w / 100; poss += r.max * s.w / 100; });
    return { score: poss ? Math.round(100 * got / poss) : 0, pts, got, poss };
  }

  /* ---------- state ---------- */
  function fresh() {
    return {
      range: 90, view: 'chart', q: '', stage: 'all', channel: 'all', sort: { key: 'score', dir: -1 }, shown: 12,
      rules: JSON.parse(JSON.stringify(DEFAULT_RULES)),
      deals: [
        { id: 1, name: 'Teal Ledger Co', contact: 'Anita R.', stage: 'Discovery', value: 240000, quiet: 5 },
        { id: 2, name: 'Maple Freight', contact: 'Joseph K.', stage: 'Proposal', value: 410000, quiet: 34 },
        { id: 3, name: 'Quartzline Dental', contact: 'Dr Meher S.', stage: 'Proposal', value: 180000, quiet: 12 },
        { id: 4, name: 'Harborwick Foods', contact: 'Ravi T.', stage: 'Negotiation', value: 320000, quiet: 3 },
        { id: 5, name: 'Saffrolite Diagnostics', contact: 'Nisha P.', stage: 'Discovery', value: 150000, quiet: 22 },
        { id: 6, name: 'Dunesail Trading', contact: 'Fatima S.', stage: 'Negotiation', value: 560000, quiet: 19 }
      ],
      open: null
    };
  }
  const LEADS = makeLeads();
  let S = fresh();
  let scored = []; // current scores for all leads
  let defaultRank = new Map();
  const STAGE_PROB = { Discovery: 30, Proposal: 60, Negotiation: 80 };
  const GRACE = 14, DECAY = 1;
  const prob = d => { const base = STAGE_PROB[d.stage]; return Math.max(base / 2, base - Math.max(0, d.quiet - GRACE) * DECAY); };

  function inRange(l, days, offset) { offset = offset || 0; return l.ago >= offset && l.ago < offset + days; }

  function rescore() {
    const m = new Map();
    LEADS.forEach(l => m.set(l.id, scoreLead(l, S.rules).score));
    scored = m;
  }
  function rankMap(scoreFn) {
    const list = LEADS.filter(l => inRange(l, S.range)).map(l => ({ id: l.id, s: scoreFn(l) })).sort((a, b) => b.s - a.s || a.id - b.id);
    const m = new Map(); list.forEach((x, i) => m.set(x.id, i + 1)); return m;
  }
  function rulesChanged() { return RULES.some(r => S.rules[r.key].on !== true || S.rules[r.key].w !== 100); }

  /* ---------- KPIs ---------- */
  function metrics(days, offset) {
    const ls = LEADS.filter(l => inRange(l, days, offset));
    const booked = ls.filter(l => BOOKED.has(l.stage)).length;
    const spend = CHANNELS.reduce((a, c) => a + c.spend * days, 0);
    return { leads: ls.length, booked, spend, cpc: booked ? spend / booked : 0, conv: ls.length ? booked / ls.length * 100 : 0 };
  }
  function renderKpis() {
    const m = metrics(S.range, 0), p = metrics(S.range, S.range);
    const delta = (a, b, lowerBetter) => {
      if (!b) return '';
      const d = (a - b) / b * 100, good = lowerBetter ? d < 0 : d > 0, sign = d > 0 ? '+' : '';
      return '<span class="delta ' + (Math.abs(d) < 0.5 ? 'flat' : good ? 'up' : 'down') + '">' + sign + d.toFixed(1) + '%<span class="sr-only"> compared with</span> <span class="vs">vs previous ' + S.range + ' days</span></span>';
    };
    const tiles = [
      ['Leads', m.leads.toLocaleString('en-IN'), delta(m.leads, p.leads), 'New leads added in the range.'],
      ['Consultations booked', m.booked.toLocaleString('en-IN'), delta(m.booked, p.booked), 'Leads that reached a booked consultation or later.'],
      ['Cost per consultation', inr(m.cpc), delta(m.cpc, p.cpc, true), 'Sample spend of ' + inr(m.spend) + ' across all channels ÷ consultations.'],
      ['Lead to consultation', m.conv.toFixed(1) + '%', delta(m.conv, p.conv), 'Consultations booked ÷ leads.']
    ];
    $('#kpis').innerHTML = tiles.map(t => '<div class="kpi"><h2>' + t[0] + '</h2><p class="kv">' + t[1] + '</p>' + t[2] + '<p class="kh">' + esc(t[3]) + '</p></div>').join('');
  }

  /* ---------- chart ---------- */
  function buckets() {
    const days = S.range, out = [];
    const size = days === 180 ? 30 : 7;
    const n = Math.ceil(days / size);
    for (let i = n - 1; i >= 0; i--) {
      const from = i * size, to = Math.min(days, from + size); // ago range [from, to)
      const label = size === 7 ? 'Wk to ' + dLabel(from) : dLabel(to - 1) + ' to ' + dLabel(from);
      const short = size === 7 ? dLabel(from) : MONTHS[dayDate(from).getMonth()] + ' ' + dayDate(from).getDate();
      const counts = Object.fromEntries(CHANNELS.map(c => [c.key, 0]));
      LEADS.forEach(l => { if (l.ago >= from && l.ago < to) counts[l.channel]++; });
      out.push({ label, short, counts, total: Object.values(counts).reduce((a, b) => a + b, 0) });
    }
    return out;
  }
  function renderChart() {
    const bs = buckets();
    const totals = Object.fromEntries(CHANNELS.map(c => [c.key, bs.reduce((a, b) => a + b.counts[c.key], 0)]));
    const all = Object.values(totals).reduce((a, b) => a + b, 0);
    $('#chSub').textContent = (S.range === 180 ? '30-day blocks' : 'Weekly') + ', last ' + S.range + ' days · ' + all.toLocaleString('en-IN') + ' leads';
    $('#legend').innerHTML = CHANNELS.map(c => '<li><span class="sw" data-color="' + c.color + '"></span><span class="ln">' + c.key + '</span><b class="num">' + totals[c.key] + '</b><span class="pc num">' + (all ? Math.round(totals[c.key] / all * 100) : 0) + '%</span></li>').join('');
    document.querySelectorAll('#legend .sw').forEach(s => { s.style.background = s.dataset.color; });
    document.querySelectorAll('.seg [data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === S.view)));
    const wrap = $('#chartWrap');
    if (S.view === 'table') {
      wrap.innerHTML = '<div class="table-wrap"><table class="ctable"><caption class="sr-only">Leads by channel per period</caption><thead><tr><th scope="col">Period</th>' + CHANNELS.map(c => '<th scope="col" class="r">' + c.key + '</th>').join('') + '<th scope="col" class="r">Total</th></tr></thead><tbody>' +
        bs.map(b => '<tr><th scope="row">' + esc(b.label) + '</th>' + CHANNELS.map(c => '<td class="r num">' + b.counts[c.key] + '</td>').join('') + '<td class="r num"><b>' + b.total + '</b></td></tr>').join('') +
        '</tbody><tfoot><tr><th scope="row">Total</th>' + CHANNELS.map(c => '<td class="r num"><b>' + totals[c.key] + '</b></td>').join('') + '<td class="r num"><b>' + all + '</b></td></tr></tfoot></table></div>';
      return;
    }
    const W = Math.max(300, Math.round(wrap.clientWidth) || 720), H = W < 520 ? 220 : 260, padL = 30, padB = 26, padT = 8;
    const max = Math.max(...bs.map(b => b.total));
    const step = max > 120 ? 40 : max > 60 ? 20 : 10;
    const top = Math.ceil(max / step) * step;
    const y = v => padT + (H - padT - padB) * (1 - v / top);
    const bw = (W - padL) / bs.length, barW = Math.min(38, bw * 0.62);
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-labelledby="chartDesc"><desc id="chartDesc">Stacked columns of leads per ' + (S.range === 180 ? '30-day block' : 'week') + ' by channel. Use the Table button for exact numbers.</desc>';
    for (let v = 0; v <= top; v += step) svg += '<line x1="' + padL + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" class="grid-l"/><text x="' + (padL - 6) + '" y="' + (y(v) + 4) + '" class="ax" text-anchor="end">' + v + '</text>';
    bs.forEach((b, i) => {
      const x = padL + i * bw + (bw - barW) / 2;
      let acc = 0;
      svg += '<g class="col"><title>' + esc(b.label) + ': ' + b.total + ' leads (' + CHANNELS.map(c => c.key + ' ' + b.counts[c.key]).join(', ') + ')</title>';
      CHANNELS.forEach(c => {
        const v = b.counts[c.key]; if (!v) return;
        const y1 = y(acc + v), h = y(acc) - y1;
        svg += '<rect x="' + x.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, h - 1).toFixed(1) + '" fill="' + c.color + '" rx="2"/>';
        acc += v;
      });
      const every = Math.max(1, Math.ceil(52 / bw)); const showLbl = (bs.length - 1 - i) % every === 0;
      if (showLbl) { const last = i === bs.length - 1; svg += '<text x="' + (last ? Math.min(W, x + barW) : x + barW / 2).toFixed(1) + '" y="' + (H - 8) + '" class="ax" text-anchor="' + (last ? 'end' : 'middle') + '">' + esc(b.short) + '</text>'; }
      svg += '</g>';
    });
    svg += '</svg>';
    wrap.innerHTML = '<div class="chart-box">' + svg + '</div>';
  }

  /* ---------- leads table ---------- */
  function filteredLeads() {
    const q = S.q.trim().toLowerCase();
    let ls = LEADS.filter(l => inRange(l, S.range));
    if (S.stage !== 'all') ls = ls.filter(l => l.stage === S.stage);
    const beforeChannel = ls;
    if (S.channel !== 'all') ls = ls.filter(l => l.channel === S.channel);
    if (q) ls = ls.filter(l => (l.name + ' ' + l.company).toLowerCase().includes(q));
    const k = S.sort.key, d = S.sort.dir;
    const cmp = {
      score: (a, b) => (scored.get(a.id) - scored.get(b.id)) || (b.id - a.id),
      name: (a, b) => a.name.localeCompare(b.name),
      channel: (a, b) => a.channel.localeCompare(b.channel) || scored.get(b.id) - scored.get(a.id),
      stage: (a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage),
      added: (a, b) => b.ago - a.ago
    }[k];
    ls.sort((a, b) => d * cmp(a, b));
    return { ls, beforeChannel, q };
  }
  function renderChips(beforeChannel) {
    const q = S.q.trim().toLowerCase();
    const base = q ? beforeChannel.filter(l => (l.name + ' ' + l.company).toLowerCase().includes(q)) : beforeChannel;
    const cnt = k => k === 'all' ? base.length : base.filter(l => l.channel === k).length;
    $('#chChips').innerHTML = ['all'].concat(CHANNELS.map(c => c.key)).map(k => '<button type="button" class="chip" data-ch="' + k + '" aria-pressed="' + (S.channel === k) + '">' + (k === 'all' ? 'All channels' : k) + ' <span class="n num">' + cnt(k) + '</span></button>').join('');
  }
  function renderLeads() {
    const { ls, beforeChannel, q } = filteredLeads();
    renderChips(beforeChannel);
    const curRank = rankMap(l => scored.get(l.id));
    const changed = rulesChanged();
    const ms = $('#lSort'), mv = S.sort.key + ':' + S.sort.dir; if ([...ms.options].some(o => o.value === mv)) ms.value = mv;
    document.querySelectorAll('#leadsTable th[data-sort]').forEach(th => th.setAttribute('aria-sort', th.dataset.sort === S.sort.key ? (S.sort.dir === 1 ? 'ascending' : 'descending') : 'none'));
    const res = $('#lResult');
    res.textContent = '';
    const total = LEADS.filter(l => inRange(l, S.range)).length;
    res.append(ls.length + ' of ' + total + ' leads in the last ' + S.range + ' days');
    const activeChips = [];
    if (S.channel !== 'all') activeChips.push(['Channel: ' + S.channel, () => { S.channel = 'all'; }]);
    if (S.stage !== 'all') activeChips.push(['Stage: ' + S.stage, () => { S.stage = 'all'; $('#lStage').value = 'all'; }]);
    if (q) activeChips.push(['Search: ' + S.q.trim(), () => { S.q = ''; $('#lSearch').value = ''; }]);
    if (activeChips.length) {
      res.append('. ');
      activeChips.forEach(([lbl, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fchip'; b.innerHTML = esc(lbl) + ' <span aria-hidden="true">×</span><span class="sr-only">, remove filter</span>'; b.addEventListener('click', () => { fn(); S.shown = 12; renderLeads(); $('#lSearch').focus(); }); res.append(b); });
    }
    const body = $('#lBody');
    if (!ls.length) {
      body.innerHTML = '<tr class="empty"><td colspan="6"><p>No leads match ' + (activeChips.length ? 'these filters' : 'this range') + '.</p>' + (activeChips.length ? '<button type="button" class="btn ghost" id="lClear">Clear filters</button>' : '') + '</td></tr>';
      const c = $('#lClear'); if (c) c.addEventListener('click', () => { S.channel = 'all'; S.stage = 'all'; S.q = ''; $('#lStage').value = 'all'; $('#lSearch').value = ''; renderLeads(); $('#lSearch').focus(); });
      $('#lMore').hidden = true;
      return;
    }
    const rows = ls.slice(0, S.shown);
    body.innerHTML = rows.map(l => {
      const s = scored.get(l.id), r = curRank.get(l.id), d0 = defaultRank.get(l.id);
      const mv = changed && d0 ? d0 - r : 0;
      const mvHtml = mv ? '<span class="mv ' + (mv > 0 ? 'u' : 'd') + '">' + (mv > 0 ? '▲' : '▼') + Math.abs(mv) + '<span class="sr-only"> places since rules changed</span></span>' : '';
      return '<tr data-id="' + l.id + '"' + (S.open === l.id ? ' class="open"' : '') + '>' +
        '<td class="c-rank num" data-label="Rank">#' + r + ' ' + mvHtml + '</td>' +
        '<th scope="row" class="c-name"><button type="button" class="lead-btn" data-open="' + l.id + '" aria-haspopup="dialog">' + esc(l.name) + '</button><span class="co">' + esc(l.company) + '</span></th>' +
        '<td data-label="Channel"><span class="chd" data-color="' + CH[l.channel].color + '"></span>' + l.channel + '</td>' +
        '<td data-label="Stage"><span class="stg s-' + l.stage.split(' ')[0].toLowerCase() + '">' + l.stage + '</span></td>' +
        '<td class="r num" data-label="Added">' + dLabel(l.ago) + '</td>' +
        '<td class="r c-score" data-label="Score"><span class="sbar"><i data-w="' + s + '"></i></span><b class="num">' + s + '</b></td></tr>';
    }).join('');
    body.querySelectorAll('[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
    body.querySelectorAll('.chd').forEach(i => { i.style.background = i.dataset.color; });
    const left = ls.length - rows.length;
    $('#lMore').hidden = left <= 0;
    $('#lMore').textContent = 'Show ' + Math.min(12, left) + ' more (' + left + ' left)';
  }

  /* ---------- rules panel ---------- */
  function renderRules() {
    $('#rulesList').innerHTML = RULES.map(r => {
      const s = S.rules[r.key];
      return '<div class="rule' + (s.on ? '' : ' off') + '">' +
        '<div class="rule-top"><label class="sw-t"><input type="checkbox" role="switch" data-on="' + r.key + '"' + (s.on ? ' checked' : '') + '><span class="track" aria-hidden="true"></span><span class="rn">' + r.name + '</span></label><span class="rmax num">up to ' + r.max + ' pts</span></div>' +
        '<p class="rh">' + r.help + '</p>' +
        '<div class="wrow"><label for="w-' + r.key + '">Weight</label><input type="range" id="w-' + r.key + '" min="0" max="200" step="25" value="' + s.w + '" data-w="' + r.key + '"' + (s.on ? '' : ' disabled') + ' aria-valuetext="' + s.w + ' percent"><output for="w-' + r.key + '" class="num">' + s.w + '%</output></div></div>';
    }).join('');
    const ch = rulesChanged();
    $('#rulesReset').disabled = !ch;
    const offN = RULES.filter(r => !S.rules[r.key].on).length;
    $('#rulesState').textContent = ch ? 'Custom rules' + (offN ? ' · ' + offN + ' switched off' : '') + '. Ranks show movement against the default rules.' : 'Default rules';
    $('#rulesList').querySelectorAll('[data-on]').forEach(i => i.addEventListener('change', () => {
      S.rules[i.dataset.on].on = i.checked; afterRules(i.dataset.on, (i.checked ? 'Switched on: ' : 'Switched off: ') + RULES.find(r => r.key === i.dataset.on).name);
      const again = document.querySelector('[data-on="' + i.dataset.on + '"]'); if (again) again.focus();
    }));
    $('#rulesList').querySelectorAll('[data-w]').forEach(i => {
      i.addEventListener('input', () => { i.nextElementSibling.textContent = i.value + '%'; i.setAttribute('aria-valuetext', i.value + ' percent'); });
      i.addEventListener('change', () => {
        S.rules[i.dataset.w].w = +i.value; afterRules(i.dataset.w, RULES.find(r => r.key === i.dataset.w).name + ' weight set to ' + i.value + '%');
        const again = document.querySelector('[data-w="' + i.dataset.w + '"]'); if (again) again.focus();
      });
    });
  }
  let rulesAnnounceT;
  function afterRules(key, msg) {
    rescore(); renderRules(); renderLeads(); if (S.open) renderDrawer();
    const top = filteredLeads().ls[0];
    clearTimeout(rulesAnnounceT);
    rulesAnnounceT = setTimeout(() => Demo.announce(msg + '. Scores updated.' + (top && S.sort.key === 'score' ? ' Top lead is now ' + top.name + ' with ' + scored.get(top.id) + '.' : '')), 150);
    flashTable();
  }
  function flashTable() {
    if (Demo.reducedMotion()) return;
    const t = $('#lBody'); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash');
  }

  /* ---------- lead drawer ---------- */
  let lastOpener = null;
  function openLead(id, opener) {
    S.open = id; lastOpener = opener || null;
    renderDrawer();
    const d = $('#drawer'); const bn = document.querySelector('.demo-banner'); d.style.top = (bn ? bn.offsetHeight : 0) + 'px'; d.hidden = false;
    requestAnimationFrame(() => d.classList.add('in'));
    document.body.classList.add('dw-open'); if (S.view === 'chart') renderChart();
    $('#dwTitle').focus();
    document.querySelectorAll('#lBody tr').forEach(tr => tr.classList.toggle('open', +tr.dataset.id === id));
  }
  function closeLead() {
    const d = $('#drawer'); d.classList.remove('in'); d.hidden = true; document.body.classList.remove('dw-open'); if (S.view === 'chart') renderChart();
    const id = S.open; S.open = null;
    document.querySelectorAll('#lBody tr.open').forEach(tr => tr.classList.remove('open'));
    const b = document.querySelector('[data-open="' + id + '"]');
    (b || lastOpener || $('#lSearch')).focus();
  }
  function renderDrawer() {
    const l = LEADS.find(x => x.id === S.open); if (!l) return;
    const sc = scoreLead(l, S.rules);
    const inR = inRange(l, S.range);
    const rank = inR ? rankMap(x => scored.get(x.id)).get(l.id) : null;
    const nIn = LEADS.filter(x => inRange(x, S.range)).length;
    $('#dwBody').innerHTML = '<div class="dw-head"><div><p class="eyebrow">Lead score</p><h2 id="dwTitle" tabindex="-1">' + esc(l.name) + '</h2><p class="muted">' + esc(l.company) + ' · ' + l.industry + ' · team ' + l.size + '</p></div><button type="button" class="btn ghost close" id="dwClose">Close<span class="sr-only"> lead details</span></button></div>' +
      '<div class="dw-score"><div class="big"><b class="num">' + sc.score + '</b><span>of 100</span></div><div class="dw-meta"><p><span class="chd" data-color="' + CH[l.channel].color + '"></span>' + l.channel + ' · added ' + dLabel(l.ago) + '</p><p><span class="stg s-' + l.stage.split(' ')[0].toLowerCase() + '">' + l.stage + '</span></p>' +
      (rank ? '<p class="muted small">Rank #' + rank + ' of ' + nIn + ' in the last ' + S.range + ' days</p>' : '<p class="muted small">Outside the selected date range</p>') + '</div></div>' +
      '<p class="calc muted small">Points earned <b class="num">' + fmt1(sc.got) + '</b> of <b class="num">' + fmt1(sc.poss) + '</b> possible' + (rulesChanged() ? ' (with your weights)' : '') + ' = <b class="num">' + sc.score + '</b></p>' +
      '<ol class="brk">' + RULES.map(r => {
        const s = S.rules[r.key], p = sc.pts[r.key];
        const wNote = !s.on ? '<span class="wn off">Switched off: not counted</span>' : s.w !== 100 ? '<span class="wn">Weight ' + s.w + '%: counts ' + fmt1(p.pts * s.w / 100) + ' of ' + fmt1(r.max * s.w / 100) + '</span>' : '';
        return '<li class="' + (s.on && s.w ? '' : 'off') + '"><div class="b-top"><span class="b-n">' + r.name + '</span><b class="num">' + p.pts + ' / ' + r.max + '</b></div>' +
          '<span class="bbar"><i data-w="' + Math.round(p.pts / r.max * 100) + '"></i></span>' +
          '<ul class="why">' + p.why.map(w => '<li><span>' + esc(w[0]) + '</span><span class="num">+' + w[1] + '</span></li>').join('') + '</ul>' + wNote + '</li>';
      }).join('') + '</ol>' +
      '<p class="muted small dw-foot">Every point comes from one of the five rules above. Change the rules in the Scoring rules panel and this breakdown updates.</p>';
    $('#dwBody').querySelectorAll('[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
    $('#dwBody').querySelectorAll('.chd').forEach(i => { i.style.background = i.dataset.color; });
    $('#dwClose').addEventListener('click', closeLead);
  }
  const fmt1 = n => (Math.round(n * 10) / 10).toString();

  /* ---------- deals ---------- */
  function renderDeals() {
    $('#dlRule').textContent = 'Decay rule: after ' + GRACE + ' quiet days a deal loses ' + DECAY + ' point of probability per day, down to half its stage probability. Logging a touch restores it.';
    const weighted = S.deals.reduce((a, d) => a + d.value * prob(d) / 100, 0);
    const full = S.deals.reduce((a, d) => a + d.value * STAGE_PROB[d.stage] / 100, 0);
    $('#pipe').innerHTML = 'Weighted pipeline <b class="num">' + inr(weighted) + '</b>' + (full - weighted > 0 ? ' <span class="lost num">' + inr(full - weighted) + ' lost to silence</span>' : '');
    const order = S.deals; // fixed order, so cards do not jump when a touch is logged
    $('#deals').innerHTML = order.map(d => {
      const p = prob(d), base = STAGE_PROB[d.stage], lost = base - p, state = d.quiet > GRACE ? 'decay' : d.quiet > GRACE - 4 ? 'soon' : 'ok';
      return '<li class="deal ' + state + '"><div class="d-top"><span class="d-stage">' + d.stage + '</span><span class="d-val num">' + inr(d.value) + '</span></div>' +
        '<h3>' + esc(d.name) + '</h3><p class="muted small">Contact: ' + esc(d.contact) + '</p>' +
        '<div class="d-prob"><span class="pbar"><i data-w="' + p + '"></i><em data-w="' + base + '"></em></span><b class="num">' + p + '%</b></div>' +
        '<p class="d-quiet"><span class="num">' + d.quiet + '</span> day' + (d.quiet === 1 ? '' : 's') + ' since last touch' +
        (state === 'decay' ? ' · <span class="neg">−' + lost + ' pts from ' + base + '%</span>' : state === 'soon' ? ' · decay starts in ' + (GRACE - d.quiet + 1) + ' day' + (GRACE - d.quiet + 1 === 1 ? '' : 's') : ' · on track') + '</p>' +
        '<button type="button" class="btn ' + (state === 'decay' ? 'primary' : 'ghost') + ' sm" data-touch="' + d.id + '"' + (d.quiet === 0 ? ' disabled' : '') + '>' + (d.quiet === 0 ? 'Touched today' : 'Log a touch') + '<span class="sr-only"> for ' + esc(d.name) + '</span></button></li>';
    }).join('');
    $('#deals').querySelectorAll('.pbar i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
    $('#deals').querySelectorAll('.pbar em[data-w]').forEach(i => { i.style.left = i.dataset.w + '%'; });
  }
  function logTouch(id) {
    const d = S.deals.find(x => x.id === id), before = d.quiet, pBefore = prob(d);
    d.quiet = 0; renderDeals();
    const btn = document.querySelector('[data-touch="' + id + '"]'); if (btn) btn.focus({ preventScroll: true });
    Demo.toast('Touch logged for ' + d.name + '. Probability ' + pBefore + '% to ' + prob(d) + '%. Nothing was sent.', { type: 'ok', undo: () => { d.quiet = before; renderDeals(); const b = document.querySelector('[data-touch="' + id + '"]'); if (b) b.focus(); } });
  }
  function quietWeek() {
    const before = S.deals.map(d => d.quiet), wBefore = S.deals.reduce((a, d) => a + d.value * prob(d) / 100, 0);
    S.deals.forEach(d => { d.quiet += 7; }); renderDeals();
    const wAfter = S.deals.reduce((a, d) => a + d.value * prob(d) / 100, 0);
    Demo.toast('A week passed with no touches. Weighted pipeline ' + inr(wBefore) + ' to ' + inr(wAfter) + '.', { type: 'info', undo: () => { S.deals.forEach((d, i) => { d.quiet = before[i]; }); renderDeals(); } });
  }

  /* ---------- everything ---------- */
  function setRange(r) {
    S.range = r; S.shown = 12;
    document.querySelectorAll('[data-range]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.range === r)));
    defaultRank = rankMap(l => scoreLead(l, DEFAULT_RULES).score);
    renderKpis(); renderChart(); renderLeads(); if (S.open) renderDrawer();
    const m = metrics(r, 0);
    Demo.announce('Showing the last ' + r + ' days: ' + m.leads + ' leads, ' + m.booked + ' consultations booked.');
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#lStage').insertAdjacentHTML('beforeend', STAGES.map(s => '<option>' + s + '</option>').join(''));
    rescore();
    defaultRank = rankMap(l => scoreLead(l, DEFAULT_RULES).score);
    renderKpis(); renderChart(); renderLeads(); renderRules(); renderDeals();

    document.querySelectorAll('[data-range]').forEach(b => b.addEventListener('click', () => setRange(+b.dataset.range)));
    document.querySelectorAll('.seg [data-view]').forEach(b => b.addEventListener('click', () => { S.view = b.dataset.view; renderChart(); Demo.announce(S.view === 'table' ? 'Showing the numbers as a table' : 'Showing the chart'); }));
    $('#lSearch').addEventListener('input', e => { S.q = e.target.value; S.shown = 12; renderLeads(); });
    $('#lStage').addEventListener('change', e => { S.stage = e.target.value; S.shown = 12; renderLeads(); });
    $('#chChips').addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (!b) return; S.channel = b.dataset.ch; S.shown = 12; renderLeads(); const again = document.querySelector('[data-ch="' + S.channel + '"]'); if (again) again.focus(); });
    document.querySelectorAll('#leadsTable th[data-sort] button').forEach(b => b.addEventListener('click', () => {
      const k = b.parentElement.dataset.sort;
      if (S.sort.key === k) S.sort.dir *= -1; else S.sort = { key: k, dir: (k === 'score' || k === 'added') ? -1 : 1 };
      renderLeads();
      const lbl = { score: 'score', name: 'lead name', channel: 'channel', stage: 'stage', added: 'date added' }[k];
      Demo.announce('Sorted by ' + lbl + ', ' + (S.sort.dir === 1 ? (k === 'added' ? 'oldest first' : 'ascending') : (k === 'added' ? 'newest first' : 'descending')));
    }));
    $('#lBody').addEventListener('click', e => {
      const b = e.target.closest('[data-open]');
      if (b) return openLead(+b.dataset.open, b);
      const tr = e.target.closest('tr[data-id]'); if (tr) openLead(+tr.dataset.id, tr.querySelector('[data-open]'));
    });
    $('#lSort').addEventListener('change', e => { const [k, d] = e.target.value.split(':'); S.sort = { key: k, dir: +d }; S.shown = 12; renderLeads(); Demo.announce('Sorted by ' + e.target.selectedOptions[0].text); });
    $('#lMore').addEventListener('click', () => { S.shown += 12; renderLeads(); Demo.announce('More leads shown'); });
    $('#rulesReset').addEventListener('click', () => {
      const before = JSON.parse(JSON.stringify(S.rules));
      S.rules = JSON.parse(JSON.stringify(DEFAULT_RULES)); rescore(); renderRules(); renderLeads(); if (S.open) renderDrawer(); flashTable();
      $('#ruTitle').setAttribute('tabindex', '-1'); $('#ruTitle').focus();
      Demo.toast('Scoring rules reset to the defaults.', { type: 'ok', undo: () => { S.rules = before; rescore(); renderRules(); renderLeads(); if (S.open) renderDrawer(); } });
    });
    $('#deals').addEventListener('click', e => { const b = e.target.closest('[data-touch]'); if (b && !b.disabled) logTouch(+b.dataset.touch); });
    $('#quietWeek').addEventListener('click', quietWeek);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.open) closeLead(); });
    let lastW = 0, rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const w = $('#chartWrap').clientWidth; if (S.view === 'chart' && Math.abs(w - lastW) > 20) { lastW = w; renderChart(); } }, 150); });
  });
})();
