import { test } from 'node:test';
import assert from 'node:assert/strict';
import { change, daysLeft, docNames, officeDay, rank, seed } from '../docs/workflow.mjs';
import { assist, classify } from '../docs/assistant.mjs';

const now = new Date('2026-12-05T02:30:00Z');
const find = (status) => seed(now).find((record) => record.status === status);
const note = 'ಅಧಿಕಾರಿಯ ಪರಿಶೀಲನೆಯ ಟಿಪ್ಪಣಿ.';

test('four-stage handoff ends with an officer decision and appended history', () => {
  let record = seed(now).find((item) => item.id === 'INC-0503');
  for (const status of ['field', 'review', 'decision', 'approved']) {
    const before = record;
    record = change(record, { action: status === 'approved' ? 'approve' : 'advance', note }, now);
    assert.equal(record.status, status);
    assert.equal(record.history.at(-1).from, before.status);
    assert.equal(record.history.at(-1).to, status);
    assert.equal(record.history.at(-1).at, now.toISOString());
    assert.deepEqual(record.history.slice(0, -1), before.history);
  }
  assert.throws(() => change(record, { action: 'reject', note }, now));
});

test('missing evidence blocks intake advancement but can be returned and reopened', () => {
  const record = find('intake');
  assert.throws(() => change(record, { action: 'advance', note }, now));
  assert.throws(() => change(record, { action: 'approve', note }, now));
  const returned = change(record, { action: 'return', note }, now);
  const reopened = change(returned, { action: 'reopen', note, docs: Object.keys(docNames) }, now);
  assert.equal(reopened.status, 'intake');
  assert.equal(reopened.due, record.due);
  assert.equal(reopened.history.length, record.history.length + 2);
  assert.equal(change(reopened, { action: 'advance', note }, now).status, 'field');
});

test('rejection requires a reason at the signing stage', () => {
  const record = find('decision');
  assert.throws(() => change(record, { action: 'reject', note: '   ' }, now));
  assert.equal(change(record, { action: 'reject', note }, now).status, 'rejected');
});

test('uses the India office date and orders overdue active cases first', () => {
  assert.equal(officeDay(new Date('2026-12-04T20:00:00Z')), '2026-12-05');
  const first = rank(seed(now))[0];
  assert.equal(first.id, 'INC-0482');
  assert.equal(daysLeft(first, now), -2);
});

test('assistant classifies Kannada clauses, abstains, and flags a literal amount difference', () => {
  assert.equal(classify('ಕುಟುಂಬದ ಆದಾಯವನ್ನು ವೇತನ ಪತ್ರದೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿದೆ'), 'income');
  assert.equal(classify('12345'), null);
  const record = find('field');
  const result = assist(record, 'ಕುಟುಂಬದ ಆದಾಯ ₹೯೬,೦೦೦. ಮನೆಗೆ ಭೇಟಿ ನೀಡಿದೆ.', docNames);
  assert.ok(result.items.some((item) => item.includes('₹96,000') && item.includes('₹84,000')));
  assert.equal(record.status, 'field');
});

test('assistant does not use field notes from a previous submission cycle', () => {
  let record = find('decision');
  for (const action of ['return', 'reopen', 'advance', 'advance']) {
    record = change(record, { action, note }, now);
  }
  const result = assist(record, '', docNames);
  assert.ok(!result.items.some((item) => item.includes('₹1,20,000')));
  assert.ok(result.items.some((item) => item.includes(note.slice(0, -1))));
});

test('assistant distinguishes the source language from the display language', () => {
  const record = find('field');
  const englishNote = 'Visited the house. Checked the annual income of ₹96,000 against a salary statement.';
  assert.equal(classify('Checked the annual income against a salary statement'), 'income');
  const englishResult = assist(record, englishNote, docNames, 'en');
  assert.ok(englishResult.items.some((item) => item.startsWith('Compare amounts') && item.includes('₹96,000')));
  assert.ok(englishResult.items.some((item) => item.startsWith('Income') && item.includes('salary statement')));
  const kannadaResult = assist(record, englishNote, docNames, 'kn');
  assert.ok(kannadaResult.items.some((item) => item.startsWith('ಆದಾಯ') && item.includes('salary statement')));
});
