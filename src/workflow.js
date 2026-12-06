export const phases = {
  intake: { label: 'ದಾಖಲೆ ಪರಿಶೀಲನೆ', role: 'ನಾಡಕಚೇರಿ ನಿರ್ವಾಹಕ', short: 'ದಾಖಲೆ', action: 'ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಿ' },
  field: { label: 'ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ', role: 'ಗ್ರಾಮ ಆಡಳಿತ ಅಧಿಕಾರಿ / ಕಂದಾಯ ನಿರೀಕ್ಷಕ', short: 'ಕ್ಷೇತ್ರ', action: 'ಕ್ಷೇತ್ರ ವರದಿ ಸಲ್ಲಿಸಿ' },
  review: { label: 'ಪ್ರಕರಣ ಪರಿಶೀಲನೆ', role: 'ಪ್ರಕರಣ ನಿರ್ವಾಹಕ', short: 'ಪ್ರಕರಣ', action: 'ನಿರ್ಧಾರಕ್ಕೆ ಕಳುಹಿಸಿ' },
  decision: { label: 'ಅಂತಿಮ ನಿರ್ಧಾರ', role: 'ಉಪ ತಹಶೀಲ್ದಾರ್', short: 'ನಿರ್ಧಾರ' },
};
export const stageIds = Object.keys(phases);
export const outcomes = { approved: 'ಅನುಮೋದಿಸಲಾಗಿದೆ', rejected: 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ', returned: 'ತಿದ್ದುಪಡಿಗೆ ವಾಪಸ್' };
export const docNames = { income: 'ಆದಾಯದ ಪುರಾವೆ', age: 'ವಯಸ್ಸಿನ ಪುರಾವೆ', address: 'ವಿಳಾಸದ ವಿವರ' };
export const active = (record) => stageIds.includes(record.status);

const dayLength = 86400000;
export function officeDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric',
  }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type).value;
  return [part('year'), part('month'), part('day')].join('-');
}
const offsetDate = (date, days) => new Date(Date.parse(officeDay(date)) + days * dayLength).toISOString().slice(0, 10);
export const daysLeft = (record, date = new Date()) => (Date.parse(record.due) - Date.parse(officeDay(date))) / dayLength;
export const rank = (records) => [...records].sort((a, b) =>
  Number(!active(a)) - Number(!active(b)) || a.due.localeCompare(b.due) || a.id.localeCompare(b.id));

export function change(record, { action, note, docs = record.docs }, now = new Date()) {
  const from = record.status;
  const decision = ['approve', 'reject'].includes(action);
  const allowed = {
    intake: ['advance', 'return'], field: ['advance', 'return'], review: ['advance', 'return'],
    decision: ['approve', 'reject', 'return'], returned: ['reopen'],
  };
  if (!allowed[from]?.includes(action)) throw new Error('ಈ ಹಂತದಲ್ಲಿ ಈ ಕ್ರಮ ಲಭ್ಯವಿಲ್ಲ.');
  const reason = typeof note === 'string' ? note.trim() : '';
  if (reason.length < 5 || reason.length > 1200) throw new Error('5 ರಿಂದ 1200 ಅಕ್ಷರಗಳ ಟಿಪ್ಪಣಿ ಅಥವಾ ಕಾರಣವನ್ನು ನಮೂದಿಸಿ.');
  if (['intake', 'returned'].includes(from)) {
    if (!Array.isArray(docs) || docs.some((id) => !Object.hasOwn(docNames, id))) throw new Error('ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.');
  } else {
    docs = record.docs;
  }
  if (action === 'advance' && from === 'intake' && Object.keys(docNames).some((id) => !docs.includes(id))) {
    throw new Error('ಪಟ್ಟಿಯಲ್ಲಿರುವ ಎಲ್ಲ ವಿವರಗಳನ್ನು ದೃಢಪಡಿಸಿ ಅಥವಾ ತಿದ್ದುಪಡಿಗೆ ಹಿಂದಿರುಗಿಸಿ.');
  }

  const to = action === 'advance' ? stageIds[stageIds.indexOf(from) + 1]
    : action === 'reopen' ? 'intake'
      : decision ? ({ approve: 'approved', reject: 'rejected' })[action] : 'returned';
  const event = { from, to, note: reason, at: now.toISOString(), actor: phases[from === 'returned' ? 'intake' : from].role };
  return { ...record, docs: [...new Set(docs)], status: to, history: [...record.history, event] };
}

