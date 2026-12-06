import { createContext, useContext } from 'react';
import { romanized, translate } from '../i18n.mjs';
import { phases, outcomes } from '../workflow.mjs';
import { Icon } from './Icon.jsx';

export const Locale = createContext(null);

const dateFormats = Object.fromEntries(['kn', 'en'].map((code) => {
  const format = (options) => new Intl.DateTimeFormat(code + '-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', ...options,
  });
  return [code, {
    day: format({ year: 'numeric' }),
    event: format({ hour: 'numeric', minute: '2-digit' }),
  }];
}));

export function useLocale() {
  const { language, selectLanguage } = useContext(Locale);
  const t = (message, values) => translate(language, message, values);
  return {
    language, selectLanguage, t,
    label: (status) => t(phases[status]?.label ?? outcomes[status]),
    dateText: (date) => dateFormats[language].day.format(new Date(date)),
    eventText: (time) => dateFormats[language].event.format(new Date(time)),
    displayName: (name) => language === 'en' ? romanized[name] ?? name : name,
  };
}

export function LanguagePicker() {
  const { language, selectLanguage, t } = useLocale();
  return (
    <label className="language-picker">
      <span className="sr">{t('ಭಾಷೆ')}</span>
      <select id="language" value={language} onChange={(event) => selectLanguage(event.target.value)}>
        <option value="kn" lang="kn">ಕನ್ನಡ</option>
        <option value="en" lang="en">English</option>
      </select>
      <Icon name="down" size={14} />
    </label>
  );
}
