import { useEffect, useRef } from 'react';
import { romanized } from '../i18n.mjs';
import { active, daysLeft, officeDay, outcomes, phases, rank, stageIds } from '../workflow.mjs';
import { Icon } from './Icon.jsx';
import { Status, DueLabel } from './CaseStatus.jsx';
import { useLocale } from './locale.jsx';

const filters = {
  overdue: 'ಗಡುವು ಮೀರಿದೆ', soon: 'ಗಡುವು ಹತ್ತಿರ', all: 'ಬಾಕಿ ಎಲ್ಲವೂ', urgent: 'ತುರ್ತು',
  ...Object.fromEntries(stageIds.map((id) => [id, phases[id].short])),
};
const closedFilters = { all: 'ಎಲ್ಲವೂ', ...outcomes };
const headings = { overview: 'ಅರ್ಜಿ ಕಾರ್ಯಫಲಕ', queue: 'ಬಾಕಿ ಅರ್ಜಿಗಳು', closed: 'ಅರ್ಜಿಗಳ ಇತಿಹಾಸ' };
const normalize = (text) => text.trim().normalize('NFC').toLowerCase();

function Metric({ icon, tone, value, title, caption, page, filter = 'all', navigate }) {
  const { t } = useLocale();
  return (
    <button className="metric" data-page={page} data-filter={filter} onClick={() => navigate(page, filter)}>
      <span className={`metric-icon ${tone}`}><Icon name={icon} size={21} /></span>
      <span className="metric-value">{value}</span>
      <span className="metric-label">{t(title)}</span>
      <span className="metric-caption">{t(caption)}</span>
    </button>
  );
}