const samples = [
  ['0482', 'ಲಕ್ಷ್ಮಮ್ಮ ಎಚ್. ಎಂ.', 'ಹೆಬ್ಬೂರು', 'ಹೆಬ್ಬೂರು', 84000, 'field', -2],
  ['0477', 'ಮಂಜುನಾಥ್ ಕೆ. ಆರ್.', 'ಗೂಳೂರು', 'ಗೂಳೂರು', 96000, 'review', 0],
  ['0491', 'ರತ್ನಮ್ಮ ಎನ್.', 'ಊರ್ಡಿಗೆರೆ', 'ಊರ್ಡಿಗೆರೆ', 72000, 'intake', 1, ['age', 'address']],
  ['0474', 'ಶಿವಕುಮಾರ್ ಬಿ. ಎಸ್.', 'ಕೊರಟಗೆರೆ', 'ಕಸಬಾ', 108000, 'decision', 2],
  ['0503', 'ನಾಗರತ್ನ ಎಂ.', 'ಬೆಳ್ಳಾವಿ', 'ಬೆಳ್ಳಾವಿ', 66000, 'intake', 4],
  ['0506', 'ಸುರೇಶ್ ಪಿ.', 'ಹಿರೇಹಳ್ಳಿ', 'ಊರ್ಡಿಗೆರೆ', 120000, 'field', 6],
  ['0510', 'ಗೀತಾ ಆರ್.', 'ಕುಣಿಗಲ್', 'ಕಸಬಾ', 90000, 'intake', 8],
  ['0461', 'ಅನಿತಾ ಜಿ.', 'ಹೆಬ್ಬೂರು', 'ಹೆಬ್ಬೂರು', 79000, 'returned', 3, ['age', 'address']],
  ['0449', 'ರಾಜು ಎಂ.', 'ಗೂಳೂರು', 'ಗೂಳೂರು', 112000, 'approved', -4],
  ['0442', 'ಉಮಾ ಕೆ.', 'ಬೆಳ್ಳಾವಿ', 'ಬೆಳ್ಳಾವಿ', 104000, 'rejected', -5],
];
const fieldNotes = [
  'ಮನೆಗೆ ಭೇಟಿ ನೀಡಲಾಯಿತು. ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ ₹96,000 ಎಂದು ವೇತನ ಪತ್ರದಲ್ಲಿ ದಾಖಲಾಗಿದೆ. ವಿಳಾಸ ಹೊಂದಿಕೆಯಾಗುತ್ತದೆ.',
  'ಕುಟುಂಬದ ವಿಳಾಸ ದೃಢವಾಗಿದೆ. ಅರ್ಜಿಯಲ್ಲಿ ₹1,08,000 ಇದೆ. ಆದಾಯದ ದಾಖಲೆಯಲ್ಲಿ ₹1,20,000 ಇದೆ. ವ್ಯತ್ಯಾಸವನ್ನು ಪರಿಶೀಲಿಸಿ.',
];
export function seed(now = new Date()) {
  return samples.map(([serial, name, village, hobli, amount, status, dueDays, docs = Object.keys(docNames)], index) => {
    const received = offsetDate(now, dueDays - 14);
    const history = [{ from: null, to: 'intake', actor: phases.intake.role, note: 'ಅರ್ಜಿಯನ್ನು ಸ್ವೀಕರಿಸಲಾಗಿದೆ.', at: received + 'T05:00:00Z' }];
    const notes = ['ಸಲ್ಲಿಸಿದ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಕ್ಷೇತ್ರ ಸಿಬ್ಬಂದಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.',
      fieldNotes[index % 2], 'ಕ್ಷೇತ್ರ ವರದಿ ಮತ್ತು ಆದಾಯ ಪುರಾವೆಯನ್ನು ಅಂತಿಮ ಪರಿಶೀಲನೆಗೆ ಸಲ್ಲಿಸಲಾಗಿದೆ.'];
    const path = ['approved', 'rejected'].includes(status) ? stageIds.slice(1)
      : stageIds.slice(1, Math.max(0, stageIds.indexOf(status)) + 1);
    const event = (from, to, note, day) => ({
      from, to, note, actor: phases[from].role, at: offsetDate(now, dueDays - 14 + day) + 'T06:00:00Z',
    });
    path.forEach((to, i) => history.push(event(stageIds[i], to, notes[i], i + 1)));
    if (!stageIds.includes(status)) {
      const from = status === 'returned' ? 'intake' : 'decision';
      const note = { returned: 'ಆದಾಯದ ಪುರಾವೆ ಸೇರಿಸಿ ಅರ್ಜಿಯನ್ನು ಮರುಸಲ್ಲಿಸಿ.',
        approved: 'ಪುರಾವೆ ಮತ್ತು ಕ್ಷೇತ್ರ ವರದಿಯಲ್ಲಿ ಆದಾಯದ ವಿವರ ಹೊಂದಿಕೆಯಾಗಿದೆ.',
        rejected: 'ಪರಿಶೀಲಿಸಿದ ಆದಾಯದ ಪುರಾವೆ ಅರ್ಜಿಯಲ್ಲಿ ನೀಡಿದ ವಿವರಕ್ಕೆ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ.' }[status];
      history.push(event(from, status, note, 5));
    }
    return { id: 'INC-' + serial, name, village, hobli, amount, status, received,
      due: offsetDate(now, dueDays), docs, history };
  });
}
