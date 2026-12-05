// A small, auditable training set of synthetic Kannada field-note clauses.
const examples = {
  income: ['ವೇತನ ಪತ್ರದಲ್ಲಿ ವಾರ್ಷಿಕ ಆದಾಯ ದಾಖಲಾಗಿದೆ', 'ಕುಟುಂಬದ ಆದಾಯವನ್ನು ಬ್ಯಾಂಕ್ ದಾಖಲೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದೆ',
    'ಕೂಲಿಯ ಆದಾಯದ ಪುರಾವೆ ಸಲ್ಲಿಸಿದ್ದಾರೆ', 'ಪಿಂಚಣಿ ಮೊತ್ತವನ್ನು ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    'ಆದಾಯದ ದಾಖಲೆಯಲ್ಲಿ ಮೊತ್ತ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ', 'ಕೃಷಿ ಆದಾಯದ ಅಂದಾಜು ನೀಡಲಾಗಿದೆ'],
  address: ['ಅರ್ಜಿಯ ವಿಳಾಸ ಹೊಂದಿಕೆಯಾಗುತ್ತದೆ', 'ಕುಟುಂಬದ ವಿಳಾಸ ದೃಢವಾಗಿದೆ',
    'ಪಡಿತರ ಚೀಟಿಯಲ್ಲಿರುವ ವಿಳಾಸ ಪರಿಶೀಲಿಸಲಾಗಿದೆ', 'ಗ್ರಾಮದ ಹೆಸರು ದಾಖಲೆಗಳಲ್ಲಿ ಬೇರೆ ಇದೆ',
    'ವಾಸಸ್ಥಳದ ವಿಳಾಸವನ್ನು ಖಚಿತಪಡಿಸಿದೆ', 'ಮನೆ ಸಂಖ್ಯೆ ಅರ್ಜಿಯಲ್ಲಿ ಕಾಣುತ್ತಿಲ್ಲ'],
  visit: ['ಮನೆಗೆ ಭೇಟಿ ನೀಡಲಾಯಿತು', 'ಭೇಟಿಯ ಸಮಯದಲ್ಲಿ ಅರ್ಜಿದಾರರು ಲಭ್ಯವಿರಲಿಲ್ಲ',
    'ಸ್ಥಳಕ್ಕೆ ಭೇಟಿ ನೀಡಿ ಕುಟುಂಬದವರನ್ನು ಮಾತನಾಡಿಸಿದೆ', 'ದೂರವಾಣಿ ಮೂಲಕ ಸಂಪರ್ಕಿಸಿದೆ',
    'ಮರುಭೇಟಿ ನಿಗದಿಪಡಿಸಲಾಗಿದೆ', 'ಅರ್ಜಿದಾರರನ್ನು ಸ್ಥಳದಲ್ಲಿ ಭೇಟಿ ಮಾಡಿದೆ'],
};
const categories = { income: 'ಆದಾಯ', address: 'ವಿಳಾಸ', visit: 'ಭೇಟಿ' };

function features(text) {
  const words = text.normalize('NFC').match(/[\p{L}\p{M}\u200c\u200d]+/gu) ?? [];
  return new Set(words.filter((word) => word.length >= 3).flatMap((word) => {
    const letters = Array.from('^' + word);
    return letters.slice(0, -2).map((_, i) => letters.slice(i, i + 3).join(''));
  }));
}

const vocabulary = new Set(Object.values(examples).flat().flatMap((line) => [...features(line)]));
const model = Object.entries(examples).map(([label, corpus]) => {
  const counts = new Map();
  let total = 0;
  for (const line of corpus) {
    for (const feature of features(line)) {
      counts.set(feature, (counts.get(feature) ?? 0) + 1);
      total += 1;
    }
  }
  return { label, counts, denominator: total + vocabulary.size };
});

export function classify(text) {
  const known = [...features(text)].filter((feature) => vocabulary.has(feature));
  if (known.length < 4) return null;
  const ranked = model.map(({ label, counts, denominator }) => ({
    label,
    score: known.reduce((sum, feature) => sum + Math.log(((counts.get(feature) ?? 0) + 1) / denominator), 0),
  })).sort((a, b) => b.score - a.score);
  return ranked[0].score - ranked[1].score >= 0.9 ? ranked[0].label : null;
}

const money = (value) => '₹' + new Intl.NumberFormat('en-IN').format(value);
const amountsIn = (text) => [...text.matchAll(/₹\s*([0-9೦-೯][0-9೦-೯,]*)/gu)].map((match) =>
  Number(match[1].replaceAll(',', '').replace(/[೦-೯]/gu, (digit) => digit.charCodeAt(0) - 0x0CE6)));

export function assist(record, draft, docNames) {
  const missing = Object.entries(docNames).filter(([key]) => !record.docs.includes(key)).map(([, label]) => label);
  const lastResubmission = record.history.findLastIndex((event) => event.from === 'returned');
  const currentHistory = record.history.slice(lastResubmission + 1);
  const field = currentHistory.findLast((event) => event.from === 'field' && event.to === 'review')?.note ?? '';
  const review = currentHistory.findLast((event) => event.from === 'review' && event.to === 'decision')?.note ?? '';
  const source = record.status === 'field' ? draft : field;
  const groups = source.split(/[.!?।\n]+/u).map((line) => line.trim()).filter(Boolean).map((line) => ({
    line, category: categories[classify(line)] ?? 'ಇತರೆ ವಿವರ',
  }));
  const mismatches = [...new Set(amountsIn(source))].filter((value) => value !== record.amount);
  const items = [];
  let suggestion = '';
  if (['intake', 'returned'].includes(record.status)) {
    items.push(missing.length ? 'ದೃಢಪಡಿಸಲು ಬಾಕಿ ಇರುವ ವಿವರಗಳು — ' + missing.join(', ') : 'ಈ ಪಟ್ಟಿಯ ಎಲ್ಲ ವಿವರಗಳಿಗೂ ಗುರುತು ಹಾಕಲಾಗಿದೆ. ಮೂಲ ದಾಖಲೆಗಳೊಂದಿಗೆ ಹೋಲಿಸಿ.');
    items.push('ಅರ್ಜಿದಾರರು ನಮೂದಿಸಿದ ವಾರ್ಷಿಕ ಆದಾಯ ' + money(record.amount) + '. ಪುರಾವೆಯ ಅವಧಿ ಮತ್ತು ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ.');
    suggestion = missing.length ? missing.join(', ') + ' ಸೇರಿಸಿ ಅಥವಾ ಸ್ಪಷ್ಟಪಡಿಸಿ ಮರುಸಲ್ಲಿಸಿ.' : '';
  }
  if (record.status === 'field' && !draft.trim()) {
    items.push('ಭೇಟಿ, ವಿಳಾಸ ಮತ್ತು ಆದಾಯ ಪುರಾವೆಯ ಬಗ್ಗೆ ಕಿರು ಟಿಪ್ಪಣಿ ಬರೆಯಿರಿ. ಮೊತ್ತದ ಮೊದಲು ₹ ಬಳಸಿ.');
  }
  if (mismatches.length) {
    items.push('ಮೊತ್ತ ಹೋಲಿಸಿ — ಅರ್ಜಿಯಲ್ಲಿ ' + money(record.amount) + ', ಟಿಪ್ಪಣಿಯಲ್ಲಿ ' + mismatches.map(money).join(', ') + '. ಅವಧಿ ಮತ್ತು ಮೂಲವನ್ನು ಪರಿಶೀಲಿಸಿ.');
  }
  for (const group of groups.slice(0, 6)) items.push(group.category + ' — “' + group.line + '”');
  if (['review', 'decision'].includes(record.status) && !field) items.push('ಈ ಸಲ್ಲಿಕೆಯ ಕ್ಷೇತ್ರ ವರದಿ ಲಭ್ಯವಿಲ್ಲ.');
  if (record.status === 'review' && mismatches.length) suggestion = 'ಅರ್ಜಿ ಮತ್ತು ಕ್ಷೇತ್ರ ವರದಿಯ ಆದಾಯ ಮೊತ್ತದಲ್ಲಿ ವ್ಯತ್ಯಾಸವಿದೆ. ಮೂಲ ಪುರಾವೆಯೊಂದಿಗೆ ಹೋಲಿಸಬೇಕು.';
  if (record.status === 'decision' && review) items.push('ಪ್ರಕರಣ ನಿರ್ವಾಹಕರ ಟಿಪ್ಪಣಿ — “' + review + '”');
  return { items, suggestion };
}
