import { romanized, translate } from './i18n.mjs';
import { active, change, daysLeft, docNames, officeDay, outcomes, phases, rank, seed, stageIds } from './workflow.mjs';
import { assist } from './assistant.mjs';
import { icon } from './icons.mjs';

const root = document.querySelector('#app');
const announcement = document.querySelector('#announcement');
const storageKey = 'nada-karya-records-v1';
const sessionKey = 'nada-karya-demo';
const languageKey = 'nada-karya-language';
let language = localStorage.getItem(languageKey) === 'en' ? 'en' : 'kn';
const t = (message, values) => translate(language, message, values);
const displayName = (name) => language === 'en' ? romanized[name] ?? name : name;
const credentials = { user: 'officer', password: 'Demo@2026' };
const dateFormats = Object.fromEntries(['kn', 'en'].map((code) => {
  const format = (options) => new Intl.DateTimeFormat(code + '-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', ...options,
  });
  return [code, {
    day: format({ year: 'numeric' }),
    event: format({ hour: 'numeric', minute: '2-digit' }),
  }];
}));
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
let page = 'overview';
let filter = 'all';
let query = '';
let openRecord = null;
let records = readRecords();

function readRecords() {
  const stored = localStorage.getItem(storageKey);
  return stored ? JSON.parse(stored) : seed();
}
function save(next) {
  localStorage.setItem(storageKey, JSON.stringify(next));
  records = next;
}
const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const dateText = (date) => dateFormats[language].day.format(new Date(date));
const label = (status) => t(phases[status]?.label ?? outcomes[status]);
const chip = (status) => `<span class="chip ${status}"><i></i>${label(status)}</span>`;
const mark = '<img src="./mark.svg" width="42" height="42" alt="">';
const draftKey = (record) => `nada-note:${record.id}:${record.history.at(-1).at}`;
const dueLabel = (record) => {
  const left = daysLeft(record);
  if (!active(record)) return '';
  if (left < 0) return `<span class="due late">${t('{days} ದಿನ ವಿಳಂಬ', { days: Math.abs(left) })}</span>`;
  if (left === 0) return `<span class="due soon">${t('ಇಂದು ಕೊನೆಯ ದಿನ')}</span>`;
  if (left <= 2) return `<span class="due soon">${t('{days} ದಿನ ಬಾಕಿ', { days: left })}</span>`;
  return '';
};

function languagePicker() {
  return `<label class="language-picker"><span class="sr">${t('ಭಾಷೆ')}</span>
    <select id="language">
      <option value="kn" lang="kn" ${language === 'kn' ? 'selected' : ''}>ಕನ್ನಡ</option>
      <option value="en" lang="en" ${language === 'en' ? 'selected' : ''}>English</option>
    </select>${icon('down', 14)}</label>`;
}

function bindLanguagePicker() {
  root.querySelector('#language').onchange = (event) => {
    const form = root.querySelector('#login');
    const credentialsDraft = form && [form.username.value, form.password.value];
    const checked = new Set(Array.from(root.querySelectorAll('.docs input:checked'), (input) => input.value));
    const hadAdvice = Boolean(root.querySelector('#suggestions li'));
    const scroll = window.scrollY;

    language = event.target.value;
    localStorage.setItem(languageKey, language);
    show();

    if (credentialsDraft) {
      const updatedForm = root.querySelector('#login');
      [updatedForm.username.value, updatedForm.password.value] = credentialsDraft;
    }
    root.querySelectorAll('.docs input:not(:disabled)').forEach((input) => {
      input.checked = checked.has(input.value);
    });
    if (hadAdvice) root.querySelector('#assist')?.click();
    window.scrollTo(0, scroll);
    root.querySelector('#language').focus({ preventScroll: true });
  };
}

