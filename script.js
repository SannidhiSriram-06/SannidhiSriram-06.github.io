/* Theme toggle, contact form and projects list.
   (The diagrams live in js/diagrams.js.)
   No global keyboard shortcuts: every control is a normal link or button. */

(() => {
  'use strict';

  const root = document.documentElement;

  /* ── Theme ─────────────────────────────────────────────────────────── */
  const toggle = document.getElementById('theme-toggle');

  function applyTheme(theme, save) {
    root.setAttribute('data-theme', theme);
    if (toggle) {
      const dark = theme === 'dark';
      toggle.querySelector('.theme-toggle-label').textContent = dark ? 'Light' : 'Dark';
    }
    if (save) {
      try { localStorage.setItem('theme', theme); } catch (e) { /* private mode: ignore */ }
    }
  }

  applyTheme(root.getAttribute('data-theme') || 'light', false);
  toggle?.addEventListener('click', () => {
    applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
  });

  /* ── Contact form ──────────────────────────────────────────────────── */
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const submit = document.getElementById('form-submit');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = '';

    const MSG = { 'cf-name': 'Enter your name.', 'cf-email': 'Enter a valid email address.', 'cf-message': 'Write a message.' };
    const bad = [...form.querySelectorAll('[required]')].filter((el) => !el.checkValidity());
    form.querySelectorAll('[required]').forEach((el) => {
      const err = document.getElementById(el.id + '-err');
      const isBad = bad.includes(el);
      el.toggleAttribute('aria-invalid', isBad);
      if (isBad) el.setAttribute('aria-invalid', 'true');
      if (err) { err.hidden = !isBad; err.textContent = isBad ? MSG[el.id] : ''; }
    });
    if (bad.length) {
      status.textContent = 'Please fix the ' + (bad.length === 1 ? 'field' : 'fields') + ' marked above.';
      bad[0].focus();
      return;
    }

    // The Worker at form.action screens the message and only then passes it to Formspree. Its error text is already
    // specific and polite, so it is shown as is; the owner's address in it becomes a mailto link.
    const OWNER = 'sannidhisriram8@gmail.com';
    const say = (text) => {
      const i = text.indexOf(OWNER);
      if (i < 0) { status.textContent = text; return; }
      const a = document.createElement('a');
      a.href = 'mailto:' + OWNER;
      a.textContent = OWNER;
      status.replaceChildren(text.slice(0, i), a, text.slice(i + OWNER.length));
    };
    const label = submit.textContent;
    submit.disabled = true;
    submit.textContent = 'Sending...';
    submit.setAttribute('aria-busy', 'true');
    status.textContent = 'Checking and sending your message...';
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20000),
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) {
        form.reset();
        say(out.message || 'Sent. I will reply by email.');
      } else {
        say(out.message || 'That did not send. Please try again, or email me at ' + OWNER + '.');
        if (/email/.test(out.error || '')) document.getElementById('cf-email')?.setAttribute('aria-invalid', 'true');
      }
    } catch (err) {
      say('I could not reach the server. Please try again, or email me at ' + OWNER + '.');
    } finally {
      submit.disabled = false;
      submit.textContent = label;
      submit.removeAttribute('aria-busy');
    }
  });

  /* ── Projects: one open at a time, first four shown until asked ────── */
  const list = document.getElementById('project-list');
  const projects = document.querySelectorAll('.project');
  projects.forEach((p) => {
    const h3 = p.querySelector('h3');
    const panel = p.querySelector('.project-panel');
    panel.id = p.id + '-panel';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'project-toggle';
    btn.setAttribute('aria-controls', panel.id);
    btn.append(...h3.childNodes);
    h3.append(btn);
    const set = (open) => {
      p.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      panel.inert = !open;
    };
    p.projectSet = set;
    set(false);
    btn.addEventListener('click', () => {
      const open = !p.classList.contains('is-open');
      projects.forEach((o) => o !== p && o.projectSet(false));
      set(open);
    });
  });

  const more = document.getElementById('show-all');
  const showAll = (all) => {
    list.classList.toggle('is-short', !all);
    more.setAttribute('aria-expanded', String(all));
    more.textContent = all ? 'Show fewer projects' : 'Show all ' + projects.length + ' projects';
  };
  if (list && more) {
    more.hidden = false;
    showAll(false);
    more.addEventListener('click', () => showAll(more.getAttribute('aria-expanded') !== 'true'));
  }

  // Deep links such as #p7 open that project, even one behind "Show all".
  const openFromHash = () => {
    const t = document.getElementById(location.hash.slice(1));
    if (!t?.projectSet) return;
    if (!t.offsetParent) showAll(true);
    projects.forEach((o) => o.projectSet(o === t));
    t.scrollIntoView();
  };
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
})();
