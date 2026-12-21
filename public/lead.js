/* Groviadigi lead capture: one handler for every form marked data-lead
   (the landing page, the home contact form and the "ask your own question" box).

   WHERE LEADS GO
   Set LEAD_ENDPOINT to the URL that should receive leads (a CRM web-to-lead URL, a webhook,
   an Apps Script for a Google Sheet, etc.). Each lead is POSTed there as JSON.
   Google Sheet setup: paste Website_build/google-sheet-code.gs into the Sheet's Apps Script, deploy it as a
   Web App and put its URL in LEAD_ENDPOINT (steps in Website_build/LEADS_GOOGLE_SHEET.md).
   While it is empty, the form opens a pre-filled email to hello@groviadigi.in instead.

   CRM FIRST (22 Dec 2026): every lead goes straight to the Groviadigi CRM (CRM_ENDPOINT, crm.groviadigi.in).
   Only if the CRM cannot be reached does the lead go to the Google Sheet (LEAD_ENDPOINT), and only if that
   fails too does the visitor's email app open with the details. */
(() => {
  const CRM_ENDPOINT = 'https://crm.groviadigi.in/api/hooks/website';   // the CRM (CRM/lib/intake.js); empty = Sheet only
  const LEAD_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzCIUT5LqECMmocvN1eSujFjjReNGRZJXP2tQfhYyxFXeCjtJZz2rqSmayCyKKRlAbi/exec';   // Google Sheet web app (Website_build/google-sheet-code.gs)
  const SHEET_SECRET = 'grovia-forms-2026';   // same as SECRET_KEY in google-sheet-code.gs (only stops casual spam: it is visible in the page)
  const FORM_NAMES = { landing: 'Landing Page Form', contact: 'Contact Form', question: 'Ask a Question' };
  const EMAIL = 'hello@groviadigi.in';

  // remember where the visitor came from (ad, search, social) for the CRM
  const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
  const q = new URLSearchParams(location.search), src = {};
  KEYS.forEach(k => { const v = q.get(k); if (v) src[k] = v.slice(0, 200); });
  try {
    if (Object.keys(src).length) sessionStorage.setItem('gd_src', JSON.stringify(src));
    else Object.assign(src, JSON.parse(sessionStorage.getItem('gd_src') || '{}'));
    if (!sessionStorage.getItem('gd_ref')) sessionStorage.setItem('gd_ref', document.referrer || 'direct');
    src.referrer = sessionStorage.getItem('gd_ref');
  } catch (e) { src.referrer = document.referrer || 'direct'; }

  const LABELS = { name: 'Name', email: 'Email', phone: 'WhatsApp', company: 'Company', country: 'Country', need: 'Looking for', timeline: 'Start', msg: 'Message', question: 'Question' };
  const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const isPhone = v => v.replace(/\D/g, '').length >= 8;

  function say(note, text, kind) { if (note) { note.textContent = text; note.className = 'form-note ' + kind; } }

  function emailDraft(form, data) {
    const subject = (form.dataset.subject || 'Website enquiry') + (data.name ? ': ' + data.name : '');
    const lines = Object.keys(LABELS).filter(k => data[k]).map(k => `${LABELS[k]}: ${data[k]}`);
    lines.push('', `Page: ${location.pathname}`);
    if (src.utm_source) lines.push(`Source: ${src.utm_source}${src.utm_campaign ? ' / ' + src.utm_campaign : ''}`);
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
  }

  document.querySelectorAll('form[data-lead]').forEach(form => {
    const note = form.querySelector('.form-note');
    const btn = form.querySelector('[type="submit"]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const data = {};
      new FormData(form).forEach((v, k) => { v = String(v).trim(); if (v) data[k] = data[k] ? data[k] + ', ' + v : v; });
      // first + last name become one Name; country code joins the WhatsApp number
      const full = [data.first_name, data.last_name].filter(Boolean).join(' ');
      if (full) data.name = full;
      if (data.phone && data.cc && !data.phone.startsWith('+')) data.phone = data.cc + ' ' + data.phone;
      delete data.cc;
      if (data.website) { form.reset(); say(note, form.dataset.ok || 'Thanks, we got it.', 'ok'); return; }   // bot trap
      delete data.website;

      // check the required fields in order and point at the first problem
      for (const el of form.querySelectorAll('[required]')) {
        const v = data[el.name] || '';
        const bad = !v || (el.type === 'email' && !isEmail(v)) || (el.type === 'tel' && !isPhone(v));
        el.setAttribute('aria-invalid', String(bad));
        if (bad) { el.focus(); say(note, el.dataset.err || 'Please fill in this field.', 'err'); return; }
      }

      const lead = Object.assign({}, data, src, { form: form.dataset.lead, page: location.href.split('#')[0], submitted_at: new Date().toISOString() });
      // tell Google Tag Manager a lead was submitted (form name only, no personal details)
      (window.dataLayer = window.dataLayer || []).push({ event: 'generate_lead', lead_form: form.dataset.lead, lead_need: data.need || '' });
      if (window.fbq) window.fbq('track', 'Lead');   // Meta Pixel, only present after marketing consent (consent.js)
      if (!CRM_ENDPOINT && !LEAD_ENDPOINT) {
        emailDraft(form, data);
        say(note, 'Thanks. Your email app should open with the details filled in. If it doesn’t, write to ' + EMAIL + '.', 'ok');
        return;
      }
      btn && (btn.disabled = true);
      say(note, 'Sending…', '');
      // 1) the CRM: up to 2 tries, 8 seconds each; a refusal for bad input is not retried
      const toCrm = async () => {
        for (let attempt = 0; attempt < 2; attempt++) {
          if (attempt) await new Promise(r => setTimeout(r, 1500));
          const ctl = 'AbortController' in window ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), 8000);
          try {
            const r = await fetch(CRM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead), signal: ctl ? ctl.signal : undefined });
            const j = await r.json().catch(() => ({}));
            if (r.ok && j.result === 'success') return true;
            if (r.status >= 400 && r.status < 500 && r.status !== 429) return false;
          } catch (e) { /* offline, blocked or timed out: try again, then the Sheet */ } finally { t && clearTimeout(t); }
        }
        return false;
      };
      try {
        if (CRM_ENDPOINT && await toCrm()) { form.reset(); say(note, form.dataset.ok || 'Thanks. We’ll reply within one working day.', 'ok'); return; }
        if (!LEAD_ENDPOINT) throw new Error('lead not saved');
        // 2) backup: the Google Sheet
        if (/script.google(usercontent)?.com/.test(LEAD_ENDPOINT)) {
          // Google Apps Script (Google Sheet): send as plain text so the browser makes a simple request.
          // Apps Script replies with JSON ({"result":"success"}), which the browser can read after the redirect.
          // Google Sheet script (Website_build/google-sheet-code.gs) reads form fields as e.parameter.
          // Field names follow the sheet's columns; extras (budget, UTM tags) get their own column automatically.
          const body = new URLSearchParams();
          const put = (k, v) => { if (v) body.append(k, v); };
          put('form_name', FORM_NAMES[form.dataset.lead] || form.dataset.lead);
          put('page_url', lead.page);
          put('name', data.name); put('first_name', data.first_name); put('last_name', data.last_name); put('email', data.email); put('phone', data.phone); put('company', data.company); put('country', data.country);
          put('service', data.need);
          put('message', data.question || data.msg);
          put('timeline', data.timeline);
          ['referrer', ...KEYS].forEach(k => put(k, src[k]));
          body.append('secret', SHEET_SECRET);
          // Read Google's reply so a busy moment never loses a lead: up to 3 tries (Apps Script runs about
          // 30 submissions at once), then the email fallback in the catch below.
          let saved = false;
          for (let attempt = 0; attempt < 3 && !saved; attempt++) {
            if (attempt) await new Promise(r => setTimeout(r, attempt * 2000 + Math.random() * 1000));
            try {
              const r = await fetch(LEAD_ENDPOINT, { method: 'POST', body });
              const j = await r.json().catch(() => ({}));
              saved = r.ok && j.result === 'success';
            } catch (e) { saved = false; }
          }
          if (!saved) throw new Error('lead not saved');
        } else {
          const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) });
          if (!r.ok) throw new Error(r.status);
        }
        form.reset();
        say(note, form.dataset.ok || 'Thanks. We’ll reply within one working day.', 'ok');
      } catch (err) {
        emailDraft(form, data);                                   // never lose a lead: fall back to email
        say(note, 'We couldn’t send it just now, so your email app is opening with the details instead.', 'err');
      } finally { btn && (btn.disabled = false); }
    });
  });
})();
