import { useEffect, useRef, useState } from 'react';
import { assist } from '../assistant.mjs';
import { readDraft, writeDraft, saveAction } from '../storage.mjs';
import { active, change, docNames, phases, stageIds } from '../workflow.mjs';
import { Icon } from './Icon.jsx';
import { Status, DueLabel } from './CaseStatus.jsx';
import { useLocale } from './locale.jsx';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const actionLabels = {
  approve: 'ಅನುಮೋದಿಸಿ', reject: 'ತಿರಸ್ಕರಿಸಿ', return: 'ತಿದ್ದುಪಡಿಗೆ ವಾಪಸ್ ಕಳುಹಿಸಿ', reopen: 'ಮರುಸಲ್ಲಿಕೆ ದಾಖಲಿಸಿ',
};
const noteLabels = {
  intake: 'ದಾಖಲೆ ಪರಿಶೀಲನೆಯ ಟಿಪ್ಪಣಿ', field: 'ಕ್ಷೇತ್ರ ವರದಿ', review: 'ಪ್ರಕರಣ ಪರಿಶೀಲನೆಯ ಟಿಪ್ಪಣಿ',
  decision: 'ನಿರ್ಧಾರದ ಕಾರಣ', returned: 'ಮರುಸಲ್ಲಿಕೆಯ ಟಿಪ್ಪಣಿ',
};
const hints = {
  intake: 'ಪುರಾವೆಯ ಮೂಲ ಮತ್ತು ಪರಿಶೀಲಿಸಿದ ವಿವರಗಳನ್ನು ಬರೆಯಿರಿ.',
  field: 'ಭೇಟಿಯ ಮಾಹಿತಿ, ಪರಿಶೀಲಿಸಿದ ಪುರಾವೆ ಮತ್ತು ಮೊತ್ತವನ್ನು ದಾಖಲಿಸಿ.',
  review: 'ವರದಿ ಹಾಗೂ ಪುರಾವೆಯಲ್ಲಿ ಕಂಡ ಹೊಂದಾಣಿಕೆ ಅಥವಾ ವ್ಯತ್ಯಾಸಗಳನ್ನು ಬರೆಯಿರಿ.',
  decision: 'ನಿರ್ಧಾರಕ್ಕೆ ಆಧಾರವಾದ ದಾಖಲೆ ಮತ್ತು ಕಾರಣವನ್ನು ಬರೆಯಿರಿ.',
  returned: 'ಅರ್ಜಿದಾರರು ಸರಿಪಡಿಸಿದ ವಿವರಗಳನ್ನು ದಾಖಲಿಸಿ.',
};
const confirmActions = ['approve', 'reject', 'return'];
const maxNoteLength = 1200;