function RecordTable({ records, openRecord }) {
  const { t, displayName, dateText } = useLocale();
  if (!records.length) {
    return <div className="empty"><Icon name="inbox" size={26} /><p>{t('ಹೊಂದುವ ಅರ್ಜಿಗಳು ಇಲ್ಲ.')}</p></div>;
  }
  return (
    <table>
      <thead><tr>
        <th scope="col">{t('ಅರ್ಜಿದಾರರು')}</th>
        <th scope="col">{t('ಹೋಬಳಿ')}</th>
        <th scope="col">{t('ಹಂತ / ಸ್ಥಿತಿ')}</th>
        <th scope="col">{t('ಗಡುವು')}</th>
        <th scope="col"><span className="sr">{t('ಅರ್ಜಿ ತೆರೆಯಿರಿ')}</span></th>
      </tr></thead>
      <tbody>
        {records.map((record) => {
          const name = displayName(record.name);
          return (
            <tr key={record.id}>
              <td className="cell-person">
                <button className="record-link" data-record={record.id} onClick={() => openRecord(record.id)}>
                  {name}
                </button>
                <span className="secondary code">{record.id}</span>
              </td>
              <td>{displayName(record.hobli)}<span className="secondary">{displayName(record.village)}</span></td>
              <td><Status status={record.status} /></td>
              <td>{dateText(record.due)}<DueLabel record={record} /></td>
              <td className="chev-cell">
                <button className="record-icon" data-record={record.id}
                  aria-label={t('{name} ಅವರ ಅರ್ಜಿ ತೆರೆಯಿರಿ', { name })} onClick={() => openRecord(record.id)}>
                  <Icon name="chev" size={18} />
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function Dashboard({ records, page, filter, setFilter, query, setQuery, openRecord, navigate }) {
  const { t, dateText } = useLocale();
  const title = useRef(null);
  const pending = records.filter(active);
  const overdue = pending.filter((record) => daysLeft(record) < 0).length;
  const soon = pending.filter((record) => daysLeft(record) >= 0 && daysLeft(record) <= 2).length;
  const isHistory = page === 'closed';
  const isOverview = page === 'overview';
  const availableFilters = isHistory ? closedFilters : filters;
  const matching = rank(isHistory ? records.filter((record) => !active(record)) : pending).filter((record) => {
    const days = daysLeft(record);
    const matchesFilter = filter === 'all' || record.status === filter ||
      (filter === 'urgent' && days <= 2) || (filter === 'overdue' && days < 0) ||
      (filter === 'soon' && days >= 0 && days <= 2);
    const fields = [record.name, record.village, record.hobli];
    const searchFields = [record.id, ...fields, ...fields.map((field) => romanized[field] ?? field)];
    return matchesFilter && normalize(searchFields.join(' ')).includes(normalize(query));
  });
  const visibleRecords = isOverview && filter === 'all' && !query ? matching.slice(0, 5) : matching;

  useEffect(() => {
    window.scrollTo(0, 0);
    title.current.focus({ preventScroll: true });
  }, [page]);

  return (
    <>
      <section className={`hero${isOverview ? '' : ' compact'}`}>
        <div className="hero-inner">
          <span className="eyebrow"><Icon name="pin" size={16} /> {t('ತುಮಕೂರು ಜಿಲ್ಲೆ')}</span>
          <h1 ref={title} tabIndex={-1}>{t(headings[page])}</h1>
          <p>{t(isHistory ? 'ನಿರ್ಧಾರವಾದ ಮತ್ತು ತಿದ್ದುಪಡಿಗೆ ಕಳುಹಿಸಿದ ಅರ್ಜಿಗಳು.' : 'ಗಡುವು ಹತ್ತಿರವಿರುವ ಅರ್ಜಿಗಳನ್ನು ಮೊದಲು ಪರಿಶೀಲಿಸಿ.')}</p>
        </div>
        <div className="hero-date"><Icon name="clock" size={17} /> {dateText(officeDay())}</div>
      </section>
      {isOverview && (
        <section className="metrics" aria-label={t('ಅರ್ಜಿಗಳ ಒಟ್ಟು ಸ್ಥಿತಿ')}>
          <Metric icon="inbox" tone="blue" value={pending.length} title="ಬಾಕಿ ಅರ್ಜಿಗಳು"
            caption="ಎಲ್ಲ ಪರಿಶೀಲನಾ ಹಂತಗಳು" page="queue" navigate={navigate} />
          <Metric icon="alert" tone="red" value={overdue} title="ಗಡುವು ಮೀರಿದೆ"
            caption="ತಕ್ಷಣ ಗಮನಿಸಿ" page="queue" filter="overdue" navigate={navigate} />
          <Metric icon="clock" tone="amber" value={soon} title="ಗಡುವು ಹತ್ತಿರ"
            caption="ಇಂದು ಅಥವಾ ಮುಂದಿನ 2 ದಿನಗಳಲ್ಲಿ" page="queue" filter="soon" navigate={navigate} />
          <Metric icon="history" tone="green" value={records.length - pending.length} title="ಬಾಕಿಯಿಲ್ಲದ ಅರ್ಜಿಗಳು"
            caption="ನಿರ್ಧಾರವಾದ ಮತ್ತು ಹಿಂತಿರುಗಿಸಿದ ಅರ್ಜಿಗಳು" page="closed" navigate={navigate} />
        </section>
      )}
      <section className="panel queue-panel">
        <div className="panel-head">
          <div>
            <h2>{t(isOverview ? 'ಗಮನಿಸಬೇಕಾದ ಅರ್ಜಿಗಳು' : 'ಅರ್ಜಿಗಳ ಪಟ್ಟಿ')}</h2>
            <p>{t(isHistory ? 'ಅರ್ಜಿಯನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ಅದರ ದಾಖಲೆಯನ್ನು ನೋಡಿ.' : 'ಗಡುವಿನ ಕ್ರಮದಲ್ಲಿ ಜೋಡಿಸಲಾಗಿದೆ')}</p>
          </div>
          {isOverview && (
            <button className="button subtle" data-page="queue" onClick={() => navigate('queue')}>
              {t('ಎಲ್ಲಾ ಬಾಕಿ ಅರ್ಜಿಗಳು')}
            </button>
          )}
        </div>
        <div className="queue-tools">
          <div className="filters" aria-label={t('ಹಂತದ ಆಧಾರದ ಮೇಲೆ ಶೋಧಿಸಿ')}>
            {Object.entries(availableFilters).filter(([id]) => !['overdue', 'soon'].includes(id) || filter === id)
              .map(([id, name]) => (
                <button key={id} data-list-filter={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                  {t(name)}
                </button>
              ))}
          </div>
          <label className="search">
            <Icon name="search" size={17} />
            <span className="sr">{t('ಅರ್ಜಿ ಹುಡುಕಿ')}</span>
            <input type="search" placeholder={t('ಹೆಸರು ಅಥವಾ ಅರ್ಜಿ ಸಂಖ್ಯೆ')} value={query}
              onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
        <div id="records"><RecordTable records={visibleRecords} openRecord={openRecord} /></div>
        <div className="panel-foot">
          <span id="result-count" aria-live="polite">{t('{count} ಅರ್ಜಿಗಳು', { count: matching.length })}</span>
          <span>{t('ಮಾದರಿ ಅರ್ಜಿಗಳು')}</span>
        </div>
      </section>
    </>
  );
}