function login() {
  root.innerHTML = `<main class="login-shell">
    <section class="login-intro">
      <div class="brand">${mark}<div><strong>${t('ನಾಡಕಾರ್ಯ')}</strong><span>${t('ಕಂದಾಯ ಸೇವಾ ಕಾರ್ಯಕ್ಷೇತ್ರ')}</span></div></div>
      <div class="login-copy"><span class="eyebrow">${icon('pin', 17)} ${t('ತುಮಕೂರು, ಕರ್ನಾಟಕ')}</span>
        <h1>${t('ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ')}</h1><p>${t('ಅರ್ಜಿಗಳ ಪರಿಶೀಲನೆ, ಕ್ಷೇತ್ರ ವರದಿ ಮತ್ತು ಅಂತಿಮ ನಿರ್ಧಾರ ಒಂದೇ ಕಡೆ.')}</p></div>
      <div class="login-foot">${icon('info', 17)} ${t('ಪ್ರಾತ್ಯಕ್ಷಿಕೆ · ಕಲ್ಪಿತ ಅರ್ಜಿಗಳು')}</div>
    </section>
    <section class="login-pane">${languagePicker()}<form id="login" class="login-form">
      <span class="login-icon">${icon('user', 25)}</span><h2>${t('ಅಧಿಕಾರಿ ಪ್ರವೇಶ')}</h2>
      <p>${t('ಕಾರ್ಯಫಲಕ ತೆರೆಯಲು ಮಾದರಿ ಖಾತೆ ಬಳಸಿ.')}</p>
      <label for="username">${t('ಬಳಕೆದಾರ ಹೆಸರು')}</label>
      <input id="username" name="username" autocomplete="username" autocapitalize="none" required>
      <label for="password">${t('ಗುಪ್ತಪದ')}</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
      <p class="error" id="login-error" role="alert"></p>
      <button class="button primary" type="submit">${t('ಪ್ರವೇಶಿಸಿ')}</button>
      <button class="button demo-fill" type="button" id="fill-demo">${t('ಮಾದರಿ ವಿವರಗಳನ್ನು ತುಂಬಿಸಿ')} <code>officer / Demo@2026</code></button>
    </form></section>
  </main>`;
  bindLanguagePicker();
  const form = root.querySelector('#login');
  root.querySelector('#fill-demo').onclick = () => {
    form.username.value = credentials.user;
    form.password.value = credentials.password;
    form.querySelector('[type=submit]').focus();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    if (form.username.value.trim() !== credentials.user || form.password.value !== credentials.password) {
      root.querySelector('#login-error').textContent = t('ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಗುಪ್ತಪದ ಸರಿಯಾಗಿಲ್ಲ.');
      return;
    }
    sessionStorage.setItem(sessionKey, '1');
    if (!localStorage.getItem(storageKey)) save(records);
    show();
    focusTitle();
  };
}

