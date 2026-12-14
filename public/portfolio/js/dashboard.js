// Project status dashboard. Reads projects from data.js and statuses from status.js, then layers
// edits saved in this browser (localStorage) on top. Export / Import move those edits as JSON.
import { projects } from './data.js';
import { STAGES, STATUSES, status as baseStatus } from './status.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const STORAGE_KEY = 'elenor-dashboard-status-v1';
const ATTENTION = ['blocked', 'hold', 'progress', 'live', 'done'];
const STALE_DAYS = 30;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Data ---------- */

let overrides = loadOverrides();
const filter = { status: null, q: '' };

function loadOverrides() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' ? sanitizeAll(raw) : {};
  } catch {
    return {};
  }
}
function saveOverrides() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    toast('Could not save in this browser (storage is blocked or full). Use Export instead.');
  }
}

const DEFAULT_ENTRY = { stage: 'Discovery', progress: 0, status: 'progress', reason: '', nextStep: '', updated: '', draft: true, source: '', milestones: [] };

function sanitize(e) {
  const s = e && typeof e === 'object' ? e : {};
  return {
    stage: STAGES.includes(s.stage) ? s.stage : DEFAULT_ENTRY.stage,
    progress: Math.max(0, Math.min(100, Math.round(Number(s.progress) || 0))),
    status: s.status in STATUSES ? s.status : DEFAULT_ENTRY.status,
    reason: typeof s.reason === 'string' ? s.reason : '',
    nextStep: typeof s.nextStep === 'string' ? s.nextStep : '',
    updated: /^\d{4}-\d{2}-\d{2}$/.test(s.updated) ? s.updated : '',
    draft: s.draft === true,
    source: typeof s.source === 'string' ? s.source : '',
    milestones: Array.isArray(s.milestones)
      ? s.milestones.filter((m) => m && typeof m.label === 'string' && m.label.trim()).map((m) => ({ label: m.label.trim(), done: m.done === true }))
      : [],
  };
}
// Keeps only entries for projects that exist.
function sanitizeAll(obj) {
  const out = {};
  for (const p of projects) if (obj[p.id]) out[p.id] = sanitize(obj[p.id]);
  return out;
}

const entryOf = (id) => overrides[id] || sanitize({ ...DEFAULT_ENTRY, ...baseStatus[id] });
const allEntries = () => Object.fromEntries(projects.map((p) => [p.id, entryOf(p.id)]));

function rows() {
  return projects
    .map((p, order) => ({ p, e: entryOf(p.id), order }))
    .sort((a, b) => ATTENTION.indexOf(a.e.status) - ATTENTION.indexOf(b.e.status) || a.order - b.order);
}

