import { active, daysLeft } from '../workflow.mjs';
import { useLocale } from './locale.jsx';

export function Status({ status }) {
  const { label } = useLocale();
  return <span className={`chip ${status}`}><i />{label(status)}</span>;
}

export function DueLabel({ record }) {
  const { t } = useLocale();
  if (!active(record)) return null;
  const days = daysLeft(record);
  if (days < 0) return <span className="due late">{t('{days} ದಿನ ವಿಳಂಬ', { days: -days })}</span>;
  if (days === 0) return <span className="due soon">{t('ಇಂದು ಕೊನೆಯ ದಿನ')}</span>;
  if (days <= 2) return <span className="due soon">{t('{days} ದಿನ ಬಾಕಿ', { days })}</span>;
  return null;
}
