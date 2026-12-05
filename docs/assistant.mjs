import { translate } from './i18n.mjs';

// A small, auditable training set of synthetic field-note clauses.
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
const englishExamples = {
  income: ['Annual household income was recorded in the salary statement',
    'Compared wage income with the bank statement', 'Verified the pension amount in the passbook',
    'The income reported in the application differs from income proof',
    'The applicant submitted an agricultural income estimate', 'Monthly salary verified against a payslip'],
  address: ['The address matches the application', 'Confirmed the family address',
    'Verified the address listed on the ration card', 'The village name differs between records',
    'Confirmed the residential address', 'The house number is missing from the form'],
  visit: ['Visited the applicant at home', 'The applicant was unavailable at the time of the visit',
    'Met the family during a site visit', 'Contacted the applicant by phone',
    'Scheduled a follow-up visit', 'Interviewed the resident in person'],
};
const categories = { income: 'ಆದಾಯ', address: 'ವಿಳಾಸ', visit: 'ಭೇಟಿ' };

function features(text) {
  const words = text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\u200c\u200d]+/gu) ?? [];
  return new Set(words.filter((word) => word.length >= 3).flatMap((word) => {
    const letters = Array.from('^' + word);
    return letters.slice(0, -2).map((_, i) => letters.slice(i, i + 3).join(''));
  }));
}

function train(samples) {
  const vocabulary = new Set(Object.values(samples).flat().flatMap((line) => [...features(line)]));
  const model = Object.entries(samples).map(([label, corpus]) => {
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
  return { vocabulary, model };
}
const kannadaModel = train(examples);
const englishModel = train(englishExamples);

export function classify(text) {
  const { vocabulary, model } = /[\u0C80-\u0CFF]/u.test(text) ? kannadaModel : englishModel;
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

export function assist(record, draft, docNames, language = 'kn') {
  const t = (message, values) => translate(language, message, values);
  const missing = Object.entries(docNames).filter(([key]) => !record.docs.includes(key)).map(([, label]) => t(label));
  const lastResubmission = record.history.findLastIndex((event) => event.from === 'returned');
  const currentHistory = record.history.slice(lastResubmission + 1);
  const field = currentHistory.findLast((event) => event.from === 'field' && event.to === 'review')?.note ?? '';
  const review = currentHistory.findLast((event) => event.from === 'review' && event.to === 'decision')?.note ?? '';
  const source = record.status === 'field' ? draft : field;
  const groups = source.split(/[.!?।\n]+/u).map((line) => line.trim()).filter(Boolean).map((line) => ({
    line, category: t(categories[classify(line)] ?? 'ಇತರೆ ವಿವರ'),
  }));
  const mismatches = [...new Set(amountsIn(source))].filter((value) => value !== record.amount);
  const items = [];
  let suggestion = '';
  if (['intake', 'returned'].includes(record.status)) {
    const list = missing.join(', ');
    items.push(missing.length
      ? t('ದೃಢಪಡಿಸಲು ಬಾಕಿ ಇರುವ ವಿವರಗಳು — {items}', { items: list })
      : t('ಈ ಪಟ್ಟಿಯ ಎಲ್ಲ ವಿವರಗಳಿಗೂ ಗುರುತು ಹಾಕಲಾಗಿದೆ. ಮೂಲ ದಾಖಲೆಗಳೊಂದಿಗೆ ಹೋಲಿಸಿ.'));
    items.push(t('ಅರ್ಜಿದಾರರು ನಮೂದಿಸಿದ ವಾರ್ಷಿಕ ಆದಾಯ {amount}. ಪುರಾವೆಯ ಅವಧಿ ಮತ್ತು ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ.', { amount: money(record.amount) }));
    if (missing.length) suggestion = t('{items} ಸೇರಿಸಿ ಅಥವಾ ಸ್ಪಷ್ಟಪಡಿಸಿ ಮರುಸಲ್ಲಿಸಿ.', { items: list });
  }
  if (record.status === 'field' && !draft.trim()) {
    items.push(t('ಭೇಟಿ, ವಿಳಾಸ ಮತ್ತು ಆದಾಯ ಪುರಾವೆಯ ಬಗ್ಗೆ ಕಿರು ಟಿಪ್ಪಣಿ ಬರೆಯಿರಿ. ಮೊತ್ತದ ಮೊದಲು ₹ ಬಳಸಿ.'));
  }
  if (mismatches.length) {
    items.push(t('ಮೊತ್ತ ಹೋಲಿಸಿ — ಅರ್ಜಿಯಲ್ಲಿ {declared}, ಟಿಪ್ಪಣಿಯಲ್ಲಿ {reported}. ಅವಧಿ ಮತ್ತು ಮೂಲವನ್ನು ಪರಿಶೀಲಿಸಿ.', {
      declared: money(record.amount), reported: mismatches.map(money).join(', '),
    }));
  }
  for (const group of groups.slice(0, 6)) items.push(group.category + ' — “' + group.line + '”');
  if (['review', 'decision'].includes(record.status) && !field) items.push(t('ಈ ಸಲ್ಲಿಕೆಯ ಕ್ಷೇತ್ರ ವರದಿ ಲಭ್ಯವಿಲ್ಲ.'));
  if (record.status === 'review' && mismatches.length) {
    suggestion = t('ಅರ್ಜಿ ಮತ್ತು ಕ್ಷೇತ್ರ ವರದಿಯ ಆದಾಯ ಮೊತ್ತದಲ್ಲಿ ವ್ಯತ್ಯಾಸವಿದೆ. ಮೂಲ ಪುರಾವೆಯೊಂದಿಗೆ ಹೋಲಿಸಬೇಕು.');
  }
  if (record.status === 'decision' && review) items.push(t('ಪ್ರಕರಣ ನಿರ್ವಾಹಕರ ಟಿಪ್ಪಣಿ — “{note}”', { note: review }));
  return { items, suggestion };
}