/* ---------- Dates ---------- */

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const parseISO = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const fmtDate = (iso) => (iso ? parseISO(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
function daysAgo(iso) {
  if (!iso) return null;
  return Math.max(0, Math.round((parseISO(todayISO()) - parseISO(iso)) / 86400000));
}
function ago(iso) {
  const n = daysAgo(iso);
  if (n === null) return 'never';
  if (n === 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n < 45) return `${n} days ago`;
  return `${Math.round(n / 30)} months ago`;
}
const isStale = (e) => ['progress', 'hold', 'blocked'].includes(e.status) && (daysAgo(e.updated) ?? 0) > STALE_DAYS;

/* ---------- Rendering ---------- */

const pill = (key) => {
  const s = STATUSES[key];
  return `<span class="pill" style="--c:${s.color}"><span class="pill__icon" aria-hidden="true">${s.icon}</span>${esc(s.label)}</span>`;
};

function renderKpis() {
  const list = rows();
  const total = list.length;
  const count = (k) => list.filter((r) => r.e.status === k).length;
  const chip = (key, label, n, color, icon) => `
    <button class="kpi" type="button" data-filter="${key}" aria-pressed="${filter.status === key || (key === 'all' && !filter.status)}"
      style="--c:${color};--share:${total ? n / total : 0}">
      <span class="kpi__label"><span class="kpi__icon" aria-hidden="true">${icon}</span>${esc(label)}</span>
      <span class="kpi__value">${n}</span>
    </button>`;
  $('[data-kpis]').innerHTML =
    chip('all', 'All projects', total, 'var(--accent)', '◆') +
    Object.entries(STATUSES).map(([k, s]) => chip(k, s.label, count(k), s.color, s.icon)).join('');

  const avg = total ? Math.round(list.reduce((a, r) => a + r.e.progress, 0) / total) : 0;
  const drafts = list.filter((r) => r.e.draft).length;
  const stale = list.filter((r) => isStale(r.e)).length;
  const edited = Object.keys(overrides).length;
  const latest = list.map((r) => r.e.updated).filter(Boolean).sort().pop();
  $('[data-meta]').innerHTML = [
    `<span>Average progress <strong>${avg}%</strong></span>`,
    `<span class="${drafts ? 'is-warn' : ''}">Unconfirmed drafts <strong>${drafts}</strong></span>`,
    `<span class="${stale ? 'is-warn' : ''}">Open &amp; untouched ${STALE_DAYS}+ days <strong>${stale}</strong></span>`,
    `<span>Edited in this browser <strong>${edited}</strong></span>`,
    `<span>Last update <strong>${fmtDate(latest)}</strong></span>`,
  ].join('');
}

function renderMatrix() {
  const SHORT = { Discovery: 'Disc.', Design: 'Design', Build: 'Build', Testing: 'Test', Deployed: 'Deploy', Maintenance: 'Maint.' };
  const head = `<div class="mhead" aria-hidden="true"><span>Project</span>${STAGES.map((s) => `<span><span class="mhead__full">${s}</span><span class="mhead__short">${SHORT[s] || s}</span></span>`).join('')}<span>Status</span></div>`;
  const body = rows()
    .map(({ p, e }) => {
      const now = STAGES.indexOf(e.stage);
      const cells = STAGES.map((s, i) => {
        const cls = ['mcell', i < now ? 'is-past' : '', i === now ? 'is-now' : '', i === 0 ? 'is-first' : '', i === STAGES.length - 1 ? 'is-last' : ''].join(' ');
        return `<span class="${cls}"><span class="mcell__dot"></span></span>`;
      }).join('');
      const label = `${p.title}: stage ${e.stage}, ${STATUSES[e.status].label}. Open details`;
      return `<button class="mrow" type="button" data-open="${esc(p.id)}" data-search-text="${esc(searchText(p, e))}" data-status="${e.status}"
        style="--a:${p.accent}" aria-label="${esc(label)}">
        <span class="mrow__name"><i aria-hidden="true"></i>${esc(p.title)}</span>${cells}<span class="mrow__status">${pill(e.status)}</span>
      </button>`;
    })
    .join('');
  $('[data-matrix]').innerHTML = head + body;
}

function renderCards() {
  $('[data-cards]').innerHTML = rows()
    .map(({ p, e }) => {
      const now = STAGES.indexOf(e.stage);
      const segs = STAGES.map((s, i) => `<span class="track__seg ${i < now ? 'is-past' : ''} ${i === now ? 'is-now' : ''}" title="${s}"></span>`).join('');
      const doneM = e.milestones.filter((m) => m.done).length;
      return `<article class="card" data-card="${esc(p.id)}" data-search-text="${esc(searchText(p, e))}" data-status="${e.status}" style="--a:${p.accent}">
        <button class="card__hit" type="button" data-open="${esc(p.id)}" aria-label="Open ${esc(p.title)} details and editor"></button>
        <span class="card__top">
          <span><span class="card__title">${esc(p.title)}</span><span class="card__cat">${esc(p.category)}</span></span>
          ${pill(e.status)}
        </span>
        <span>
          <span class="card__label">Why</span>
          <span class="card__reason ${e.reason ? '' : 'is-empty'}">${e.reason ? esc(e.reason) : 'No reason recorded. Open to add one.'}</span>
        </span>
        <span>
          <span class="track" aria-hidden="true">${segs}</span>
          <span class="track__meta"><span>Stage <strong>${esc(e.stage)}</strong> · ${now + 1}/${STAGES.length}</span><span><strong>${e.progress}%</strong></span></span>
          <span class="bar" style="margin-top:8px" role="progressbar" aria-label="${esc(p.title)} progress" aria-valuenow="${e.progress}" aria-valuemin="0" aria-valuemax="100"><span style="--p:${e.progress}%"></span></span>
        </span>
        ${e.nextStep ? `<span><span class="card__label">Next</span><span class="card__next">${esc(e.nextStep)}</span></span>` : ''}
        <span class="card__foot">
          <span class="${isStale(e) ? 'is-stale' : ''}">Updated ${esc(ago(e.updated))}${e.milestones.length ? ` · ${doneM}/${e.milestones.length} milestones` : ''}</span>
          <span class="card__foot-end">
            ${e.draft ? '<span class="badge-draft">Draft</span>' : ''}
            ${p.url ? `<a class="card__live" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Open ${esc(p.title)} live (new tab)">Live <span aria-hidden="true">↗</span></a>` : '<span class="card__nolink">No public link</span>'}
          </span>
        </span>
      </article>`;
    })
    .join('');
}

const searchText = (p, e) =>
  [p.title, p.category, p.url, e.reason, e.nextStep, e.stage, STATUSES[e.status].label, e.source, ...e.milestones.map((m) => m.label)].join(' ').toLowerCase();

function applyFilter(animate = false) {
  const q = filter.q.trim().toLowerCase();
  const match = (el) => (!filter.status || el.dataset.status === filter.status) && (!q || el.dataset.searchText.includes(q));
  let shown = 0;
  for (const sel of ['.mrow', '.card']) {
    let i = 0;
    $$(sel).forEach((el) => {
      const ok = match(el);
      el.hidden = !ok;
      if (ok) {
        el.style.setProperty('--i', i++);
        if (animate && !reducedMotion) {
          el.style.animation = 'none';
          void el.offsetWidth;
          el.style.animation = '';
        }
      }
    });
    if (sel === '.card') shown = i;
  }
  $('[data-empty]').hidden = shown > 0;
  $('[data-count]').textContent = `${shown} of ${projects.length} shown`;
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === (filter.status || 'all'))));
}

function render({ intro = false } = {}) {
  if (intro) document.body.classList.add('is-preload');
  $('[data-summary]').textContent =
    'Where every project stands, why it is there, and what happens next. Edits are saved in this browser; export them to share or to update js/status.js.';
  renderKpis();
  renderMatrix();
  renderCards();
  applyFilter();
  if (intro) requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('is-preload')));
}

/* ---------- Detail / editor sheet ---------- */

const sheet = $('[data-sheet]');
const form = $('[data-form]');
let editing = null; // { id, start: JSON string of the form state when opened }

function openSheet(id) {
  const p = projects.find((x) => x.id === id);
  if (!p) return;
  const e = entryOf(id);
  sheet.style.setProperty('--a', p.accent);
  const now = STAGES.indexOf(e.stage);
  form.innerHTML = `
    <header class="shead">
      <div>
        <h2 class="shead__title" id="sheet-title"><i aria-hidden="true"></i>${esc(p.title)}</h2>
        <p class="shead__sub">${esc(p.category)}</p>
        ${e.source ? `<p class="shead__src">Source: ${esc(e.source)}</p>` : ''}
        ${p.url
          ? `<a class="shead__live" href="${esc(p.url)}" target="_blank" rel="noopener"><span class="shead__live-dot" aria-hidden="true"></span>Open live project <span aria-hidden="true">↗</span><small>${esc(p.url.replace(/^https?:\/\//, ''))}${p.urlNote ? ` · ${esc(p.urlNote)}` : ''}</small></a>`
          : `<p class="shead__nolink">No public link${p.urlNote ? `: ${esc(p.urlNote)}` : ''}</p>`}
      </div>
      <button class="sclose" type="button" data-close aria-label="Close">✕</button>
    </header>

    <fieldset class="sfield">
      <legend>Status</legend>
      <div class="seg">
        ${Object.entries(STATUSES).map(([k, s]) => `
          <label style="--c:${s.color}"><input type="radio" name="status" value="${k}" ${k === e.status ? 'checked' : ''}>
          <span><b aria-hidden="true">${s.icon}</b>${esc(s.label)}</span></label>`).join('')}
      </div>
    </fieldset>

    <div class="sfield">
      <label class="sfield__label" for="f-reason">Reason for this status <em>required</em></label>
      <textarea class="stext" id="f-reason" name="reason" required placeholder="Why is it in this status? e.g. Waiting for the client’s content since 2 Dec.">${esc(e.reason)}</textarea>
      <p class="shelp" data-reason-help></p>
    </div>

    <fieldset class="sfield">
      <legend>Process stage</legend>
      <div class="stepper" data-stepper>
        ${STAGES.map((s, i) => `
          <label class="${i < now ? 'is-past' : ''}"><input type="radio" name="stage" value="${s}" ${i === now ? 'checked' : ''}>
          <span>${i + 1}. ${s}</span></label>`).join('')}
      </div>
    </fieldset>

    <div class="sfield">
      <label class="sfield__label" for="f-progress">Progress</label>
      <div class="srange">
        <input type="range" id="f-progress" name="progress" min="0" max="100" step="5" value="${e.progress}">
        <output for="f-progress" data-progress-out>${e.progress}%</output>
      </div>
    </div>

    <div class="sfield">
      <label class="sfield__label" for="f-next">Next step</label>
      <textarea class="stext stext--short" id="f-next" name="nextStep" placeholder="What happens next, and who does it?">${esc(e.nextStep)}</textarea>
    </div>

    <fieldset class="sfield">
      <legend>Milestones <em class="miles__sum" data-miles-sum></em></legend>
      <div class="miles" data-miles>${e.milestones.map(mileHTML).join('')}</div>
      <div class="miles__add">
        <input class="sinput" data-mile-new placeholder="Add a milestone" aria-label="New milestone">
        <button class="dbtn" type="button" data-mile-add>Add</button>
      </div>
    </fieldset>

    <footer class="sfoot">
      <span class="sfoot__note">${e.updated ? `Last updated ${esc(fmtDate(e.updated))}` : 'Never updated'}${e.draft ? ' · draft' : ''}</span>
      <button class="dbtn dbtn--quiet" type="button" data-close>Cancel</button>
      <button class="dbtn dbtn--primary" type="submit" data-save>Save</button>
    </footer>`;
  updateFormState();
  editing = { id, start: JSON.stringify(readForm()) };
  sheet.classList.remove('is-closing', 'is-settled');
  sheet.style.removeProperty('--drag');
  sheet.showModal();
  const settle = (ev) => {
    if (ev.target !== sheet) return;
    sheet.classList.add('is-settled');
    sheet.removeEventListener('animationend', settle);
  };
  if (reducedMotion) sheet.classList.add('is-settled');
  else sheet.addEventListener('animationend', settle);
  if (window.matchMedia('(hover: hover)').matches) $('#f-reason', form).focus({ preventScroll: true });
  else $('.sclose', form).focus({ preventScroll: true });
}

const mileHTML = (m) => `
  <div class="mile">
    <label><input type="checkbox" ${m.done ? 'checked' : ''}><span>${esc(m.label)}</span></label>
    <button class="mile__del" type="button" data-mile-del aria-label="Remove “${esc(m.label)}”">✕</button>
  </div>`;

function readForm() {
  const fd = new FormData(form);
  return {
    status: fd.get('status'),
    reason: String(fd.get('reason') || '').trim(),
    stage: fd.get('stage'),
    progress: Number(fd.get('progress')),
    nextStep: String(fd.get('nextStep') || '').trim(),
    milestones: $$('.mile', form).map((el) => ({ label: $('span', el).textContent, done: $('input', el).checked })),
  };
}

function updateFormState() {
  const v = readForm();
  const ok = v.reason.length > 0;
  $('[data-save]', form).disabled = !ok;
  const help = $('[data-reason-help]', form);
  help.textContent = ok ? `${v.reason.length} characters` : 'A status needs a reason before it can be saved.';
  help.classList.toggle('is-error', !ok);
  $('#f-reason', form).classList.toggle('is-invalid', !ok);
  $('[data-progress-out]', form).textContent = `${v.progress}%`;
  const now = STAGES.indexOf(v.stage);
  $$('[data-stepper] label', form).forEach((l, i) => l.classList.toggle('is-past', i < now));
  const done = v.milestones.filter((m) => m.done).length;
  $('[data-miles-sum]', form).textContent = v.milestones.length ? `${done}/${v.milestones.length} done` : '';
}

function addMilestone() {
  const input = $('[data-mile-new]', form);
  const label = input.value.trim();
  if (!label) return input.focus();
  const tpl = document.createElement('template');
  tpl.innerHTML = mileHTML({ label, done: false }).trim();
  const el = tpl.content.firstElementChild;
  el.classList.add('is-new');
  $('[data-miles]', form).append(el);
  input.value = '';
  input.focus();
  updateFormState();
}

function closeSheet({ force = false } = {}) {
  if (!sheet.open || sheet.classList.contains('is-closing')) return;
  if (!force && editing && JSON.stringify(readForm()) !== editing.start && !confirm('Discard your changes to this project?')) return;
  sheet.classList.add('is-closing');
  const done = (ev) => {
    if (ev && ev.target !== sheet) return;
    sheet.removeEventListener('animationend', done);
    sheet.classList.remove('is-closing', 'is-settled');
    sheet.style.removeProperty('transform');
    sheet.close();
    const opener = editing && $(`.card[data-card="${CSS.escape(editing.id)}"] .card__hit`);
    editing = null;
    opener?.focus({ preventScroll: true });
  };
  if (reducedMotion) done();
  else sheet.addEventListener('animationend', done);
}

function saveSheet() {
  const v = readForm();
  if (!v.reason) return updateFormState();
  const prev = entryOf(editing.id);
  overrides[editing.id] = sanitize({ ...prev, ...v, updated: todayISO(), draft: false });
  saveOverrides();
  const id = editing.id;
  closeSheet({ force: true });
  render();
  const card = $(`.card[data-card="${CSS.escape(id)}"]`);
  if (card && !reducedMotion) {
    card.classList.add('is-flash');
    const off = (ev) => {
      if (ev.target !== card) return;
      card.classList.remove('is-flash');
      card.removeEventListener('animationend', off);
    };
    card.addEventListener('animationend', off);
  }
  toast(`Saved ${projects.find((p) => p.id === id).title}`);
}

function setupSheet() {
  form.addEventListener('input', updateFormState);
  form.addEventListener('change', updateFormState);
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    saveSheet();
  });
  form.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-close]')) closeSheet();
    else if (ev.target.closest('[data-mile-add]')) addMilestone();
    else if (ev.target.closest('[data-mile-del]')) {
      ev.target.closest('.mile').remove();
      updateFormState();
    }
  });
  form.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.matches('[data-mile-new]')) {
      ev.preventDefault();
      addMilestone();
    }
  });
  sheet.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    closeSheet();
  });
  sheet.addEventListener('click', (ev) => {
    if (ev.target === sheet) closeSheet();
  });

  // Phones: drag the grip down to dismiss the bottom sheet.
  const grip = $('[data-grip]');
  let drag = null;
  grip.addEventListener('pointerdown', (ev) => {
    drag = { y: ev.clientY, t: performance.now(), dy: 0 };
    grip.setPointerCapture(ev.pointerId);
    sheet.classList.add('is-dragging');
  });
  grip.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    drag.dy = Math.max(0, ev.clientY - drag.y);
    sheet.style.transform = `translateY(${drag.dy}px)`;
  });
  const end = () => {
    if (!drag) return;
    const { dy, t } = drag;
    const fast = dy / Math.max(1, performance.now() - t) > 0.6;
    drag = null;
    if (dy > 110 || (fast && dy > 30)) {
      sheet.style.setProperty('--drag', `${dy}px`);
      closeSheet();
      sheet.classList.remove('is-dragging');
      if (sheet.classList.contains('is-closing')) sheet.style.removeProperty('transform');
      else snapBack(dy); // kept open by the discard confirm
    } else {
      sheet.classList.remove('is-dragging');
      snapBack(dy);
    }
  };
  const snapBack = (dy) => {
    sheet.style.removeProperty('transform');
    if (dy && !reducedMotion) sheet.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  };
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
}

/* ---------- Export / import / reset ---------- */

function exportJSON() {
  const data = { exported: new Date().toISOString(), stages: STAGES, status: allEntries() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `project-status-${todayISO()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Exported. Paste its "status" object into js/status.js to make it permanent.');
}

async function importJSON(file) {
  try {
    const raw = JSON.parse(await file.text());
    const src = raw && typeof raw.status === 'object' ? raw.status : raw;
    const clean = sanitizeAll(src || {});
    const n = Object.keys(clean).length;
    if (!n) return toast('That file has no statuses for these projects.');
    overrides = { ...overrides, ...clean };
    saveOverrides();
    render();
    applyFilter(true);
    toast(`Imported ${n} project${n === 1 ? '' : 's'}.`);
  } catch {
    toast('Could not read that file. Is it a JSON export from this dashboard?');
  }
}

function resetAll() {
  const n = Object.keys(overrides).length;
  if (!n) return toast('Nothing to reset: no edits in this browser.');
  if (!confirm(`Discard browser edits to ${n} project${n === 1 ? '' : 's'} and go back to js/status.js?`)) return;
  overrides = {};
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  render();
  applyFilter(true);
  toast('Reset to js/status.js.');
}

/* ---------- Toast ---------- */

let toastTimer;
function toast(msg) {
  const el = $('[data-toast]');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 3200);
}

/* ---------- Wire up ---------- */

document.addEventListener('click', (ev) => {
  const open = ev.target.closest('[data-open]');
  if (open) return openSheet(open.dataset.open);
  const f = ev.target.closest('[data-filter]');
  if (f) {
    const key = f.dataset.filter;
    filter.status = key === 'all' || filter.status === key ? null : key;
    applyFilter(true);
  }
});
$('[data-search]').addEventListener('input', (ev) => {
  filter.q = ev.target.value;
  applyFilter();
});
$('[data-export]').addEventListener('click', exportJSON);
$('[data-import]').addEventListener('change', (ev) => {
  const file = ev.target.files?.[0];
  if (file) importJSON(file);
  ev.target.value = '';
});
$('[data-reset]').addEventListener('click', resetAll);
window.addEventListener('storage', (ev) => {
  if (ev.key === STORAGE_KEY) {
    overrides = loadOverrides();
    render();
  }
});

setupSheet();
render({ intro: true });