const navigation = [
  ['overview', 'grid', 'ಕಾರ್ಯಫಲಕ'], ['queue', 'inbox', 'ಅರ್ಜಿಗಳ ಪಟ್ಟಿ'], ['closed', 'history', 'ಇತಿಹಾಸ'],
];
function frame(contents) {
  root.innerHTML = `<div class="shell"><aside class="sidebar">
    <div class="brand">${mark}<div><strong>${t('ನಾಡಕಾರ್ಯ')}</strong><span>${t('ಕಂದಾಯ ಸೇವಾ ಕಾರ್ಯಕ್ಷೇತ್ರ')}</span></div></div>
    <nav aria-label="${t('ಮುಖ್ಯ ಸಂಚರಣೆ')}">${navigation.map(([id, glyph, name]) =>
      `<button data-page="${id}" ${page === id ? 'aria-current="page"' : ''}>${icon(glyph, 19)} <span>${t(name)}</span></button>`).join('')}</nav>
    <div class="side-bottom"><div class="office"><span>${icon('pin', 18)}</span><div>${t('ತುಮಕೂರು ಜಿಲ್ಲೆ')}<small>${t('ಮಾದರಿ ಕಚೇರಿ')}</small></div></div>
      <button id="logout" class="logout">${icon('exit', 18)} <span>${t('ನಿರ್ಗಮಿಸಿ')}</span></button></div>
  </aside><div class="workspace">
    <header class="topbar">
      <div class="top-context">${icon('file', 19)} ${t('ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ')}</div>
      <div class="top-user"><span class="demo-badge">${t('ಮಾದರಿ')}</span><span class="avatar">${icon('user', 20)}</span><span class="user-name">${t('ಮಾದರಿ ಅಧಿಕಾರಿ')}</span>${languagePicker()}</div>
    </header>
    <main id="main" class="content">${contents}</main>
  </div></div>`;
  bindLanguagePicker();
  root.querySelectorAll('[data-page]').forEach((button) => {
    button.onclick = () => navigate(button.dataset.page, button.dataset.filter);
  });
  root.querySelector('#logout').onclick = () => {
    sessionStorage.removeItem(sessionKey);
    openRecord = null;
    page = 'overview';
    filter = 'all';
    query = '';
    login();
  };
}
function focusTitle() {
  const heading = root.querySelector('#main h1');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
function navigate(next, nextFilter = 'all') {
  page = next;
  openRecord = null;
  filter = nextFilter;
  query = '';
  show();
  window.scrollTo(0, 0);
  focusTitle();
}
function tell(message) {
  announcement.textContent = message;
  setTimeout(() => {
    if (announcement.textContent === message) announcement.textContent = '';
  }, 4500);
}

const metric = (glyph, tone, value, title, caption, target, targetFilter = 'all') =>
  `<button class="metric" data-page="${target}" data-filter="${targetFilter}">
    <span class="metric-icon ${tone}">${icon(glyph, 21)}</span>
    <span class="metric-value">${value}</span><span class="metric-label">${title}</span>
    <span class="metric-caption">${caption}</span></button>`;

const filters = { overdue: 'ಗಡುವು ಮೀರಿದೆ', soon: 'ಗಡುವು ಹತ್ತಿರ', all: 'ಬಾಕಿ ಎಲ್ಲವೂ', urgent: 'ತುರ್ತು', ...Object.fromEntries(stageIds.map((id) => [id, phases[id].short])) };
const closedFilters = { all: 'ಎಲ್ಲವೂ', ...outcomes };
function recordList() {
  const base = records.filter((record) => page === 'closed' ? !active(record) : active(record));
  const matching = rank(base).filter((record) => {
    const days = daysLeft(record);
    const matchesFilter = filter === 'all' || record.status === filter ||
      (filter === 'urgent' && days <= 2) || (filter === 'overdue' && days < 0) ||
      (filter === 'soon' && days >= 0 && days <= 2);
    const field = [record.id, ...[record.name, record.village, record.hobli].flatMap((value) => [value, romanized[value] ?? value])].join(' ').normalize('NFC').toLowerCase();
    return matchesFilter && field.includes(query.trim().normalize('NFC').toLowerCase());
  });
  const rows = (page === 'overview' && filter === 'all' && !query ? matching.slice(0, 5) : matching).map((record) =>
    `<tr>
      <td class="cell-person"><button class="record-link" data-record="${record.id}">${escape(displayName(record.name))}</button><span class="secondary code">${record.id}</span></td>
      <td>${escape(displayName(record.hobli))}<span class="secondary">${escape(displayName(record.village))}</span></td>
      <td>${chip(record.status)}</td>
      <td>${dateText(record.due)}${dueLabel(record)}</td>
      <td class="chev-cell"><button class="record-icon" data-record="${record.id}" aria-label="${escape(t('{name} ಅವರ ಅರ್ಜಿ ತೆರೆಯಿರಿ', { name: displayName(record.name) }))}">${icon('chev', 18)}</button></td>
    </tr>`).join('');
  root.querySelector('#records').innerHTML = rows ? `<table><thead><tr>
    <th scope="col">${t('ಅರ್ಜಿದಾರರು')}</th><th scope="col">${t('ಹೋಬಳಿ')}</th><th scope="col">${t('ಹಂತ / ಸ್ಥಿತಿ')}</th><th scope="col">${t('ಗಡುವು')}</th><th scope="col"><span class="sr">${t('ಅರ್ಜಿ ತೆರೆಯಿರಿ')}</span></th>
    </tr></thead><tbody>${rows}</tbody></table>` : `<div class="empty">${icon('inbox', 26)}<p>${t('ಹೊಂದುವ ಅರ್ಜಿಗಳು ಇಲ್ಲ.')}</p></div>`;
  root.querySelectorAll('[data-record]').forEach((button) => { button.onclick = () => detail(button.dataset.record); });
  root.querySelector('#result-count').textContent = `${t('{count} ಅರ್ಜಿಗಳು', { count: matching.length })}`;
}
function dashboard() {
  const pending = records.filter(active);
  const closed = records.length - pending.length;
  const overdue = pending.filter((record) => daysLeft(record) < 0).length;
  const soon = pending.filter((record) => daysLeft(record) >= 0 && daysLeft(record) <= 2).length;
  const visibleFilters = page === 'closed' ? closedFilters : filters;
  const welcome = page === 'overview';
  const heading = { overview: t('ಅರ್ಜಿ ಕಾರ್ಯಫಲಕ'), queue: t('ಬಾಕಿ ಅರ್ಜಿಗಳು'), closed: t('ಅರ್ಜಿಗಳ ಇತಿಹಾಸ') }[page];
  frame(`<section class="hero ${welcome ? '' : 'compact'}">
    <div class="hero-inner"><span class="eyebrow">${icon('pin', 16)} ${t('ತುಮಕೂರು ಜಿಲ್ಲೆ')}</span>
    <h1>${heading}</h1>
    <p>${page === 'closed' ? t('ನಿರ್ಧಾರವಾದ ಮತ್ತು ತಿದ್ದುಪಡಿಗೆ ಕಳುಹಿಸಿದ ಅರ್ಜಿಗಳು.') : t('ಗಡುವು ಹತ್ತಿರವಿರುವ ಅರ್ಜಿಗಳನ್ನು ಮೊದಲು ಪರಿಶೀಲಿಸಿ.')}</p></div>
    <div class="hero-date">${icon('clock', 17)} ${dateText(officeDay())}</div>
  </section>
  ${welcome ? `<section class="metrics" aria-label="${t('ಅರ್ಜಿಗಳ ಒಟ್ಟು ಸ್ಥಿತಿ')}">
    ${metric('inbox', 'blue', pending.length, t('ಬಾಕಿ ಅರ್ಜಿಗಳು'), t('ಎಲ್ಲ ಪರಿಶೀಲನಾ ಹಂತಗಳು'), 'queue')}
    ${metric('alert', 'red', overdue, t('ಗಡುವು ಮೀರಿದೆ'), t('ತಕ್ಷಣ ಗಮನಿಸಿ'), 'queue', 'overdue')}
    ${metric('clock', 'amber', soon, t('ಗಡುವು ಹತ್ತಿರ'), t('ಇಂದು ಅಥವಾ ಮುಂದಿನ 2 ದಿನಗಳಲ್ಲಿ'), 'queue', 'soon')}
    ${metric('history', 'green', closed, t('ಬಾಕಿಯಿಲ್ಲದ ಅರ್ಜಿಗಳು'), t('ನಿರ್ಧಾರವಾದ ಮತ್ತು ಹಿಂತಿರುಗಿಸಿದ ಅರ್ಜಿಗಳು'), 'closed')}
  </section>` : ''}
  <section class="panel queue-panel">
    <div class="panel-head"><div><h2>${welcome ? t('ಗಮನಿಸಬೇಕಾದ ಅರ್ಜಿಗಳು') : t('ಅರ್ಜಿಗಳ ಪಟ್ಟಿ')}</h2>
      <p>${page === 'closed' ? t('ಅರ್ಜಿಯನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ಅದರ ದಾಖಲೆಯನ್ನು ನೋಡಿ.') : t('ಗಡುವಿನ ಕ್ರಮದಲ್ಲಿ ಜೋಡಿಸಲಾಗಿದೆ')}</p></div>
      ${welcome ? `<button class="button subtle" data-page="queue">${t('ಎಲ್ಲಾ ಬಾಕಿ ಅರ್ಜಿಗಳು')}</button>` : ''}</div>
    <div class="queue-tools">
      <div class="filters" aria-label="${t('ಹಂತದ ಆಧಾರದ ಮೇಲೆ ಶೋಧಿಸಿ')}">${Object.entries(visibleFilters).filter(([id]) => !['overdue', 'soon'].includes(id) || filter === id).map(([id, title]) =>
        `<button data-list-filter="${id}" aria-pressed="${filter === id}">${t(title)}</button>`).join('')}</div>
      <label class="search">${icon('search', 17)}<span class="sr">${t('ಅರ್ಜಿ ಹುಡುಕಿ')}</span>
        <input type="search" placeholder="${t('ಹೆಸರು ಅಥವಾ ಅರ್ಜಿ ಸಂಖ್ಯೆ')}" value="${escape(query)}"></label>
    </div>
    <div id="records"></div>
    <div class="panel-foot"><span id="result-count" aria-live="polite"></span><span>${t('ಮಾದರಿ ಅರ್ಜಿಗಳು')}</span></div>
  </section>`);
  root.querySelector('.search input').oninput = (event) => {
    query = event.target.value;
    recordList();
  };
  root.querySelectorAll('[data-list-filter]').forEach((button) => {
    button.onclick = () => {
      filter = button.dataset.listFilter;
      root.querySelectorAll('[data-list-filter]').forEach((entry) => entry.setAttribute('aria-pressed', String(entry === button)));
      recordList();
    };
  });
  recordList();
}

const actionLabels = {
  approve: 'ಅನುಮೋದಿಸಿ', reject: 'ತಿರಸ್ಕರಿಸಿ', return: 'ತಿದ್ದುಪಡಿಗೆ ವಾಪಸ್ ಕಳುಹಿಸಿ', reopen: 'ಮರುಸಲ್ಲಿಕೆ ದಾಖಲಿಸಿ',
};
function historyView(record) {
  return `<section class="panel detail-panel"><h2>${icon('history')} ${t('ಅರ್ಜಿಯ ಚಟುವಟಿಕೆ')}</h2>
    <ol class="timeline">${[...record.history].reverse().map((event) =>
      `<li><div class="event-heading"><strong>${label(event.to)}</strong>
        <time datetime="${event.at}">${dateFormats[language].event.format(new Date(event.at))}</time></div>
        <span class="event-actor">${t(event.actor)}</span><p>${escape(event.note)}</p></li>`).join('')}</ol></section>`;
}
function detail(id) {
  const record = records.find((entry) => entry.id === id);
  if (!record) return;
  openRecord = id;
  const start = stageIds.indexOf(record.status);
  const reached = Math.max(...record.history.map((event) => stageIds.indexOf(event.to)));
  const working = active(record) || record.status === 'returned';
  const editableDocs = ['intake', 'returned'].includes(record.status);
  const phase = phases[record.status];
  const noteLabel = { intake: t('ದಾಖಲೆ ಪರಿಶೀಲನೆಯ ಟಿಪ್ಪಣಿ'), field: t('ಕ್ಷೇತ್ರ ವರದಿ'), review: t('ಪ್ರಕರಣ ಪರಿಶೀಲನೆಯ ಟಿಪ್ಪಣಿ'),
    decision: t('ನಿರ್ಧಾರದ ಕಾರಣ'), returned: t('ಮರುಸಲ್ಲಿಕೆಯ ಟಿಪ್ಪಣಿ') }[record.status];
  const hint = { intake: t('ಪುರಾವೆಯ ಮೂಲ ಮತ್ತು ಪರಿಶೀಲಿಸಿದ ವಿವರಗಳನ್ನು ಬರೆಯಿರಿ.'),
    field: t('ಭೇಟಿಯ ಮಾಹಿತಿ, ಪರಿಶೀಲಿಸಿದ ಪುರಾವೆ ಮತ್ತು ಮೊತ್ತವನ್ನು ದಾಖಲಿಸಿ.'),
    review: t('ವರದಿ ಹಾಗೂ ಪುರಾವೆಯಲ್ಲಿ ಕಂಡ ಹೊಂದಾಣಿಕೆ ಅಥವಾ ವ್ಯತ್ಯಾಸಗಳನ್ನು ಬರೆಯಿರಿ.'),
    decision: t('ನಿರ್ಧಾರಕ್ಕೆ ಆಧಾರವಾದ ದಾಖಲೆ ಮತ್ತು ಕಾರಣವನ್ನು ಬರೆಯಿರಿ.'),
    returned: t('ಅರ್ಜಿದಾರರು ಸರಿಪಡಿಸಿದ ವಿವರಗಳನ್ನು ದಾಖಲಿಸಿ.') }[record.status];

  frame(`<button class="back" id="back">${icon('chev', 17)} ${t('ಅರ್ಜಿಗಳ ಪಟ್ಟಿಗೆ')}</button>
  <section class="record-head panel">
    <div class="record-title"><span class="metric-icon blue">${icon('file', 25)}</span><div><span class="case-id">${record.id}</span>
      <h1>${escape(displayName(record.name))}</h1><p>${escape(displayName(record.village))}, ${escape(t('{hobli} ಹೋಬಳಿ', { hobli: displayName(record.hobli) }))}</p></div></div>
    <div class="record-deadline">${chip(record.status)}<span>${t('ಗಡುವು')} · ${dateText(record.due)}</span>${dueLabel(record)}</div>
    <ol class="stepper" aria-label="${t('ಅರ್ಜಿಯ ಹಂತಗಳು')}">${stageIds.map((stage, i) => {
      const current = i === start;
      const done = i < (start >= 0 ? start : reached) || (i === reached && ['approved', 'rejected'].includes(record.status));
      return `<li class="${current ? 'current' : done ? 'done' : ''}" ${current ? 'aria-current="step"' : ''}>
        <span>${done ? icon('check', 15) : i + 1}</span>${label(stage)}</li>`;
    }).join('')}</ol>
  </section>
  <div class="detail-grid"><div class="detail-main">
    <section class="panel detail-panel"><h2>${icon('file')} ${t('ಅರ್ಜಿಯ ವಿವರಗಳು')}</h2>
      <dl class="facts"><div><dt>${t('ನಮೂದಿಸಿದ ವಾರ್ಷಿಕ ಆದಾಯ')}</dt><dd>${currency.format(record.amount)}</dd></div>
      <div><dt>${t('ಸ್ವೀಕರಿಸಿದ ದಿನ')}</dt><dd>${dateText(record.received)}</dd></div></dl>
      <fieldset class="docs"><legend>${t('ದಾಖಲೆಗಳ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ')}</legend>${Object.entries(docNames).map(([key, name]) =>
        `<label><input type="checkbox" value="${key}" ${record.docs.includes(key) ? 'checked' : ''} ${editableDocs ? '' : 'disabled'}>
          <span>${t(name)}</span>${editableDocs ? '' : `<small>${record.docs.includes(key) ? t('ದೃಢಪಡಿಸಲಾಗಿದೆ') : t('ಬಾಕಿ')}</small>`}</label>`).join('')}</fieldset>
    </section>
    ${working ? `<section class="panel detail-panel action-panel"><h2>${icon('check')} ${t(phase?.label ?? 'ಮರುಸಲ್ಲಿಕೆ')}</h2>
      <p class="role-line">${t(phase?.role ?? phases.intake.role)}</p>
      <label for="note">${noteLabel}</label><textarea id="note" maxlength="1200" rows="4" aria-describedby="note-help">${escape(localStorage.getItem(draftKey(record)) ?? '')}</textarea>
      <p id="note-help" class="note-help">${hint}</p>
      <p id="action-error" class="error" role="alert"></p>
      <div class="actions">
        ${phase?.action ? `<button class="button primary" data-action="advance">${t(phase.action)}</button>` : ''}
        ${record.status === 'decision' ? `<button class="button primary" data-action="approve">${t(actionLabels.approve)}</button>
          <button class="button danger" data-action="reject">${t(actionLabels.reject)}</button>` : ''}
        ${active(record) ? `<button class="button subtle" data-action="return">${t(actionLabels.return)}</button>`
          : `<button class="button primary" data-action="reopen">${t(actionLabels.reopen)}</button>`}
      </div></section>` : ''}
    </div><div class="detail-aside">
      ${working ? `<section class="panel detail-panel ai-panel"><div class="ai-title"><span>${icon('star', 20)}</span><h2>${t('AI ಸಹಾಯಕ')}</h2></div>
      <p class="ai-help">${t('ಸಲಹೆಯನ್ನು ಮೂಲ ಪುರಾವೆಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ. ಕ್ರಮವನ್ನು ಅಧಿಕಾರಿಯೇ ಆಯ್ಕೆ ಮಾಡುತ್ತಾರೆ.')}</p>
      <button class="button ai-button" id="assist">${icon('star', 15)} ${record.status === 'field' ? t('ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿ ವಿಶ್ಲೇಷಿಸಿ') : t('ಪರಿಶೀಲನಾ ಸಾರಾಂಶ ಪಡೆಯಿರಿ')}</button>
      <div id="suggestions" aria-live="polite"></div></section>` : ''}
      ${historyView(record)}
    </div></div>
    <dialog id="confirm"><form method="dialog"><h2 id="confirm-title"></h2><p>${t('ಈ ಕಾರಣ ಅರ್ಜಿಯ ಇತಿಹಾಸದಲ್ಲಿ ದಾಖಲಾಗುತ್ತದೆ.')}</p><p class="confirm-note"></p>
      <div class="actions"><button value="cancel" class="button subtle" autofocus>${t('ರದ್ದುಮಾಡಿ')}</button>
      <button value="confirm" class="button primary" id="confirm-ok">${t('ದೃಢಪಡಿಸಿ')}</button></div></form></dialog>`);
  root.querySelector('#back').onclick = () => {
    openRecord = null;
    show();
    window.scrollTo(0, 0);
    focusTitle();
  };
  window.scrollTo(0, 0);
  focusTitle();
  if (!working) return;

  const note = root.querySelector('#note');
  const error = root.querySelector('#action-error');
  const docs = () => Array.from(root.querySelectorAll('.docs input:checked'), (item) => item.value);
  note.oninput = () => localStorage.setItem(draftKey(record), note.value);
  const suggestions = root.querySelector('#suggestions');
  const clearAdvice = () => { suggestions.replaceChildren(); };
  note.addEventListener('input', clearAdvice);
  root.querySelectorAll('.docs input').forEach((input) => input.onchange = clearAdvice);
  root.querySelector('#assist').onclick = () => {
    const result = assist({ ...record, docs: docs() }, note.value, docNames, language);
    suggestions.innerHTML = `<ul>${result.items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>
      ${result.suggestion ? `<button class="button subtle" id="use-draft">${t('ಕರಡನ್ನು ಟಿಪ್ಪಣಿಗೆ ಸೇರಿಸಿ')}</button>` : ''}`;
    const use = root.querySelector('#use-draft');
    if (!use) return;
    use.onclick = () => {
      const next = [note.value.trim(), result.suggestion].filter(Boolean).join('\n');
      if (next.length > note.maxLength) {
        error.textContent = t('ಕರಡು ಸೇರಿಸಲು ಟಿಪ್ಪಣಿಯನ್ನು ಸಂಕ್ಷಿಪ್ತಗೊಳಿಸಿ.');
        return;
      }
      note.value = next;
      note.dispatchEvent(new Event('input'));
      note.focus();
    };
  };

  function commit(action) {
    const apply = () => {
      const latest = readRecords();
      const current = latest.find((entry) => entry.id === record.id);
      if (JSON.stringify(current.history) !== JSON.stringify(record.history)) {
        records = latest;
        detail(record.id);
        tell(t('ಇನ್ನೊಂದು ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಬದಲಾಗಿದೆ. ಹೊಸ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.'));
        return;
      }
      const updated = change(current, { action, docs: docs(), note: note.value });
      save(latest.map((entry) => entry.id === record.id ? updated : entry));
      localStorage.removeItem(draftKey(record));
      detail(updated.id);
      tell(t('ಕ್ರಮವನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ.'));
    };
    return navigator.locks ? navigator.locks.request(storageKey, apply) : Promise.resolve().then(apply);
  }

  root.querySelectorAll('[data-action]').forEach((button) => {
    button.onclick = async () => {
      const action = button.dataset.action;
      error.textContent = '';
      try {
        const preview = change(record, { action, note: note.value, docs: docs() });
        if (['approve', 'reject', 'return'].includes(action)) {
          const dialog = root.querySelector('#confirm');
          dialog.setAttribute('aria-labelledby', 'confirm-title');
          root.querySelector('#confirm-title').textContent = t(actionLabels[action]);
          root.querySelector('.confirm-note').textContent = preview.history.at(-1).note;
          const accepted = await new Promise((resolve) => {
            dialog.returnValue = '';
            dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
            dialog.showModal();
          });
          if (!accepted) return;
        }
        await commit(action);
      } catch (failure) {
        error.textContent = t(failure.message);
      }
    };
  });
}

function show() {
  document.documentElement.lang = language;
  document.title = t('ನಾಡಕಾರ್ಯ') + ' · ' + t('ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ');
  if (!sessionStorage.getItem(sessionKey)) login();
  else if (openRecord) detail(openRecord);
  else dashboard();
}
show();