function CaseHeader({ record, title }) {
  const { t, dateText, displayName, label } = useLocale();
  const currentStage = stageIds.indexOf(record.status);
  const reached = Math.max(...record.history.map((event) => stageIds.indexOf(event.to)));
  const decided = ['approved', 'rejected'].includes(record.status);
  return (
    <section className="record-head panel">
      <div className="record-title">
        <span className="metric-icon blue"><Icon name="file" size={25} /></span>
        <div>
          <span className="case-id">{record.id}</span>
          <h1 ref={title} tabIndex={-1}>{displayName(record.name)}</h1>
          <p>{displayName(record.village)}, {t('{hobli} ಹೋಬಳಿ', { hobli: displayName(record.hobli) })}</p>
        </div>
      </div>
      <div className="record-deadline">
        <Status status={record.status} />
        <span>{t('ಗಡುವು')} · {dateText(record.due)}</span>
        <DueLabel record={record} />
      </div>
      <ol className="stepper" aria-label={t('ಅರ್ಜಿಯ ಹಂತಗಳು')}>
        {stageIds.map((stage, index) => {
          const current = index === currentStage;
          const done = index < (currentStage >= 0 ? currentStage : reached) || (index === reached && decided);
          return (
            <li key={stage} className={current ? 'current' : done ? 'done' : ''}
              aria-current={current ? 'step' : undefined}>
              <span>{done ? <Icon name="check" size={15} /> : index + 1}</span>{label(stage)}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function EvidenceChecklist({ record, docs, updateDoc, busy }) {
  const { t, dateText } = useLocale();
  const editable = ['intake', 'returned'].includes(record.status);
  return (
    <section className="panel detail-panel">
      <h2><Icon name="file" /> {t('ಅರ್ಜಿಯ ವಿವರಗಳು')}</h2>
      <dl className="facts">
        <div><dt>{t('ನಮೂದಿಸಿದ ವಾರ್ಷಿಕ ಆದಾಯ')}</dt><dd>{currency.format(record.amount)}</dd></div>
        <div><dt>{t('ಸ್ವೀಕರಿಸಿದ ದಿನ')}</dt><dd>{dateText(record.received)}</dd></div>
      </dl>
      <fieldset className="docs">
        <legend>{t('ದಾಖಲೆಗಳ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ')}</legend>
        {Object.entries(docNames).map(([key, name]) => (
          <label key={key}>
            <input type="checkbox" value={key} checked={docs.includes(key)} disabled={!editable || busy}
              onChange={(event) => updateDoc(key, event.target.checked)} />
            <span>{t(name)}</span>
            {!editable && <small>{t(docs.includes(key) ? 'ದೃಢಪಡಿಸಲಾಗಿದೆ' : 'ಬಾಕಿ')}</small>}
          </label>
        ))}
      </fieldset>
    </section>
  );
}

function Timeline({ history }) {
  const { t, label, eventText } = useLocale();
  return (
    <section className="panel detail-panel">
      <h2><Icon name="history" /> {t('ಅರ್ಜಿಯ ಚಟುವಟಿಕೆ')}</h2>
      <ol className="timeline">
        {history.map((event, index) => (
          <li key={`${event.at}:${index}`}>
            <div className="event-heading">
              <strong>{label(event.to)}</strong><time dateTime={event.at}>{eventText(event.at)}</time>
            </div>
            <span className="event-actor">{t(event.actor)}</span>
            <p>{event.note}</p>
          </li>
        )).reverse()}
      </ol>
    </section>
  );
}

function ConfirmAction({ request, onConfirm, onClose }) {
  const { t } = useLocale();
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function submit(event) {
    event.preventDefault();
    const confirmed = event.nativeEvent.submitter?.value === 'confirm';
    dialog.current.close();
    if (confirmed) onConfirm(request);
  }

  return (
    <dialog id="confirm" ref={dialog} aria-labelledby="confirm-title" onClose={onClose}>
      <form method="dialog" onSubmit={submit}>
        <h2 id="confirm-title">{t(actionLabels[request.action])}</h2>
        <p>{t('ಈ ಕಾರಣ ಅರ್ಜಿಯ ಇತಿಹಾಸದಲ್ಲಿ ದಾಖಲಾಗುತ್ತದೆ.')}</p>
        <p className="confirm-note">{request.note.trim()}</p>
        <div className="actions">
          <button value="cancel" className="button subtle" autoFocus>{t('ರದ್ದುಮಾಡಿ')}</button>
          <button value="confirm" className="button primary" id="confirm-ok">{t('ದೃಢಪಡಿಸಿ')}</button>
        </div>
      </form>
    </dialog>
  );
}

export function CaseDetail({ record, onBack, onRecordsChange, announce }) {
  const { t, language } = useLocale();
  const [note, setNote] = useState(() => readDraft(record));
  const [docs, setDocs] = useState(record.docs);
  const [showAdvice, setShowAdvice] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const title = useRef(null);
  const noteInput = useRef(null);
  const working = active(record) || record.status === 'returned';
  const phase = phases[record.status];
  const advice = showAdvice ? assist({ ...record, docs }, note, docNames, language) : null;

  useEffect(() => {
    window.scrollTo(0, 0);
    title.current.focus({ preventScroll: true });
  }, []);

  function updateNote(value) {
    setNote(value);
    writeDraft(record, value);
    setShowAdvice(false);
  }

  function updateDoc(key, checked) {
    setDocs((current) => checked ? [...current, key] : current.filter((item) => item !== key));
    setShowAdvice(false);
  }

  function addDraft() {
    const next = [note.trim(), advice.suggestion].filter(Boolean).join('\n');
    if (next.length > maxNoteLength) {
      setError('ಕರಡು ಸೇರಿಸಲು ಟಿಪ್ಪಣಿಯನ್ನು ಸಂಕ್ಷಿಪ್ತಗೊಳಿಸಿ.');
      return;
    }
    updateNote(next);
    noteInput.current.focus();
  }

  async function commit(request) {
    setBusy(true);
    try {
      const result = await saveAction(record, request);
      onRecordsChange(result.records);
      announce(result.stale ? 'ಇನ್ನೊಂದು ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಬದಲಾಗಿದೆ. ಹೊಸ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.' : 'ಕ್ರಮವನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function handleAction(action) {
    setError('');
    const request = { action, note, docs };
    try {
      change(record, request);
    } catch (failure) {
      setError(failure.message);
      return;
    }
    if (confirmActions.includes(action)) setPending(request);
    else void commit(request);
  }

  return (
    <>
      <button className="back" id="back" onClick={onBack}>
        <Icon name="chev" size={17} /> {t('ಅರ್ಜಿಗಳ ಪಟ್ಟಿಗೆ')}
      </button>
      <CaseHeader record={record} title={title} />
      <div className="detail-grid">
        <div className="detail-main">
          <EvidenceChecklist record={record} docs={docs} updateDoc={updateDoc} busy={busy} />
          {working && (
            <section className="panel detail-panel action-panel">
              <h2><Icon name="check" /> {t(phase?.label ?? 'ಮರುಸಲ್ಲಿಕೆ')}</h2>
              <p className="role-line">{t(phase?.role ?? phases.intake.role)}</p>
              <label htmlFor="note">{t(noteLabels[record.status])}</label>
              <textarea id="note" ref={noteInput} maxLength={maxNoteLength} rows={4} aria-describedby="note-help"
                value={note} disabled={busy} onChange={(event) => updateNote(event.target.value)} />
              <p id="note-help" className="note-help">{t(hints[record.status])}</p>
              <p id="action-error" className="error" role="alert">{error && t(error)}</p>
              <div className="actions">
                {phase?.action && (
                  <button className="button primary" data-action="advance" disabled={busy} onClick={() => handleAction('advance')}>
                    {t(phase.action)}
                  </button>
                )}
                {record.status === 'decision' && (
                  <>
                    <button className="button primary" data-action="approve" disabled={busy} onClick={() => handleAction('approve')}>
                      {t(actionLabels.approve)}
                    </button>
                    <button className="button danger" data-action="reject" disabled={busy} onClick={() => handleAction('reject')}>
                      {t(actionLabels.reject)}
                    </button>
                  </>
                )}
                {active(record) ? (
                  <button className="button subtle" data-action="return" disabled={busy} onClick={() => handleAction('return')}>
                    {t(actionLabels.return)}
                  </button>
                ) : (
                  <button className="button primary" data-action="reopen" disabled={busy} onClick={() => handleAction('reopen')}>
                    {t(actionLabels.reopen)}
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
        <div className="detail-aside">
          {working && (
            <section className="panel detail-panel ai-panel">
              <div className="ai-title"><span><Icon name="star" /></span><h2>{t('AI ಸಹಾಯಕ')}</h2></div>
              <p className="ai-help">{t('ಸಲಹೆಯನ್ನು ಮೂಲ ಪುರಾವೆಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ. ಕ್ರಮವನ್ನು ಅಧಿಕಾರಿಯೇ ಆಯ್ಕೆ ಮಾಡುತ್ತಾರೆ.')}</p>
              <button className="button ai-button" id="assist" disabled={busy} onClick={() => setShowAdvice(true)}>
                <Icon name="star" size={15} />
                {t(record.status === 'field' ? 'ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿ ವಿಶ್ಲೇಷಿಸಿ' : 'ಪರಿಶೀಲನಾ ಸಾರಾಂಶ ಪಡೆಯಿರಿ')}
              </button>
              <div id="suggestions" aria-live="polite">
                {advice && (
                  <>
                    <ul>{advice.items.map((item, index) => <li key={index}>{item}</li>)}</ul>
                    {advice.suggestion && (
                      <button className="button subtle" id="use-draft" disabled={busy} onClick={addDraft}>
                        {t('ಕರಡನ್ನು ಟಿಪ್ಪಣಿಗೆ ಸೇರಿಸಿ')}
                      </button>
                    )}
                  </>
                )}
              </div>
            </section>
          )}
          <Timeline history={record.history} />
        </div>
      </div>
      {pending && <ConfirmAction request={pending} onConfirm={commit} onClose={() => setPending(null)} />}
    </>
  );
}
